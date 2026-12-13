import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Languages,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MeetShowcaseModal from "../components/MeetShowcaseModal";
import CohortsShowcaseModal from "../components/CohortsShowcaseModal";
import PlatformContentModal from "../components/PlatformContentModal";
import {
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  fetchAllStudentProgress,
  fetchCurrentUserProfile,
  fetchPlatformAccessSettings,
  peekCurrentUserProfileCache,
  peekPlatformAccessSettingsCache,
} from "../lib/supabase";

type JourneyAction = "modules" | "cohorts" | "meet";

interface HeroJourneyStep {
  id: string;
  num: string;
  kicker: string;
  title: string;
  caption: string;
  summary: string;
  actionLabel?: string;
  actionType?: JourneyAction;
  icon: typeof HelpCircle;
  nodeStyle: string;
  kickerStyle: string;
  cardStyle: string;
  titleStyle: string;
}

const HERO_JOURNEY_STEPS: HeroJourneyStep[] = [
  {
    id: "problem",
    num: "01",
    kicker: "نقطة البداية",
    title: "تشتّت المصادر؟",
    caption: "المراجعة بوحدك أحياناً صعيبة",
    summary:
      "كثرة الملخصات والمصطلحات التقنية بالفرنسية كتخلي الفهم صعيب إلا ما كانش معاك توجيه واضح.",
    icon: HelpCircle,
    nodeStyle: "bg-rose-50 text-rose-600 ring-1 ring-rose-200",
    kickerStyle: "text-rose-600",
    cardStyle: "border-slate-200/90 bg-white",
    titleStyle: "text-slate-900",
  },
  {
    id: "lessons",
    num: "02",
    kicker: "الفهم",
    title: "دروس مبسّطة ومرتبة",
    caption: "بالدارجة + مصطلحات رسمية",
    summary:
      "شرح هادئ بالدارجة مع الحفاظ على المصطلحات الأكاديمية بالفرنسية، أمثلة تطبيقية وتمارين مصححة.",
    actionLabel: "تصفح الموديلات",
    actionType: "modules",
    icon: BookOpen,
    nodeStyle: "bg-blue-50 text-blue-600 ring-1 ring-blue-200",
    kickerStyle: "text-blue-600",
    cardStyle: "border-slate-200/90 bg-white",
    titleStyle: "text-slate-900",
  },
  {
    id: "cohorts",
    num: "03",
    kicker: "المواكبة",
    title: "مجموعات مراجعة مصغّرة",
    caption: "فوج 5 متدربين",
    summary:
      "أفواج صغيرة للتفاعل المباشر، طرح الأسئلة بأريحية، وتصحيح التمارين فـ حصص Google Meet.",
    actionLabel: "تعرف على الأفواج",
    actionType: "cohorts",
    icon: Users,
    nodeStyle: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    kickerStyle: "text-emerald-700",
    cardStyle: "border-slate-200/90 bg-white",
    titleStyle: "text-slate-900",
  },
  {
    id: "languages",
    num: "04",
    kicker: "التواصل المهني",
    title: "تطوير اللغات المهنية",
    caption: "فرنسية + إنجليزية",
    summary:
      "تدريب عملي على لغة المقاولة، كتابة الإيميلات المهنية، والاستعداد لمقابلات الشغل بهدوء وثقة.",
    actionLabel: "تفاصيل الحصص",
    actionType: "meet",
    icon: Languages,
    nodeStyle: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    kickerStyle: "text-amber-700",
    cardStyle: "border-slate-200/90 bg-white",
    titleStyle: "text-slate-900",
  },
  {
    id: "goal",
    num: "05",
    kicker: "الثمرة",
    title: "ثقة أكبر في المسار",
    caption: "استعداد للامتحان وسوق الشغل",
    summary:
      "فهم عملي كيعاونك فـ فروض وامتحانات التكوين المهني، وكيوجدك لممارسة مهنة التسيير بثقة.",
    icon: Trophy,
    nodeStyle:
      "bg-gradient-to-br from-emerald-600 to-blue-600 text-white shadow-sm",
    kickerStyle: "text-emerald-700",
    cardStyle:
      "border-emerald-300/80 bg-gradient-to-b from-emerald-50/60 via-white to-white",
    titleStyle: "text-emerald-900",
  },
];

const HOME_PROGRESS_CACHE_KEY = "gb_home_has_progress";

function readCachedProgressFlag(): boolean {
  try {
    return sessionStorage.getItem(HOME_PROGRESS_CACHE_KEY) === "1";
  } catch {
    return false;
  }
}

export default function Home() {
  const cachedProfile = peekCurrentUserProfileCache();
  const cachedSettings = peekPlatformAccessSettingsCache();

  const [hasProgress, setHasProgress] = useState<boolean>(readCachedProgressFlag);
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(
    cachedProfile ?? null
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    cachedSettings ?? DEFAULT_PLATFORM_SETTINGS
  );
  const [isMeetModalOpen, setIsMeetModalOpen] = useState(false);
  const [isCohortsModalOpen, setIsCohortsModalOpen] = useState(false);
  const [isContentModalOpen, setIsContentModalOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchAllStudentProgress(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]).then(([progressResult, profileRes, settingsRes]) => {
      if (!mounted) return;
      const nextHasProgress =
        progressResult.authenticated && progressResult.records.length > 0;
      setHasProgress(nextHasProgress);
      setUserProfile(profileRes.profile);
      setPlatformSettings(settingsRes.settings);
      try {
        sessionStorage.setItem(
          HOME_PROGRESS_CACHE_KEY,
          nextHasProgress ? "1" : "0"
        );
      } catch {
        // Ignore storage restrictions
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex flex-1 flex-col justify-center">
        {/* COMPACT RESUME STRIP ONLY WHEN STUDENT HAS SAVED PROGRESS */}
        {hasProgress && (
          <section className="border-b border-blue-200 bg-blue-50/75">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-950">
                <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
                <span>مرحبا بيك من جديد، تقدمك فالدروس محفوظ.</span>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                متابعة التعلم
                <ArrowLeft size={14} />
              </Link>
            </div>
          </section>
        )}

        {/* HERO SECTION (COMPACT SINGLE-VIEWPORT ENTRY) */}
        <section className="relative flex-1 overflow-hidden bg-gradient-to-b from-blue-50/85 via-white to-slate-50">
          {/* Subtle Architectural Grid & Ambient Wash */}
          <div
            aria-hidden="true"
            className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_35%,transparent_78%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-4xl bg-gradient-to-b from-blue-200/30 via-emerald-100/20 to-transparent blur-3xl"
          />

          <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-3.5 py-8 text-center sm:px-6 sm:py-14">
            <h1
              dir="ltr"
              className="animate-hero-in mx-auto max-w-4xl text-balance text-3xl font-black leading-[1.15] tracking-tight text-slate-950 sm:text-5xl"
            >
              Gestion <span className="text-blue-600">Bdarija</span>
            </h1>

            <p
              style={{ animationDelay: "110ms" }}
              className="animate-hero-in mx-auto mt-3 max-w-2xl text-sm font-semibold leading-relaxed text-slate-600 sm:text-base"
            >
              دروس وتمارين مبسّطة بالدارجة والمصطلحات المهنية باش تفهم مواد التسيير، المحاسبة، واللغات خطوة بخطوة، وتحضّر بثقة للامتحان وسوق الشغل.
            </p>

            <div
              style={{ animationDelay: "150ms" }}
              className="animate-hero-in mx-auto mt-6 grid w-full max-w-md grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-3"
            >
              <Link
                to="/modules"
                className="group inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 active:scale-[0.98] min-[360px]:col-span-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-7 sm:text-base"
              >
                <span>ابدأ التعلم</span>
                <ArrowLeft
                  size={18}
                  className="transition-transform duration-200 group-hover:-translate-x-0.5"
                />
              </Link>

              <button
                type="button"
                onClick={() => setIsCohortsModalOpen(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition-colors duration-200 hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.98] whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <Users size={16} className="shrink-0 text-blue-600" />
                <span>أفواج المراجعة</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMeetModalOpen(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-amber-300 shadow-xs transition-colors duration-200 hover:border-amber-300 hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <Video size={16} className="shrink-0 text-blue-400" />
                <span>حصص Google Meet</span>
              </button>

              <button
                type="button"
                onClick={() => setIsContentModalOpen(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors duration-200 hover:border-blue-400 hover:bg-blue-50/40 hover:text-slate-950 active:scale-[0.98] min-[360px]:col-span-2 whitespace-nowrap sm:px-5 sm:text-sm"
              >
                <BookOpen size={16} className="shrink-0 text-emerald-600" />
                <span>نظرة على المحتوى</span>
              </button>
            </div>

            {/* LEARNING ROADMAP & PLATFORM SUMMARY (Mobile Vertical Timeline -> Desktop 5-Step Flow) */}
            <section
              aria-label="خارطة التعلم وملخص المنصة"
              style={{ animationDelay: "200ms" }}
              className="animate-hero-in mx-auto mt-10 w-full text-right"
            >
              <div className="mb-5 flex flex-col items-start justify-between gap-1 border-b border-slate-200/80 pb-3.5 sm:flex-row sm:items-end sm:gap-4">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wide text-blue-700 sm:text-xs">
                    مسار التعلم · 5 خطوات واضحة
                  </p>
                  <h2 className="mt-1 text-lg font-black text-slate-950 sm:text-xl">
                    رفقة تعليمية تمشي معاك من الفهم الأول حتى الاستعداد المهني
                  </h2>
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  خطوات عملية كتنظم ليك المراجعة بلا تشتت
                </p>
              </div>

              {/* Mobile & Tablet Vertical Roadmap (< lg) */}
              <div className="relative space-y-3 lg:hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-6 bottom-6 right-[21px] w-px bg-gradient-to-b from-rose-200 via-blue-200 to-emerald-400"
                />

                {HERO_JOURNEY_STEPS.map((step, index) => {
                  const StepIcon = step.icon;
                  const isLast = index === HERO_JOURNEY_STEPS.length - 1;
                  return (
                    <div
                      key={step.id}
                      className="relative flex items-stretch gap-3"
                    >
                      <div className="relative z-10 flex shrink-0 flex-col items-center pt-3">
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-xl ${step.nodeStyle}`}
                        >
                          <StepIcon size={20} />
                        </span>
                        {!isLast && (
                          <ArrowDown
                            size={13}
                            aria-hidden="true"
                            className="mt-1.5 text-slate-300"
                          />
                        )}
                      </div>

                      <div
                        className={`min-w-0 flex-1 rounded-2xl border p-3.5 shadow-2xs sm:p-4 ${step.cardStyle}`}
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-extrabold">
                          <span className={`font-mono-num tabular-nums ${step.kickerStyle}`}>
                            {step.num}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className={step.kickerStyle}>{step.kicker}</span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="font-bold text-slate-500">
                            {step.caption}
                          </span>
                        </div>

                        <h3 className={`mt-1 text-base font-black ${step.titleStyle}`}>
                          {step.title}
                        </h3>

                        <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600">
                          {step.summary}
                        </p>

                        {step.actionLabel && step.actionType === "modules" && (
                          <Link
                            to="/modules"
                            className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-extrabold text-blue-700 hover:underline"
                          >
                            <span>{step.actionLabel}</span>
                            <ArrowLeft size={14} />
                          </Link>
                        )}
                        {step.actionLabel && step.actionType === "cohorts" && (
                          <button
                            type="button"
                            onClick={() => setIsCohortsModalOpen(true)}
                            className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:underline"
                          >
                            <span>{step.actionLabel}</span>
                            <ArrowLeft size={14} />
                          </button>
                        )}
                        {step.actionLabel && step.actionType === "meet" && (
                          <button
                            type="button"
                            onClick={() => setIsMeetModalOpen(true)}
                            className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-extrabold text-amber-700 hover:underline"
                          >
                            <span>{step.actionLabel}</span>
                            <ArrowLeft size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop 5-Column Connected Roadmap (>= lg) */}
              <div className="relative hidden lg:block">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[22px] right-12 left-12 h-px bg-gradient-to-l from-rose-200 via-blue-200 to-emerald-400"
                />

                <div className="grid grid-cols-5 items-stretch gap-3.5">
                  {HERO_JOURNEY_STEPS.map((step) => {
                    const StepIcon = step.icon;
                    return (
                      <div
                        key={step.id}
                        className="relative flex flex-col items-center text-right"
                      >
                        <div className="relative z-10 mb-3 flex items-center justify-center">
                          <span
                            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 hover:scale-105 ${step.nodeStyle}`}
                          >
                            <StepIcon size={20} />
                          </span>
                        </div>

                        <div
                          className={`flex w-full flex-1 flex-col justify-between rounded-2xl border p-4 shadow-2xs transition-colors duration-200 hover:border-blue-300 ${step.cardStyle}`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                              <span className={`font-mono-num tabular-nums ${step.kickerStyle}`}>
                                {step.num}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className={step.kickerStyle}>{step.kicker}</span>
                            </div>

                            <h3 className={`mt-1.5 text-sm font-black ${step.titleStyle}`}>
                              {step.title}
                            </h3>
                            <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">
                              {step.caption}
                            </p>
                            <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600">
                              {step.summary}
                            </p>
                          </div>

                          {step.actionLabel && step.actionType === "modules" && (
                            <Link
                              to="/modules"
                              className="mt-3 inline-flex items-center gap-1 border-t border-slate-100 pt-2.5 text-[11.5px] font-extrabold text-blue-700 hover:underline"
                            >
                              <span>{step.actionLabel}</span>
                              <ArrowLeft size={13} />
                            </Link>
                          )}
                          {step.actionLabel && step.actionType === "cohorts" && (
                            <button
                              type="button"
                              onClick={() => setIsCohortsModalOpen(true)}
                              className="mt-3 inline-flex items-center gap-1 border-t border-slate-100 pt-2.5 text-[11.5px] font-extrabold text-emerald-700 hover:underline"
                            >
                              <span>{step.actionLabel}</span>
                              <ArrowLeft size={13} />
                            </button>
                          )}
                          {step.actionLabel && step.actionType === "meet" && (
                            <button
                              type="button"
                              onClick={() => setIsMeetModalOpen(true)}
                              className="mt-3 inline-flex items-center gap-1 border-t border-slate-100 pt-2.5 text-[11.5px] font-extrabold text-amber-700 hover:underline"
                            >
                              <span>{step.actionLabel}</span>
                              <ArrowLeft size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </section>
      </main>

      <Footer />

      <CohortsShowcaseModal
        isOpen={isCohortsModalOpen}
        onClose={() => setIsCohortsModalOpen(false)}
        settings={platformSettings}
        userEmail={userProfile?.email}
        userName={userProfile?.full_name}
      />

      <MeetShowcaseModal
        isOpen={isMeetModalOpen}
        onClose={() => setIsMeetModalOpen(false)}
        settings={platformSettings}
        userEmail={userProfile?.email}
        userName={userProfile?.full_name}
      />

      <PlatformContentModal
        isOpen={isContentModalOpen}
        onClose={() => setIsContentModalOpen(false)}
      />
    </div>
  );
}
