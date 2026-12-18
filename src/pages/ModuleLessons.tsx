import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Gift,
  Loader2,
  Lock,
  Tag,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PaidLessonModal from "../components/PaidLessonModal";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import type { LessonRow, ModuleRow } from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  evaluateLessonAccess,
  getModulePriceDetails,
  isPaidSubscriptionActive,
  type AccessDecisionReason,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import { prefetchRoute, warmStudentRoutes } from "../lib/routePrefetch";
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
  const [retrying, setRetrying] = useState(false);
  const [delayedOpeningLessonId, setDelayedOpeningLessonId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [lockedPreview, setLockedPreview] = useState<{
    lesson: LessonRow;
    reason: AccessDecisionReason;
  } | null>(null);

  const loadData = async (showLoader = true) => {
    if (!moduleCode) return;
    if (showLoader) {
      setLoading(true);
    } else {
      setRetrying(true);
    }
    setError("");
    try {
      const [result, progressResult, authUser, profileRes, settingsRes] = await Promise.all([
        fetchModuleWithLessons(moduleCode),
        fetchModuleStudentProgress(moduleCode, { includeChatHistory: false }),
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
      setError("تعذر تحميل دروس هذا الموديل حالياً. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.");
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  };

  useEffect(() => {
    void loadData(true);
    const prefetchTimer = window.setTimeout(() => {
      warmStudentRoutes();
    }, 1500);

    if (!supabase) {
      return () => {
        window.clearTimeout(prefetchTimer);
      };
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      void loadData(false);
    });
    return () => {
      window.clearTimeout(prefetchTimer);
      subscription.unsubscribe();
    };
  }, [moduleCode]);

  const completedCount = lessons.filter((lesson) =>
    getLessonStatus(progressMap[lesson.id], lesson.content?.nodes?.length ?? 0).completed
  ).length;

  const isModuleUnlocked = isPaidSubscriptionActive(userProfile, moduleCode);
  const priceDetails = getModulePriceDetails(moduleCode, platformSettings);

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
          className={`mb-6 rounded-2xl p-4 text-white shadow-sm sm:mb-8 sm:p-6 ${
            isModuleUnlocked
              ? "border border-emerald-700/30 bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900"
              : module?.isExtraTrack ||
                module?.category === "languages" ||
                moduleCode?.toUpperCase() === "FR-PRO" ||
                moduleCode?.toUpperCase() === "EN-PRO"
              ? "border border-amber-700/30 bg-gradient-to-br from-amber-700 via-amber-800 to-slate-900"
              : "border border-blue-900/20 bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/80">
            <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono-num text-white">
              {moduleCode}
            </span>
            {module?.categoryLabel && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="text-white/90">{module.categoryLabel}</span>
              </>
            )}
            {lessons.length > 0 && (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="font-bold text-emerald-200 tabular-nums">
                  {completedCount}/{lessons.length} دروس مكتملة
                </span>
              </>
            )}
            {isModuleUnlocked ? (
              <>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="font-bold text-emerald-200">
                  {module?.freeForSubscribers
                    ? "متاح مجاناً مع اشتراكك"
                    : "هذا الموديل مفعّل في حسابك"}
                </span>
              </>
            ) : (
              module?.freeForSubscribers && (
                <>
                  <span aria-hidden="true" className="text-white/40">·</span>
                  <span className="font-bold text-amber-200">
                    متاح للمشتركين · خارج المنهج
                  </span>
                </>
              )
            )}
          </div>

          <h1
            dir={module ? "ltr" : "rtl"}
            className={`mt-2.5 break-words text-xl font-black text-white sm:text-3xl ${
              module ? "text-right" : ""
            }`}
          >
            {loading ? "جاري التحميل..." : module?.name ?? "الموديل غير موجود"}
          </h1>

          {module?.description && (
            <p className="mt-1.5 text-xs leading-6 text-white/80 sm:text-sm">
              {module.description}
            </p>
          )}

          {!isModuleUnlocked && priceDetails && (
            <div className="mt-4 inline-flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-amber-300/35 bg-slate-950/30 px-2.5 py-1.5 shadow-sm backdrop-blur-sm whitespace-nowrap sm:gap-2.5 sm:px-3.5 sm:py-2">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-white/90 sm:text-xs">
                <Tag size={12} className="shrink-0 text-amber-300 sm:h-[13px] sm:w-[13px]" />
                <span>ثمن الموديل:</span>
              </span>
              <span className="shrink-0 font-mono-num text-xs font-black text-amber-300 sm:text-base">
                {priceDetails.currentLabel}
              </span>
              {priceDetails.originalLabel && (
                <span className="shrink-0 font-mono-num text-[10px] font-bold text-rose-200/75 line-through decoration-rose-400 sm:text-xs">
                  {priceDetails.originalLabel}
                </span>
              )}
              {!priceDetails.isFree && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-white/35">
                    ·
                  </span>
                  <span className="shrink-0 rounded-md border border-emerald-300/30 bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200 sm:px-2 sm:text-xs">
                    أداء مرة واحدة
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            <span>{error}</span>
            <button
              type="button"
              disabled={retrying}
              onClick={() => void loadData(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
            >
              {retrying && <Loader2 size={13} className="animate-spin" />}
              <span>{retrying ? "جاري المحاولة..." : "إعادة المحاولة"}</span>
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
              لا توجد دروس منشورة في هذا الموديل حالياً
            </h2>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/module/M104"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                استكشاف دروس المحاسبة العامة (M104)
              </Link>
              <Link
                to="/modules"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
              >
                الرجوع إلى الموديلات
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-bold text-blue-700">
              اختر الدرس الذي تود البدء به:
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
                        ? "ضمن الاشتراك"
                        : "مفتوح"
                      : "مفتوح"}
                  </span>
                  <span aria-hidden="true">·</span>
                  {status.completed ? (
                    <span className="font-bold text-emerald-700 tabular-nums">
                      مكتمل ({status.score} نقطة)
                    </span>
                  ) : status.started ? (
                    <span className="font-bold text-blue-600">قيد المتابعة</span>
                  ) : isLocked ? (
                    <span>متاح للمشتركين</span>
                  ) : (
                    <span>جاهز للبدء</span>
                  )}
                </>
              );

              const isFreeLesson = lesson.access_level !== "paid" && !isLocked;
              const isOpening = delayedOpeningLessonId === lesson.id;
              const lessonPath = buildLessonPath(moduleCode || lesson.module_code, lesson);

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onPointerEnter={() => {
                    if (!isLocked) prefetchRoute(lessonPath);
                  }}
                  onTouchStart={() => {
                    if (!isLocked) prefetchRoute(lessonPath);
                  }}
                  onFocus={() => {
                    if (!isLocked) prefetchRoute(lessonPath);
                  }}
                  onClick={() => {
                    if (isLocked) {
                      setLockedPreview({ lesson, reason: decision.reason });
                      return;
                    }
                    prefetchRoute(lessonPath);
                    const timer = window.setTimeout(() => {
                      setDelayedOpeningLessonId(lesson.id);
                    }, 200);
                    navigate(lessonPath);
                    window.setTimeout(() => window.clearTimeout(timer), 3000);
                  }}
                  className={`group relative flex w-full items-center justify-between gap-2.5 overflow-hidden rounded-2xl border p-3.5 pl-11 text-right transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:gap-4 sm:p-5 sm:pl-14 ${
                    isLocked
                      ? "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                      : "border-blue-200/90 bg-white shadow-2xs hover:border-blue-400 hover:bg-blue-50/40"
                  }`}
                >
                  {isFreeLesson && (
                    <span
                      aria-label="درس مجاني"
                      className="pointer-events-none absolute top-[9px] -left-[27px] z-10 flex w-[96px] -rotate-45 items-center justify-center gap-1 bg-gradient-to-r from-rose-600 via-pink-500 to-amber-500 py-[3px] text-[10px] font-black tracking-wide text-white shadow-sm"
                    >
                      <Gift size={11} className="shrink-0" />
                      <span>مجاني</span>
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-bold sm:h-12 sm:w-12 sm:rounded-xl sm:text-base ${
                        isLocked
                          ? "bg-slate-100 text-slate-500"
                          : status.completed
                          ? "bg-emerald-600 text-white"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {isLocked ? (
                        <Lock size={15} className="sm:h-5 sm:w-5" />
                      ) : status.completed ? (
                        <CheckCircle2 size={16} className="sm:h-[22px] sm:w-[22px]" />
                      ) : (
                        index + 1
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2
                        dir="ltr"
                        className="break-words text-right text-sm font-extrabold leading-snug text-blue-900 transition-colors group-hover:text-blue-600 sm:text-base"
                      >
                        {lesson.title}
                      </h2>
                      <p className="mt-1 hidden text-xs leading-relaxed text-slate-600 sm:block sm:text-sm">
                        {lesson.subtitle_darija}
                      </p>
                      <div className="mt-2 hidden flex-wrap items-center gap-2 text-xs text-slate-500 sm:flex">
                        {lessonMeta}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap sm:min-h-[38px] sm:gap-1.5 sm:px-3.5 sm:py-2 ${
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
                    {isOpening ? (
                      <Loader2 size={14} className="animate-spin sm:h-4 sm:w-4" />
                    ) : (
                      <ChevronLeft
                        size={14}
                        className="transition-transform group-hover:-translate-x-0.5 sm:h-4 sm:w-4"
                      />
                    )}
                  </div>
                </button>
              );
            })}

            {hasLockedLessons && (
              <div className="pt-4">
                <SubscribeInviteCard
                  variant="banner"
                  moduleCode={moduleCode}
                  moduleName={module?.name}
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
        moduleName={module?.name}
        settings={platformSettings}
        userEmail={userEmail}
        userName={userProfile?.full_name}
        isAuthenticated={isAuthenticated}
        onClose={() => setLockedPreview(null)}
      />
    </div>
  );
}
