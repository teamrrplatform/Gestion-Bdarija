import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Calculator,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Gift,
  Globe,
  Languages,
  Laptop,
  Loader2,
  Megaphone,
  Monitor,
  Scale,
  Tag,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import {
  LESSONS_CATALOG,
  MODULES_CATALOG,
  type ModuleCategory,
  type ModuleRow,
} from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  getModulePriceDetails,
  isPaidSubscriptionActive,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import { prefetchRoute, warmStudentRoutes } from "../lib/routePrefetch";
import {
  fetchCurrentUserProfile,
  fetchModules,
  fetchPlatformAccessSettings,
  fetchPublishedLessonCounts,
  isSupabaseConfigured,
  peekCurrentUserProfileCache,
  peekModulesCache,
  peekPlatformAccessSettingsCache,
  peekPublishedLessonCountsCache,
  supabase,
} from "../lib/supabase";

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

export default function Modules() {
  const initialModules = peekModulesCache();
  const initialCounts = peekPublishedLessonCountsCache();
  const initialProfile = peekCurrentUserProfileCache();
  const initialSettings = peekPlatformAccessSettingsCache();
  const hasWarmData =
    !isSupabaseConfigured || (initialCounts !== null && initialProfile !== undefined);

  const [modules, setModules] = useState<ModuleRow[]>(initialModules ?? MODULES_CATALOG);
  const [lessonCounts, setLessonCounts] = useState<Record<string, number>>(() => {
    if (initialCounts) return initialCounts;
    const initial: Record<string, number> = {};
    LESSONS_CATALOG.forEach((lesson) => {
      initial[lesson.module_code] = (initial[lesson.module_code] ?? 0) + 1;
    });
    return initial;
  });
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(
    initialProfile ?? null
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    initialSettings ?? DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(!hasWarmData);
  const [delayedOpeningCode, setDelayedOpeningCode] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const prefetchTimer = window.setTimeout(() => {
      warmStudentRoutes();
    }, 1500);
    const loadModulesPage = () => {
      Promise.all([
        fetchModules(),
        fetchPublishedLessonCounts(),
        fetchCurrentUserProfile(),
        fetchPlatformAccessSettings(),
      ])
        .then(([data, counts, profileRes, settingsRes]) => {
          if (!mounted) return;
          if (data.length > 0) {
            setModules(data);
          }
          setLessonCounts(counts);
          setUserProfile(profileRes.profile);
          setPlatformSettings(settingsRes.settings);
        })
        .finally(() => {
          if (mounted) {
            setLoading(false);
          }
        });
    };

    loadModulesPage();

    if (!supabase) {
      return () => {
        mounted = false;
        window.clearTimeout(prefetchTimer);
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      loadModulesPage();
    });

    return () => {
      mounted = false;
      window.clearTimeout(prefetchTimer);
      subscription.unsubscribe();
    };
  }, []);

  const getLessonCount = (code: string) => lessonCounts[code] ?? 0;

  const sortByReady = (list: ModuleRow[]) =>
    [...list].sort((a, b) => {
      const countA = lessonCounts[a.code] ?? 0;
      const countB = lessonCounts[b.code] ?? 0;
      if (countA > 0 && countB === 0) return -1;
      if (countA === 0 && countB > 0) return 1;
      return 0;
    });

  const academicModules = useMemo(
    () => sortByReady(modules.filter((m) => !m.isExtraTrack && m.category !== "languages")),
    [modules, lessonCounts]
  );

  const extraModules = useMemo(
    () => sortByReady(modules.filter((m) => m.isExtraTrack || m.category === "languages")),
    [modules, lessonCounts]
  );

  const renderModuleCard = (module: ModuleRow) => {
    const Icon = iconComponents[module.icon as keyof typeof iconComponents] ?? BookOpen;
    const accent = categoryAccentMap[module.category] ?? categoryAccentMap.management;
    const lessonsCount = getLessonCount(module.code);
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
    const priceDetails = getModulePriceDetails(module.code, platformSettings);
    const isGreenModule = isUnlocked || (!isExtra && lessonsCount > 0);
    const showSubscribersFreeRibbon = Boolean(module.freeForSubscribers) && !isUnlocked;
    const showTryFreeRibbon =
      lessonsCount > 0 && !isUnlocked && !showSubscribersFreeRibbon;
    const hasCornerRibbon = showSubscribersFreeRibbon || showTryFreeRibbon;

    const cardSurface = isGreenModule
      ? "border-2 border-emerald-500 bg-gradient-to-br from-emerald-200 via-emerald-100 to-emerald-50 shadow-xs hover:border-emerald-600 hover:from-emerald-200 hover:to-emerald-100 focus-visible:outline-emerald-600"
      : isExtra
      ? "border-2 border-amber-500 bg-gradient-to-br from-amber-200 via-amber-100 to-yellow-100 shadow-xs hover:border-amber-600 hover:from-amber-300/70 hover:to-amber-100 focus-visible:outline-amber-600"
      : "border border-blue-200 bg-white hover:border-blue-400 hover:bg-blue-50/45 focus-visible:outline-blue-600";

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
      : "text-blue-950 group-hover:text-blue-600";

    const arrowColor = isGreenModule
      ? "text-emerald-700 group-hover:text-emerald-950"
      : isExtra
      ? "text-amber-700 group-hover:text-amber-950"
      : "text-slate-400 group-hover:text-blue-600";

    const isOpening = delayedOpeningCode === module.code;
    const modulePath = `/module/${module.code}`;

    return (
      <button
        key={module.code}
        type="button"
        onPointerEnter={() => prefetchRoute(modulePath)}
        onTouchStart={() => prefetchRoute(modulePath)}
        onFocus={() => prefetchRoute(modulePath)}
        onClick={() => {
          prefetchRoute(modulePath);
          const timer = window.setTimeout(() => {
            setDelayedOpeningCode(module.code);
          }, 200);
          navigate(modulePath);
          window.setTimeout(() => window.clearTimeout(timer), 3000);
        }}
        className={`group relative flex min-h-[76px] items-center gap-3 overflow-hidden rounded-xl p-3.5 text-right transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-3.5 ${
          showSubscribersFreeRibbon
            ? "pl-11 sm:pl-12"
            : hasCornerRibbon
            ? "pl-9 sm:pl-10"
            : ""
        } ${cardSurface}`}
      >
        {showSubscribersFreeRibbon && (
          <span
            aria-label="مجاني للمشتركين"
            className="pointer-events-none absolute top-[18px] -left-[35px] z-10 flex w-[136px] -rotate-45 items-center justify-center gap-1 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 py-[3px] text-[8.5px] font-black text-white shadow-sm whitespace-nowrap"
          >
            <Gift size={9.5} className="shrink-0" />
            <span>مجاني للمشتركين</span>
          </span>
        )}
        {showTryFreeRibbon && (
          <span
            aria-label="جرّب مجاناً"
            className="pointer-events-none absolute top-[13px] -left-[30px] z-10 flex w-[114px] -rotate-45 items-center justify-center gap-1 bg-gradient-to-r from-rose-600 via-pink-500 to-amber-500 py-[3px] text-[9.5px] font-black text-white shadow-sm whitespace-nowrap"
          >
            <Gift size={10} className="shrink-0" />
            <span>جرّب مجاناً</span>
          </span>
        )}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 ${iconSurface}`}
        >
          <Icon size={19} strokeWidth={1.9} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
            <span className={`font-mono-num ${codeColor}`}>{module.code}</span>
            <span
              className={
                isGreenModule
                  ? "text-emerald-400"
                  : isExtra
                  ? "text-amber-400"
                  : "text-slate-300"
              }
              aria-hidden="true"
            >
              ·
            </span>
            {lessonsCount > 0 ? (
              <span
                className={`inline-flex items-center gap-1 tabular-nums ${
                  isGreenModule
                    ? "text-emerald-900"
                    : isExtra
                    ? "text-amber-900"
                    : "text-emerald-700"
                }`}
              >
                <CheckCircle2 size={12} />
                {lessonsCount} {lessonsCount === 1 ? "درس" : "دروس"}
              </span>
            ) : (
              <span className={isExtra && !isGreenModule ? "text-amber-800/80" : "text-slate-400"}>
                قريباً
              </span>
            )}
            {isUnlocked && (
              <>
                <span className="text-emerald-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-emerald-800">مفعّل</span>
              </>
            )}
          </div>

          <h2
            dir="ltr"
            className={`mt-1 line-clamp-2 text-right text-sm font-black leading-snug transition-colors sm:truncate sm:text-[15px] ${titleColor}`}
          >
            {module.name}
          </h2>

          {priceDetails && !isUnlocked && (
            <div
              className={`mt-2.5 flex flex-nowrap items-center justify-between gap-1.5 overflow-x-auto rounded-lg border px-2.5 py-1.5 whitespace-nowrap ${
                isGreenModule
                  ? "border-emerald-300/80 bg-white/85"
                  : isExtra
                  ? "border-amber-300/80 bg-white/85"
                  : "border-blue-100 bg-blue-50/55"
              }`}
            >
              <div className="flex shrink-0 items-baseline gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 font-mono-num text-[11px] font-black sm:text-sm ${
                    isGreenModule
                      ? "text-emerald-800"
                      : isExtra
                      ? "text-amber-900"
                      : "text-blue-700"
                  }`}
                >
                  <Tag size={11} className="shrink-0 opacity-80 sm:h-3 sm:w-3" />
                  <span>{priceDetails.currentLabel}</span>
                </span>
                {priceDetails.originalLabel && (
                  <span className="font-mono-num text-[10px] font-bold text-slate-400 line-through decoration-rose-400/80 sm:text-[11px]">
                    {priceDetails.originalLabel}
                  </span>
                )}
              </div>
              {!priceDetails.isFree && (
                <span
                  className={`shrink-0 text-[10px] font-extrabold sm:text-[11px] ${
                    isGreenModule
                      ? "text-emerald-700"
                      : isExtra
                      ? "text-amber-800"
                      : "text-slate-600"
                  }`}
                >
                  أداء مرة واحدة
                </span>
              )}
            </div>
          )}
        </div>

        {isOpening ? (
          <Loader2 size={16} className={`shrink-0 animate-spin ${arrowColor}`} />
        ) : (
          <ArrowLeft
            size={16}
            className={`shrink-0 transition-transform group-hover:-translate-x-0.5 ${arrowColor}`}
          />
        )}
      </button>
    );
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-6 sm:px-6 sm:py-9">
        {/* Clean Breadcrumb */}
        <div className="mb-4 flex items-center text-xs font-semibold text-slate-500">
          <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2">
            <Link to="/" className="font-bold text-blue-600 hover:underline">
              الرئيسية
            </Link>
            <ChevronLeft size={14} aria-hidden="true" />
            <span className="font-extrabold text-slate-900">الموديلات</span>
          </nav>
        </div>

        {/* Clean Header */}
        <div className="mb-6 flex flex-col justify-between gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-black text-slate-900 sm:text-3xl">
              الموديلات والمسارات ({modules.length})
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              اختر الموديل المناسب لك للاطلاع على الدروس المتاحة وبدء المراجعة.
            </p>
          </div>
        </div>

        {/* Curriculum Modules Grid */}
        {loading ? (
          <section aria-label="جاري تحميل الموديلات">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 rounded bg-slate-100" />
                    <div className="h-3.5 w-40 rounded bg-slate-200/80" />
                    <div className="h-3 w-28 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section aria-label="الموديلات الدراسية">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {academicModules.map(renderModuleCard)}
              </div>
            </section>

            {/* Non-Curriculum Professional Languages Section */}
            {extraModules.length > 0 && (
              <section aria-label="اللغات المهنية خارج المنهج" className="mt-9">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <h2 className="text-lg font-black text-slate-900 sm:text-xl">
                      اللغات المهنية من الصفر ({extraModules.length})
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      مسارات إضافية خارج المنهج الدراسي لتطوير مهارات التواصل المهني — مسار الفرنسية المهنية متاح مجاناً لكل مشترك.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {extraModules.map(renderModuleCard)}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
