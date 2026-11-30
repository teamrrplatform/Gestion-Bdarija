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

const HERO_JOURNEY_STEPS = [
  {
    id: "problem",
    num: "01",
    title: "قلة المصادر؟",
    caption: "صعوبة الفهم بوحدك",
    icon: HelpCircle,
    iconStyle: "bg-rose-50 text-rose-600 ring-1 ring-rose-200/80",
    titleStyle: "text-slate-900",
  },
  {
    id: "lessons",
    num: "02",
    title: "دروس مفصّلة ليك",
    caption: "بالدارجة + تمارين",
    icon: BookOpen,
    iconStyle: "bg-blue-50 text-blue-600 ring-1 ring-blue-200/80",
    titleStyle: "text-slate-900",
  },
  {
    id: "cohorts",
    num: "03",
    title: "مجموعات مراجعة",
    caption: "فوج 5 متدربين",
    icon: Users,
    iconStyle: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
    titleStyle: "text-slate-900",
  },
  {
    id: "languages",
    num: "04",
    title: "تعلّم اللغات",
    caption: "فرنسية + إنجليزية",
    icon: Languages,
    iconStyle: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
    titleStyle: "text-slate-900",
  },
  {
    id: "goal",
    num: "05",
    title: "وصلتي لهدفك!",
    caption: "تفوّق وثقة فالشغل",
    icon: Trophy,
    iconStyle: "bg-gradient-to-br from-emerald-600 to-amber-500 text-white shadow-sm",
    titleStyle: "text-emerald-800",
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
                <span>مرحبا بعودتك! تقدمك محفوظ.</span>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                كمل قرايتك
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

          <div className="relative mx-auto flex h-full max-w-5xl flex-col justify-center px-4 py-12 text-center sm:px-6 sm:py-16">
            <p className="animate-hero-in text-xs font-extrabold tracking-wide text-blue-700 sm:text-sm">
              منصة التسيير والمحاسبة بالدارجة · التكوين المهني والجامعة
            </p>

            <h1
              style={{ animationDelay: "60ms" }}
              className="animate-hero-in mx-auto mt-3 max-w-3xl text-balance text-3xl font-black leading-[1.18] text-slate-950 sm:text-5xl"
            >
              Gestion Des Entreprises{" "}
              <span className="bg-gradient-to-l from-blue-600 to-emerald-600 bg-clip-text text-transparent">
                بالدارجة وبكل بساطة
              </span>
            </h1>

            <div
              style={{ animationDelay: "150ms" }}
              className="animate-hero-in mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
            >
              <Link
                to="/modules"
                className="group inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-7 sm:text-base"
              >
                <span>ابدأ دابا</span>
                <ArrowLeft
                  size={18}
                  className="transition-transform duration-200 group-hover:-translate-x-0.5"
                />
              </Link>

              <button
                type="button"
                onClick={() => setIsCohortsModalOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors duration-200 hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <Users size={16} className="shrink-0 text-blue-600" />
                <span>أفواج 5 متدربين</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMeetModalOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-amber-400/50 bg-slate-900 px-4 py-2.5 text-sm font-bold text-amber-300 shadow-xs transition-colors duration-200 hover:border-amber-300 hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <Video size={16} className="shrink-0 text-blue-400" />
                <span>حصص Google Meet</span>
              </button>

              <button
                type="button"
                onClick={() => setIsContentModalOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors duration-200 hover:border-blue-400 hover:bg-blue-50/40 hover:text-slate-950 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <BookOpen size={16} className="shrink-0 text-emerald-600" />
                <span>محتوى المنصة</span>
              </button>
            </div>

            {/* VISUAL JOURNEY SCHEMATIC (Problem -> Lessons -> Cohorts -> Languages -> Goal) */}
            <div
              aria-label="خطاطة مسار التعلم فـ المنصة"
              style={{ animationDelay: "200ms" }}
              className="animate-hero-in mx-auto mt-10 w-full rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-5 shadow-xs sm:px-6 sm:py-6"
            >
              <div className="relative flex flex-col items-stretch gap-2.5 md:flex-row md:items-start md:justify-between md:gap-1">
                {/* Desktop connecting track behind icons */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[22px] right-12 left-12 hidden h-px bg-gradient-to-l from-rose-200 via-blue-200 to-emerald-300 md:block"
                />

                {HERO_JOURNEY_STEPS.map((step, index) => {
                  const StepIcon = step.icon;
                  const isLast = index === HERO_JOURNEY_STEPS.length - 1;
                  return (
                    <div
                      key={step.id}
                      className="relative flex flex-col items-center gap-2 md:flex-1 md:flex-row md:items-start md:gap-1"
                    >
                      <div className="group flex w-full items-center gap-3 rounded-xl px-1 py-0.5 text-right transition-transform duration-200 hover:-translate-y-0.5 md:flex-col md:items-center md:gap-2.5 md:text-center">
                        <span
                          className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${step.iconStyle}`}
                        >
                          <StepIcon size={20} />
                        </span>
                        <div className="min-w-0">
                          <p className={`text-xs font-black sm:text-sm ${step.titleStyle}`}>
                            {step.title}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            {step.caption}
                          </p>
                        </div>
                      </div>

                      {!isLast && (
                        <div
                          aria-hidden="true"
                          className="flex shrink-0 items-center justify-center text-slate-300 md:mt-3.5 md:px-1"
                        >
                          <ArrowDown size={15} className="md:hidden" />
                          <ArrowLeft size={15} className="hidden md:block" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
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
