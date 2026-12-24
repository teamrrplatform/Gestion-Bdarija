import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Loader2,
  Maximize2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import Navbar from "../components/Navbar";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import {
  CalculatorBlock,
  ClassificationBlock,
  ExerciseCardBlock,
  FindErrorBlock,
  InteractiveMatchingBlock,
  JournalEntryBlock,
  OrderingBlock,
  TrueFalseBlock,
} from "../components/InteractiveLessonBlocks";
import { BidiText } from "../components/BidiText";
import {
  DEFAULT_CHAT,
  type ChatChoice,
  type ChatContent,
  type ChatNode,
  type LessonData,
} from "../data/curriculum";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type AccessDecisionReason,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  deleteLessonProgress,
  fetchCurrentUserProfile,
  fetchLessonById,
  fetchLessonProgress,
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
  supabase,
  upsertLessonProgress,
} from "../lib/supabase";
import { normalizeChatContent, normalizeLessonData } from "../lib/lessonValidator";
import { extractLessonPdfData } from "../lib/lessonPdfExtractor";
import { buildLessonPath, getLessonSlug } from "../lib/lessonSlug";

interface RenderedMessage {
  id: string;
  sender: "teacher" | "student";
  content?: ChatContent;
  studentText?: string;
  time: string;
  status?: "sent" | "delivered" | "read";
  isError?: boolean;
  stageIndex?: number;
}

interface MessageErrorBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface MessageErrorBoundaryState {
  hasError: boolean;
}

class MessageErrorBoundary extends Component<
  MessageErrorBoundaryProps,
  MessageErrorBoundaryState
> {
  state: MessageErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MessageErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: MessageErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Prevent malformed message blocks from crashing the entire lesson view.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-sm font-semibold text-amber-900"
        >
          تعذر عرض هذه البطاقة بشكل كامل. يمكنك المتابعة للخطوة الموالية بشكل عادي.
        </div>
      );
    }
    return this.props.children;
  }
}

type SideTab = "worksheet" | "json";

const ENABLE_LESSON_PDF_DOWNLOAD = false;
const MAX_TEACHER_MESSAGES_PER_STEP = 2;

const getCurrentTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function truncateStageLabel(raw: string, maxLen = 40): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trimEnd()}…`;
}

function getNodeStageMeta(node: ChatNode, idx: number): {
  typeLabel: string;
  title: string;
} {
  const firstMsg = node.messages[0];
  const hasPractice = node.messages.some((m) =>
    Boolean(
      m.example ||
        m.exerciseCard ||
        m.calculationMatrix ||
        m.fillBlanks ||
        m.matching ||
        m.classification ||
        m.trueFalse ||
        m.ordering ||
        m.calculator ||
        m.journalEntry ||
        m.findError
    )
  );
  const typeLabel =
    node.type === "quiz"
      ? "سؤال"
      : node.type === "input_quiz"
      ? "تمرين حسابي"
      : node.type === "end"
      ? "الخلاصة"
      : hasPractice
      ? "تطبيق"
      : "شرح";

  let rawTitle = "";
  for (const m of node.messages) {
    if (m.exerciseCard?.title) {
      rawTitle = m.exerciseCard.title;
      break;
    }
    if (m.formula?.title) {
      rawTitle = m.formula.title;
      break;
    }
    if (m.steps?.title) {
      rawTitle = m.steps.title;
      break;
    }
    if (m.example?.title) {
      rawTitle = m.example.title;
      break;
    }
    if (m.table?.title) {
      rawTitle = m.table.title;
      break;
    }
    if (m.calculationMatrix?.title) {
      rawTitle = m.calculationMatrix.title;
      break;
    }
    if (m.matching?.title) {
      rawTitle = m.matching.title;
      break;
    }
  }
  if (!rawTitle && firstMsg) {
    rawTitle = firstMsg.fr || firstMsg.darija || "";
  }

  const fallbackTitle =
    node.type === "end"
      ? "نهاية الدرس"
      : node.type === "quiz"
      ? "اختبر فهمك"
      : node.type === "input_quiz"
      ? "تطبيق حسابي"
      : `المرحلة ${idx + 1}`;

  return {
    typeLabel,
    title: truncateStageLabel(rawTitle, 42) || fallbackTitle,
  };
}

const playSound = (type: "pop" | "success" | "error") => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "pop") {
      osc.frequency.setValueAtTime(580, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } else if (type === "success") {
      osc.frequency.setValueAtTime(700, ctx.currentTime);
      osc.frequency.setValueAtTime(1050, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } else {
      osc.frequency.setValueAtTime(260, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch {
    // Audio playback blocked by browser policy
  }
};

export default function LessonPrototype() {
  const { moduleCode, lessonId } = useParams();
  const [lesson, setLesson] = useState<LessonData>(DEFAULT_CHAT);
  const [resolvedLessonId, setResolvedLessonId] = useState<string | null>(null);
  const [isLessonLoaded, setIsLessonLoaded] = useState(false);

  const activeLessonKey = resolvedLessonId || lessonId || moduleCode || "default-lesson";

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [accessDenied, setAccessDenied] = useState(false);
  const [lessonNotFound, setLessonNotFound] = useState(false);
  const [accessReason, setAccessReason] = useState<AccessDecisionReason>("paid_required");
  const [deniedLessonTitle, setDeniedLessonTitle] = useState<string | undefined>(undefined);
  const [dbTableMissing, setDbTableMissing] = useState(false);

  const [currentNodeIdx, setCurrentNodeIdx] = useState(0);
  const [nodeMsgCursor, setNodeMsgCursor] = useState(0);
  const [chatHistory, setChatHistory] = useState<RenderedMessage[]>([]);
  const [aiStatus, setAiStatus] = useState<"online" | "thinking" | "typing">("online");
  const [showChoices, setShowChoices] = useState(false);
  const [score, setScore] = useState(0);
  const [attemptsOnCurrentQuiz, setAttemptsOnCurrentQuiz] = useState(0);
  const [pinnedMessages, setPinnedMessages] = useState<string[]>([]);
  const [inputAnswer, setInputAnswer] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [progressRestored, setProgressRestored] = useState(false);

  // Interactive widget states
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeSideTab, setActiveSideTab] = useState<SideTab>("worksheet");
  const [flippedVocab, setFlippedVocab] = useState<Record<string, boolean>>({});
  const [revealedCalcSteps, setRevealedCalcSteps] = useState<Record<string, number>>({});
  const [highlightedCorrectChoice, setHighlightedCorrectChoice] = useState<string | null>(null);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [filledBlanks, setFilledBlanks] = useState<Record<string, string>>({});
  const [confidenceVotes, setConfidenceVotes] = useState<Record<string, string>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption?: string;
  } | null>(null);
  const [showExerciseRefModal, setShowExerciseRefModal] = useState(false);

  // PDF & JSON Editor states
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [jsonText, setJsonText] = useState(() => JSON.stringify(DEFAULT_CHAT, null, 2));
  const [jsonError, setJsonError] = useState("");
  const [jsonSuccess, setJsonSuccess] = useState("");
  const [copiedJson, setCopiedJson] = useState(false);

  const sessionIdRef = useRef(0);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const currentNode = lesson.nodes[currentNodeIdx];
  const hasMoreNodeMessages = Boolean(
    currentNode && nodeMsgCursor < currentNode.messages.length
  );
  const isEnded =
    currentNode?.type === "end" && !hasMoreNodeMessages && aiStatus === "online";
  const isInputQuiz = currentNode?.type === "input_quiz";
  const progressPercent = Math.round(
    ((currentNodeIdx + 1) / Math.max(lesson.nodes.length, 1)) * 100
  );

  const worksheetData = useMemo(() => extractLessonPdfData(lesson), [lesson]);
  const stageMetaList = useMemo(
    () => lesson.nodes.map((node, idx) => getNodeStageMeta(node, idx)),
    [lesson.nodes]
  );

  // Most recent exerciseCard introduced BEFORE the current node so students can
  // inspect givens anytime without repeating the full prompt inside every question.
  const activeExerciseCard = useMemo(() => {
    for (let i = currentNodeIdx - 1; i >= 0; i--) {
      const node = lesson.nodes[i];
      if (!node) continue;
      for (const msg of node.messages) {
        if (msg.exerciseCard) {
          return msg.exerciseCard;
        }
      }
    }
    return null;
  }, [lesson.nodes, currentNodeIdx]);

  const whatsappGroupUrl = useMemo(
    () =>
      buildWhatsAppSubscribeUrl(platformSettings, {
        moduleCode,
        lessonTitle: lesson.title,
        customMessage:
          "السلام عليكم، بغيت ننضم للمجموعة ديال الواتساب باش ناخد ملخصات الدروس فـ منصة Gestion Bdarija.",
      }),
    [platformSettings, moduleCode, lesson.title]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chatHistory.length, aiStatus, showChoices]);

  useEffect(() => {
    if (!lightboxImage && !showExerciseRefModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxImage(null);
        setShowExerciseRefModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage, showExerciseRefModal]);

  const resolveNextNodeIndex = (fallbackIndex: number, selectedChoice?: ChatChoice) => {
    if (selectedChoice?.nextNodeId) {
      const targetIndex = lesson.nodes.findIndex(
        (node) => node.id === selectedChoice.nextNodeId
      );
      return targetIndex >= 0 ? targetIndex : fallbackIndex;
    }
    return fallbackIndex;
  };

  useEffect(() => {
    if (!isSidebarOpen && !lightboxImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (lightboxImage) {
          setLightboxImage(null);
        } else {
          setIsSidebarOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, lightboxImage]);

  // Load lesson data + access decision (re-runs when auth user changes)
  useEffect(() => {
    if (!authChecked) return;
    let active = true;
    const loadLesson = async () => {
      setIsLessonLoaded(false);
      setIsHydrated(false);
      setAccessDenied(false);
      setLessonNotFound(false);
      setResolvedLessonId(null);

      if (!lessonId) {
        const [profileRes, settingsRes] = await Promise.all([
          fetchCurrentUserProfile(),
          fetchPlatformAccessSettings(),
        ]);
        if (!active) return;
        setUserProfile(profileRes.profile);
        setPlatformSettings(settingsRes.settings);
        setLessonNotFound(true);
        setIsLessonLoaded(true);
        return;
      }

      const [profileRes, settingsRes, result] = await Promise.all([
        fetchCurrentUserProfile(),
        fetchPlatformAccessSettings(),
        fetchLessonById(moduleCode, lessonId),
      ]);
      if (!active) return;
      setUserProfile(profileRes.profile);
      setPlatformSettings(settingsRes.settings);

      if (result.lessonId) {
        setResolvedLessonId(result.lessonId);
      }

      if (result.accessDenied) {
        setAccessDenied(true);
        setAccessReason(result.accessReason ?? "paid_required");
        setDeniedLessonTitle(result.lessonTitle);
        if (moduleCode && result.lessonTitle) {
          const canonicalPath = buildLessonPath(moduleCode, {
            id: result.lessonId || lessonId,
            title: result.lessonTitle,
          });
          if (window.location.pathname !== canonicalPath) {
            window.history.replaceState(null, "", canonicalPath);
          }
        }
        setIsLessonLoaded(true);
        return;
      }

      if (result.lesson) {
        try {
          const normalized = normalizeLessonData(result.lesson);
          setLesson(normalized);
          setJsonText(JSON.stringify(normalized, null, 2));
          if (moduleCode && normalized.title) {
            const canonicalPath = buildLessonPath(moduleCode, {
              id: result.lessonId || lessonId,
              title: normalized.title,
            });
            if (window.location.pathname !== canonicalPath) {
              window.history.replaceState(null, "", canonicalPath);
            }
          }
        } catch {
          setLessonNotFound(true);
        }
      } else {
        setLessonNotFound(true);
      }
      setIsLessonLoaded(true);
    };

    void loadLesson();
    return () => {
      active = false;
    };
  }, [lessonId, moduleCode, authChecked, authUser?.id]);

  // Check Supabase auth user
  useEffect(() => {
    let active = true;
    void getAuthenticatedUser().then((user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthChecked(true);
    });

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "INITIAL_SESSION") return;
      setAuthUser(nextSession?.user ?? null);
      setAuthChecked(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Hydrate saved progress from Supabase DB
  useEffect(() => {
    if (!isLessonLoaded || !authChecked) return;
    if (accessDenied || lessonNotFound) {
      setIsHydrated(true);
      return;
    }
    let active = true;

    const hydrateFromDatabase = async () => {
      if (!authUser) {
        if (!active) return;
        setProgressRestored(false);
        setIsHydrated(true);
        return;
      }

      const res = await fetchLessonProgress(activeLessonKey);
      if (!active) return;

      if (res.tableMissing) {
        setDbTableMissing(true);
      }

      const record = res.record;
      if (record && Array.isArray(record.chat_history) && record.chat_history.length > 0) {
        const restoredChat: RenderedMessage[] = (record.chat_history as RenderedMessage[])
          .filter((msg) => msg && typeof msg === "object")
          .map((msg, idx): RenderedMessage => ({
            ...msg,
            id: typeof msg.id === "string" && msg.id ? msg.id : `restored-${idx}`,
            sender: msg.sender === "student" ? "student" : "teacher",
            content:
              msg.content && typeof msg.content === "object"
                ? normalizeChatContent(msg.content)
                : msg.content,
            time: typeof msg.time === "string" ? msg.time : "",
          }));
        setChatHistory(restoredChat);
        const safeIdx = Math.min(
          Math.max(record.current_node_idx ?? 0, 0),
          Math.max(lesson.nodes.length - 1, 0)
        );
        const safeNode = lesson.nodes[safeIdx];
        setCurrentNodeIdx(safeIdx);
        setNodeMsgCursor(safeNode ? safeNode.messages.length : 0);
        setScore(record.score ?? 0);
        setPinnedMessages(record.pinned_messages ?? []);
        setShowChoices(safeNode?.type !== "end");
        setProgressRestored(true);
        setIsHydrated(true);
        return;
      }

      if (chatHistory.length > 0) {
        setProgressRestored(true);
        setIsHydrated(true);
        return;
      }

      setProgressRestored(false);
      setIsHydrated(true);
    };

    void hydrateFromDatabase();
    return () => {
      active = false;
    };
  }, [isLessonLoaded, authChecked, authUser?.id, activeLessonKey]);

  // Debounced sync to Supabase DB whenever progress updates
  useEffect(() => {
    if (!isHydrated || !authUser || accessDenied || lessonNotFound || chatHistory.length === 0) return;

    const timer = window.setTimeout(() => {
      void upsertLessonProgress({
        lesson_id: activeLessonKey,
        module_code: moduleCode || lesson.module || "M104",
        current_node_idx: currentNodeIdx,
        score,
        completed: Boolean(isEnded),
        pinned_messages: pinnedMessages,
        chat_history: chatHistory,
      }).then((res) => {
        if (res.tableMissing) {
          setDbTableMissing(true);
        }
      });
    }, 550);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    currentNodeIdx,
    chatHistory,
    score,
    pinnedMessages,
    isEnded,
    isHydrated,
    authUser,
    activeLessonKey,
    moduleCode,
    lesson.module,
  ]);

  const runNodeMessages = async (
    node: ChatNode,
    activeSessionId: number,
    startIndex = 0
  ) => {
    if (!node) return;
    setShowChoices(false);
    setNodeMsgCursor(startIndex);
    if (startIndex === 0) {
      setAttemptsOnCurrentQuiz(0);
    }

    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 && msg.sender === "student"
          ? { ...msg, status: "read" }
          : msg
      )
    );

    const endIndex = Math.min(
      startIndex + MAX_TEACHER_MESSAGES_PER_STEP,
      node.messages.length
    );

    if (startIndex < endIndex) {
      setAiStatus("thinking");
      await sleep(300);
      if (sessionIdRef.current !== activeSessionId) return;
    }

    for (let i = startIndex; i < endIndex; i++) {
      if (sessionIdRef.current !== activeSessionId) return;
      const msg = node.messages[i];

      setAiStatus("typing");
      const textLen = (msg.darija?.length || 0) + (msg.fr?.length || 0);
      const hasRichBlock = Boolean(
        msg.table ||
          msg.comparison ||
          msg.vocab ||
          msg.example ||
          msg.exerciseCard ||
          msg.steps ||
          msg.imageUrl
      );
      const delay = hasRichBlock ? 750 : Math.min(Math.max(450, textLen * 9), 1200);

      await sleep(delay);
      if (sessionIdRef.current !== activeSessionId) return;

      setAiStatus("online");
      playSound("pop");
      setNodeMsgCursor(i + 1);

      const nodeIdxForMsg = lesson.nodes.findIndex((item) => item.id === node.id);

      setChatHistory((prev) => [
        ...prev,
        {
          id: `${activeSessionId}-${node.id}-${i}`,
          sender: "teacher",
          content: msg,
          time: getCurrentTime(),
          stageIndex: i === 0 && nodeIdxForMsg >= 0 ? nodeIdxForMsg : undefined,
        },
      ]);

      if (i < endIndex - 1) {
        await sleep(220);
      }
    }

    if (sessionIdRef.current !== activeSessionId) return;

    const hasRemainingMessages = endIndex < node.messages.length;
    if (hasRemainingMessages || node.type !== "end") {
      await sleep(160);
      if (sessionIdRef.current === activeSessionId) {
        setShowChoices(true);
      }
    } else {
      playSound("success");
    }
  };

  const handleContinueNodeMessages = async () => {
    if (!currentNode) return;
    const nextStart = nodeMsgCursor;
    if (nextStart >= currentNode.messages.length) return;

    const activeSessionId = sessionIdRef.current;
    setShowChoices(false);
    playSound("pop");

    setChatHistory((prev) => [
      ...prev,
      {
        id: `stu-cont-${Date.now()}`,
        sender: "student",
        studentText: "واخا، كمل أستاذ",
        time: getCurrentTime(),
        status: "sent",
      },
    ]);

    await sleep(150);
    if (sessionIdRef.current !== activeSessionId) return;

    void runNodeMessages(currentNode, activeSessionId, nextStart);
  };

  useEffect(() => {
    if (!isLessonLoaded || !isHydrated || accessDenied || lessonNotFound) return;

    if (progressRestored) {
      return;
    }

    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;

    setChatHistory([]);
    setCurrentNodeIdx(0);
    setNodeMsgCursor(0);
    setScore(0);
    setPinnedMessages([]);
    setShowChoices(false);
    setInputAnswer("");

    if (lesson.nodes.length > 0) {
      void runNodeMessages(lesson.nodes[0], currentSession, 0);
    }

    return () => {
      sessionIdRef.current += 1;
    };
  }, [lesson, isHydrated, progressRestored]);

  const handleRestartLesson = () => {
    sessionIdRef.current += 1;
    const newSession = sessionIdRef.current;

    if (authUser) {
      void deleteLessonProgress(activeLessonKey);
    }

    setProgressRestored(false);
    setChatHistory([]);
    setCurrentNodeIdx(0);
    setNodeMsgCursor(0);
    setScore(0);
    setAttemptsOnCurrentQuiz(0);
    setInputAnswer("");
    setShowChoices(false);
    setFlippedVocab({});
    setRevealedCalcSteps({});
    setRevealedCards({});
    setFilledBlanks({});
    setConfidenceVotes({});
    setHighlightedCorrectChoice(null);

    if (lesson.nodes.length > 0) {
      void runNodeMessages(lesson.nodes[0], newSession, 0);
    }
  };

  const handleStudentReply = async (choice: ChatChoice) => {
    if (!currentNode) return;
    const activeSessionId = sessionIdRef.current;
    const correctChoiceText =
      currentNode.choices?.find((item) => item.isCorrect)?.text ?? null;

    if (correctChoiceText && choice.isCorrect) {
      setHighlightedCorrectChoice(correctChoiceText);
    }

    setShowChoices(false);
    setInputAnswer("");
    playSound("pop");

    setChatHistory((prev) => [
      ...prev,
      {
        id: `stu-${Date.now()}`,
        sender: "student",
        studentText: choice.text,
        time: getCurrentTime(),
        status: "sent",
      },
    ]);

    await sleep(200);
    if (sessionIdRef.current !== activeSessionId) return;

    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 ? { ...msg, status: "delivered" } : msg
      )
    );

    if (currentNode.type === "quiz" && choice.isCorrect === false) {
      setAttemptsOnCurrentQuiz((prev) => prev + 1);
      await sleep(200);
      if (sessionIdRef.current !== activeSessionId) return;

      setChatHistory((prev) =>
        prev.map((msg, idx) =>
          idx === prev.length - 1 ? { ...msg, status: "read" } : msg
        )
      );

      setAiStatus("typing");
      await sleep(700);
      if (sessionIdRef.current !== activeSessionId) return;

      setAiStatus("online");
      playSound("error");

      setChatHistory((prev) => [
        ...prev,
        {
          id: `wrong-${Date.now()}`,
          sender: "teacher",
          content: {
            important:
              currentNode.wrong_feedback || "قريب! راجع الفكرة السابقة وحاول مرة أخرى.",
          },
          time: getCurrentTime(),
          isError: true,
        },
      ]);

      await sleep(250);
      if (sessionIdRef.current === activeSessionId) {
        setShowChoices(true);
      }
      return;
    }

    if (currentNode.type === "quiz" && attemptsOnCurrentQuiz === 0 && choice.isCorrect) {
      setScore((prev) => prev + 10);
      playSound("success");
    }

    window.setTimeout(() => {
      setHighlightedCorrectChoice(null);
    }, 600);

    const nextIdx = resolveNextNodeIndex(currentNodeIdx + 1, choice);
    if (nextIdx < lesson.nodes.length) {
      setCurrentNodeIdx(nextIdx);
      setNodeMsgCursor(0);
      void runNodeMessages(lesson.nodes[nextIdx], activeSessionId, 0);
    }
  };

  const handleInputQuizSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentNode || currentNode.type !== "input_quiz") return;

    const expectedValue = currentNode.expected_answer;
    const typedValue = inputAnswer.trim();
    if (!typedValue || expectedValue === undefined) return;

    const normalizedTyped = typedValue.replace(/\s+/g, "").replace(",", ".");
    const isCorrect =
      typeof expectedValue === "number"
        ? Number(normalizedTyped) === expectedValue
        : typedValue.toLowerCase() === String(expectedValue).trim().toLowerCase();

    const activeSessionId = sessionIdRef.current;
    setShowChoices(false);

    setChatHistory((prev) => [
      ...prev,
      {
        id: `stu-input-${Date.now()}`,
        sender: "student",
        studentText: typedValue,
        time: getCurrentTime(),
        status: "sent",
      },
    ]);

    await sleep(200);
    if (sessionIdRef.current !== activeSessionId) return;

    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 ? { ...msg, status: "delivered" } : msg
      )
    );

    if (!isCorrect) {
      setAttemptsOnCurrentQuiz((prev) => prev + 1);
      setAiStatus("typing");
      await sleep(700);
      if (sessionIdRef.current !== activeSessionId) return;

      setAiStatus("online");
      playSound("error");
      setChatHistory((prev) => [
        ...prev,
        {
          id: `wrong-input-${Date.now()}`,
          sender: "teacher",
          content: {
            important:
              currentNode.wrong_feedback || "ليست هذه الإجابة المطلوبة، خذ وقتك وحاول مرة أخرى.",
          },
          time: getCurrentTime(),
          isError: true,
        },
      ]);
      setInputAnswer("");
      setShowChoices(true);
      return;
    }

    if (attemptsOnCurrentQuiz === 0) {
      setScore((prev) => prev + 10);
    }
    setInputAnswer("");
    playSound("success");

    const nextIdx = resolveNextNodeIndex(currentNodeIdx + 1, {
      text: "",
      isCorrect: true,
    });
    if (nextIdx < lesson.nodes.length) {
      setCurrentNodeIdx(nextIdx);
      setNodeMsgCursor(0);
      void runNodeMessages(lesson.nodes[nextIdx], activeSessionId, 0);
    }
  };

  const handleDownloadWorksheet = async () => {
    setIsDownloading(true);
    setDownloadError("");
    try {
      const { downloadLessonWorksheetPdf } = await import("../lib/lessonPdf");
      await downloadLessonWorksheetPdf(
        lesson,
        moduleCode || lesson.module,
        getLessonSlug({ id: activeLessonKey, title: lesson.title })
      );
    } catch {
      setDownloadError("تعذر تجهيز ملف PDF حالياً. يرجى المحاولة مجدداً بعد قليل.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleJsonCopy = async () => {
    if (!jsonText) return;
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setJsonError("تعذر النسخ إلى الحافظة.");
    }
  };

  const handleJsonParse = () => {
    setJsonSuccess("");
    setJsonError("");
    try {
      normalizeLessonData(JSON.parse(jsonText));
      setJsonSuccess("بنية JSON صالحة وجاهزة للتطبيق.");
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "خطأ في صيغة JSON");
    }
  };

  const handleApplyJson = () => {
    setJsonSuccess("");
    setJsonError("");
    try {
      const normalized = normalizeLessonData(JSON.parse(jsonText));
      sessionIdRef.current += 1;
      if (authUser) {
        void deleteLessonProgress(activeLessonKey);
      }
      setProgressRestored(false);
      setChatHistory([]);
      setCurrentNodeIdx(0);
      setNodeMsgCursor(0);
      setScore(0);
      setAttemptsOnCurrentQuiz(0);
      setShowChoices(false);
      setPinnedMessages([]);
      setInputAnswer("");
      setFlippedVocab({});
      setRevealedCalcSteps({});
      setRevealedCards({});
      setFilledBlanks({});
      setConfidenceVotes({});
      setLesson(normalized);
      setJsonText(JSON.stringify(normalized, null, 2));
      setJsonSuccess("تم تطبيق التعديلات على الدرس بنجاح.");
      setIsSidebarOpen(false);
    } catch (error) {
      setJsonError(
        error instanceof Error
          ? error.message
          : "فشل تطبيق JSON. تأكد من صحة الصيغة."
      );
    }
  };

  const renderMessageContent = (msgId: string, content?: ChatContent, isError?: boolean) => {
    if (!content) return null;

    if (isError && content.important) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-center text-sm font-semibold text-red-800">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold text-red-700">
            <AlertTriangle size={16} className="shrink-0 text-red-600" />
            <span>توضيح وتوجيه</span>
          </div>
          <p dir="auto" className="mt-1 text-center leading-6">
            <BidiText text={content.important} />
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3.5 text-center">
        {content.fr && (
          <div className="rounded-xl border border-blue-300/90 bg-white px-3.5 py-2.5 text-center shadow-2xs">
            <p
              dir="auto"
              className="whitespace-pre-line text-center text-[15px] font-extrabold leading-7 tracking-[-0.01em] text-blue-950 sm:text-base"
            >
              <BidiText text={content.fr} />
            </p>
          </div>
        )}

        {content.darija && (
          <p
            dir="auto"
            className="whitespace-pre-line text-center text-[14px] font-semibold leading-[1.85] text-slate-900 sm:text-[14.5px]"
          >
            <BidiText text={content.darija} />
          </p>
        )}

        {content.imageUrl && (() => {
          const aspect = content.imageAspect ?? "auto";
          const aspectContainerClass =
            aspect === "16:9"
              ? "aspect-video w-full"
              : aspect === "4:3"
              ? "aspect-[4/3] w-full"
              : aspect === "4:5"
              ? "aspect-[4/5] w-full max-w-sm mx-auto"
              : aspect === "3:4"
              ? "aspect-[3/4] w-full max-w-sm mx-auto"
              : aspect === "1:1"
              ? "aspect-square w-full max-w-sm mx-auto"
              : "w-full";

          return (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {!brokenImages[msgId] ? (
                <div className="group relative bg-slate-100/70">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        url: content.imageUrl!,
                        caption: content.imageCaption,
                      })
                    }
                    aria-label="تكبير الصورة"
                    className={`block cursor-zoom-in overflow-hidden ${aspectContainerClass}`}
                  >
                    <img
                      src={content.imageUrl}
                      alt={content.imageCaption || "رسم توضيحي للدرس"}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [msgId]: true }))
                      }
                      className={
                        aspect === "auto"
                          ? "h-auto max-h-[52vh] w-full object-contain sm:max-h-[460px]"
                          : "h-full w-full object-contain"
                      }
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        url: content.imageUrl!,
                        caption: content.imageCaption,
                      })
                    }
                    aria-label="عرض الصورة بالحجم الكامل"
                    className="absolute bottom-2.5 left-2.5 inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-xs transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Maximize2 size={12} />
                    <span>تكبير</span>
                  </button>
                </div>
              ) : (
                <div className="flex h-36 flex-col items-center justify-center bg-slate-100 p-4 text-center text-slate-500">
                  <BookOpen size={28} className="mb-2 text-emerald-700" />
                  <span className="text-xs font-bold">
                    {content.imageCaption || "تعذر تحميل الصورة التوضيحية"}
                  </span>
                </div>
              )}
              {content.imageCaption && (
                <p
                  dir="auto"
                  className="border-t border-slate-200 bg-white px-3.5 py-2.5 text-center text-xs font-semibold leading-5 text-slate-600"
                >
                  {content.imageCaption}
                </p>
              )}
            </div>
          );
        })()}

        {content.formula && (
          <div className="rounded-xl border border-blue-300 bg-blue-200/65 p-4 text-center">
            {content.formula.title && (
              <p dir="auto" className="text-center text-[13px] font-extrabold text-blue-950">
                {content.formula.title}
              </p>
            )}
            <p
              dir="ltr"
              className="mt-2 rounded-lg border border-blue-300/80 bg-white px-3 py-2.5 text-center font-mono-num text-base font-extrabold text-slate-950 sm:text-[17px]"
            >
              {content.formula.equation}
            </p>
            {content.formula.note_darija && (
              <p dir="auto" className="mt-2 text-center text-[13px] font-semibold leading-6 text-slate-950">
                <BidiText text={content.formula.note_darija} />
              </p>
            )}
          </div>
        )}

        {content.vocab && (
          <div className="space-y-2 text-center">
            <p className="text-center text-xs font-bold text-slate-500">
              مصطلحات أساسية (اضغط على البطاقة لكشف الشرح):
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {content.vocab.map((item, i) => {
                const key = `${msgId}-vocab-${i}`;
                const isFlipped = Boolean(flippedVocab[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setFlippedVocab((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className={`min-h-[56px] rounded-xl border p-3.5 text-center transition-colors ${
                      isFlipped
                        ? "border-emerald-400 bg-emerald-100/90"
                        : "border-blue-300/80 bg-white hover:border-emerald-400"
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center gap-1">
                      <span
                        dir="auto"
                        className="min-w-0 break-words text-center text-[14.5px] font-extrabold text-blue-950"
                      >
                        {item.fr}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800">
                        {isFlipped ? "إخفاء" : "الشرح"}
                      </span>
                    </div>
                    <p dir="auto" className="mt-1 text-center text-xs font-bold text-slate-950">
                      {item.ar}
                    </p>
                    {isFlipped && item.hint && (
                      <p
                        dir="auto"
                        className="mt-1.5 border-t border-emerald-300/80 pt-1.5 text-center text-xs font-semibold leading-5 text-slate-900"
                      >
                        {item.hint}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {content.comparison && (
          <div className="grid gap-3 text-center sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-300 bg-emerald-100/80 p-3.5">
              <p dir="auto" className="text-center text-[13px] font-extrabold text-emerald-950">
                {content.comparison.leftTitle}
              </p>
              <ul className="mt-2 space-y-1.5 text-center text-[13px] font-semibold leading-6 text-slate-950">
                {content.comparison.leftItems.map((item, i) => (
                  <li key={i} dir="auto" className="text-center">
                    <BidiText text={item} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-blue-300 bg-blue-50 p-3.5">
              <p dir="auto" className="text-center text-[13px] font-extrabold text-blue-950">
                {content.comparison.rightTitle}
              </p>
              <ul className="mt-2 space-y-1.5 text-center text-[13px] font-semibold leading-6 text-slate-950">
                {content.comparison.rightItems.map((item, i) => (
                  <li key={i} dir="auto" className="text-center">
                    <BidiText text={item} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {content.table && (() => {
          const isWideTable = content.table.headers.length >= 3;
          return (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {content.table.title && (
                <div
                  dir="auto"
                  className="border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center text-xs font-extrabold text-slate-800"
                >
                  {content.table.title}
                </div>
              )}

              {isWideTable && (
                <div className="divide-y divide-slate-200 sm:hidden">
                  {content.table.rows.map((row, rowIdx) => {
                    const isTotalRow = rowIdx === content.table!.rows.length - 1;
                    return (
                      <div
                        key={rowIdx}
                        className={`space-y-1.5 p-3 text-center text-xs ${
                          isTotalRow ? "bg-emerald-50/80 text-emerald-950" : "bg-white text-slate-700"
                        }`}
                      >
                        {content.table!.headers.map((header, colIdx) => {
                          const cellValue = row[colIdx] ?? "";
                          if (!String(cellValue).trim() && !header) return null;
                          return (
                            <div
                              key={colIdx}
                              className="flex flex-col items-center gap-0.5 border-b border-slate-100/80 pb-1 last:border-b-0 last:pb-0"
                            >
                              <span dir="auto" className="font-bold text-slate-500">
                                {header}
                              </span>
                              <span
                                dir="auto"
                                className={`min-w-0 break-words text-center tabular-nums ${
                                  isTotalRow ? "font-extrabold text-emerald-950" : "font-semibold text-slate-800"
                                }`}
                              >
                                <BidiText text={cellValue || "—"} />
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className={`${isWideTable ? "hidden sm:block" : ""} overflow-x-auto`}>
                <table className="w-full border-collapse text-center text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      {content.table.headers.map((header, i) => (
                        <th
                          key={i}
                          dir="auto"
                          className="border-b border-slate-200 px-3 py-2 text-center font-bold"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.table.rows.map((row, i) => {
                      const isTotalRow = i === content.table!.rows.length - 1;
                      return (
                        <tr
                          key={i}
                          className={
                            isTotalRow
                              ? "bg-emerald-50/70 font-extrabold text-emerald-950"
                              : "bg-white text-slate-700"
                          }
                        >
                          {row.map((cell, j) => (
                            <td
                              key={j}
                              className="border-t border-slate-100 px-3 py-2 tabular-nums"
                            >
                              <BidiText text={cell} />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {content.steps && (
          <div className="rounded-xl border border-blue-300/80 bg-white p-4 text-center">
            <p dir="auto" className="text-center text-[13px] font-extrabold text-blue-950">
              {content.steps.title}
            </p>
            <ol className="mt-2.5 space-y-2">
              {content.steps.items.map((step, i) => (
                <li
                  key={i}
                  className="flex flex-col items-center gap-1 rounded-lg border border-blue-200 bg-blue-100/55 px-3 py-2 text-center text-[13px] font-semibold leading-6 text-slate-950"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-700 font-mono-num text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span dir="auto" className="text-center">
                    <BidiText text={step} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {content.exerciseCard && <ExerciseCardBlock data={content.exerciseCard} />}

        {content.example && (() => {
          const rawSolution = content.example.solution?.trim() || "";
          const hasExplicitPrefix = /^(?:المطلوب|الحل|التصحيح|النتيجة)\s*[:：]/.test(
            rawSolution
          );
          const prefixLabel = content.example.solutionLabel?.trim()
            ? `${content.example.solutionLabel.trim()}: `
            : hasExplicitPrefix
            ? ""
            : "الحل: ";

          return (
            <div className="rounded-xl border border-emerald-300 bg-emerald-100/80 p-4 text-center">
              <p dir="auto" className="text-center text-[13px] font-extrabold text-emerald-950">
                {content.example.title}
              </p>
              <p
                dir="auto"
                className="mt-1.5 whitespace-pre-line text-center text-[13px] font-semibold leading-6 text-slate-950"
              >
                <BidiText text={content.example.scenario} />
              </p>
              {rawSolution && (
                <p
                  dir="auto"
                  className="mt-2.5 whitespace-pre-line rounded-lg border border-emerald-300 bg-white px-3 py-2 text-center text-[13px] font-bold leading-6 text-emerald-950"
                >
                  {prefixLabel}
                  <BidiText text={rawSolution} />
                </p>
              )}
            </div>
          );
        })()}

        {content.important && (
          <div className="rounded-xl border border-amber-300 bg-amber-100/85 p-3.5 text-center text-[13px] text-amber-950">
            <div className="inline-flex items-center justify-center gap-1.5 font-extrabold">
              <Lightbulb size={16} className="shrink-0 text-amber-700" />
              <span>معلومة مهمة</span>
            </div>
            <p dir="auto" className="mt-1 text-center font-semibold leading-6 text-slate-950">
              <BidiText text={content.important} />
            </p>
          </div>
        )}

        {content.trap && (
          <div className="rounded-xl border border-rose-300 bg-rose-100/85 p-3.5 text-center text-[13px] text-rose-950">
            <div className="inline-flex items-center justify-center gap-1.5 font-extrabold">
              <AlertTriangle size={16} className="shrink-0 text-rose-700" />
              <span>انتبه فـ الامتحان</span>
            </div>
            <p dir="auto" className="mt-1 text-center font-semibold leading-6 text-slate-950">
              <BidiText text={content.trap} />
            </p>
          </div>
        )}

        {content.calculationMatrix && (() => {
          const calcKey = `${msgId}-calc`;
          const totalSteps = content.calculationMatrix.steps.length;
          const visibleCount = revealedCalcSteps[calcKey] ?? 1;
          const allShown = visibleCount >= totalSteps;

          return (
            <div className="rounded-xl border border-blue-200/80 bg-white p-3.5 text-center sm:p-4">
              <div className="mb-2.5 flex flex-col items-center justify-center gap-2">
                <p dir="auto" className="min-w-0 text-center text-[13px] font-extrabold text-blue-950">
                  {content.calculationMatrix.title}
                </p>
                {!allShown && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedCalcSteps((prev) => ({
                        ...prev,
                        [calcKey]: Math.min((prev[calcKey] ?? 1) + 1, totalSteps),
                      }))
                    }
                    className="min-h-[36px] rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    اكشف الخطوة التالية
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {content.calculationMatrix.steps.slice(0, visibleCount).map((s, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-center text-xs"
                  >
                    <span dir="auto" className="text-slate-700">
                      {s.label}
                    </span>
                    <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
              {allShown && (
                <div
                  dir="ltr"
                  className="mt-2.5 rounded-lg bg-emerald-600 px-3 py-2 text-center font-mono-num text-xs font-bold text-white"
                >
                  {content.calculationMatrix.finalResult}
                </div>
              )}
            </div>
          );
        })()}

        {content.matching && (
          <InteractiveMatchingBlock
            data={content.matching}
            seedKey={msgId}
            onSound={playSound}
          />
        )}

        {content.classification && (
          <ClassificationBlock data={content.classification} onSound={playSound} />
        )}

        {content.trueFalse && (
          <TrueFalseBlock data={content.trueFalse} onSound={playSound} />
        )}

        {content.ordering && (
          <OrderingBlock data={content.ordering} seedKey={msgId} onSound={playSound} />
        )}

        {content.calculator && <CalculatorBlock data={content.calculator} />}

        {content.journalEntry && (
          <JournalEntryBlock data={content.journalEntry} onSound={playSound} />
        )}

        {content.findError && (
          <FindErrorBlock data={content.findError} onSound={playSound} />
        )}

        {content.roleplay && (
          <div className="rounded-xl border border-blue-200/80 bg-white p-4 text-center text-[13px]">
            <p className="font-extrabold text-blue-950">تمثيل دور مهني</p>
            <p dir="auto" className="mt-1 text-center font-semibold leading-6 text-slate-900">
              {content.roleplay.scenario}
            </p>
            <p dir="auto" className="mt-2 text-center font-bold text-emerald-800">
              المطلوب: {content.roleplay.task}
            </p>
          </div>
        )}

        {content.analogy && (
          <div className="rounded-xl border border-blue-200/80 bg-white p-4 text-center text-[13px]">
            <p className="font-extrabold text-blue-950">تشبيه من الواقع</p>
            <p dir="auto" className="mt-1 text-center font-semibold leading-6 text-slate-900">
              {content.analogy.realWorld}
            </p>
            <p dir="auto" className="mt-2 text-center font-bold text-blue-950">
              الرابط المحاسبي: {content.analogy.connection}
            </p>
          </div>
        )}

        {content.fillBlanks && (() => {
          const blankKey = `${msgId}-blank`;
          const selected = filledBlanks[blankKey];
          const isCorrect = selected === content.fillBlanks.correctAnswer;

          return (
            <div className="rounded-xl border border-blue-200/80 bg-white p-4 text-center">
              <p className="mb-2 text-center text-[13px] font-extrabold text-blue-950">
                أكمل الفراغ بالكلمة المناسبة:
              </p>
              <p dir="auto" className="rounded-lg bg-white p-3 text-center text-xs leading-7 text-slate-800">
                {content.fillBlanks.sentenceParts.map((part, idx) =>
                  part === "___" ? (
                    <span
                      key={idx}
                      className={`mx-1 inline-block rounded px-2 py-0.5 font-bold ${
                        selected
                          ? isCorrect
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                          : "border border-dashed border-slate-400 bg-slate-100 text-slate-500"
                      }`}
                    >
                      {selected || "......"}
                    </span>
                  ) : (
                    <span key={idx}>{part}</span>
                  )
                )}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {content.fillBlanks.options.map((opt) => {
                  const chosen = selected === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setFilledBlanks((prev) => ({ ...prev, [blankKey]: opt }));
                        playSound(
                          opt === content.fillBlanks!.correctAnswer ? "success" : "error"
                        );
                      }}
                      className={`min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                        chosen
                          ? opt === content.fillBlanks!.correctAnswer
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-red-600 bg-red-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selected && (
                <p
                  dir="auto"
                  className={`mt-2.5 text-center text-xs font-bold ${
                    isCorrect ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {isCorrect
                    ? content.fillBlanks.successMsg || "إجابة موفّقة!"
                    : "جرب اختيار عبارة أخرى لمطابقة المعنى."}
                </p>
              )}
            </div>
          );
        })()}

        {content.revealCard && (() => {
          const revealKey = `${msgId}-reveal`;
          const isRevealed = Boolean(revealedCards[revealKey]);
          return (
            <div className="rounded-xl border border-blue-200/80 bg-white p-3.5 text-center sm:p-4">
              <div className="flex flex-col items-center justify-center gap-2.5">
                <div className="min-w-0">
                  <p dir="auto" className="text-center text-[13px] font-extrabold leading-5 text-blue-950">
                    {content.revealCard.question}
                  </p>
                  {content.revealCard.hintMsg && !isRevealed && (
                    <p dir="auto" className="mt-1 text-center text-[11px] font-semibold text-slate-700">
                      تلميح: {content.revealCard.hintMsg}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedCards((prev) => ({ ...prev, [revealKey]: !prev[revealKey] }))
                  }
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 whitespace-nowrap"
                >
                  {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                  {isRevealed ? "إخفاء" : "كشف الجواب"}
                </button>
              </div>
              {isRevealed && (
                <p
                  dir="auto"
                  className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-center text-xs font-semibold leading-6 text-slate-900"
                >
                  {content.revealCard.hiddenAnswer}
                </p>
              )}
            </div>
          );
        })()}

        {content.chatMockup && (
          <div className="rounded-xl border border-blue-200/80 bg-white p-4 text-center">
            <p dir="auto" className="mb-3 text-center text-[13px] font-extrabold text-blue-950">
              {content.chatMockup.title}
            </p>
            <div className="space-y-2">
              {content.chatMockup.messages.map((m, i) => (
                <div
                  key={i}
                  className={`mx-auto max-w-[92%] rounded-xl px-3 py-2 text-center text-xs ${
                    m.sender === "owner"
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  <p dir="auto" className="text-center font-medium leading-5">
                    {m.text}
                  </p>
                  {m.time && (
                    <p
                      className={`mt-1 text-center text-[10px] tabular-nums ${
                        m.sender === "owner" ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      {m.time}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {content.confidenceCheck && (() => {
          const confKey = `${msgId}-conf`;
          const vote = confidenceVotes[confKey];
          const options = [
            { id: "high", label: "مفهوم مزيان" },
            { id: "medium", label: "نص نص، محتاج تطبيق" },
            { id: "low", label: "نعاود نراجعو" },
          ];
          return (
            <div className="rounded-xl border border-blue-200/80 bg-white p-4 text-center">
              <div className="inline-flex items-center justify-center gap-2 text-[13px] font-extrabold text-blue-950">
                <HelpCircle size={15} className="shrink-0 text-emerald-700" />
                <span dir="auto">{content.confidenceCheck.question}</span>
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setConfidenceVotes((prev) => ({ ...prev, [confKey]: opt.id }))
                    }
                    className={`min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                      vote === opt.id
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {vote && (
                <p className="mt-2.5 text-center text-xs font-semibold text-emerald-700">
                  {vote === "high"
                    ? "ممتاز! واصل بنفس الوتيرة."
                    : vote === "medium"
                    ? "أمر طبيعي جداً، التمرين القادم سيساعدك على تثبيت الفكرة."
                    : "يمكنك الرجوع إلى الشرح في الأعلى أو إعادة الدرس في أي وقت."}
                </p>
              )}
            </div>
          );
        })()}
      </div>
    );
  };

  const isAdmin = userProfile?.role === "admin";

  const renderSidePanelContent = () => (
    <div className="flex h-full flex-col">
      {/* Side Panel Header / Admin Tabs */}
      {isAdmin ? (
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveSideTab("worksheet")}
            className={`rounded-lg py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeSideTab === "worksheet"
                ? "bg-white text-blue-600 shadow-xs ring-1 ring-blue-200"
                : "text-slate-600 hover:text-blue-600"
            }`}
          >
            ملخصات الدرس
          </button>
          <button
            type="button"
            onClick={() => setActiveSideTab("json")}
            className={`rounded-lg py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeSideTab === "json"
                ? "bg-white text-blue-600 shadow-xs ring-1 ring-blue-200"
                : "text-slate-600 hover:text-blue-600"
            }`}
          >
            JSON
          </button>
        </div>
      ) : (
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-extrabold text-slate-900">ملخصات الدرس</h2>
        </div>
      )}

      {/* Tab Body */}
      <div className="mt-4 flex-1 overflow-y-auto">
        {(activeSideTab === "worksheet" || !isAdmin) && (
          <div className="space-y-4">
            {/* Lesson Stages Roadmap */}
            {stageMetaList.length > 0 && (
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-slate-900">
                    خريطة مراحل الدرس
                  </p>
                  <span className="font-mono-num text-[11px] font-bold text-slate-600 tabular-nums">
                    {isEnded ? 100 : progressPercent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isEnded ? "bg-emerald-600" : "bg-blue-600"
                    }`}
                    style={{ width: `${isEnded ? 100 : progressPercent}%` }}
                  />
                </div>
                <ol className="mt-3 space-y-1">
                  {stageMetaList.map((stage, idx) => {
                    const isCompleted =
                      idx < currentNodeIdx || (isEnded && idx === currentNodeIdx);
                    const isCurrent = idx === currentNodeIdx && !isEnded;
                    return (
                      <li
                        key={lesson.nodes[idx].id}
                        className={`flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                          isCurrent
                            ? "bg-white font-extrabold text-slate-950 ring-1 ring-blue-200/90"
                            : isCompleted
                            ? "text-slate-600"
                            : "text-slate-400"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono-num text-[10px] font-bold ${
                            isCompleted
                              ? "bg-emerald-600 text-white"
                              : isCurrent
                              ? "bg-blue-600 text-white"
                              : "border border-slate-300 bg-white text-slate-400"
                          }`}
                        >
                          {isCompleted ? <Check size={11} strokeWidth={3} /> : idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            dir="auto"
                            className={`truncate leading-5 ${
                              isCurrent
                                ? "font-extrabold text-slate-950"
                                : isCompleted
                                ? "font-semibold text-slate-700"
                                : "font-medium text-slate-500"
                            }`}
                          >
                            {stage.title}
                          </p>
                          <p
                            className={`text-[10px] font-bold ${
                              isCurrent
                                ? "text-blue-600"
                                : isCompleted
                                ? "text-emerald-700"
                                : "text-slate-400"
                            }`}
                          >
                            {stage.typeLabel}
                            {isCurrent
                              ? " · المرحلة الحالية"
                              : isCompleted
                              ? " · مكتملة"
                              : ""}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
            {ENABLE_LESSON_PDF_DOWNLOAD ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-extrabold text-slate-900">
                  ملخص ورقة المراجعة للدرس
                </p>
                <div className="mt-2 space-y-1 text-xs text-slate-600 tabular-nums">
                  <p>أفكار الدرس بالدارجة: {worksheetData.concepts.length}</p>
                  <p>القواعد والمعادلات: {worksheetData.formulas.length}</p>
                  <p>المصطلحات الأساسية: {worksheetData.vocabs.length}</p>
                  <p>الجداول والأمثلة: {worksheetData.tables.length + worksheetData.examples.length}</p>
                </div>
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={() => void handleDownloadWorksheet()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                >
                  {isDownloading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  {isDownloading ? "جاري تجهيز PDF..." : "تحميل ملخص الدرس PDF"}
                </button>
                {downloadError && (
                  <p className="mt-2 text-xs font-semibold text-red-600">
                    {downloadError}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/70 p-4 shadow-2xs">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <MessageCircle size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold leading-5 text-emerald-950">
                      ملخصات الدرس متوفرة في مجموعة المراجعة
                    </p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-600">
                      انضم لمجموعة الواتساب لتتوصل بملخصات الدروس والتمارين المصححة وتراجع مع زملائك.
                    </p>
                  </div>
                </div>
                <a
                  href={whatsappGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle size={15} />
                  <span>انضم لمجموعة الواتساب</span>
                </a>
                <div className="mt-3.5 grid grid-cols-2 gap-1.5 border-t border-emerald-200/70 pt-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <span>أفكار الدرس: {worksheetData.concepts.length}</span>
                  <span>القواعد: {worksheetData.formulas.length}</span>
                  <span>المصطلحات: {worksheetData.vocabs.length}</span>
                  <span>الجداول والأمثلة: {worksheetData.tables.length + worksheetData.examples.length}</span>
                </div>
              </div>
            )}

            {worksheetData.formulas.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500">أهم القواعد فـ الورقة:</p>
                {worksheetData.formulas.map((f, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                  >
                    <p className="font-bold text-slate-800">{f.title}</p>
                    <p
                      dir="ltr"
                      className="mt-1.5 rounded bg-slate-50 p-2 text-center font-mono-num font-bold text-blue-600"
                    >
                      {f.equation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isAdmin && activeSideTab === "json" && (
          <div className="flex h-full flex-col space-y-3">
            <p className="text-xs text-slate-600">
              تقدر تعدل محتوى الدرس بصيغة JSON وتطبقو مباشرة للمعاينة:
            </p>
            <textarea
              dir="ltr"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
              aria-label="محرر JSON للدرس"
              className="min-h-[260px] w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono-num text-xs leading-5 text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleJsonParse}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Code2 size={14} />
                التحقق
              </button>
              <button
                type="button"
                onClick={() => void handleJsonCopy()}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {copiedJson ? <Check size={14} /> : <Copy size={14} />}
                {copiedJson ? "تم النسخ" : "نسخ"}
              </button>
            </div>
            <button
              type="button"
              onClick={handleApplyJson}
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700"
            >
              تطبيق التعديلات على الدرس
            </button>
            {jsonError && (
              <p className="rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-700">
                {jsonError}
              </p>
            )}
            {jsonSuccess && (
              <p className="rounded-lg bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-700">
                {jsonSuccess}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="flex h-[100dvh] flex-col overflow-hidden bg-slate-50 text-slate-900">
      <Navbar />

      {!authChecked || !isLessonLoaded ? (
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
          <div className="h-14 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="flex-1 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="h-5 w-48 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-24 w-11/12 animate-pulse rounded-2xl bg-slate-100/80" />
            <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-blue-50/70" />
          </div>
          <div className="h-12 animate-pulse rounded-xl bg-blue-100/60" />
        </main>
      ) : accessDenied ? (
        <main className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-10 sm:px-6">
          <SubscribeInviteCard
            variant="gate"
            reason={accessReason}
            lessonTitle={deniedLessonTitle}
            moduleCode={moduleCode}
            settings={platformSettings}
            userEmail={authUser?.email ?? userProfile?.email}
            userName={userProfile?.full_name}
            isAuthenticated={Boolean(authUser)}
          />
        </main>
      ) : lessonNotFound ? (
        <main className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-10 sm:px-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <BookOpen size={30} className="mx-auto mb-3 text-blue-600" />
            <h1 className="text-lg font-black text-slate-900">
              هذا الدرس غير متاح حالياً
            </h1>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              قد يكون الدرس قيد التحضير أو تم نقله. يمكنك العودة إلى لائحة الدروس أو اختيار موديل آخر.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {moduleCode && (
                <Link
                  to={`/module/${moduleCode}`}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  دروس {moduleCode}
                </Link>
              )}
              <Link
                to="/modules"
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
              >
                تصفح كل الموديلات
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <>
      {/* Lesson Status Strip */}
      <div className="shrink-0 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              to={moduleCode ? `/module/${moduleCode}` : "/module/M104"}
              title="رجوع لدروس الموديل"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap"
            >
              <ArrowRight size={13} />
              <span className="font-mono-num">{lesson.module}</span>
            </Link>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <h1
              dir="ltr"
              className="min-w-0 truncate text-right text-xs font-extrabold text-slate-900 sm:text-base"
            >
              {lesson.title}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 tabular-nums sm:gap-2 sm:text-xs">
              <span className="font-extrabold text-blue-600 whitespace-nowrap">
                <span className="hidden sm:inline">المرحلة </span>
                {Math.min(currentNodeIdx + 1, Math.max(lesson.nodes.length, 1))}/
                {Math.max(lesson.nodes.length, 1)}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-emerald-700 whitespace-nowrap">{score} ن</span>
            </div>
            <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-slate-200 sm:block">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 lg:hidden whitespace-nowrap"
            >
              <MessageCircle size={13} />
              <span>الملخصات</span>
            </button>
            <button
              type="button"
              onClick={handleRestartLesson}
              title="إعادة الدرس من البداية"
              aria-label="إعادة الدرس من البداية"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50/80 px-2 py-1.5 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 sm:px-2.5 whitespace-nowrap"
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">إعادة</span>
            </button>
          </div>
        </div>

        {/* Mobile slim progress indicator */}
        <div className="h-1 w-full bg-slate-100 sm:hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {authUser && dbTableMissing && (
          <div className="border-t border-amber-200 bg-amber-50">
            <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 text-xs font-bold text-amber-900 sm:px-6">
              <AlertTriangle size={14} className="shrink-0" />
              <span>جدول student_progress مازال ما تنشأش فـ Supabase لحفظ التقدم.</span>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Zone Workspace */}
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-6 px-0 sm:px-6 sm:py-4">
        {/* Main Interactive Chat Stage */}
        <section
          aria-label="مساحة الدرس التفاعلي"
          className="flex min-h-0 flex-1 flex-col overflow-hidden border-slate-200 bg-white sm:rounded-2xl sm:border"
        >
          {/* Chat Timeline */}
          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/80 p-3 sm:space-y-5 sm:p-6">
            {chatHistory.map((msg) => {
              if (msg.sender === "student") {
                return (
                  <div key={msg.id} className="animate-slide-up flex justify-end">
                    <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-emerald-700 px-3.5 py-2.5 text-center text-white shadow-xs sm:max-w-lg sm:px-4">
                      <p dir="auto" className="break-words text-center text-sm font-semibold leading-6">
                        <BidiText text={msg.studentText} />
                      </p>
                    </div>
                  </div>
                );
              }

              const resolvedStageIndex =
                msg.stageIndex !== undefined
                  ? msg.stageIndex
                  : lesson.nodes.findIndex((n) => msg.id.endsWith(`-${n.id}-0`));
              const stageMeta =
                resolvedStageIndex >= 0 ? stageMetaList[resolvedStageIndex] : null;
              const stageBadgeClass =
                stageMeta?.typeLabel === "الخلاصة"
                  ? "bg-emerald-700 text-white ring-emerald-200"
                  : stageMeta?.typeLabel === "سؤال"
                  ? "bg-amber-600 text-white ring-amber-200"
                  : stageMeta?.typeLabel === "تمرين حسابي"
                  ? "bg-violet-700 text-white ring-violet-200"
                  : stageMeta?.typeLabel === "تطبيق"
                  ? "bg-teal-700 text-white ring-teal-200"
                  : "bg-blue-700 text-white ring-blue-200";
              const stageLabelClass =
                stageMeta?.typeLabel === "الخلاصة"
                  ? "text-emerald-900"
                  : stageMeta?.typeLabel === "سؤال"
                  ? "text-amber-900"
                  : stageMeta?.typeLabel === "تمرين حسابي"
                  ? "text-violet-900"
                  : stageMeta?.typeLabel === "تطبيق"
                  ? "text-teal-900"
                  : "text-blue-900";

              return (
                <div key={msg.id} className="space-y-3">
                  {stageMeta && (
                    <div
                      role="separator"
                      className="flex items-center gap-2.5 pt-2.5 first:pt-0"
                    >
                      <span className="h-px flex-1 bg-slate-300/80" />
                      <div className="flex max-w-[82%] items-center gap-2 rounded-full border border-slate-300/80 bg-white px-2.5 py-1 shadow-xs">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-black ring-4 ${stageBadgeClass}`}
                        >
                          {resolvedStageIndex + 1}
                        </span>
                        <span className={`truncate text-[11px] font-extrabold ${stageLabelClass}`}>
                          {stageMeta.typeLabel}
                        </span>
                      </div>
                      <span className="h-px flex-1 bg-slate-300/80" />
                    </div>
                  )}
                  <div className="animate-slide-up flex justify-start">
                    <div
                      className={`w-full max-w-2xl rounded-2xl rounded-tr-sm border p-3.5 shadow-xs sm:p-5 ${
                        msg.isError
                          ? "border-rose-300 bg-rose-100/90"
                          : "border-blue-300 bg-blue-100/85"
                      }`}
                    >
                      <MessageErrorBoundary resetKey={msg.id}>
                        {renderMessageContent(msg.id, msg.content, msg.isError)}
                      </MessageErrorBoundary>
                    </div>
                  </div>
                </div>
              );
            })}

            {aiStatus !== "online" && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-600">
                  <Sparkles size={14} className="text-blue-600" />
                  <span>
                    {aiStatus === "thinking"
                      ? "جاري تجهيز الفكرة..."
                      : "الأستاذ يكتب الشرح..."}
                  </span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} className="h-2" />
          </div>

          {/* Sticky Bottom Action Area */}
          <div className="shrink-0 border-t border-slate-200 bg-slate-50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4">
            {!isEnded && activeExerciseCard && (
              <div className="mb-2.5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowExerciseRefModal(true)}
                  className="inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:border-blue-200 hover:bg-blue-50/70 hover:text-blue-800"
                >
                  <ClipboardList size={13} className="shrink-0 text-blue-600/80" aria-hidden="true" />
                  <span className="truncate">
                    شوف المعطيات
                    {activeExerciseCard.title ? ` · ${activeExerciseCard.title}` : ""}
                  </span>
                </button>
              </div>
            )}
            {isEnded ? (
              <div className="space-y-2.5">
                <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={24} className="shrink-0 text-emerald-700" />
                    <div>
                      <p className="text-sm font-extrabold text-emerald-950">
                        ممتاز! أنهيت هذا الدرس بنجاح
                      </p>
                      <p className="text-xs text-emerald-800 tabular-nums">
                        النقاط: {score}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ENABLE_LESSON_PDF_DOWNLOAD && (
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => void handleDownloadWorksheet()}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 sm:flex-initial whitespace-nowrap"
                      >
                        {isDownloading ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Download size={14} />
                        )}
                        {isDownloading ? "جاري التحميل..." : "ورقة PDF"}
                      </button>
                    )}
                    <Link
                      to={moduleCode ? `/module/${moduleCode}` : "/module/M104"}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 sm:flex-initial whitespace-nowrap"
                    >
                      <ArrowRight size={14} />
                      الدروس
                    </Link>
                    <button
                      type="button"
                      onClick={handleRestartLesson}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:flex-initial whitespace-nowrap"
                    >
                      <RotateCcw size={14} />
                      إعادة
                    </button>
                  </div>
                </div>

                {!ENABLE_LESSON_PDF_DOWNLOAD ? (
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/75 px-3.5 py-3 text-xs sm:flex-row sm:items-center sm:px-4">
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-emerald-950">
                        ملخصات هذا الدرس متوفرة في مجموعة المراجعة
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-800">
                        انضم إلى مجموعة الواتساب للحصول على الملخصات والتمارين المصححة.
                      </p>
                    </div>
                    <a
                      href={whatsappGroupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white transition-colors hover:bg-emerald-700 sm:w-auto whitespace-nowrap"
                    >
                      <MessageCircle size={14} />
                      <span>انضم لمجموعة الواتساب</span>
                    </a>
                  </div>
                ) : (
                  !authUser && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs">
                      <span className="font-bold text-slate-800">
                        تحتاج مساعدة في المراجعة؟ تواصل معنا
                      </span>
                      <a
                        href={buildWhatsAppSubscribeUrl(platformSettings, {
                          moduleCode,
                          lessonTitle: lesson.title,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
                      >
                        <MessageCircle size={13} />
                        تواصل عبر واتساب
                      </a>
                    </div>
                  )
                )}
              </div>
            ) : showChoices && hasMoreNodeMessages ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-800">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
                  </span>
                  <span>
                    أكمل قراءة باقي الشرح (
                    {currentNode ? currentNode.messages.length - nodeMsgCursor : 0} أجزاء متبقية):
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleContinueNodeMessages()}
                  className="animate-cta-pulse flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-blue-600 bg-blue-600 px-4 py-3 text-right text-sm font-bold text-white transition-colors hover:bg-blue-700 active:scale-[0.99]"
                >
                  <span>واخا، كمل أستاذ</span>
                  <span className="animate-cta-nudge inline-flex shrink-0">
                    <Send size={15} className="rotate-180 opacity-95" />
                  </span>
                </button>
              </div>
            ) : showChoices ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-800">
                  {!isInputQuiz && (
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
                    </span>
                  )}
                  <span>
                    {isInputQuiz
                      ? "اكتب إجابتك في الأسفل:"
                      : currentNode?.type === "quiz"
                      ? "اختر الإجابة المناسبة:"
                      : "اختر للمتابعة:"}
                  </span>
                </div>

                {currentNode?.choices.length > 0 && (
                  <div
                    className={`grid gap-2 ${
                      currentNode.choices.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"
                    }`}
                  >
                    {currentNode.choices.map((choice, idx) => {
                      const isHighlighted = highlightedCorrectChoice === choice.text;
                      const isPrimaryContinue =
                        currentNode.type === "concept" && currentNode.choices.length === 1;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleStudentReply(choice)}
                          className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-right text-sm font-bold transition-colors active:scale-[0.99] sm:px-4 sm:py-3 ${
                            isHighlighted
                              ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                              : isPrimaryContinue
                              ? "animate-cta-pulse border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                              : "border-blue-300 bg-white text-blue-950 shadow-2xs hover:border-blue-500 hover:bg-blue-50"
                          }`}
                        >
                          <span className="min-w-0 break-words">
                            <BidiText text={choice.text} />
                          </span>
                          <span className="animate-cta-nudge inline-flex shrink-0">
                            <Send size={15} className="rotate-180 opacity-90" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {isInputQuiz && (
                  <form
                    onSubmit={(e) => void handleInputQuizSubmit(e)}
                    className="flex items-stretch gap-2"
                  >
                    <input
                      type="text"
                      value={inputAnswer}
                      onChange={(e) => setInputAnswer(e.target.value)}
                      onFocus={() =>
                        window.setTimeout(() => {
                          chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
                        }, 250)
                      }
                      placeholder="اكتب الجواب هنا..."
                      className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none sm:px-4 sm:text-sm"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 sm:px-5 whitespace-nowrap"
                    >
                      إرسال
                      <Send size={15} className="rotate-180" />
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <p className="py-1 text-center text-xs font-semibold text-slate-400">
                تابع الشرح أعلاه لظهور خيارات التفاعل...
              </p>
            )}
          </div>
        </section>

        {/* Desktop Persistent Tools Panel */}
        <aside
          aria-label="أدوات الدرس والملاحظات"
          className="hidden w-[340px] shrink-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 lg:flex"
        >
          {renderSidePanelContent()}
        </aside>
      </div>

      {/* Mobile / Tablet Slide-Over Tools Drawer */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden"
        />
      )}
      <aside
        dir="rtl"
        aria-label="أدوات الدرس"
        className={`fixed left-0 top-0 z-[60] flex h-full w-[340px] max-w-[90vw] flex-col border-r border-slate-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl transition-transform duration-200 lg:hidden ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-extrabold text-slate-900">ملخصات الدرس</h2>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900"
            aria-label="إغلاق أدوات الدرس"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1">{renderSidePanelContent()}</div>
      </aside>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="عرض الصورة بالحجم الكامل"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-xs sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 text-white">
              <p className="min-w-0 truncate text-xs font-bold text-slate-200 sm:text-sm">
                {lightboxImage.caption || "معاينة الصورة التوضيحية"}
              </p>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="إغلاق المعاينة"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 hover:text-white sm:h-8 sm:w-8"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-950 p-3 sm:p-5">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.caption || "صورة الدرس بالحجم الكامل"}
                referrerPolicy="no-referrer"
                className="max-h-[78dvh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
      {/* Exercise Reference Modal ("شوف المعطيات") */}
      {showExerciseRefModal && activeExerciseCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="معطيات التمرين"
          onClick={() => setShowExerciseRefModal(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
              <div className="flex min-w-0 items-center gap-2 text-slate-900">
                <ClipboardList size={16} className="shrink-0 text-blue-600/80" aria-hidden="true" />
                <p className="truncate text-sm font-extrabold">رجع للمعطيات</p>
              </div>
              <button
                type="button"
                onClick={() => setShowExerciseRefModal(false)}
                aria-label="إغلاق المعطيات"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
              <ExerciseCardBlock data={activeExerciseCard} />
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
