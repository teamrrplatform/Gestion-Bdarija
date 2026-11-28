import { useState, useRef, useEffect, type FormEvent } from "react";
import {
  ArrowRight,
  Download,
  Code2,
  Mic,
  Paperclip,
  Smile,
  GraduationCap,
  Volume2,
  Star,
  X,
  CheckCircle2,
  BookMarked,
  Calculator,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { supabase } from "../lib/supabase";
import { useParams } from "react-router-dom";

// ================= RICH DYNAMIC JSON SCHEMA =================
interface ChatChoice {
  text: string;
  isCorrect?: boolean;
  nextNodeId?: string;
}

interface VocabItem {
  fr: string;
  ar: string;
  hint?: string;
}

interface ChatContent {
  fr?: string;
  darija?: string;
  formula?: { title: string; equation: string; note_darija?: string };
  vocab?: VocabItem[];
  comparison?: { leftTitle: string; leftItems: string[]; rightTitle: string; rightItems: string[] };
  table?: { title?: string; headers: string[]; rows: string[][] };
  steps?: { title: string; items: string[] };
  example?: { title: string; scenario: string; solution?: string };
  important?: string;
  calculationMatrix?: { title: string; steps: { label: string; value: string }[]; finalResult: string };
  matching?: { title: string; pairs: { left: string; right: string }[] };
  roleplay?: { scenario: string; task: string };
  trap?: string;
  analogy?: { realWorld: string; connection: string };
  reactionGif?: string;
  fillBlanks?: { sentenceParts: string[]; options: string[]; correctAnswer: string; successMsg?: string };
  revealCard?: { question: string; hiddenAnswer: string; hintMsg?: string };
  chatMockup?: { title: string; messages: { sender: "client" | "owner"; text: string; time?: string }[] };
  confidenceCheck?: { question: string };
  imageUrl?: string | null;
  audioUrl?: string | null;
  [key: string]: unknown;
}

interface ChatNode {
  id: string;
  type: "concept" | "quiz" | "input_quiz" | "end";
  messages: ChatContent[];
  choices: ChatChoice[];
  wrong_feedback?: string;
  expected_answer?: string | number;
}

interface LessonData {
  module: string;
  title: string;
  subtitle_darija?: string;
  nodes: ChatNode[];
}

// ================= COMPREHENSIVE DEFAULT JSON (M104 - COMPTABILITÉ) =================
const DEFAULT_CHAT: LessonData = {
  module: "M104",
  title: "Le Bilan Comptable & Le Patrimoine",
  subtitle_darija: "الحصيلة المحاسبية وممتلكات المقاولة من الصفر",
  nodes: [
    {
      id: "node-1",
      type: "concept",
      messages: [
        {
          fr: "Bonjour ! Aujourd'hui on attaque la base de la Comptabilité Générale : Le Bilan.",
          darija: "السلام! اليوم غنبداو أهم درس فـ المحاسبة العامة (M104) لي كيتحط فكاع الامتحانات: Le Bilan (الحصيلة)."
        },
        {
          vocab: [
            { fr: "Le Patrimoine", ar: "الذمة المالية (الممتلكات + الديون)", hint: "كاع داكشي لي عند الشركة وداكشي لي كيتسالوها الناس" },
            { fr: "Le Bilan", ar: "الحصيلة المحاسبية", hint: "جدول كيلخص وضعية الشركة فواحد النهار محدد" },
            { fr: "Exercice Comptable", ar: "الدورة المحاسبية", hint: "غالباً كتكون عام كامل (من 1 يناير لـ 31 دجنبر)" }
          ]
        },
        {
          important: "عقل مزيان: Le Bilan بحال تصويرة فوتوغرافية (Photographie) للوضعية المالية ديال الشركة فواحد اللحظة معينة."
        }
      ],
      choices: [
        { text: "واضحة الفكرة! مناش كيتكون هاد Le Bilan؟" }
      ]
    },
    {
      id: "node-2",
      type: "concept",
      messages: [
        {
          fr: "Structure du Bilan : Actif vs Passif",
          darija: "الجدول ديال Le Bilan مقسوم ديما لجوج جوايه متقابلين: اليسار كيتسمى Actif واليمين كيتسمى Passif."
        },
        {
          comparison: {
            leftTitle: "L'ACTIF (الأصول / Emplois)",
            leftItems: [
              "فين مشاو الفلوس؟ (الاستعمالات)",
              "المحل، الماكينات، الطوموبيلات",
              "السلعة فـ السطوك (Marchandises)",
              "الفلوس فـ البانكة ولا الصندوق (La Caisse)"
            ],
            rightTitle: "LE PASSIF (الخصوم / Ressources)",
            rightItems: [
              "منين جاو الفلوس؟ (المصادر)",
              "راس المال لي حط مول الشركة (Capital)",
              "الكريديات ديال البانكة (Emprunts)",
              "الديون ديال الفورنيسور (Dettes fournisseurs)"
            ]
          }
        },
        {
          formula: {
            title: "القاعدة الذهبية فـ المحاسبة (Équilibre du Bilan)",
            equation: "TOTAL ACTIF = TOTAL PASSIF",
            note_darija: "ضروري ومؤكد المجموع ديال اليسار (Actif) يخرج كيساوي بالضبط المجموع ديال اليمين (Passif) درهم بدرهم!"
          }
        }
      ],
      choices: [
        { text: "عطيني مثال تطبيقي بالأرقام باش نفهم كثر" }
      ]
    },
    {
      id: "node-3",
      type: "concept",
      messages: [
        {
          example: {
            title: "Cas Pratique : Création de la société 'ATLAS TECH'",
            scenario: "أمين بغا يحل شركة. جاب 100.000 درهم من جيبو (Capital)، وزاد سلف 50.000 درهم من البانكة (Emprunt). بهاد الفلوس شرا محل بـ 90.000 درهم، وشرا سلعة بـ 40.000 درهم، وحط 20.000 درهم لي بقات فـ البانكة.",
            solution: "المصادر (Passif) = 100.000 + 50.000 = 150.000 درهم | الاستعمالات (Actif) = 90.000 + 40.000 + 20.000 = 150.000 درهم. التوازن محقق!"
          }
        },
        {
          table: {
            title: "Bilan d'ouverture de 'ATLAS TECH' (en DH)",
            headers: ["Actif (Emplois)", "Montant", "Passif (Ressources)", "Montant"],
            rows: [
              ["Local (Bâtiments)", "90 000", "Capital personnel", "100 000"],
              ["Marchandises", "40 000", "Emprunt bancaire", "50 000"],
              ["Banque (Avoir)", "20 000", "-", "-"],
              ["TOTAL ACTIF", "150 000 DH", "TOTAL PASSIF", "150 000 DH"]
            ]
          }
        },
        {
          fr: "Maintenant, regardons comment on calcule la vraie valeur utile d'un achat.",
          darija: "هنا غادي نشوفو كيفاش نحسبو القيمة الصافية ديال المشتريات قبل ما نقرر على القرار المالي.",
          calculationMatrix: {
            title: "Calcul du Net Commercial",
            steps: [
              { label: "Prix d'achat HT", value: "120 000 DH" },
              { label: "Remise", value: "- 12 000 DH" },
              { label: "Net Commercial", value: "108 000 DH" }
            ],
            finalResult: "Net Commercial = 108 000 DH"
          }
        },
        {
          matching: {
            title: "Relie les concepts",
            pairs: [
              { left: "Actif", right: "أصول الشركة" },
              { left: "Passif", right: "مصادر التمويل" },
              { left: "Bilan", right: "صورة الموارد والديون" }
            ]
          }
        }
      ],
      choices: [
        { text: "واعر هاد المثال! سولني باش نتاكد واش شديت هادشي" }
      ]
    },
    {
      id: "node-4",
      type: "quiz",
      messages: [
        {
          fr: "Question Rapide #1 🎯",
          darija: "فـ نظرك، الكريدي لي كيتسالنا الفورنيسور ديال السلعة (Dettes Fournisseurs)، فين غنحطوه؟"
        }
      ],
      choices: [
        { text: "فـ L'Actif حيت شرينا بيه السلعة", isCorrect: false },
        { text: "فـ Le Passif حيت هو مصدر تمويل (Ressource)", isCorrect: true }
      ],
      wrong_feedback: "رد بالك! الفورنيسور عطانا السلعة بالكريدي، يعني مولنا بطريق غير مباشرة؛ إذن هو مصدر (Ressource) كيتحط فـ Le Passif."
    },
    {
      id: "node-5",
      type: "concept",
      messages: [
        {
          fr: "Les Masses du Plan Comptable Marocain (PCM)",
          darija: "باش ترتب Le Bilan نهار الامتحان بلا ما تتلف، هاهما الخطوات والترتيب الرسمي فـ المغرب:"
        },
        {
          steps: {
            title: "ترتيب الكلاصات فـ Le Bilan",
            items: [
              "Classe 1 (Financement Permanent): راس المال والديون الطويلة (فوق عام) -> Passif",
              "Classe 2 (Actif Immobilisé): الحوايج لي كيبقاو فالشركة مدة طويلة بحال الماكينات والمحل -> Actif",
              "Classe 3 (Actif Circulant HT): السطوك والكليان لي كنسالوهم -> Actif",
              "Classe 4 (Passif Circulant HT): الديون القصيرة بحال الفورنيسور والدولة -> Passif",
              "Classe 5 (Trésorerie): الفلوس السائلة فـ البانكة ولا La Caisse (فـ Actif) أو تسهيلات البانكة (فـ Passif)"
            ]
          }
        },
        {
          formula: {
            title: "كيفاش نحسبو الربح ولا الخسارة من Le Bilan؟",
            equation: "Résultat = Total Actif - Total Passif (hors résultat)",
            note_darija: "إيلا كان Actif كبر من Passif راه الشركة رابحة (Bénéfice +)، وإيلا العكس راها خاسرة (Perte -)."
          }
        },
        {
          imageUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80",
          audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
          trap: "Trap important: ne pas confondre le Passif avec l'Actif. Le Passif = ressources, pas des biens matériels.",
          matching: {
            title: "Raccordement rapide",
            pairs: [
              { left: "Capital", right: "راس المال" },
              { left: "Emprunt", right: "قرض بنكي" },
              { left: "Dettes fournisseurs", right: "ديون الفوريين" }
            ]
          }
        }
      ],
      choices: [
        { text: "مفهوم! عطيني سؤال تطبيقي بالحساب" }
      ]
    },
    {
      id: "node-6",
      type: "quiz",
      messages: [
        {
          fr: "Question de Calcul #2 🧮",
          darija: "شركة عندها Total Actif = 300.000 DH، وعندها Capital = 200.000 DH و Dettes = 70.000 DH. شحال هو Résultat ديالها؟"
        }
      ],
      choices: [
        { text: "ربح (Bénéfice) ديال +30.000 درهم", isCorrect: true },
        { text: "خسارة (Perte) ديال -30.000 درهم", isCorrect: false },
        { text: "ربح ديال +100.000 درهم", isCorrect: false }
      ],
      wrong_feedback: "حسب معايا: مجموع Passif بلا نتيجة هو 200.000 + 70.000 = 270.000 درهم. وبما أن Actif فيه 300.000 درهم، إذن بقات +30.000 درهم ديال الربح!"
    },
    {
      id: "node-7",
      type: "concept",
      messages: [
        {
          darija: "واش كاين غير واحد سؤال صغير باش نتاكد من فهمك؟ غادي نطبق عليه quiz مختصر وواحد chabot صغير وواحد check of confidence."
        },
        {
          fillBlanks: {
            sentenceParts: ["الهدف ديال الشركة هو ", "___", " في النهاية."],
            options: ["كسب فلوس", "الاستقرار", "الراحة"],
            correctAnswer: "كسب فلوس",
            successMsg: "أحسنت! الهدف الحقيقي هو كسب فلوس وخلق توازن مالي مضبوط."
          }
        },
        {
          revealCard: {
            question: "شو هو تعريف Le Bilan بطريقة بسيطة؟",
            hiddenAnswer: "هو صورة فورية للـ Actif و Passif ديال الشركة فـ لحظة معينة.",
            hintMsg: "مهم: هو صورة فورية، ماشي حركة يومية."
          }
        },
        {
          chatMockup: {
            title: "محادثة قصيرة بين صاحب الشركة وعميل",
            messages: [
              { sender: "client", text: "واش الشركة عندها وضعية مالية قوية؟", time: "09:10" },
              { sender: "owner", text: "أكيد، Bilan كيعطي لينا الصورة النهائية.", time: "09:11" },
              { sender: "client", text: "يعني كيتعرف من Actif و Passif؟", time: "09:12" },
              { sender: "owner", text: "بالضبط، هادشي هو الأساس.", time: "09:13" }
            ]
          }
        },
        {
          confidenceCheck: {
            question: "واش هادشي واضح؟"
          }
        }
      ],
      choices: [{ text: "مفهوم، نكمل" }]
    },
    {
      id: "node-8",
      type: "end",
      messages: [
        {
          fr: "Félicitations ! Tu maîtrises maintenant le Bilan Comptable. 🏆",
          darija: "تبارك الله عليك! راك ضبطتي Le Bilan بالقواعد والجداول ديالو. وجدت ليك ورقة المراجعة (Worksheet PDF) فيها كاع هاد الجداول والقواعد مرتبين للامتحان."
        }
      ],
      choices: []
    }
  ]
};

// ================= CHAT MESSAGE STATE TYPE =================
interface RenderedMessage {
  id: string;
  sender: "teacher" | "student";
  content?: ChatContent;
  studentText?: string;
  time: string;
  status?: "sent" | "delivered" | "read";
  isError?: boolean;
}

const getCurrentTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Safe Sound Micro-interactions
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
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } else if (type === "success") {
      osc.frequency.setValueAtTime(700, ctx.currentTime);
      osc.frequency.setValueAtTime(1050, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } else if (type === "error") {
      osc.frequency.setValueAtTime(260, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch {
    // Ignore audio context restrictions
  }
};

const normalizeLessonData = (raw: unknown): LessonData => {
  if (!raw || typeof raw !== "object") throw new Error("الـ JSON خاص يكون object.");
  const source = raw as Record<string, unknown>;
  if (!Array.isArray(source.nodes) || source.nodes.length === 0) throw new Error("خاص تكون مصفوفة 'nodes' عامرة.");

  const nodes: ChatNode[] = source.nodes.map((rawNode, nodeIndex) => {
    if (!rawNode || typeof rawNode !== "object") throw new Error(`Node ${nodeIndex + 1} غير صالح.`);
    const node = rawNode as Record<string, unknown>;

    const rawMessages = Array.isArray(node.messages) ? node.messages : [];
    const messages: ChatContent[] = rawMessages
      .filter((message) => message && typeof message === "object")
      .map((message) => {
        const content = message as ChatContent;
        if (Array.isArray(content.table?.headers) && Array.isArray(content.table?.rows)) {
          content.table.headers = content.table.headers.map(String);
          content.table.rows = content.table.rows.map((row) => row.map(String));
        }
        return content;
      });

    const rawChoices = Array.isArray(node.choices) ? node.choices : [];
    const choices: ChatChoice[] = rawChoices
      .filter((choice) => choice && typeof choice === "object")
      .map((choice) => {
        const item = choice as Record<string, unknown>;
        return {
          text: typeof item.text === "string" ? item.text : String(item.text ?? "متابعة"),
          ...(typeof item.isCorrect === "boolean" ? { isCorrect: item.isCorrect } : {}),
          ...(typeof item.nextNodeId === "string" ? { nextNodeId: item.nextNodeId } : {}),
        };
      });

    const declaredType = typeof node.type === "string" ? node.type : "concept";
    const type: ChatNode["type"] =
      declaredType === "quiz" || declaredType === "input_quiz" || declaredType === "end"
        ? declaredType
        : "concept";

    return {
      id: typeof node.id === "string" ? node.id : `node-${nodeIndex + 1}`,
      type,
      messages,
      choices,
      ...(typeof node.wrong_feedback === "string" ? { wrong_feedback: node.wrong_feedback } : {}),
      ...(typeof node.expected_answer === "string" || typeof node.expected_answer === "number"
        ? { expected_answer: node.expected_answer }
        : {}),
    };
  });

  return {
    module: typeof source.module === "string" ? source.module : "LESSON",
    title: typeof source.title === "string" ? source.title : "درس تفاعلي",
    ...(typeof source.subtitle_darija === "string" ? { subtitle_darija: source.subtitle_darija } : {}),
    nodes,
  };
};

export default function LessonPrototype() {
  const { moduleCode, lessonId } = useParams();
  const [lesson, setLesson] = useState<LessonData>(DEFAULT_CHAT);
  const [isLessonLoaded, setIsLessonLoaded] = useState(false);
  const progressStorageKey = `rr-lesson-progress-v1:${lessonId || moduleCode || "prototype"}`;

  const [currentNodeIdx, setCurrentNodeIdx] = useState(0);
  const [chatHistory, setChatHistory] = useState<RenderedMessage[]>([]);

  // AI Status & Gamification
  const [aiStatus, setAiStatus] = useState<"online" | "thinking" | "typing">("online");
  const [showChoices, setShowChoices] = useState(false);
  const [score, setScore] = useState(0);
  const [attemptsOnCurrentQuiz, setAttemptsOnCurrentQuiz] = useState(0);
  const [pinnedMessages, setPinnedMessages] = useState<string[]>([]);
  const [inputAnswer, setInputAnswer] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [progressRestored, setProgressRestored] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [flippedVocab, setFlippedVocab] = useState<Record<string, boolean>>({});
  const [revealedCalculationSteps, setRevealedCalculationSteps] = useState<Record<string, number>>({});
  const [highlightedCorrectChoice, setHighlightedCorrectChoice] = useState<string | null>(null);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [filledBlanks, setFilledBlanks] = useState<Record<string, string>>({});
  const [confidenceVotes, setConfidenceVotes] = useState<Record<string, string>>({});

  // PDF & JSON Modal States
  const [isDownloading, setIsDownloading] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(DEFAULT_CHAT, null, 2));
  const [jsonError, setJsonError] = useState("");
  const [jsonSuccess, setJsonSuccess] = useState(false);

  // Refs to prevent StrictMode duplicate messages & handle scrolling
  const sessionIdRef = useRef(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const worksheetRef = useRef<HTMLDivElement>(null);

  const currentNode = lesson.nodes[currentNodeIdx];
  const isEnded = currentNode?.type === "end";
  const isInputQuiz = currentNode?.type === "input_quiz";
  const progressPercent = Math.round(((currentNodeIdx + 1) / Math.max(lesson.nodes.length, 1)) * 100);
  const pinnedTeacherMessages = chatHistory.filter(
    (msg) => msg.sender === "teacher" && pinnedMessages.includes(msg.id)
  );

  // Smooth scroll on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chatHistory.length, aiStatus, showChoices]);

  const handleSpeakFrenchText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const cleanText = text?.trim();
    if (!cleanText) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((voice) => voice.lang.toLowerCase().startsWith("fr")) ??
      voices.find((voice) => voice.lang.toLowerCase().includes("fr"));

    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang = "fr-FR";
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const togglePinMessage = (messageId: string) => {
    setPinnedMessages((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId]
    );
  };

  const toggleVocabFlip = (key: string) => {
    setFlippedVocab((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const revealNextCalculationStep = (key: string, totalSteps: number) => {
    setRevealedCalculationSteps((prev) => ({
      ...prev,
      [key]: Math.min((prev[key] ?? 0) + 1, totalSteps - 1),
    }));
  };

  const resolveNextNodeIndex = (fallbackIndex: number, selectedChoice?: ChatChoice) => {
    if (selectedChoice?.nextNodeId) {
      const targetIndex = lesson.nodes.findIndex((node) => node.id === selectedChoice.nextNodeId);
      return targetIndex >= 0 ? targetIndex : fallbackIndex;
    }
    return fallbackIndex;
  };

  // Load selected lesson from Supabase
  useEffect(() => {
    const loadLesson = async () => {
      setIsLessonLoaded(false);
      setIsHydrated(false);

      if (!lessonId) {
        setLesson(DEFAULT_CHAT);
        setJsonText(JSON.stringify(DEFAULT_CHAT, null, 2));
        setIsLessonLoaded(true);
        return;
      }

      const { data, error } = await supabase
        .from("lessons")
        .select("title, content")
        .eq("id", lessonId)
        .eq("module_code", moduleCode)
        .eq("is_published", true)
        .single();

      if (error || !data) {
        console.error("Error loading lesson:", error);
        setLesson(DEFAULT_CHAT);
        setJsonText(JSON.stringify(DEFAULT_CHAT, null, 2));
      } else {
        try {
          const lessonContent = normalizeLessonData(data.content);
          setLesson(lessonContent);
          setJsonText(JSON.stringify(lessonContent, null, 2));
        } catch (parseError) {
          console.error("Invalid lesson JSON:", parseError);
          setLesson(DEFAULT_CHAT);
          setJsonText(JSON.stringify(DEFAULT_CHAT, null, 2));
        }
      }

      setIsLessonLoaded(true);
    };

    void loadLesson();
  }, [lessonId, moduleCode]);

  useEffect(() => {
    if (!isLessonLoaded) return;

    if (typeof window === "undefined") {
      setIsHydrated(true);
      return;
    }

    try {
      const savedState = window.localStorage.getItem(progressStorageKey);
      if (savedState) {
        const parsed = JSON.parse(savedState) as Partial<{
          currentNodeIdx: number;
          chatHistory: RenderedMessage[];
          score: number;
          pinnedMessages: string[];
        }>;

        if (Array.isArray(parsed.chatHistory)) {
          setChatHistory(parsed.chatHistory);
        }

        if (typeof parsed.currentNodeIdx === "number") {
          setCurrentNodeIdx(
            Math.min(Math.max(parsed.currentNodeIdx, 0), Math.max(lesson.nodes.length - 1, 0))
          );
        }

        if (typeof parsed.score === "number") {
          setScore(parsed.score);
        }

        if (Array.isArray(parsed.pinnedMessages)) {
          setPinnedMessages(
            parsed.pinnedMessages.filter((id): id is string => typeof id === "string")
          );
        }

        setProgressRestored(true);
      } else {
        setProgressRestored(false);
      }
    } catch {
      // Ignore malformed saved state and continue fresh
    }

    setIsHydrated(true);
  }, [isLessonLoaded, progressStorageKey, lesson.nodes.length]);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    window.localStorage.setItem(
      progressStorageKey,
      JSON.stringify({ currentNodeIdx, chatHistory, score, pinnedMessages })
    );
  }, [currentNodeIdx, chatHistory, score, pinnedMessages, isHydrated, progressStorageKey]);

  // CORE ENGINE: Run node messages safely without StrictMode duplication
  const runNodeMessages = async (node: ChatNode, activeSessionId: number) => {
    if (!node) return;
    setShowChoices(false);
    setAttemptsOnCurrentQuiz(0);

    // Mark student's last reply as Read (Blue ticks)
    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 && msg.sender === "student"
          ? { ...msg, status: "read" }
          : msg
      )
    );

    setAiStatus("thinking");
    await sleep(350);
    if (sessionIdRef.current !== activeSessionId) return;

    for (let i = 0; i < node.messages.length; i++) {
      if (sessionIdRef.current !== activeSessionId) return;
      const msg = node.messages[i];

      setAiStatus("typing");
      // Calculate realistic typing time based on content complexity
      const textLen = (msg.darija?.length || 0) + (msg.fr?.length || 0);
      const hasRichBlock = Boolean(
        msg.table || msg.comparison || msg.vocab || msg.example || msg.steps
      );
      const delay = hasRichBlock ? 1100 : Math.min(Math.max(650, textLen * 12), 1800);

      await sleep(delay);
      if (sessionIdRef.current !== activeSessionId) return;

      setAiStatus("online");
      playSound("pop");

      setChatHistory((prev) => [
        ...prev,
        {
          id: `${activeSessionId}-${node.id}-${i}`,
          sender: "teacher",
          content: msg,
          time: getCurrentTime(),
        },
      ]);

      if (i < node.messages.length - 1) {
        await sleep(350);
      }
    }

    if (sessionIdRef.current !== activeSessionId) return;

    if (node.type !== "end") {
      await sleep(200);
      if (sessionIdRef.current === activeSessionId) {
        setShowChoices(true);
      }
    } else {
      playSound("success");
    }
  };

  // Start lesson whenever `lesson` state changes (Cancels any previous ongoing loop)
  useEffect(() => {
    if (!isHydrated) return;

    if (progressRestored) {
      if (chatHistory.length === 0 && lesson.nodes.length > 0) {
        sessionIdRef.current += 1;
        const currentSession = sessionIdRef.current;

        setShowChoices(false);
        setInputAnswer("");
        void runNodeMessages(lesson.nodes[currentNodeIdx] ?? lesson.nodes[0], currentSession);
      }
      return;
    }

    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;

    setChatHistory([]);
    setCurrentNodeIdx(0);
    setScore(0);
    setPinnedMessages([]);
    setShowChoices(false);
    setInputAnswer("");

    if (lesson.nodes && lesson.nodes.length > 0) {
      void runNodeMessages(lesson.nodes[0], currentSession);
    }

    return () => {
      // Invalidate session on unmount or re-run (Fixes React 18 StrictMode double firing!)
      sessionIdRef.current += 1;
    };
  }, [lesson, isHydrated, progressRestored]);

  // Student clicks a reply button
  const handleStudentReply = async (choice: ChatChoice) => {
    if (!currentNode) return;
    const activeSessionId = sessionIdRef.current;
    const correctChoiceText =
      currentNode.choices?.find((item) => item.isCorrect)?.text ?? null;

    if (correctChoiceText) {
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

    await sleep(250);
    if (sessionIdRef.current !== activeSessionId) return;

    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 ? { ...msg, status: "delivered" } : msg
      )
    );

    if (currentNode.type === "quiz" && choice.isCorrect === false) {
      setAttemptsOnCurrentQuiz((prev) => prev + 1);
      await sleep(250);
      if (sessionIdRef.current !== activeSessionId) return;

      setChatHistory((prev) =>
        prev.map((msg, idx) =>
          idx === prev.length - 1 ? { ...msg, status: "read" } : msg
        )
      );

      setAiStatus("typing");
      await sleep(900);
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
              currentNode.wrong_feedback || "إجابة غير صحيحة، ركز مزيان وعاود جرب!",
          },
          time: getCurrentTime(),
          isError: true,
        },
      ]);

      await sleep(300);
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
    }, 700);

    const nextIdx = resolveNextNodeIndex(currentNodeIdx + 1, choice);
    if (nextIdx < lesson.nodes.length) {
      setCurrentNodeIdx(nextIdx);
      void runNodeMessages(lesson.nodes[nextIdx], activeSessionId);
    }
  };

  const handleInputQuizSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!currentNode || currentNode.type !== "input_quiz") return;

    const expectedValue = currentNode.expected_answer;
    if (expectedValue === undefined) return;

    const typedValue = inputAnswer.trim();
    const isCorrect =
      typeof expectedValue === "number"
        ? Number(typedValue) === expectedValue
        : typedValue.toLowerCase() === String(expectedValue).trim().toLowerCase();

    const activeSessionId = sessionIdRef.current;
    setShowChoices(false);

    setChatHistory((prev) => [
      ...prev,
      {
        id: `stu-input-${Date.now()}`,
        sender: "student",
        studentText: typedValue || inputAnswer,
        time: getCurrentTime(),
        status: "sent",
      },
    ]);

    await sleep(250);
    if (sessionIdRef.current !== activeSessionId) return;

    setChatHistory((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 ? { ...msg, status: "delivered" } : msg
      )
    );

    if (!isCorrect) {
      setAttemptsOnCurrentQuiz((prev) => prev + 1);
      setAiStatus("typing");
      await sleep(900);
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
              currentNode.wrong_feedback || "الإجابة غير صحيحة، حاول مرة أخرى!",
          },
          time: getCurrentTime(),
          isError: true,
        },
      ]);
      setInputAnswer("");
      setShowChoices(true);
      return;
    }

    setShowChoices(true);
    setInputAnswer("");
    playSound("success");

    const nextIdx = resolveNextNodeIndex(currentNodeIdx + 1, {
      text: "",
      isCorrect: true,
    });
    if (nextIdx < lesson.nodes.length) {
      setCurrentNodeIdx(nextIdx);
      void runNodeMessages(lesson.nodes[nextIdx], activeSessionId);
    }
  };

  // Download PDF worksheet
  const handleDownloadWorksheet = async () => {
    if (!currentNode) return;
    setIsDownloading(true);

    // Generate PDF from worksheet HTML
    await sleep(300);
    if (!worksheetRef.current) return;
    const canvas = await html2canvas(worksheetRef.current, {
      scale: 2,
      backgroundColor: "#fff",
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("l", "mm", "a4");
    const imgWidth = 280;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
    pdf.save(`worksheet-${lesson.module}-${lesson.title}.pdf`);

    setIsDownloading(false);
  };

  // ================== DEBUG JSON VIEWER ==================
  const toggleJsonView = () => {
    setShowJson((prev) => !prev);
    setJsonSuccess(false);
    setJsonError("");
  };

  const handleJsonCopy = () => {
    if (showJson && jsonText) {
      navigator.clipboard.writeText(jsonText);
    }
  };

  const handleJsonParse = () => {
    setJsonSuccess(false);
    setJsonError("");

    try {
      const parsed = JSON.parse(jsonText);
      normalizeLessonData(parsed);
      setJsonSuccess(true);
    } catch (error) {
      setJsonError(String(error));
    }
  };

  const handleApplyJson = () => {
    try {
      const normalized = normalizeLessonData(JSON.parse(jsonText));

      setJsonError("");
      setJsonSuccess(true);
      setProgressRestored(false);
      setPinnedMessages([]);
      setInputAnswer("");
      setTimeout(() => {
        setJsonSuccess(false);
        setShowJson(false);
        setLesson(normalized);
        setJsonText(JSON.stringify(normalized, null, 2));
      }, 300);
    } catch (err: unknown) {
      setJsonError("فشل في تطبيق التغييرات على الـ JSON. تأكد من صحة الـ JSON وجرب مرة أخرى.");
      setJsonSuccess(false);
    }
  };

  const renderAllJsonData = (content?: ChatContent) => {
    if (!content) return null;

    return (
      <div className="space-y-3">
        {content.fr && <div dir="ltr" className="text-sm font-medium text-gray-800">{content.fr}</div>}
        {content.darija && <div className="text-sm leading-7 text-gray-700">{content.darija}</div>}
        {content.imageUrl && <img src={content.imageUrl} alt="Lesson visual" className="max-h-64 w-full rounded-md object-cover" />}
        {content.audioUrl && <audio controls src={content.audioUrl} className="w-full" />}
        {content.reactionGif && <img src={content.reactionGif} alt="Reaction" className="max-h-64 w-full rounded-md object-cover" />}

        {content.formula && (
          <div className="rounded-md bg-violet-50 p-3">
            {content.formula.title && <div className="text-xs font-bold text-violet-700">{content.formula.title}</div>}
            <div dir="ltr" className="mt-2 text-center text-lg font-black text-violet-950">{content.formula.equation}</div>
            {content.formula.note_darija && <div className="mt-2 text-sm">{content.formula.note_darija}</div>}
          </div>
        )}

        {content.vocab && <div className="grid gap-2">{content.vocab.map((item, i) => <div key={i} className="rounded-md bg-emerald-50 p-3"><div dir="ltr" className="font-bold">{item.fr}</div><div>{item.ar}</div>{item.hint && <div className="mt-1 text-xs opacity-70">{item.hint}</div>}</div>)}</div>}

        {content.comparison && <div className="grid grid-cols-2 gap-2"><div className="rounded-md bg-sky-50 p-3"><b>{content.comparison.leftTitle}</b>{content.comparison.leftItems.map((v,i)=><div key={i}>• {v}</div>)}</div><div className="rounded-md bg-amber-50 p-3"><b>{content.comparison.rightTitle}</b>{content.comparison.rightItems.map((v,i)=><div key={i}>• {v}</div>)}</div></div>}

        {content.table && <div className="overflow-x-auto"><table className="w-full border-collapse text-xs"><thead><tr>{content.table.headers.map((h,i)=><th key={i} className="border bg-gray-100 p-2">{h}</th>)}</tr></thead><tbody>{content.table.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} className="border p-2">{cell}</td>)}</tr>)}</tbody></table></div>}

        {content.steps && <div className="rounded-md bg-indigo-50 p-3"><b>{content.steps.title}</b>{content.steps.items.map((v,i)=><div key={i}>{i+1}. {v}</div>)}</div>}
        {content.example && <div className="rounded-md bg-teal-50 p-3"><b>{content.example.title}</b><div>{content.example.scenario}</div>{content.example.solution && <div className="mt-2 font-bold">الحل: {content.example.solution}</div>}</div>}
        {content.important && <div className="rounded-md bg-yellow-100 p-3 font-bold">⭐ {content.important}</div>}
        {content.trap && <div className="rounded-md bg-red-100 p-3 font-bold text-red-800">⚠️ {content.trap}</div>}

        {content.calculationMatrix && <div className="rounded-md bg-blue-50 p-3"><b>{content.calculationMatrix.title}</b>{content.calculationMatrix.steps.map((s,i)=><div key={i} className="mt-1 flex justify-between"><span>{s.label}</span><b dir="ltr">{s.value}</b></div>)}<div className="mt-2 text-center font-black">{content.calculationMatrix.finalResult}</div></div>}
        {content.matching && <div className="rounded-md bg-fuchsia-50 p-3"><b>{content.matching.title}</b>{content.matching.pairs.map((p,i)=><div key={i} className="mt-1 grid grid-cols-2 gap-2"><div className="rounded bg-white p-2">{p.left}</div><div className="rounded bg-fuchsia-100 p-2">{p.right}</div></div>)}</div>}

        {content.roleplay && <div className="rounded-md bg-orange-50 p-3"><b>لعب الأدوار</b><div>{content.roleplay.scenario}</div><div className="mt-2 font-bold">المهمة: {content.roleplay.task}</div></div>}
        {content.analogy && <div className="rounded-md bg-cyan-50 p-3"><b>تشبيه واقعي</b><div>{content.analogy.realWorld}</div><div className="mt-2 font-bold">الرابط: {content.analogy.connection}</div></div>}

        {content.revealCard && <div className="rounded-md bg-emerald-50 p-3"><b>{content.revealCard.question}</b><details className="mt-2"><summary className="cursor-pointer font-bold">كشف الجواب</summary><div className="mt-2 rounded bg-white p-2">{content.revealCard.hiddenAnswer}</div></details></div>}

        {content.fillBlanks && <div className="rounded-md bg-purple-50 p-3"><div>{content.fillBlanks.sentenceParts.join(" ____ ")}</div><div className="mt-2 flex flex-wrap gap-2">{content.fillBlanks.options.map((v,i)=><span key={i} className="rounded bg-white px-2 py-1 text-xs font-bold">{v}</span>)}</div><div className="mt-2 text-xs">الجواب الصحيح: {content.fillBlanks.correctAnswer}</div>{content.fillBlanks.successMsg && <div className="mt-1 font-bold text-green-700">{content.fillBlanks.successMsg}</div>}</div>}

        {content.chatMockup && <div className="rounded-md bg-green-50 p-3"><b>{content.chatMockup.title}</b>{content.chatMockup.messages.map((m,i)=><div key={i} className={`mt-2 max-w-[85%] rounded p-2 ${m.sender === "owner" ? "mr-auto bg-green-200" : "bg-white"}`}><div>{m.text}</div>{m.time && <small>{m.time}</small>}</div>)}</div>}
        {content.confidenceCheck && <div className="rounded-md bg-slate-100 p-3"><b>{content.confidenceCheck.question}</b><div className="mt-2">مفهوم ✅ | نص نص 🤔 | مفهمت والو 🤯</div></div>}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Sidebar: Lesson JSON & PDF Download */}
      <div
        className={`fixed top-0 right-0 w-full md:w-1/3 lg:w-1/4 h-full bg-white shadow-lg p-4 transition-transform ${
          isSidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">ورقة العمل و JSON</h2>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* JSON Viewer & Controls */}
        <div className="mb-4">
          <button
            onClick={toggleJsonView}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md shadow hover:bg-blue-700 transition-colors mb-2"
          >
            {showJson ? "إخفاء JSON" : "عرض JSON"}
          </button>
          {showJson && (
            <div className="bg-gray-100 p-4 rounded-md border">
              <pre className="text-sm overflow-x-auto">{jsonText}</pre>
            </div>
          )}
          <button
            onClick={handleJsonCopy}
            className="w-full bg-green-600 text-white py-2 px-4 rounded-md shadow hover:bg-green-700 transition-colors mb-2"
          >
            نسخ لـ Clipboard
          </button>
          <button
            onClick={handleJsonParse}
            className="w-full bg-yellow-600 text-white py-2 px-4 rounded-md shadow hover:bg-yellow-700 transition-colors"
          >
            تحليل والتحقق من JSON
          </button>
          {jsonError && (
            <div className="mt-2 text-red-600 text-sm">{jsonError}</div>
          )}
          {jsonSuccess && (
            <div className="mt-2 text-green-600 text-sm">
              JSON صالح! يمكنك الآن استخدامه.
            </div>
          )}
        </div>

        {/* PDF Download Button */}
        <div>
          <button
            onClick={handleDownloadWorksheet}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md shadow hover:bg-indigo-700 transition-colors"
          >
            {isDownloading ? "جاري التحميل..." : "تحميل ورقة العمل PDF"}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Chat History */}
        <div className="flex-1 overflow-auto p-4 bg-gray-50">
          <div className="flex flex-col space-y-4">
            {chatHistory.map((msg, idx) => (
              <div
                key={msg.id}
                className={`flex items-start ${
                  msg.sender === "student" ? "justify-end" : ""
                }`}
              >
                {msg.sender === "teacher" && (
                  <div className="text-xs text-gray-500 mr-2">
                    {msg.time}
                  </div>
                )}
                <div
                  className={`max-w-xs p-3 rounded-lg ${
                    msg.sender === "student"
                      ? "bg-blue-600 text-white"
                      : "bg-white border"
                  }`}
                >
                  {msg.sender === "student" ? (
                    <div className="text-sm font-medium">{msg.studentText}</div>
                  ) : (
                    renderAllJsonData(msg.content)
                  )}
                  {msg.isError && (
                    <div className="mt-2 text-red-600 text-sm">{msg.content?.important}</div>
                  )}
                </div>
                {msg.sender === "teacher" && (
                  <div className="text-xs text-gray-500 ml-2">
                    {msg.time}
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} className="h-4"></div>
          </div>
        </div>

        {/* Lesson Content & Interaction */}
        <div className="flex-1 p-4 bg-white border-l">
          <div className="flex flex-col h-full">
            {/* Current Node Content */}
            <div className="flex-1 overflow-auto">
              {currentNode?.messages.map((msg, idx) => (
                <div key={idx} className="mb-4">
                  {renderAllJsonData(msg)}
                </div>
              ))}
            </div>

            {/* Choices / Input Quiz */}
            {showChoices && (
              <div className="mt-4">
                {currentNode.choices.map((choice, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleStudentReply(choice)}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md shadow hover:bg-blue-700 transition-colors mb-2"
                  >
                    {choice.text}
                  </button>
                ))}
                {isInputQuiz && (
                  <form onSubmit={handleInputQuizSubmit} className="mt-2">
                    <input
                      type="text"
                      value={inputAnswer}
                      onChange={(e) => setInputAnswer(e.target.value)}
                      placeholder="أدخل إجابتك هنا"
                      className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="submit"
                      className="w-full bg-green-600 text-white py-2 px-4 rounded-md shadow hover:bg-green-700 transition-colors mt-2"
                    >
                      إرسال الإجابة
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Loader / End Message */}
            {aiStatus === "thinking" && (
              <div className="flex items-center justify-center h-full">
                <div className="loader"></div>
              </div>
            )}
            {isEnded && (
              <div className="mt-4 text-center text-gray-500 text-sm">
                انتهى الدرس! شكراً لمشاركتك.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}