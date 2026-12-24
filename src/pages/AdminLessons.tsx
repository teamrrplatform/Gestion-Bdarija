import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  Crown,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Instagram,
  Layers,
  Link2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  LESSONS_CATALOG,
  MODULES_CATALOG,
  type ChatChoice,
  type ChatNode,
  type LessonAccessLevel,
  type LessonData,
  type ModuleRow,
} from "../data/curriculum";
import { type StudentProfileRecord } from "../lib/accessControl";
import { normalizeLessonData } from "../lib/lessonValidator";
import {
  bulkUpdateLessonsAccess,
  createSupabaseLesson,
  deleteAllSupabaseLessons,
  deleteSupabaseLesson,
  fetchAdminLessonContent,
  fetchAllAdminLessons,
  fetchCurrentUserProfile,
  fetchModules,
  getValidatedSession,
  isSupabaseConfigured,
  seedBuiltInCurriculumToSupabase,
  supabase,
  toggleSupabaseLessonAccess,
  toggleSupabaseLessonPublish,
  updateSupabaseLesson,
  type AdminLessonRecord,
} from "../lib/supabase";
import { buildLessonPath } from "../lib/lessonSlug";
import {
  estimateDataUrlBytes,
  formatBytesCompact,
  processLocalLessonImage,
} from "../lib/lessonImage";
import {
  getLessonPromptByTrack,
  type LessonPromptTrack,
} from "../lib/lessonPrompts";

type EditorMode = "visual" | "json";
type PublishFilter = "all" | "published" | "draft";
type AccessFilter = "all" | "free" | "paid";

const createStarterLesson = (moduleCode: string): LessonData => ({
  module: moduleCode,
  title: "",
  subtitle_darija: "",
  nodes: [
    {
      id: "node-1",
      type: "concept",
      messages: [
        {
          fr: "Introduction du cours",
          darija: "مرحبا بيكم فهاد الدرس الجديد! غنبداو بأهم المفاهيم خطوة بخطوة.",
        },
      ],
      choices: [{ text: "مفهوم! دوز للسؤال التطبيقي" }],
    },
    {
      id: "node-2",
      type: "quiz",
      messages: [
        {
          darija: "اكتب هنا سؤال اختيار من متعدد للتأكد من الفهم:",
        },
      ],
      choices: [
        { text: "الجواب الصحيح", isCorrect: true },
        { text: "جواب خاطئ", isCorrect: false },
      ],
      wrong_feedback: "راجع الفكرة السابقة وعاود حاول!",
    },
    {
      id: "node-3",
      type: "end",
      messages: [
        {
          fr: "Bravo ! Cours terminé avec succès.",
          darija: "تبارك الله عليك! كملتي هاد الدرس بنجاح.",
        },
      ],
      choices: [],
    },
  ],
});

export default function AdminLessons() {
  const [modules, setModules] = useState<ModuleRow[]>(MODULES_CATALOG);
  const [lessons, setLessons] = useState<AdminLessonRecord[]>([]);
  const [dataSource, setDataSource] = useState<"supabase" | "local">("local");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Supabase Auth session & admin profile
  const [session, setSession] = useState<Session | null>(null);
  const [currentProfile, setCurrentProfile] = useState<StudentProfileRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // Filters
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all");
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Action feedback
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [busyLessonId, setBusyLessonId] = useState<string | null>(null);

  // Editor state
  const [viewMode, setViewMode] = useState<"list" | "editor">("list");
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<EditorMode>("visual");
  const [formModuleCode, setFormModuleCode] = useState("M104");
  const [formTitle, setFormTitle] = useState("");
  const [formSubtitle, setFormSubtitle] = useState("");
  const [formPublished, setFormPublished] = useState(true);
  const [formAccessLevel, setFormAccessLevel] = useState<LessonAccessLevel>("free");
  const [formLessonData, setFormLessonData] = useState<LessonData>(() =>
    createStarterLesson("M104")
  );
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Per-message image upload & metadata state
  const [imageInputMode, setImageInputMode] = useState<Record<string, "url" | "upload">>({});
  const [imageUploadBusy, setImageUploadBusy] = useState<Record<string, boolean>>({});
  const [imageFeedback, setImageFeedback] = useState<
    Record<string, { error?: string; info?: string; dims?: string }>
  >({});
  const [copiedPromptTrack, setCopiedPromptTrack] = useState<LessonPromptTrack | null>(null);
  const [previewPromptTrack, setPreviewPromptTrack] = useState<LessonPromptTrack | null>(null);

  const handleCopyLessonPrompt = async (track: LessonPromptTrack) => {
    const text = getLessonPromptByTrack(track);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPromptTrack(track);
      window.setTimeout(() => setCopiedPromptTrack(null), 2200);
    } catch {
      setStatusMessage({
        type: "error",
        text: "تعذر نسخ البرومت. افتح المعاينة ونسخو يدوياً.",
      });
    }
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [meRes, fetchedModules] = await Promise.all([
        fetchCurrentUserProfile(),
        fetchModules(),
      ]);
      setCurrentProfile(meRes.profile);
      if (fetchedModules.length > 0) {
        setModules(fetchedModules);
      }

      if (meRes.profile?.role === "admin") {
        const adminLessonsResult = await fetchAllAdminLessons();
        setLessons(adminLessonsResult.lessons);
        setDataSource(adminLessonsResult.source);
        if (adminLessonsResult.error) {
          setLoadError(adminLessonsResult.error);
        }
      } else {
        setLessons([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthChecked(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    void getValidatedSession().then((validSession) => {
      if (cancelled) return;
      setSession(validSession);
      setAuthChecked(true);
      void loadData();
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthChecked(true);
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      void loadData();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });
    setAuthLoading(false);
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthPassword("");
      setStatusMessage({
        type: "success",
        text: "تم تسجيل الدخول بنجاح فـ Supabase Auth.",
      });
      void loadData();
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatusMessage({
      type: "success",
      text: "تم تسجيل الخروج.",
    });
  };

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((lesson) => {
      const matchesModule =
        moduleFilter === "all" || lesson.module_code === moduleFilter;
      const matchesPublish =
        publishFilter === "all" ||
        (publishFilter === "published" && lesson.is_published) ||
        (publishFilter === "draft" && !lesson.is_published);
      const matchesAccess =
        accessFilter === "all" || lesson.access_level === accessFilter;
      const subtitle = (lesson.content?.subtitle_darija ?? "").toLowerCase();
      const matchesSearch =
        !q ||
        lesson.title.toLowerCase().includes(q) ||
        lesson.module_code.toLowerCase().includes(q) ||
        subtitle.includes(q);
      return matchesModule && matchesPublish && matchesAccess && matchesSearch;
    });
  }, [lessons, moduleFilter, publishFilter, accessFilter, searchQuery]);

  const openCreateEditor = () => {
    const starter = createStarterLesson(
      moduleFilter !== "all" ? moduleFilter : "M104"
    );
    setEditingLessonId(null);
    setFormModuleCode(starter.module);
    setFormTitle("");
    setFormSubtitle("");
    setFormPublished(true);
    setFormAccessLevel("free");
    setFormLessonData(starter);
    setJsonDraft(JSON.stringify(starter, null, 2));
    setJsonError("");
    setEditorTab("visual");
    setStatusMessage(null);
    setViewMode("editor");
  };

  const openEditEditor = async (record: AdminLessonRecord) => {
    let sourceContent = record.content;
    if (
      dataSource === "supabase" &&
      (!Array.isArray(sourceContent?.nodes) || sourceContent.nodes.length === 0)
    ) {
      setBusyLessonId(record.id);
      setStatusMessage(null);
      const res = await fetchAdminLessonContent(record.id);
      setBusyLessonId(null);
      if (res.error || !res.content) {
        setStatusMessage({
          type: "error",
          text: `تعذر تحميل محتوى الدرس للتعديل: ${res.error ?? "غير متوفر"}`,
        });
        return;
      }
      sourceContent = res.content;
      setLessons((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, content: { ...sourceContent, access_level: record.access_level } }
            : item
        )
      );
    }

    const normalized = normalizeLessonData({
      ...sourceContent,
      module: record.module_code,
      title: record.title,
      access_level: record.access_level,
    });
    setEditingLessonId(record.id);
    setFormModuleCode(record.module_code);
    setFormTitle(record.title);
    setFormSubtitle(normalized.subtitle_darija ?? "");
    setFormPublished(record.is_published);
    setFormAccessLevel(record.access_level);
    setFormLessonData(normalized);
    setJsonDraft(JSON.stringify(normalized, null, 2));
    setJsonError("");
    setEditorTab("visual");
    setStatusMessage(null);
    setViewMode("editor");
  };

  const syncVisualToJson = (nextData: LessonData) => {
    setFormLessonData(nextData);
    setJsonDraft(JSON.stringify(nextData, null, 2));
    setJsonError("");
  };

  const handleSwitchEditorTab = (tab: EditorMode) => {
    if (tab === "json") {
      const merged: LessonData = {
        ...formLessonData,
        module: formModuleCode,
        title: formTitle.trim() || formLessonData.title || "درس تفاعلي",
        ...(formSubtitle.trim() ? { subtitle_darija: formSubtitle.trim() } : {}),
      };
      setJsonDraft(JSON.stringify(merged, null, 2));
      setJsonError("");
      setEditorTab("json");
      return;
    }

    try {
      const parsed = normalizeLessonData(JSON.parse(jsonDraft));
      setFormLessonData(parsed);
      setFormModuleCode(parsed.module);
      setFormTitle(parsed.title);
      setFormSubtitle(parsed.subtitle_darija ?? "");
      setJsonError("");
      setEditorTab("visual");
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : "صيغة JSON غير صحيحة، أصلحها قبل الرجوع."
      );
    }
  };

  const updateNode = (index: number, updater: (node: ChatNode) => ChatNode) => {
    const nextNodes = formLessonData.nodes.map((node, idx) =>
      idx === index ? updater(node) : node
    );
    syncVisualToJson({ ...formLessonData, nodes: nextNodes });
  };

  const addNode = () => {
    const nextIndex = formLessonData.nodes.length + 1;
    const newNode: ChatNode = {
      id: `node-${Date.now().toString().slice(-4)}-${nextIndex}`,
      type: "concept",
      messages: [
        {
          fr: "",
          darija: "",
        },
      ],
      choices: [{ text: "متابعة" }],
    };
    syncVisualToJson({
      ...formLessonData,
      nodes: [...formLessonData.nodes, newNode],
    });
  };

  const removeNode = (index: number) => {
    if (formLessonData.nodes.length <= 1) return;
    const nextNodes = formLessonData.nodes.filter((_, idx) => idx !== index);
    syncVisualToJson({ ...formLessonData, nodes: nextNodes });
  };

  const moveNode = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= formLessonData.nodes.length) return;
    const nextNodes = [...formLessonData.nodes];
    const temp = nextNodes[index];
    nextNodes[index] = nextNodes[target];
    nextNodes[target] = temp;
    syncVisualToJson({ ...formLessonData, nodes: nextNodes });
  };

  const handleLocalImageFileSelect = async (
    nodeIdx: number,
    msgIdx: number,
    msgKey: string,
    file: File | null
  ) => {
    if (!file) return;
    setImageUploadBusy((prev) => ({ ...prev, [msgKey]: true }));
    setImageFeedback((prev) => ({ ...prev, [msgKey]: {} }));

    try {
      const processed = await processLocalLessonImage(file);
      updateNode(nodeIdx, (n) => {
        const msgs = [...n.messages];
        msgs[msgIdx] = {
          ...(msgs[msgIdx] ?? {}),
          imageUrl: processed.dataUrl,
          imageAspect: msgs[msgIdx]?.imageAspect ?? "auto",
        };
        return { ...n, messages: msgs };
      });

      const infoText = processed.wasOptimized
        ? `تم ضغط الصورة تلقائياً من ${formatBytesCompact(processed.originalBytes)} إلى ${formatBytesCompact(processed.finalBytes)}`
        : `الحجم مناسب: ${formatBytesCompact(processed.finalBytes)}`;

      setImageFeedback((prev) => ({
        ...prev,
        [msgKey]: {
          dims: `${processed.width} × ${processed.height} px`,
          info: infoText,
        },
      }));
    } catch (err) {
      setImageFeedback((prev) => ({
        ...prev,
        [msgKey]: {
          error: err instanceof Error ? err.message : "تعذر رفع ومعالجة الصورة.",
        },
      }));
    } finally {
      setImageUploadBusy((prev) => ({ ...prev, [msgKey]: false }));
    }
  };

  const handleSaveLesson = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);
    setJsonError("");

    let contentToSave: LessonData;
    try {
      if (editorTab === "json") {
        const parsed = normalizeLessonData(JSON.parse(jsonDraft));
        contentToSave = {
          ...parsed,
          access_level: parsed.access_level ?? formAccessLevel,
        };
      } else {
        if (!formTitle.trim()) {
          setStatusMessage({
            type: "error",
            text: "خاص تكتب عنوان الدرس بالفرنسية.",
          });
          return;
        }
        contentToSave = normalizeLessonData({
          ...formLessonData,
          module: formModuleCode,
          title: formTitle.trim(),
          access_level: formAccessLevel,
          ...(formSubtitle.trim()
            ? { subtitle_darija: formSubtitle.trim() }
            : { subtitle_darija: undefined }),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تحقق من صحة بيانات الدرس.";
      setJsonError(msg);
      setStatusMessage({ type: "error", text: msg });
      return;
    }

    setIsSaving(true);
    const resolvedAccess: LessonAccessLevel =
      contentToSave.access_level === "paid" ? "paid" : "free";
    const payload = {
      module_code: contentToSave.module,
      title: contentToSave.title,
      is_published: formPublished,
      access_level: resolvedAccess,
      content: { ...contentToSave, access_level: resolvedAccess },
    };

    const result = editingLessonId
      ? await updateSupabaseLesson(editingLessonId, payload)
      : await createSupabaseLesson(payload);

    setIsSaving(false);

    if (result.error) {
      setStatusMessage({
        type: "error",
        text: `تعذر الحفظ فـ Supabase: ${result.error}`,
      });
      return;
    }

    setStatusMessage({
      type: "success",
      text: editingLessonId
        ? "تم تحديث الدرس بنجاح فـ Supabase."
        : "تمت إضافة الدرس الجديد بنجاح فـ Supabase.",
    });
    setViewMode("list");
    await loadData();
  };

  const handleSetAccessLevel = async (
    record: AdminLessonRecord,
    nextLevel: LessonAccessLevel
  ) => {
    if (record.access_level === nextLevel) return;
    setBusyLessonId(record.id);
    setStatusMessage(null);
    const { error } = await toggleSupabaseLessonAccess(
      record.id,
      record.content,
      nextLevel
    );
    setBusyLessonId(null);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر تغيير صلاحية الدرس: ${error}`,
      });
      return;
    }

    setLessons((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? {
              ...item,
              access_level: nextLevel,
              content: { ...item.content, access_level: nextLevel },
            }
          : item
      )
    );
    setStatusMessage({
      type: "success",
      text:
        nextLevel === "paid"
          ? `الدرس "${record.title}" ولا مدفوع (كيحتاج تفعيل موديل ${record.module_code}).`
          : `الدرس "${record.title}" ولا مجاني ومفتوح للجميع.`,
    });
  };

  const handleBulkModuleAccess = async (nextLevel: LessonAccessLevel) => {
    if (moduleFilter === "all") return;
    const targets = lessons.filter(
      (l) => l.module_code === moduleFilter && l.access_level !== nextLevel
    );
    if (targets.length === 0) {
      setStatusMessage({
        type: "success",
        text:
          nextLevel === "paid"
            ? `جميع دروس ${moduleFilter} مدفوعة أصلاً.`
            : `جميع دروس ${moduleFilter} مجانية أصلاً.`,
      });
      return;
    }

    setBusyLessonId("bulk");
    setStatusMessage(null);
    const { updatedIds, error } = await bulkUpdateLessonsAccess(targets, nextLevel);
    setBusyLessonId(null);

    if (updatedIds.length > 0) {
      const updatedSet = new Set(updatedIds);
      setLessons((prev) =>
        prev.map((item) =>
          updatedSet.has(item.id)
            ? {
                ...item,
                access_level: nextLevel,
                content: { ...item.content, access_level: nextLevel },
              }
            : item
        )
      );
    }

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر تحديث بعض الدروس: ${error}`,
      });
      return;
    }

    setStatusMessage({
      type: "success",
      text:
        nextLevel === "paid"
          ? `تم تحويل ${updatedIds.length} دروس فـ ${moduleFilter} إلى مدفوع.`
          : `تم تحويل ${updatedIds.length} دروس فـ ${moduleFilter} إلى مجاني.`,
    });
  };

  const handleTogglePublish = async (record: AdminLessonRecord) => {
    setBusyLessonId(record.id);
    setStatusMessage(null);
    const { error } = await toggleSupabaseLessonPublish(
      record.id,
      !record.is_published
    );
    setBusyLessonId(null);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر تغيير حالة النشر: ${error}`,
      });
      return;
    }

    setLessons((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? { ...item, is_published: !record.is_published }
          : item
      )
    );
    setStatusMessage({
      type: "success",
      text: !record.is_published ? "تم نشر الدرس للطلبة." : "تم تحويل الدرس إلى مسودة.",
    });
  };

  const handleDeleteLesson = async (id: string) => {
    setBusyLessonId(id);
    setStatusMessage(null);
    const { error } = await deleteSupabaseLesson(id);
    setBusyLessonId(null);
    setConfirmDeleteId(null);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر حذف الدرس: ${error}`,
      });
      return;
    }

    setLessons((prev) => prev.filter((item) => item.id !== id));
    setStatusMessage({
      type: "success",
      text: "تم حذف الدرس بنجاح من Supabase.",
    });
  };

  const handleDeleteAllLessons = async () => {
    setDeletingAll(true);
    setStatusMessage(null);
    const { deletedCount, error } = await deleteAllSupabaseLessons();
    setDeletingAll(false);
    setConfirmDeleteAll(false);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر مسح الدروس: ${error}`,
      });
      return;
    }

    setLessons([]);
    setStatusMessage({
      type: "success",
      text: `تم مسح جميع الدروس (${deletedCount}) بنجاح. المنصة دابا فارغة وجاهزة لإضافة دروسك الجديدة.`,
    });
  };

  const handleSeedStarterLessons = async () => {
    setBusyLessonId("seed");
    setStatusMessage(null);
    const { inserted, error } = await seedBuiltInCurriculumToSupabase();
    setBusyLessonId(null);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر استيراد الدروس الجاهزة: ${error}`,
      });
      return;
    }

    setStatusMessage({
      type: "success",
      text: `تم استيراد ${inserted} دروس جاهزة إلى Supabase بنجاح.`,
    });
    await loadData();
  };

  const isAdminUser = currentProfile?.role === "admin";
  const canAccessAdminPanel = Boolean(session && isAdminUser);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        {!authChecked || (session && loading && !currentProfile) ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">جاري التحقق من الصلاحيات...</p>
          </div>
        ) : !isSupabaseConfigured ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-xs text-amber-950">
            <AlertTriangle size={24} className="mx-auto mb-2 text-amber-700" />
            <p className="text-sm font-extrabold">إعدادات Supabase غير مفعلة هنا</p>
            <p className="mt-1.5 leading-6">
              هاد الصفحة خاصة بإدارة المنصة. فعّل مفاتيح Supabase فـ .env.local باش تسجل الدخول بحساب المشرف.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              الرجوع للرئيسية
            </Link>
          </div>
        ) : !session ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock size={20} />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900">
                  دخول المشرف — إدارة الدروس
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  هاد الصفحة محمية ومخصصة للمشرفين فقط.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleSignIn(e)} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@example.com"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              {authError && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs font-bold text-red-700">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {authLoading && <RefreshCw size={15} className="animate-spin" />}
                <span>{authLoading ? "جاري الدخول..." : "دخول المشرف"}</span>
              </button>
            </form>
          </section>
        ) : !isAdminUser ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Lock size={22} />
            </div>
            <h1 className="text-lg font-black text-slate-900">
              هاد الصفحة خاصة بالمشرفين فقط
            </h1>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              حسابك مسجل كطالب وماعندوش صلاحيات إدارة الدروس. تقدر تكمل قرايتك من الموديلات أو حسابك الشخصي.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/dashboard"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                رجوع لحسابي
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <LogOut size={14} />
                تسجيل الخروج
              </button>
            </div>
          </section>
        ) : (
          <>
        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"
            >
              <Link to="/" className="transition-colors hover:text-emerald-700">
                الرئيسية
              </Link>
              <span aria-hidden="true">/</span>
              <Link to="/dashboard" className="transition-colors hover:text-emerald-700">
                لوحة التقدم
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-slate-900">إدارة الدروس</span>
            </nav>

            <h1 className="text-balance text-2xl font-black text-slate-900 sm:text-3xl">
              لوحة إدارة الدروس (إضافة · تعديل · حذف)
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              مرتبطة بقاعدة بيانات Supabase مباشرة — أي درس تزيدو أو تعدلو كيتحدث تلقائياً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap">
                <BookOpen size={14} />
                إدارة الدروس
              </span>
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
              >
                <Users size={14} />
                إدارة المشتركين
              </Link>
              <Link
                to="/admin/studio"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
              >
                <Instagram size={14} />
                استوديو إنستغرام
              </Link>
              <Link
                to="/admin/worksheet"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
              >
                <FileText size={14} />
                أوراق الفيديو PDF
              </Link>
            </div>

            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              تحديث
            </button>

            {viewMode === "list" && isSupabaseConfigured && lessons.length > 0 && (
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => setConfirmDeleteAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Trash2 size={14} />
                مسح جميع الدروس ({lessons.length})
              </button>
            )}

            {viewMode === "list" ? (
              <button
                type="button"
                onClick={openCreateEditor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
              >
                <Plus size={16} />
                إضافة درس جديد
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <ArrowRight size={15} />
                الرجوع للقائمة
              </button>
            )}
          </div>
        </div>

        {confirmDeleteAll && viewMode === "list" && lessons.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-red-900">
              <AlertTriangle size={17} className="shrink-0 text-red-600" />
              <span>
                واش متأكد بغيتي تمسح جميع الدروس الحالية ({lessons.length}) من قاعدة البيانات بشكل نهائي؟
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => void handleDeleteAllLessons()}
                className="rounded-lg bg-red-600 px-3.5 py-2 font-bold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
              >
                {deletingAll ? "جاري المسح..." : "نعم، امسح الكل"}
              </button>
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => setConfirmDeleteAll(false)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Supabase Auth Bar */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700">
              <CheckCircle2 size={17} className="text-emerald-600" />
              <span>مسجل الدخول كمشرف:</span>
              <span dir="ltr" className="font-mono-num text-slate-900">
                {session.user.email}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <LogOut size={14} />
              تسجيل الخروج
            </button>
          </div>
        </section>

        {/* Feedback Alert */}
        {statusMessage && (
          <div
            className={`mb-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-xs font-bold ${
              statusMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span className="whitespace-pre-line">{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-current opacity-70 hover:opacity-100"
            >
              إغلاق
            </button>
          </div>
        )}

        {loadError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-800">
            خطأ في جلب البيانات من Supabase: {loadError}
          </div>
        )}

        {/* LIST VIEW */}
        {canAccessAdminPanel && viewMode === "list" && (
          <section aria-label="جدول الدروس">
            {/* Filters */}
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  aria-label="تصفية حسب الموديل"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="all">جميع الموديلات</option>
                  {modules.map((mod) => (
                    <option key={mod.code} value={mod.code}>
                      {mod.code} — {mod.name_ar}
                    </option>
                  ))}
                </select>

                <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                  {(
                    [
                      { id: "all", label: "الكل" },
                      { id: "published", label: "منشور" },
                      { id: "draft", label: "مسودة" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPublishFilter(tab.id)}
                      className={`rounded-md px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        publishFilter === tab.id
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-blue-200 bg-white p-1">
                  {(
                    [
                      { id: "all", label: "كل الصلاحيات" },
                      { id: "free", label: "مجاني" },
                      { id: "paid", label: "مدفوع" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAccessFilter(tab.id)}
                      className={`rounded-md px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        accessFilter === tab.id
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:bg-blue-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بعنوان الدرس..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-9 pl-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none sm:w-64 sm:text-xs"
                />
              </div>
            </div>

            {moduleFilter !== "all" && isSupabaseConfigured && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/50 px-4 py-3 text-xs">
                <span className="font-bold text-slate-700">
                  تحكم سريع فـ دروس موديل <span className="font-mono-num text-blue-700">{moduleFilter}</span>:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyLessonId === "bulk"}
                    onClick={() => void handleBulkModuleAccess("free")}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    <Unlock size={13} />
                    جعل كل دروس {moduleFilter} مجانية
                  </button>
                  <button
                    type="button"
                    disabled={busyLessonId === "bulk"}
                    onClick={() => void handleBulkModuleAccess("paid")}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Crown size={13} />
                    جعل كل دروس {moduleFilter} مدفوعة
                  </button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : filteredLessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="text-sm font-bold text-slate-700">
                  ما كاين حتى درس فـ هاد التصنيف حالياً.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={openCreateEditor}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Plus size={15} />
                    أضف أول درس
                  </button>
                  {isSupabaseConfigured && lessons.length === 0 && LESSONS_CATALOG.length > 0 && (
                    <button
                      type="button"
                      disabled={busyLessonId === "seed"}
                      onClick={() => void handleSeedStarterLessons()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-blue-900 hover:bg-blue-50 disabled:opacity-60"
                    >
                      {busyLessonId === "seed" && (
                        <RefreshCw size={14} className="animate-spin" />
                      )}
                      {busyLessonId === "seed"
                        ? "جاري الاستيراد..."
                        : `استيراد الدروس المدمجة (${LESSONS_CATALOG.length} دروس) إلى Supabase`}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="divide-y divide-slate-200">
                  {filteredLessons.map((lesson) => {
                    const isBusy = busyLessonId === lesson.id;
                    const isConfirmingDelete = confirmDeleteId === lesson.id;
                    const nodesCount = lesson.content?.nodes?.length ?? 0;

                    return (
                      <div
                        key={lesson.id}
                        className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-slate-50/70 sm:p-5 lg:flex-row lg:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                            <span className="font-mono-num text-emerald-700">
                              {lesson.module_code}
                            </span>
                            {nodesCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{nodesCount} مقاطع</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                lesson.is_published
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }
                            >
                              {lesson.is_published ? "منشور" : "مسودة"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                lesson.access_level === "paid"
                                  ? "text-blue-700"
                                  : "text-emerald-700"
                              }
                            >
                              {lesson.access_level === "paid" ? "مدفوع (للمشتركين)" : "مجاني"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {dataSource === "supabase" ? "Supabase" : "محلي"}
                            </span>
                          </div>

                          <h2
                            dir="ltr"
                            className="mt-1.5 line-clamp-2 text-right text-base font-extrabold text-slate-900 sm:truncate"
                          >
                            {lesson.title}
                          </h2>
                          {lesson.content?.subtitle_darija && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 sm:truncate">
                              {lesson.content.subtitle_darija}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Link
                            to={buildLessonPath(lesson.module_code, lesson)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                          >
                            <ExternalLink size={13} />
                            معاينة
                          </Link>

                          <div
                            role="group"
                            aria-label="حالة الدرس مجاني أو مدفوع"
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                          >
                            <button
                              type="button"
                              disabled={isBusy || !isSupabaseConfigured}
                              onClick={() => void handleSetAccessLevel(lesson, "free")}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap ${
                                lesson.access_level === "free"
                                  ? "bg-emerald-600 text-white"
                                  : "text-slate-600 hover:text-emerald-700"
                              }`}
                            >
                              <Unlock size={12} />
                              مجاني
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || !isSupabaseConfigured}
                              onClick={() => void handleSetAccessLevel(lesson, "paid")}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-50 whitespace-nowrap ${
                                lesson.access_level === "paid"
                                  ? "bg-blue-600 text-white"
                                  : "text-slate-600 hover:text-blue-700"
                              }`}
                            >
                              <Crown size={12} />
                              مدفوع
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void openEditEditor(lesson)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50 whitespace-nowrap"
                          >
                            <Pencil size={13} />
                            {isBusy ? "جاري الفتح..." : "تعديل"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || !isSupabaseConfigured}
                            onClick={() => void handleTogglePublish(lesson)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
                          >
                            {lesson.is_published ? (
                              <>
                                <EyeOff size={13} />
                                إخفاء
                              </>
                            ) : (
                              <>
                                <Eye size={13} />
                                نشر
                              </>
                            )}
                          </button>

                          {!isConfirmingDelete ? (
                            <button
                              type="button"
                              disabled={isBusy || !isSupabaseConfigured}
                              onClick={() => setConfirmDeleteId(lesson.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:border-red-200 hover:bg-red-50 disabled:opacity-50 whitespace-nowrap"
                            >
                              <Trash2 size={13} />
                              حذف
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteLesson(lesson.id)}
                                className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                              >
                                إلغاء
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* EDITOR VIEW */}
        {viewMode === "editor" && (
          <form onSubmit={(e) => void handleSaveLesson(e)} className="space-y-6">
            {/* Basic Info Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="mb-4 text-base font-extrabold text-slate-900">
                {editingLessonId ? "تعديل معلومات الدرس" : "معلومات الدرس الجديد"}
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    الوحدة الدراسية (Module)
                  </label>
                  <select
                    value={formModuleCode}
                    onChange={(e) => {
                      const nextMod = e.target.value;
                      setFormModuleCode(nextMod);
                      syncVisualToJson({ ...formLessonData, module: nextMod });
                    }}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  >
                    {modules.map((mod) => (
                      <option key={mod.code} value={mod.code}>
                        {mod.code} — {mod.name} ({mod.name_ar})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    عنوان الدرس (بالفرنسية)
                  </label>
                  <input
                    type="text"
                    required={editorTab === "visual"}
                    dir="ltr"
                    value={formTitle}
                    onChange={(e) => {
                      setFormTitle(e.target.value);
                      syncVisualToJson({
                        ...formLessonData,
                        title: e.target.value,
                      });
                    }}
                    placeholder="ex: Le Journal et le Grand Livre"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    وصف مختصر بالدارجة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={formSubtitle}
                    onChange={(e) => {
                      setFormSubtitle(e.target.value);
                      syncVisualToJson({
                        ...formLessonData,
                        subtitle_darija: e.target.value,
                      });
                    }}
                    placeholder="مثلاً: شرح طريقة تسجيل العمليات اليومية فـ الدفتر اليومي"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formPublished}
                    onChange={(e) => setFormPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <span>نشر الدرس للطلبة مباشرة (is_published)</span>
                </label>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold text-slate-700">
                    نوع الدرس:
                  </span>
                  <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFormAccessLevel("free");
                        syncVisualToJson({ ...formLessonData, access_level: "free" });
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        formAccessLevel === "free"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 hover:text-emerald-700"
                      }`}
                    >
                      <Unlock size={13} />
                      مجاني للجميع
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormAccessLevel("paid");
                        syncVisualToJson({ ...formLessonData, access_level: "paid" });
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        formAccessLevel === "paid"
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:text-blue-700"
                      }`}
                    >
                      <Crown size={13} />
                      مدفوع (كيحتاج تفعيل {formModuleCode})
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Clean Blank AI Lesson Prompts Panel */}
            <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-blue-950">
                    برومتات توليد الدروس (على بياض — حط غير العنوان)
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    برومت المحاسبة فيها الجداول والقيود والمحاكي الحسابي، وبرومت المواد النظرية واللغات نقية بلا محاسبة، وبرومت التمارين كتركّز على التصحيح خطوة بخطوة وتثبيت الفهم.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyLessonPrompt("accounting")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                >
                  {copiedPromptTrack === "accounting" ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                  <span>
                    {copiedPromptTrack === "accounting"
                      ? "تم نسخ برومت المحاسبة!"
                      : "نسخ برومت المحاسبة"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyLessonPrompt("theory")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                >
                  {copiedPromptTrack === "theory" ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                  <span>
                    {copiedPromptTrack === "theory"
                      ? "تم نسخ برومت المواد النظرية!"
                      : "نسخ برومت المواد النظرية / اللغات"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyLessonPrompt("exercises")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-amber-700 whitespace-nowrap"
                >
                  {copiedPromptTrack === "exercises" ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                  <span>
                    {copiedPromptTrack === "exercises"
                      ? "تم نسخ برومت التمارين!"
                      : "نسخ برومت التمارين والتصحيح"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewPromptTrack((prev) => (prev ? null : "exercises"))
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-900 hover:bg-blue-100/60 whitespace-nowrap"
                >
                  <Eye size={14} />
                  <span>{previewPromptTrack ? "إخفاء المعاينة" : "معاينة البرومت"}</span>
                </button>
              </div>
              {previewPromptTrack && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "accounting", label: "المحاسبة" },
                        { id: "theory", label: "النظري / اللغات" },
                        { id: "exercises", label: "التمارين والتصحيح" },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPreviewPromptTrack(item.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          previewPromptTrack === item.id
                            ? item.id === "exercises"
                              ? "border-amber-500 bg-amber-100 text-amber-900"
                              : item.id === "theory"
                              ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                              : "border-blue-500 bg-blue-100 text-blue-900"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    readOnly
                    rows={10}
                    dir="rtl"
                    value={getLessonPromptByTrack(previewPromptTrack)}
                    className="w-full rounded-xl border border-blue-200 bg-white p-3 text-xs leading-6 text-slate-900"
                  />
                </div>
              )}
            </section>

            {/* Editor Mode Switcher */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorTab("visual")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      editorTab === "visual"
                        ? "bg-white text-emerald-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Layers size={14} />
                    محرر المقاطع المبسط
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorTab("json")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      editorTab === "json"
                        ? "bg-white text-emerald-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Code2 size={14} />
                    محرر JSON المتقدم
                  </button>
                </div>

                {editorTab === "visual" && (
                  <button
                    type="button"
                    onClick={addNode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Plus size={14} />
                    إضافة مقطع جديد
                  </button>
                )}
              </div>

              {jsonError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
                  {jsonError}
                </div>
              )}

              {editorTab === "visual" ? (
                <div className="space-y-5">
                  {formLessonData.nodes.map((node, nodeIdx) => {
                    return (
                      <div
                        key={node.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num text-xs font-extrabold text-emerald-700">
                              #{nodeIdx + 1}
                            </span>
                            <select
                              value={node.type}
                              onChange={(e) =>
                                updateNode(nodeIdx, (n) => ({
                                  ...n,
                                  type: e.target.value as ChatNode["type"],
                                }))
                              }
                              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800"
                            >
                              <option value="concept">شرح (Concept)</option>
                              <option value="quiz">سؤال اختيارات (Quiz)</option>
                              <option value="input_quiz">
                                سؤال كتابي / رقمي (Input Quiz)
                              </option>
                              <option value="end">نهاية الدرس (End)</option>
                            </select>
                            <span dir="ltr" className="font-mono-num text-[11px] text-slate-400">
                              {node.id}
                            </span>
                            {node.messages.length > 1 && (
                              <span className="text-[11px] font-bold text-blue-800">
                                · {node.messages.length} رسائل
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={nodeIdx === 0}
                              onClick={() => moveNode(nodeIdx, -1)}
                              aria-label="تحريك للأعلى"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={nodeIdx === formLessonData.nodes.length - 1}
                              onClick={() => moveNode(nodeIdx, 1)}
                              aria-label="تحريك للأسفل"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={formLessonData.nodes.length <= 1}
                              onClick={() => removeNode(nodeIdx)}
                              aria-label="حذف المقطع"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {node.messages.map((msg, msgIdx) => {
                            const msgKey = `${node.id}-msg-${msgIdx}`;
                            const hasImageSection = msg.imageUrl !== undefined;
                            const isDataImg = Boolean(msg.imageUrl?.startsWith("data:image/"));
                            const activeImgMode =
                              imageInputMode[msgKey] ?? (isDataImg ? "upload" : "url");
                            const feedback = imageFeedback[msgKey];
                            const isUploading = Boolean(imageUploadBusy[msgKey]);
                            const dataImgBytes = msg.imageUrl
                              ? estimateDataUrlBytes(msg.imageUrl)
                              : null;
                            const isPureImageBlock =
                              hasImageSection &&
                              !msg.fr &&
                              !msg.darija &&
                              !msg.important &&
                              !msg.trap &&
                              msgIdx > 0;

                            return (
                              <div
                                key={msgKey}
                                className="rounded-xl border border-slate-200/90 bg-white p-3.5"
                              >
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                  <span className="text-[11px] font-extrabold text-slate-700">
                                    {isPureImageBlock
                                      ? `رسالة صورة #${msgIdx + 1}`
                                      : `رسالة #${msgIdx + 1}`}
                                  </span>

                                  <div className="flex flex-wrap items-center gap-2">
                                    {!hasImageSection && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateNode(nodeIdx, (n) => {
                                            const msgs = [...n.messages];
                                            msgs[msgIdx] = {
                                              ...(msgs[msgIdx] ?? {}),
                                              imageUrl: "",
                                              imageAspect: "auto",
                                            };
                                            return { ...n, messages: msgs };
                                          });
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                                      >
                                        <ImageIcon size={12} />
                                        إرفاق صورة
                                      </button>
                                    )}
                                    {node.messages.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateNode(nodeIdx, (n) => ({
                                            ...n,
                                            messages: n.messages.filter((_, i) => i !== msgIdx),
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                                      >
                                        <Trash2 size={12} />
                                        حذف الرسالة
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {!isPureImageBlock && (
                                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <div>
                                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                        النص الفرنسي (fr)
                                      </label>
                                      <textarea
                                        rows={2}
                                        dir="ltr"
                                        value={msg.fr ?? ""}
                                        onChange={(e) =>
                                          updateNode(nodeIdx, (n) => {
                                            const msgs = [...n.messages];
                                            const val = e.target.value;
                                            msgs[msgIdx] = {
                                              ...(msgs[msgIdx] ?? {}),
                                              fr: val || undefined,
                                            };
                                            return { ...n, messages: msgs };
                                          })
                                        }
                                        placeholder="Texte ou terme en français..."
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                      />
                                    </div>

                                    <div>
                                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                        الشرح بالدارجة (darija)
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={msg.darija ?? ""}
                                        onChange={(e) =>
                                          updateNode(nodeIdx, (n) => {
                                            const msgs = [...n.messages];
                                            const val = e.target.value;
                                            msgs[msgIdx] = {
                                              ...(msgs[msgIdx] ?? {}),
                                              darija: val || undefined,
                                            };
                                            return { ...n, messages: msgs };
                                          })
                                        }
                                        placeholder="الشرح المبسط بالدارجة..."
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                      />
                                    </div>

                                    {msgIdx === 0 && (
                                      <>
                                        <div>
                                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                            معلومة مهمة (important - اختياري)
                                          </label>
                                          <input
                                            type="text"
                                            value={msg.important ?? ""}
                                            onChange={(e) =>
                                              updateNode(nodeIdx, (n) => {
                                                const msgs = [...n.messages];
                                                const val = e.target.value;
                                                msgs[msgIdx] = {
                                                  ...(msgs[msgIdx] ?? {}),
                                                  important: val || undefined,
                                                };
                                                return { ...n, messages: msgs };
                                              })
                                            }
                                            placeholder="قاعدة أو تنبيه للطالب..."
                                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                          />
                                        </div>

                                        <div>
                                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                            فخ الامتحان (trap - اختياري)
                                          </label>
                                          <input
                                            type="text"
                                            value={msg.trap ?? ""}
                                            onChange={(e) =>
                                              updateNode(nodeIdx, (n) => {
                                                const msgs = [...n.messages];
                                                const val = e.target.value;
                                                msgs[msgIdx] = {
                                                  ...(msgs[msgIdx] ?? {}),
                                                  trap: val || undefined,
                                                };
                                                return { ...n, messages: msgs };
                                              })
                                            }
                                            placeholder="خطأ شائع كيوقعو فيه الطلبة..."
                                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                          />
                                        </div>
                                      </>
                                    )}
                                  </div>
                                )}

                                {/* IMAGE MESSAGE BUILDER (URL OR LOCAL UPLOAD + SIZE & DIMENSIONS) */}
                                {hasImageSection && (
                                  <div
                                    className={`${
                                      isPureImageBlock ? "" : "mt-3 border-t border-slate-100 pt-3"
                                    } space-y-3`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setImageInputMode((prev) => ({
                                              ...prev,
                                              [msgKey]: "url",
                                            }))
                                          }
                                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            activeImgMode === "url"
                                              ? "bg-white text-blue-700 shadow-2xs"
                                              : "text-slate-600 hover:text-slate-900"
                                          }`}
                                        >
                                          <Link2 size={12} />
                                          رابط صورة (URL)
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setImageInputMode((prev) => ({
                                              ...prev,
                                              [msgKey]: "upload",
                                            }))
                                          }
                                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            activeImgMode === "upload"
                                              ? "bg-white text-emerald-700 shadow-2xs"
                                              : "text-slate-600 hover:text-slate-900"
                                          }`}
                                        >
                                          <Upload size={12} />
                                          رفع من الجهاز
                                        </button>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateNode(nodeIdx, (n) => {
                                            const msgs = [...n.messages];
                                            const next = { ...(msgs[msgIdx] ?? {}) };
                                            delete next.imageUrl;
                                            delete next.imageCaption;
                                            delete next.imageAspect;
                                            msgs[msgIdx] = next;
                                            return { ...n, messages: msgs };
                                          });
                                          setImageFeedback((prev) => {
                                            const copy = { ...prev };
                                            delete copy[msgKey];
                                            return copy;
                                          });
                                        }}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-red-600"
                                      >
                                        <X size={13} />
                                        إزالة الصورة
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                                      <div className="md:col-span-7 space-y-2.5">
                                        {activeImgMode === "url" ? (
                                          <div>
                                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                              رابط الصورة (https://... أو مسار محلي)
                                            </label>
                                            <input
                                              type="text"
                                              dir="ltr"
                                              value={
                                                msg.imageUrl?.startsWith("data:image/")
                                                  ? ""
                                                  : msg.imageUrl ?? ""
                                              }
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setImageFeedback((prev) => ({
                                                  ...prev,
                                                  [msgKey]: {},
                                                }));
                                                updateNode(nodeIdx, (n) => {
                                                  const msgs = [...n.messages];
                                                  msgs[msgIdx] = {
                                                    ...(msgs[msgIdx] ?? {}),
                                                    imageUrl: val,
                                                  };
                                                  return { ...n, messages: msgs };
                                                });
                                              }}
                                              placeholder="https://example.com/worksheet.jpg"
                                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                                            />
                                          </div>
                                        ) : (
                                          <div>
                                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                              اختر صورة من جهازك (يتم ضبط الحجم والأبعاد تلقائياً حتى 1280px)
                                            </label>
                                            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 px-4 py-3 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50">
                                              <Upload size={15} />
                                              <span>
                                                {isUploading
                                                  ? "جاري معالجة وضغط الصورة..."
                                                  : msg.imageUrl
                                                  ? "تغيير الصورة المرفوعة"
                                                  : "اضغط لاختيار صورة (PNG, JPG, WEBP)"}
                                              </span>
                                              <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                disabled={isUploading}
                                                onChange={(e) => {
                                                  const file = e.target.files?.[0] ?? null;
                                                  void handleLocalImageFileSelect(
                                                    nodeIdx,
                                                    msgIdx,
                                                    msgKey,
                                                    file
                                                  );
                                                  e.target.value = "";
                                                }}
                                                className="hidden"
                                              />
                                            </label>
                                          </div>
                                        )}

                                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                          <div>
                                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                              الأبعاد داخل الدرس (بدون قص)
                                            </label>
                                            <select
                                              value={msg.imageAspect ?? "auto"}
                                              onChange={(e) =>
                                                updateNode(nodeIdx, (n) => {
                                                  const msgs = [...n.messages];
                                                  msgs[msgIdx] = {
                                                    ...(msgs[msgIdx] ?? {}),
                                                    imageAspect: e.target.value as
                                                      | "auto"
                                                      | "16:9"
                                                      | "4:3"
                                                      | "4:5"
                                                      | "1:1"
                                                      | "3:4",
                                                  };
                                                  return { ...n, messages: msgs };
                                                })
                                              }
                                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 text-xs font-bold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                                            >
                                              <option value="auto">
                                                تلقائي (الأبعاد الأصلية كاملة)
                                              </option>
                                              <option value="3:4">عمودي Worksheet (3:4)</option>
                                              <option value="4:5">عمودي بوست (4:5)</option>
                                              <option value="16:9">عرضي عريض (16:9)</option>
                                              <option value="4:3">عرضي قياسي (4:3)</option>
                                              <option value="1:1">مربع (1:1)</option>
                                            </select>
                                          </div>

                                          <div>
                                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                              وصف أسفل الصورة (اختياري)
                                            </label>
                                            <input
                                              type="text"
                                              value={msg.imageCaption ?? ""}
                                              onChange={(e) =>
                                                updateNode(nodeIdx, (n) => {
                                                  const msgs = [...n.messages];
                                                  const val = e.target.value;
                                                  msgs[msgIdx] = {
                                                    ...(msgs[msgIdx] ?? {}),
                                                    imageCaption: val || undefined,
                                                  };
                                                  return { ...n, messages: msgs };
                                                })
                                              }
                                              placeholder="مثلاً: ورقة عمل المصطلحات الأساسية"
                                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                                            />
                                          </div>
                                        </div>

                                        {feedback?.error && (
                                          <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-bold text-red-700">
                                            {feedback.error}
                                          </p>
                                        )}

                                        {(feedback?.info || feedback?.dims || dataImgBytes) && (
                                          <p className="text-[11px] font-semibold text-emerald-700">
                                            {[
                                              feedback?.dims ? `الأبعاد: ${feedback.dims}` : null,
                                              feedback?.info ||
                                                (dataImgBytes
                                                  ? `الحجم المحفوظ: ${formatBytesCompact(dataImgBytes)}`
                                                  : null),
                                            ]
                                              .filter(Boolean)
                                              .join(" · ")}
                                          </p>
                                        )}
                                      </div>

                                      {/* Live Image Preview */}
                                      <div className="md:col-span-5">
                                        <div className="flex h-full min-h-[132px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                                          {msg.imageUrl ? (
                                            <img
                                              src={msg.imageUrl}
                                              alt={msg.imageCaption || "معاينة الصورة"}
                                              referrerPolicy="no-referrer"
                                              onLoad={(e) => {
                                                const target = e.currentTarget;
                                                const dims = `${target.naturalWidth} × ${target.naturalHeight} px`;
                                                setImageFeedback((prev) => ({
                                                  ...prev,
                                                  [msgKey]: {
                                                    ...prev[msgKey],
                                                    error: undefined,
                                                    dims,
                                                  },
                                                }));
                                              }}
                                              onError={() => {
                                                setImageFeedback((prev) => ({
                                                  ...prev,
                                                  [msgKey]: {
                                                    ...prev[msgKey],
                                                    error:
                                                      "تعذر تحميل الصورة من هذا الرابط، تأكد أنه رابط مباشر وصالح.",
                                                  },
                                                }));
                                              }}
                                              className="max-h-40 w-full rounded-lg object-contain"
                                            />
                                          ) : (
                                            <div className="text-center text-[11px] font-semibold text-slate-400">
                                              <ImageIcon
                                                size={22}
                                                className="mx-auto mb-1 text-slate-300"
                                              />
                                              <span>معاينة الصورة ستظهر هنا</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateNode(nodeIdx, (n) => ({
                                  ...n,
                                  messages: [...n.messages, { fr: "", darija: "" }],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                            >
                              <Plus size={13} />
                              رسالة شرح إضافية
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateNode(nodeIdx, (n) => ({
                                  ...n,
                                  messages: [
                                    ...n.messages,
                                    { imageUrl: "", imageAspect: "auto" },
                                  ],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                            >
                              <ImageIcon size={13} />
                              رسالة على شكل صورة
                            </button>
                          </div>
                        </div>

                        {node.type === "input_quiz" && (
                          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                الجواب الصحيح المتوقع (expected_answer)
                              </label>
                              <input
                                type="text"
                                dir="ltr"
                                value={node.expected_answer ?? ""}
                                onChange={(e) =>
                                  updateNode(nodeIdx, (n) => ({
                                    ...n,
                                    expected_answer: e.target.value,
                                  }))
                                }
                                placeholder="مثلاً: 150000"
                                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                رسالة التوجيه عند الخطأ
                              </label>
                              <input
                                type="text"
                                value={node.wrong_feedback ?? ""}
                                onChange={(e) =>
                                  updateNode(nodeIdx, (n) => ({
                                    ...n,
                                    wrong_feedback: e.target.value,
                                  }))
                                }
                                placeholder="تلميح للطالب..."
                                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {node.type === "quiz" && (
                          <div className="mt-3">
                            <label className="mb-1 block text-[11px] font-bold text-slate-600">
                              رسالة التوجيه عند الخطأ (wrong_feedback)
                            </label>
                            <input
                              type="text"
                              value={node.wrong_feedback ?? ""}
                              onChange={(e) =>
                                updateNode(nodeIdx, (n) => ({
                                  ...n,
                                  wrong_feedback: e.target.value,
                                }))
                              }
                              placeholder="توجيه للطالب ملي يختار جواب خاطئ..."
                              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                            />
                          </div>
                        )}

                        {node.type !== "end" && node.type !== "input_quiz" && (
                          <div className="mt-4 border-t border-slate-200 pt-3">
                            <div className="mb-2 flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-700">
                                أزرار التفاعل / الاختيارات
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateNode(nodeIdx, (n) => ({
                                    ...n,
                                    choices: [
                                      ...n.choices,
                                      {
                                        text: "خيار جديد",
                                        ...(n.type === "quiz" ? { isCorrect: false } : {}),
                                      },
                                    ],
                                  }))
                                }
                                className="text-[11px] font-bold text-emerald-700 hover:underline"
                              >
                                + إضافة خيار
                              </button>
                            </div>

                            <div className="space-y-2">
                              {node.choices.map((choice, cIdx) => (
                                <div key={cIdx} className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={choice.text}
                                    onChange={(e) =>
                                      updateNode(nodeIdx, (n) => {
                                        const nextChoices: ChatChoice[] = n.choices.map(
                                          (c, idx) =>
                                            idx === cIdx
                                              ? { ...c, text: e.target.value }
                                              : c
                                        );
                                        return { ...n, choices: nextChoices };
                                      })
                                    }
                                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                                  />
                                  {node.type === "quiz" && (
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(choice.isCorrect)}
                                        onChange={(e) =>
                                          updateNode(nodeIdx, (n) => {
                                            const nextChoices = n.choices.map((c, idx) =>
                                              idx === cIdx
                                                ? { ...c, isCorrect: e.target.checked }
                                                : c
                                            );
                                            return { ...n, choices: nextChoices };
                                          })
                                        }
                                        className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                                      />
                                      صحيح
                                    </label>
                                  )}
                                  {node.choices.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateNode(nodeIdx, (n) => ({
                                          ...n,
                                          choices: n.choices.filter((_, idx) => idx !== cIdx),
                                        }))
                                      }
                                      className="rounded px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                                    >
                                      حذف
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div>
                  <p className="mb-2 text-xs text-slate-500">
                    هنا تقدر تلصق أو تعدل بنية الدرس كاملة (بما فيها الجداول، المعادلات، والمصطلحات).
                  </p>
                  <textarea
                    value={jsonDraft}
                    onChange={(e) => {
                      const nextJson = e.target.value;
                      setJsonDraft(nextJson);
                      try {
                        const parsed = normalizeLessonData(JSON.parse(nextJson));
                        setFormLessonData(parsed);
                        setFormModuleCode(parsed.module);
                        setFormTitle(parsed.title);
                        setFormSubtitle(parsed.subtitle_darija ?? "");
                        setJsonError("");
                      } catch {
                        // Ignore incomplete JSON while user is typing
                      }
                    }}
                    rows={18}
                    dir="ltr"
                    spellCheck={false}
                    className="w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono-num text-xs leading-6 text-emerald-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}
            </section>

            {/* Save Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={isSaving || !isSupabaseConfigured}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isSaving ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                {isSaving
                  ? "جاري الحفظ..."
                  : editingLessonId
                  ? "حفظ التعديلات فـ Supabase"
                  : "إضافة الدرس لـ Supabase"}
              </button>
            </div>
          </form>
        )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
