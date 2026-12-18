import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Calculator,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Languages,
  Laptop,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Monitor,
  RotateCcw,
  Scale,
  Search,
  Trophy,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import {
  LESSONS_CATALOG,
  MODULES_CATALOG,
  type LessonRow,
  type ModuleCategory,
  type ModuleRow,
} from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  isPaidSubscriptionActive,
  normalizeModuleCodeList,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  fetchAllStudentProgress,
  fetchCurrentUserProfile,
  fetchModules,
  fetchModuleWithLessons,
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
  resetAllStudentProgress,
  supabase,
  type StudentProgressRecord,
} from "../lib/supabase";
import { buildLessonPath } from "../lib/lessonSlug";

interface LessonProgressSnapshot {
  lesson: LessonRow;
  started: boolean;
  completed: boolean;
  score: number;
  pinnedCount: number;
  progressPercent: number;
}

type ProgressFilter = "all" | "available" | "active" | "completed";

const iconComponents = {
  BriefcaseBusiness,
  Scale,
  Building2,
  Calculator,
  Monitor,
  Megaphone,
  FileText,
  ChartNoAxesCombined,
  Laptop,
  Languages,
  Globe,
};

const categoryAccentMap: Record<
  ModuleCategory,
  { iconBox: string; codeText: string }
> = {
  accounting: {
    iconBox: "bg-emerald-50 text-emerald-700",
    codeText: "text-emerald-700",
  },
  management: {
    iconBox: "bg-blue-100 text-blue-600",
    codeText: "text-blue-600",
  },
  law_comm: {
    iconBox: "bg-amber-50 text-amber-700",
    codeText: "text-amber-700",
  },
  languages: {
    iconBox: "bg-indigo-50 text-indigo-700",
    codeText: "text-indigo-700",
  },
};

const statusTabs: { id: ProgressFilter; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "available", label: "جاهزة" },
  { id: "active", label: "قيد المتابعة" },
  { id: "completed", label: "مكتملة" },
];

function buildLessonSnapshot(
  lesson: LessonRow,
  record: StudentProgressRecord | undefined
): LessonProgressSnapshot {
  const totalNodes = lesson.content?.nodes?.length ?? 0;

  if (!record) {
    return {
      lesson,
      started: false,
      completed: false,
      score: 0,
      pinnedCount: 0,
      progressPercent: 0,
    };
  }

  const idx = Math.max(0, record.current_node_idx ?? 0);
  const score = Math.max(0, record.score ?? 0);
  const pinnedCount = Array.isArray(record.pinned_messages)
    ? record.pinned_messages.length
    : 0;
  const hasHistory =
    Array.isArray(record.chat_history) && record.chat_history.length > 0;

  const completed =
    Boolean(record.completed) || (totalNodes > 0 && idx >= totalNodes - 1);
  const started = completed || idx > 0 || score > 0 || hasHistory;
  const progressPercent = completed
    ? 100
    : totalNodes > 0
    ? started
      ? Math.min(95, Math.max(10, Math.round(((idx + 1) / totalNodes) * 100)))
      : 0
    : started
    ? Math.min(90, Math.max(15, (idx + 1) * 15))
    : 0;

  return {
    lesson,
    started,
    completed,
    score,
    pinnedCount,
    progressPercent,
  };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleRow[]>(MODULES_CATALOG);
  const [lessons, setLessons] = useState<LessonRow[]>(LESSONS_CATALOG);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [progressRecords, setProgressRecords] = useState<StudentProgressRecord[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ProgressFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("reset") === "1";
    } catch {
      return false;
    }
  });
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadProgressFromDb = async () => {
    const [user, profileRes, settingsRes] = await Promise.all([
      getAuthenticatedUser(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]);
    setAuthUser(user);
    setAuthChecked(true);
    setUserProfile(profileRes.profile);
    setPlatformSettings(settingsRes.settings);
    if (!user) {
      setProgressRecords([]);
      setTableMissing(false);
      return;
    }

    const res = await fetchAllStudentProgress({ includeChatHistory: false });
    setProgressRecords(res.records);
    setTableMissing(Boolean(res.tableMissing));
  };

  useEffect(() => {
    let active = true;

    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [fetchedModules, user, progressResult, profileRes, settingsRes] =
          await Promise.all([
            fetchModules(),
            getAuthenticatedUser(),
            fetchAllStudentProgress({ includeChatHistory: false }),
            fetchCurrentUserProfile(),
            fetchPlatformAccessSettings(),
          ]);
        const moduleList = fetchedModules.length > 0 ? fetchedModules : MODULES_CATALOG;

        const lessonResults = await Promise.all(
          moduleList.map((mod) => fetchModuleWithLessons(mod.code))
        );

        const lessonMap = new Map<string, LessonRow>();
        LESSONS_CATALOG.forEach((lesson) => {
          lessonMap.set(lesson.id, lesson);
        });
        lessonResults.forEach((result) => {
          result.lessons.forEach((lesson) => {
            lessonMap.set(lesson.id, lesson);
          });
        });

        if (!active) return;
        setModules(moduleList);
        setLessons(Array.from(lessonMap.values()));
        setAuthUser(user);
        setAuthChecked(true);
        setUserProfile(profileRes.profile);
        setPlatformSettings(settingsRes.settings);
        setProgressRecords(progressResult.records);
        setTableMissing(Boolean(progressResult.tableMissing));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDashboardData();

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecoveryOpen(true);
      }
      setAuthUser(nextSession?.user ?? null);
      void loadProgressFromDb();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const progressByLessonId = useMemo(() => {
    const map: Record<string, StudentProgressRecord> = {};
    progressRecords.forEach((rec) => {
      map[rec.lesson_id] = rec;
    });
    return map;
  }, [progressRecords]);

  const lessonSnapshots = useMemo(
    () => lessons.map((lesson) => buildLessonSnapshot(lesson, progressByLessonId[lesson.id])),
    [lessons, progressByLessonId]
  );

  const summary = useMemo(() => {
    const totalLessons = lessonSnapshots.length;
    const completedLessons = lessonSnapshots.filter((item) => item.completed).length;
    const inProgressLessons = lessonSnapshots.filter(
      (item) => item.started && !item.completed
    );
    const totalScore = lessonSnapshots.reduce((acc, item) => acc + item.score, 0);
    const totalPinned = lessonSnapshots.reduce((acc, item) => acc + item.pinnedCount, 0);
    const completionRate =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    const moduleCompletionCount = modules.filter((mod) => {
      const modLessons = lessonSnapshots.filter(
        (item) => item.lesson.module_code === mod.code
      );
      return modLessons.length > 0 && modLessons.every((item) => item.completed);
    }).length;

    const nextLesson =
      inProgressLessons[0] ??
      lessonSnapshots.find((item) => !item.completed) ??
      lessonSnapshots[0] ??
      null;

    return {
      totalLessons,
      completedLessons,
      inProgressLessons,
      totalScore,
      totalPinned,
      completionRate,
      moduleCompletionCount,
      nextLesson,
    };
  }, [lessonSnapshots, modules]);

  const moduleRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return modules
      .map((mod) => {
        const modLessons = lessonSnapshots.filter(
          (item) => item.lesson.module_code === mod.code
        );
        const total = modLessons.length;
        const completed = modLessons.filter((item) => item.completed).length;
        const started = modLessons.filter((item) => item.started).length;
        const points = modLessons.reduce((acc, item) => acc + item.score, 0);
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        const isCompleted = total > 0 && completed === total;
        const isActive = started > 0 && !isCompleted;

        return {
          module: mod,
          total,
          completed,
          started,
          points,
          percent,
          isCompleted,
          isActive,
          firstLessonId: modLessons[0]?.lesson.id ?? null,
        };
      })
      .filter((entry) => {
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "available" && entry.total > 0) ||
          (statusFilter === "active" && entry.isActive) ||
          (statusFilter === "completed" && entry.isCompleted);
        const matchesSearch =
          !query ||
          entry.module.code.toLowerCase().includes(query) ||
          entry.module.name.toLowerCase().includes(query) ||
          entry.module.name_ar.toLowerCase().includes(query);

        return matchesStatus && matchesSearch;
      });
  }, [modules, lessonSnapshots, statusFilter, searchQuery]);

  const handleResetAllProgress = async () => {
    setResetting(true);
    try {
      await resetAllStudentProgress();
      setProgressRecords([]);
      setConfirmReset(false);
    } finally {
      setResetting(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setAuthUser(null);
      setProgressRecords([]);
      setPasswordRecoveryOpen(false);
    } finally {
      setSigningOut(false);
    }
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        text: "كلمة المرور الجديدة يجب أن تتكون من 6 أحرف أو أرقام على الأقل.",
      });
      return;
    }
    setUpdatingPassword(true);
    setPasswordFeedback(null);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdatingPassword(false);
    if (error) {
      setPasswordFeedback({
        type: "error",
        text: "تعذر تحديث كلمة المرور. يرجى إعادة فتح الرابط المرسل إلى بريدك الإلكتروني.",
      });
      return;
    }
    setNewPassword("");
    setPasswordFeedback({
      type: "success",
      text: "تم حفظ كلمة المرور الجديدة بنجاح.",
    });
    setTimeout(() => {
      setPasswordRecoveryOpen(false);
      setPasswordFeedback(null);
    }, 2500);
  };

  const hasAnySavedProgress =
    summary.completedLessons > 0 ||
    summary.inProgressLessons.length > 0 ||
    summary.totalScore > 0;

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-6 sm:px-6 sm:py-10">
        {/* Page Header & Breadcrumb */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div className="min-w-0">
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500"
            >
              <Link to="/" className="font-bold text-blue-600 hover:underline">
                الرئيسية
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-extrabold text-slate-900">تقدمي ونقاطي</span>
            </nav>
            <h1 className="text-balance text-2xl font-black text-slate-900 sm:text-3xl">
              تقدمي ونقاطي
            </h1>
            <p className="mt-1 break-words text-sm text-slate-600">
              {authUser
                ? `مرحبا ${
                    userProfile?.full_name ||
                    (authUser.user_metadata?.full_name as string | undefined) ||
                    authUser.email
                  } — ${
                    userProfile?.role === "admin"
                      ? "حساب مشرف"
                      : isPaidSubscriptionActive(userProfile)
                      ? (() => {
                          const unlocked = normalizeModuleCodeList(
                            userProfile?.unlocked_modules
                          );
                          if (
                            unlocked.includes("ALL") ||
                            unlocked.includes("*") ||
                            (unlocked.length === 0 &&
                              userProfile?.subscription_tier === "paid")
                          ) {
                            return "حساب مشترك (جميع الموديلات متاحة)";
                          }
                          return `حساب مشترك (${unlocked.join(" · ")})`;
                        })()
                      : userProfile?.is_active === false ||
                        userProfile?.subscription_status === "suspended"
                      ? "الحساب غير مفعّل حالياً"
                      : "حساب أساسي"
                  }`
                : "تابع تقدمك في الدروس والنقاط في مكان واحد."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/modules"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              الموديلات
              <ArrowLeft size={14} />
            </Link>

            {authUser && (
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {signingOut ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <LogOut size={14} />
                )}
                <span>{signingOut ? "جاري الخروج..." : "خروج"}</span>
              </button>
            )}

            {authUser && hasAnySavedProgress && (
              !confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={14} />
                  مسح التقدم
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
                  <span className="text-xs font-bold text-red-800">متأكد؟</span>
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleResetAllProgress()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {resetting && <Loader2 size={12} className="animate-spin" />}
                    <span>{resetting ? "جاري المسح..." : "نعم"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] rounded-md bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    إلغاء
                  </button>
                </div>
              )
            )}
          </div>
        </div>

        {/* Optional WhatsApp Revision Help & Standalone Login Link when student is not logged in */}
        {authChecked && !authUser && (
          <div className="mb-8 space-y-3 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  تحتاج مساعدة في المراجعة أو حفظ تقدمك؟
                </h2>
                <p className="mt-1 text-xs leading-6 text-slate-600">
                  سجّل دخولك لحفظ تقدمك في الدروس، أو تواصل معنا عبر واتساب لأي توجيه.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                <a
                  href={`https://wa.me/${platformSettings.whatsapp_number || "212647400201"}?text=${encodeURIComponent("السلام عليكم، بغيت تعاونوني فالمراجعة فـ منصة Gestion Bdarija.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap sm:w-auto"
                >
                  <span>تواصل عبر واتساب</span>
                  <ArrowLeft size={14} />
                </a>
                <Link
                  to="/login?redirect=/dashboard"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 whitespace-nowrap sm:w-auto"
                >
                  <LogIn size={14} className="text-blue-600" />
                  <span>عندك حساب بالفعل؟ تسجيل الدخول</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Password Recovery Form when arriving from reset email */}
        {authUser && passwordRecoveryOpen && (
          <section
            aria-label="تعيين كلمة مرور جديدة"
            className="mb-8 rounded-2xl border border-blue-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-600">
                <KeyRound size={18} />
                <h2 className="text-base font-black text-slate-900">
                  اكتب كلمة المرور الجديدة لحسابك
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPasswordRecoveryOpen(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                إغلاق
              </button>
            </div>

            <form
              onSubmit={(e) => void handleUpdateRecoveredPassword(e)}
              className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <input
                  type={showNewPassword ? "text" : "password"}
                  dir="ltr"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="كلمة المرور الجديدة (6 أحرف على الأقل)"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-11 text-left text-base text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="submit"
                disabled={updatingPassword}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
              >
                {updatingPassword && <Loader2 size={14} className="animate-spin" />}
                <span>{updatingPassword ? "جاري الحفظ..." : "حفظ كلمة المرور"}</span>
              </button>
            </form>

            {passwordFeedback && (
              <p
                className={`mt-3 rounded-xl px-3.5 py-2 text-xs font-bold ${
                  passwordFeedback.type === "success"
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {passwordFeedback.text}
              </p>
            )}
          </section>
        )}

        {/* Invite Banner only for logged-in users who haven't unlocked all modules yet */}
        {authUser &&
          platformSettings.paid_mode_enabled &&
          !isPaidSubscriptionActive(userProfile) && (
            <div className="mb-8">
              <SubscribeInviteCard
                variant="banner"
                settings={platformSettings}
                userEmail={authUser.email ?? userProfile?.email}
                userName={userProfile?.full_name}
                isAuthenticated
              />
            </div>
          )}

        {/* Missing table guidance if student_progress hasn't been created in Supabase yet */}
        {authUser && tableMissing && (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-extrabold">جدول حفظ التقدم (student_progress) مازال ما تنشأش فـ Supabase</p>
              <p className="mt-1 text-xs leading-6 text-amber-900">
                حسابك مسجل بنجاح، خاص غير تنفذ كود SQL ديال جدول <code dir="ltr" className="font-mono-num font-bold">student_progress</code> فـ Supabase SQL Editor باش يبدا الحفظ مباشرة فـ قاعدة البيانات.
              </p>
            </div>
          </div>
        )}

        {/* Summary KPI Strip */}
        <section
          aria-label="ملخص تقدم الطالب"
          className="mb-10 rounded-2xl border border-slate-200 bg-white"
        >
          <div className="grid grid-cols-2 divide-y divide-slate-200 lg:grid-cols-4 lg:divide-x lg:divide-x-reverse lg:divide-y-0">
            <div className="p-3.5 sm:p-6">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
                <span>الإنجاز</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <BookOpen size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-black text-emerald-700 tabular-nums sm:text-3xl">
                {summary.completionRate}%
              </p>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${summary.completionRate}%` }}
                />
              </div>
            </div>

            <div className="border-r border-slate-200 p-3.5 sm:p-6 lg:border-r-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
                <span>النقاط</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <Trophy size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-black text-blue-600 tabular-nums sm:text-3xl">
                {summary.totalScore}
              </p>
            </div>

            <div className="p-3.5 sm:p-6">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
                <span>قيد المتابعة</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Clock size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-black text-amber-700 tabular-nums sm:text-3xl">
                {summary.inProgressLessons.length}
              </p>
            </div>

            <div className="border-r border-slate-200 p-3.5 sm:p-6 lg:border-r-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
                <span>الملاحظات</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-black text-slate-900 tabular-nums sm:text-3xl">
                {summary.totalPinned}
              </p>
            </div>
          </div>
        </section>

        {/* Active / Recommended Lesson Banner */}
        {summary.inProgressLessons.length > 0 ? (
          <section aria-label="الدروس الجارية" className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                أكمل الدروس التي بدأتها
              </h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {summary.inProgressLessons.length} قيد المتابعة
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {summary.inProgressLessons.map((item) => (
                <button
                  key={item.lesson.id}
                  type="button"
                  onClick={() =>
                    navigate(buildLessonPath(item.lesson.module_code, item.lesson))
                  }
                  className="group flex flex-col justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/35 p-4 text-right transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-blue-50/75 hover:shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                      <span className="font-mono-num text-blue-600">
                        {item.lesson.module_code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.progressPercent}% منجز</span>
                      {item.score > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.score} نقطة</span>
                        </>
                      )}
                    </div>
                    <h3
                      dir="ltr"
                      className="mt-1.5 text-right text-[15px] font-extrabold leading-snug text-blue-900 group-hover:text-blue-600 sm:text-base"
                    >
                      {item.lesson.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {item.lesson.subtitle_darija}
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 self-end items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition-colors group-hover:bg-blue-700 whitespace-nowrap sm:self-center sm:px-3.5 sm:py-2">
                    متابعة
                    <ArrowLeft size={14} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          summary.nextLesson && (
            <section
              aria-label="بداية المسار"
              className="mb-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:flex-row sm:items-center sm:p-6"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-blue-600">
                  {!hasAnySavedProgress ? "من أين تبدأ؟" : "نقطة البداية المقترحة"}
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  {summary.completedLessons === summary.totalLessons && summary.totalLessons > 0
                    ? "ممتاز! أكملت جميع الدروس المتاحة حالياً"
                    : !hasAnySavedProgress
                    ? `ابدأ بأول درس مفتوح: ${summary.nextLesson.lesson.title}`
                    : `ابدأ بدرس: ${summary.nextLesson.lesson.title}`}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {summary.nextLesson.lesson.subtitle_darija} — وحدة{" "}
                  <span className="font-mono-num font-bold text-blue-600">
                    {summary.nextLesson.lesson.module_code}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to={buildLessonPath(
                    summary.nextLesson.lesson.module_code,
                    summary.nextLesson.lesson
                  )}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                >
                  {summary.completedLessons === summary.totalLessons && summary.totalLessons > 0
                    ? "مراجعة الدرس"
                    : "ابدأ الدرس"}
                  <ArrowLeft size={16} />
                </Link>
                {!hasAnySavedProgress && (
                  <Link
                    to="/modules"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                  >
                    كل الموديلات
                  </Link>
                )}
              </div>
            </section>
          )
        )}

        {/* Modules List Section */}
        <section aria-label="قائمة الوحدات الدراسية">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                الموديلات ({moduleRows.length})
              </h2>
            </div>

            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالرمز أو الاسم..."
                aria-label="ابحث في الموديلات"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pr-10 pl-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:h-10 sm:w-64 sm:text-sm"
              />
            </div>
          </div>

          {/* Single Simple Status Filter */}
          <div className="mb-6">
            <div
              role="tablist"
              aria-label="تصفية الموديلات"
              className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1"
            >
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading / Empty / Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : moduleRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="font-bold text-slate-700">لا توجد موديلات مطابقة لبحثك حالياً.</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                عرض جميع الموديلات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {moduleRows.map((entry) => {
                const { module, total, completed, points, percent, isCompleted, isActive } =
                  entry;
                const Icon =
                  iconComponents[module.icon as keyof typeof iconComponents] ?? BookOpen;
                const accent =
                  categoryAccentMap[module.category] ?? categoryAccentMap.management;
                const upperCode = module.code.trim().toUpperCase();
                const isExtra = Boolean(
                  module.isExtraTrack ||
                    module.category === "languages" ||
                    upperCode === "FR-PRO" ||
                    upperCode === "EN-PRO"
                );
                const isUnlocked =
                  Boolean(userProfile) &&
                  userProfile?.role !== "admin" &&
                  isPaidSubscriptionActive(userProfile, module.code);
                const isGreenModule = isUnlocked || (!isExtra && total > 0);

                const statusText =
                  total === 0
                    ? "قريباً"
                    : isCompleted
                    ? "مكتمل"
                    : isActive
                    ? "قيد المتابعة"
                    : `${total} ${total === 1 ? "درس جاهز" : "دروس جاهزة"}`;

                const cardSurface = isGreenModule
                  ? "border-2 border-emerald-500 bg-gradient-to-br from-emerald-200 via-emerald-100 to-emerald-50 hover:border-emerald-600 hover:from-emerald-200 hover:to-emerald-100 focus-visible:outline-emerald-600"
                  : isExtra
                  ? "border-2 border-amber-500 bg-gradient-to-br from-amber-200 via-amber-100 to-yellow-100 hover:border-amber-600 hover:from-amber-300/70 hover:to-amber-100 focus-visible:outline-amber-600"
                  : "border border-blue-200 bg-blue-50/35 hover:border-blue-400 hover:bg-blue-50/75 focus-visible:outline-blue-600";

                const iconSurface = isGreenModule
                  ? "bg-emerald-600 text-white shadow-xs"
                  : isExtra
                  ? "bg-amber-500 text-white shadow-xs"
                  : accent.iconBox;

                const codeColor = isGreenModule
                  ? "text-emerald-900"
                  : isExtra
                  ? "text-amber-900"
                  : accent.codeText;

                const titleColor = isGreenModule
                  ? "text-emerald-950 group-hover:text-emerald-800"
                  : isExtra
                  ? "text-amber-950 group-hover:text-amber-900"
                  : "text-blue-900 group-hover:text-blue-600";

                const dividerBorder = isGreenModule
                  ? "border-emerald-300/70"
                  : isExtra
                  ? "border-amber-300/70"
                  : "border-blue-100";

                const actionSurface = isGreenModule
                  ? "bg-emerald-600 group-hover:bg-emerald-700"
                  : isExtra
                  ? "bg-amber-600 group-hover:bg-amber-700"
                  : "bg-blue-600 group-hover:bg-blue-700";

                return (
                  <button
                    key={module.code}
                    type="button"
                    onClick={() => navigate(`/module/${module.code}`)}
                    className={`group flex flex-col justify-between rounded-2xl p-4 text-right transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5 ${cardSurface}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                          <span className={`font-mono-num ${codeColor}`}>
                            {module.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              isGreenModule
                                ? "text-emerald-800"
                                : isExtra
                                ? "text-amber-900"
                                : "text-slate-500"
                            }
                          >
                            {statusText}
                          </span>
                          {module.freeForSubscribers && !isUnlocked && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-800">مجاني للمشتركين</span>
                            </>
                          )}
                          {isUnlocked && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-800">مفعّل</span>
                            </>
                          )}
                        </div>

                        <h3
                          dir="ltr"
                          className={`mt-1.5 line-clamp-2 text-right text-base font-extrabold leading-snug transition-colors sm:truncate ${titleColor}`}
                        >
                          {module.name}
                        </h3>
                      </div>

                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconSurface}`}
                      >
                        <Icon size={21} strokeWidth={1.9} />
                      </div>
                    </div>

                    <div className={`mt-4 border-t pt-3.5 ${dividerBorder}`}>
                      <div className="mb-2 flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-600 tabular-nums">
                          {total > 0 ? `${completed}/${total} دروس (${percent}%)` : "قريباً"}
                        </span>
                        <div className="flex items-center gap-2">
                          {points > 0 && (
                            <span className="text-slate-500 tabular-nums">
                              {points} نقطة
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-white transition-colors whitespace-nowrap ${actionSurface}`}
                          >
                            <span>فتح</span>
                            <ArrowLeft
                              size={13}
                              className="transition-transform group-hover:-translate-x-0.5"
                            />
                          </span>
                        </div>
                      </div>

                      {total > 0 && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
