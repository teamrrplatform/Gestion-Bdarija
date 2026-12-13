import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, ChevronLeft, Clock, Lock } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PaidLessonModal from "../components/PaidLessonModal";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import type { LessonRow, ModuleRow } from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  evaluateLessonAccess,
  isPaidSubscriptionActive,
  type AccessDecisionReason,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  fetchCurrentUserProfile,
  fetchModuleStudentProgress,
  fetchModuleWithLessons,
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
  supabase,
  type StudentProgressRecord,
} from "../lib/supabase";
import { buildLessonPath } from "../lib/lessonSlug";

interface SavedLessonStatus {
  started: boolean;
  completed: boolean;
  score: number;
}

function getLessonStatus(
  record: StudentProgressRecord | undefined,
  totalNodes: number
): SavedLessonStatus {
  if (!record) return { started: false, completed: false, score: 0 };
  const idx = record.current_node_idx ?? 0;
  const score = record.score ?? 0;
  const completed =
    Boolean(record.completed) || (totalNodes > 0 && idx >= totalNodes - 1);
  return {
    started: completed || idx > 0 || score > 0 || record.chat_history.length > 0,
    completed,
    score,
  };
}

export default function ModuleLessons() {
  const { moduleCode } = useParams();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleRow | null>(null);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, StudentProgressRecord>>({});
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedPreview, setLockedPreview] = useState<{
    lesson: LessonRow;
    reason: AccessDecisionReason;
  } | null>(null);

  const loadData = async (showLoader = true) => {
    if (!moduleCode) return;
    if (showLoader) {
      setLoading(true);
    }
    setError("");
    try {
      const [result, progressResult, authUser, profileRes, settingsRes] = await Promise.all([
        fetchModuleWithLessons(moduleCode),
        fetchModuleStudentProgress(moduleCode),
        getAuthenticatedUser(),
        fetchCurrentUserProfile(),
        fetchPlatformAccessSettings(),
      ]);
      setModule(result.module);
      setLessons(result.lessons);
      setIsAuthenticated(Boolean(authUser));
      setUserEmail(authUser?.email ?? profileRes.profile?.email ?? null);
      setUserProfile(profileRes.profile);
      setPlatformSettings(settingsRes.settings);
      const nextMap: Record<string, StudentProgressRecord> = {};
      progressResult.records.forEach((rec) => {
        nextMap[rec.lesson_id] = rec;
      });
      setProgressMap(nextMap);
    } catch {
      setError("وقع خطأ أثناء تحميل دروس هاد الموديل. عاود المحاولة.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(true);

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      void loadData(false);
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [moduleCode]);

  const completedCount = lessons.filter((lesson) =>
    getLessonStatus(progressMap[lesson.id], lesson.content?.nodes?.length ?? 0).completed
  ).length;

  const isModuleUnlocked = isPaidSubscriptionActive(userProfile, moduleCode);

  const hasLockedLessons = lessons.some(
    (lesson) =>
      !evaluateLessonAccess(
        lesson.access_level,
        userProfile,
        platformSettings,
        isAuthenticated,
        moduleCode
      ).allowed
  );

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 py-6 sm:px-6 sm:py-10">
        {/* Clean Breadcrumb */}
        <div className="mb-5 flex items-center text-xs font-semibold text-slate-500 sm:mb-6">
          <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2">
            <Link to="/" className="font-bold text-blue-600 hover:underline">
              الرئيسية
            </Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <Link to="/modules" className="font-bold text-blue-600 hover:underline">
              الموديلات
            </Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <span className="font-mono-num font-extrabold text-slate-900">{moduleCode}</span>
          </nav>
        </div>

        {/* Clean Module Header */}
        <div
          className={`mb-6 rounded-2xl p-4 sm:mb-8 sm:p-6 ${
            isModuleUnlocked
              ? "border-2 border-emerald-400 bg-gradient-to-br from-emerald-200/85 via-emerald-100 to-emerald-50"
              : module?.isExtraTrack ||
                module?.category === "languages" ||
                moduleCode?.toUpperCase() === "FR-PRO" ||
                moduleCode?.toUpperCase() === "EN-PRO"
              ? "border-2 border-amber-400 bg-gradient-to-br from-amber-200/90 via-amber-100/95 to-yellow-100"
              : "border border-blue-200 bg-blue-50/40"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
            <span
              className={`font-mono-num ${
                isModuleUnlocked
                  ? "text-emerald-700"
                  : module?.isExtraTrack || module?.category === "languages"
                  ? "text-amber-800"
                  : "text-blue-600"
              }`}
            >
              {moduleCode}
            </span>
            {module?.categoryLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{module.categoryLabel}</span>
              </>
            )}
            {lessons.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  {completedCount}/{lessons.length} دروس مكتملة
                </span>
              </>
            )}
            {isModuleUnlocked ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-emerald-700">
                  {module?.freeForSubscribers
                    ? "مفعّل مجاناً مع اشتراكك"
                    : "هاد الموديل مفعّل فـ اشتراكك"}
                </span>
              </>
            ) : (
              module?.freeForSubscribers && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-emerald-700">
                    مجاني للمشتركين (خارج المنهج)
                  </span>
                </>
              )
            )}
          </div>

          <h1
            dir={module ? "ltr" : "rtl"}
            className={`mt-2 break-words text-xl font-black sm:text-3xl ${
              module ? "text-right" : ""
            } ${
              isModuleUnlocked
                ? "text-emerald-950"
                : module?.isExtraTrack || module?.category === "languages"
                ? "text-amber-950"
                : "text-blue-950"
            }`}
          >
            {loading ? "جاري التحميل..." : module?.name ?? "الموديل غير موجود"}
          </h1>

          {module?.name_ar && (
            <p
              className={`mt-1 text-base font-bold ${
                isModuleUnlocked
                  ? "text-emerald-700"
                  : module?.isExtraTrack || module?.category === "languages"
                  ? "text-amber-800"
                  : "text-blue-700"
              }`}
            >
              {module.name_ar}
            </p>
          )}
          {module?.description && (
            <p className="mt-1.5 text-xs leading-6 text-slate-600 sm:text-sm">
              {module.description}
            </p>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="min-h-[40px] rounded-lg bg-red-600 px-3.5 py-1.5 text-xs text-white hover:bg-red-700 whitespace-nowrap"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Loading / Empty / Lesson List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : lessons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-6 text-center sm:p-10">
            <BookOpen className="mx-auto mb-3 text-blue-400" size={34} />
            <h2 className="text-base font-extrabold text-slate-800">
              مازال ما كايناش دروس فهاد الموديل حالياً
            </h2>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/module/M104"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                دروس المحاسبة العامة (M104)
              </Link>
              <Link
                to="/modules"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
              >
                رجوع للموديلات
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-bold text-blue-700">
              اختار الدرس باش تبدا:
            </p>
            {lessons.map((lesson, index) => {
              const status = getLessonStatus(
                progressMap[lesson.id],
                lesson.content?.nodes?.length ?? 0
              );
              const decision = evaluateLessonAccess(
                lesson.access_level,
                userProfile,
                platformSettings,
                isAuthenticated,
                moduleCode
              );
              const isLocked = !decision.allowed;

              const lessonMeta = (
                <>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock size={13} />
                    {lesson.duration_min} د
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      lesson.access_level === "paid"
                        ? isLocked
                          ? "font-bold text-amber-700"
                          : "font-bold text-emerald-700"
                        : "font-bold text-emerald-700"
                    }
                  >
                    {lesson.access_level === "paid"
                      ? isLocked
                        ? "غير مجاني · للمشتركين"
                        : "مفتوح"
                      : "مباشر"}
                  </span>
                  <span aria-hidden="true">·</span>
                  {status.completed ? (
                    <span className="font-bold text-emerald-700 tabular-nums">
                      مكتمل ({status.score} نقطة)
                    </span>
                  ) : status.started ? (
                    <span className="font-bold text-blue-600">قيد المتابعة</span>
                  ) : isLocked ? (
                    <span>متاح بعد الانضمام</span>
                  ) : (
                    <span>جاهز</span>
                  )}
                </>
              );

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    if (isLocked) {
                      setLockedPreview({ lesson, reason: decision.reason });
                      return;
                    }
                    navigate(buildLessonPath(moduleCode || lesson.module_code, lesson));
                  }}
                  className={`group flex w-full flex-col gap-3 rounded-2xl border p-4 text-right transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${
                    isLocked
                      ? "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                      : "border-blue-200 bg-blue-50/35 hover:border-blue-400 hover:bg-blue-50/75"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono-num text-sm font-bold sm:h-12 sm:w-12 sm:rounded-xl sm:text-base ${
                        isLocked
                          ? "bg-slate-100 text-slate-500"
                          : status.completed
                          ? "bg-emerald-600 text-white"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {isLocked ? (
                        <Lock size={17} className="sm:h-5 sm:w-5" />
                      ) : status.completed ? (
                        <CheckCircle2 size={18} className="sm:h-[22px] sm:w-[22px]" />
                      ) : (
                        index + 1
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2
                        dir="ltr"
                        className="text-right text-[15px] font-extrabold leading-snug text-blue-900 transition-colors group-hover:text-blue-600 sm:text-base"
                      >
                        {lesson.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {lesson.subtitle_darija}
                      </p>
                      <div className="mt-2 hidden flex-wrap items-center gap-2 text-xs text-slate-500 sm:flex">
                        {lessonMeta}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 sm:shrink-0 sm:border-t-0 sm:pt-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 sm:hidden">
                      {lessonMeta}
                    </div>
                    <div
                      className={`flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap sm:gap-1.5 sm:px-3.5 sm:py-2 ${
                        isLocked
                          ? "bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white"
                          : status.completed
                          ? "bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white"
                          : "bg-blue-600 text-white group-hover:bg-blue-700"
                      }`}
                    >
                      <span>
                        {isLocked
                          ? "انضمام"
                          : status.completed
                          ? "مراجعة"
                          : status.started
                          ? "متابعة"
                          : "ابدأ"}
                      </span>
                      <ChevronLeft
                        size={15}
                        className="transition-transform group-hover:-translate-x-0.5 sm:h-4 sm:w-4"
                      />
                    </div>
                  </div>
                </button>
              );
            })}

            {hasLockedLessons && (
              <div className="pt-4">
                <SubscribeInviteCard
                  variant="banner"
                  moduleCode={moduleCode}
                  moduleName={module?.name_ar}
                  settings={platformSettings}
                  userEmail={userEmail}
                  userName={userProfile?.full_name}
                  isAuthenticated={isAuthenticated}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />

      <PaidLessonModal
        lesson={lockedPreview?.lesson ?? null}
        reason={lockedPreview?.reason}
        moduleCode={moduleCode}
        moduleName={module?.name_ar}
        settings={platformSettings}
        userEmail={userEmail}
        userName={userProfile?.full_name}
        isAuthenticated={isAuthenticated}
        onClose={() => setLockedPreview(null)}
      />
    </div>
  );
}
