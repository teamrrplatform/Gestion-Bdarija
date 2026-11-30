import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Crown,
  HelpCircle,
  Languages,
  LayoutDashboard,
  MessageCircle,
  Quote,
  Scale,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import ScrollReveal from "../components/ScrollReveal";
import MeetShowcaseModal from "../components/MeetShowcaseModal";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  isPaidSubscriptionActive,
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

const STUDENT_REVIEWS = [
  {
    name: "سلمى",
    initial: "س",
    context: "ofppt · الدار البيضاء",
    quote: "الشرح بالدارجة مع المصطلحات الفرنسية شكرا بزااف فهمت Le Bilan و la partie double فـ نهار واحد.",
  },
  {
    name: "يوسف شبهان",
    initial: "ي",
    context: "ofppt · فاس",
    quote: "زيدونا الحصص فالفرنسية بليييز 😥",
  },
  {
    name: "خديجة خديجة",
    initial: "خ",
    context: "التكوين المهني · مراكش",
    quote: "وأخيرا شي حد تفكرنا 😅 ياريت تزيدونا حصص أكثر حتى فالفرنسية",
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
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(
    cachedProfile !== undefined ? Boolean(cachedProfile) : null
  );
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(
    cachedProfile ?? null
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    cachedSettings ?? DEFAULT_PLATFORM_SETTINGS
  );
  const [isMeetModalOpen, setIsMeetModalOpen] = useState(false);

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
      setIsSignedIn(progressResult.authenticated);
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

  const freeCohortWhatsAppUrl = useMemo(
    () =>
      buildWhatsAppSubscribeUrl(platformSettings, {
        email: userProfile?.email,
        fullName: userProfile?.full_name,
        customMessage:
          "السلام عليكم، بغيت ننضم لفوج المراجعة المجاني (5 متدربين) فـ منصة Gestion Bdarija.",
      }),
    [platformSettings, userProfile?.email, userProfile?.full_name]
  );

  const paidCohortWhatsAppUrl = useMemo(
    () =>
      buildWhatsAppSubscribeUrl(platformSettings, {
        email: userProfile?.email,
        fullName: userProfile?.full_name,
        customMessage:
          "السلام عليكم، بغيت نشترك بـ 35 درهم فـ باقة اللغات (موديلات الفرنسية والإنجليزية + الحصة الأسبوعية المجانية) وكل دروس منصة Gestion Bdarija.",
      }),
    [platformSettings, userProfile?.email, userProfile?.full_name]
  );

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-blue-50/85 via-white to-slate-50/50">
          {/* Subtle Architectural Grid & Ambient Wash */}
          <div
            aria-hidden="true"
            className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_35%,transparent_78%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-4xl bg-gradient-to-b from-blue-200/30 via-emerald-100/20 to-transparent blur-3xl"
          />

          <div className="relative mx-auto max-w-5xl px-4 py-10 text-center sm:px-6 sm:py-14">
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
              className="animate-hero-in mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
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

              <a
                href="#cohorts-heading"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <span>أفواج 5 متدربين</span>
              </a>

              <button
                type="button"
                onClick={() => setIsMeetModalOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-amber-400/50 bg-slate-900 px-4 py-2.5 text-sm font-bold text-amber-300 shadow-xs transition-colors duration-200 hover:border-amber-300 hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <Video size={16} className="shrink-0 text-blue-400" />
                <span>حصص Google Meet</span>
              </button>

              <a
                href="#platform-showcase-heading"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 active:scale-[0.98] whitespace-nowrap sm:px-5"
              >
                <span>محتوى المنصة</span>
              </a>
            </div>

            {/* VISUAL JOURNEY SCHEMATIC (Problem -> Lessons -> Cohorts -> Languages -> Goal) */}
            <div
              aria-label="خطاطة مسار التعلم فـ المنصة"
              style={{ animationDelay: "200ms" }}
              className="animate-hero-in mx-auto mt-9 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-5 shadow-xs sm:px-6 sm:py-6"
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

        {/* COMPACT RESUME STRIP ONLY WHEN STUDENT HAS SAVED PROGRESS */}
        {hasProgress && (
          <section className="border-b border-blue-200 bg-blue-50/75">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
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

        <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:space-y-16 sm:px-6 sm:py-16">
          {/* UNIFIED 5-TRAINEE COHORTS CARD (FREE REVIEW COHORT VS 35 DH LANGUAGES + WEEKLY BONUS) */}
          <ScrollReveal direction="up">
            <section aria-labelledby="cohorts-heading">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {/* Unified Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-5 py-3.5 sm:px-6">
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-blue-600" />
                    <h2
                      id="cohorts-heading"
                      className="text-base font-black text-slate-900 sm:text-lg"
                    >
                      أفواج 5 متدربين
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-amber-700">
                    مراجعة جماعية · 5 مقاعد لكل فوج
                  </span>
                </div>

                {/* Unified Side-by-Side Comparison */}
                <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-y-0 md:divide-x md:divide-x-reverse">
                  {/* Right Side (RTL): Free Study Review Cohort */}
                  <div className="flex flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-slate-900 sm:text-base">
                          فوج المراجعة
                        </h3>
                        <span className="text-sm font-black text-emerald-700 tabular-nums">
                          مجاناً · 0 درهم
                        </span>
                      </div>

                      <ul className="mt-4 space-y-2.5 text-xs font-bold text-slate-700 sm:text-[13px]">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                          <span>5 متدربين يراجعو مع بعض</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                          <span>تبادل الأسئلة والفهم الجماعي</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                          <span>الدروس المجانية فـ المنصة</span>
                        </li>
                      </ul>
                    </div>

                    <a
                      href={freeCohortWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 transition-all duration-200 hover:border-slate-400 hover:bg-slate-100 active:scale-[0.99] whitespace-nowrap"
                    >
                      <MessageCircle size={15} className="text-emerald-600" />
                      <span>انضم للفوج مجاناً</span>
                    </a>
                  </div>

                  {/* Left Side (RTL): 35 DH Language Modules + Free Weekly Session */}
                  <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-5 text-white sm:p-6">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 -left-16 h-44 w-44 rounded-full bg-amber-400/15 blur-2xl"
                    />
                    <div className="relative">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Crown size={16} className="text-amber-300" />
                          <h3 className="text-sm font-black text-white sm:text-base">
                            باقة اللغات + VIP
                          </h3>
                        </div>
                        <span className="text-xs font-black text-amber-300 tabular-nums sm:text-sm">
                          اشتراك بسيط 35 درهم
                        </span>
                      </div>

                      <ul className="mt-4 space-y-2.5 text-xs font-bold text-slate-100 sm:text-[13px]">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0 text-amber-400" />
                          <span>موديلات الفرنسية والإنجليزية فـ المنصة</span>
                        </li>
                        <li className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-white">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                            <span>+ حصة لغات كل أسبوع</span>
                          </span>
                          <span className="font-black text-emerald-300">مجاناً</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0 text-amber-400" />
                          <span>كل الدروس والتمارين المصححة</span>
                        </li>
                      </ul>
                    </div>

                    <a
                      href={paidCohortWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 transition-all duration-200 hover:bg-amber-300 active:scale-[0.99] whitespace-nowrap"
                    >
                      <MessageCircle size={15} />
                      <span>اشترك بـ 35 درهم</span>
                    </a>
                  </div>
                </div>

                {/* Integrated Bottom Language Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-amber-200 bg-gradient-to-r from-amber-100/70 via-amber-50 to-emerald-50 px-5 py-3 sm:px-6">
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <Languages size={16} className="shrink-0 text-amber-800" />
                    <span className="inline-flex items-center gap-1 font-black text-slate-900">
                      <CalendarClock size={14} className="text-amber-700" />
                      <span>تطوير الفرنسية والإنجليزية:</span>
                    </span>
                    <span className="font-bold text-slate-700">
                      موديلات المنصة + حصة مجانية كل أسبوع (35 درهم)
                    </span>
                  </div>

                  <Link
                    to="/modules"
                    className="inline-flex items-center gap-1 text-xs font-black text-amber-900 transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
                  >
                    <span>مسارات اللغات</span>
                    <ArrowLeft size={14} />
                  </Link>
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* ASYMMETRIC BENTO SHOWCASE (BEFORE REVIEWS) */}
          <section aria-labelledby="platform-showcase-heading">
            <ScrollReveal direction="up">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="platform-showcase-heading"
                  className="text-lg font-black text-slate-900 sm:text-2xl"
                >
                  شنو غادي تلقى فـ المنصة؟
                </h2>

                <Link
                  to="/modules"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 transition-colors hover:text-blue-700 whitespace-nowrap shrink-0 sm:text-sm"
                >
                  <span>تصفح كل الموديلات</span>
                  <ArrowLeft size={15} />
                </Link>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
              {/* Primary Bento Tile: Interactive Accounting Preview */}
              <ScrollReveal direction="up" delayMs={40} className="lg:col-span-7">
                <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 transition-colors duration-200 hover:border-slate-300">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-bold text-blue-600 tabular-nums">
                        01. المحاسبة التطبيقية
                      </span>
                      <Scale size={18} className="text-blue-600" />
                    </div>

                    <h3 className="mt-2.5 text-base font-black text-slate-900 sm:text-lg">
                      شرح بالدارجة وتطبيق عملي فـ Journal
                    </h3>
                    <p className="mt-1.5 text-xs leading-6 text-slate-600 sm:text-sm">
                      أمثلة واضحة من المخطط المحاسبي المغربي CGNC باش تفهم المنطق وتخدم التمارين بثقة.
                    </p>
                  </div>

                  {/* Clean Ledger Micro-Preview */}
                  <div
                    dir="ltr"
                    className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-100/80 px-3.5 py-2 text-[11px] font-bold text-slate-600">
                      <span className="col-span-6">Compte (CGNC)</span>
                      <span className="col-span-3 text-right">Débit</span>
                      <span className="col-span-3 text-right">Crédit</span>
                    </div>
                    <div className="divide-y divide-slate-200/80 text-xs">
                      <div className="grid grid-cols-12 items-center px-3.5 py-2.5">
                        <span className="col-span-6 font-bold text-slate-800 truncate">
                          <span className="font-mono-num text-blue-600">5141</span> Banque
                        </span>
                        <span className="col-span-3 text-right font-mono-num font-bold text-emerald-700 tabular-nums">
                          15 000,00
                        </span>
                        <span className="col-span-3 text-right font-mono-num text-slate-400 tabular-nums">
                          —
                        </span>
                      </div>
                      <div className="grid grid-cols-12 items-center px-3.5 py-2.5">
                        <span className="col-span-6 font-bold text-slate-800 truncate">
                          <span className="font-mono-num text-slate-500">1111</span> Capital Social
                        </span>
                        <span className="col-span-3 text-right font-mono-num text-slate-400 tabular-nums">
                          —
                        </span>
                        <span className="col-span-3 text-right font-mono-num font-bold text-slate-800 tabular-nums">
                          15 000,00
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>

              {/* Secondary Bento Stack */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                <ScrollReveal direction="up" delayMs={120} className="flex-1">
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 transition-colors duration-200 hover:border-slate-300">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-bold text-amber-700 tabular-nums">
                          02. اللغات المهنية
                        </span>
                        <Languages size={18} className="text-amber-600" />
                      </div>
                      <h3 className="mt-2.5 text-base font-black text-slate-900">
                        الفرنسية والإنجليزية ديال المقاولة
                      </h3>
                      <p className="mt-1.5 text-xs leading-6 text-slate-600">
                        مصطلحات الشغل والتواصل المهني من الصفر.
                      </p>
                    </div>
                  </article>
                </ScrollReveal>

                <ScrollReveal direction="up" delayMs={200} className="flex-1">
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 transition-colors duration-200 hover:border-slate-300">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-bold text-emerald-700 tabular-nums">
                          03. متابعة الإنجاز
                        </span>
                        <LayoutDashboard size={18} className="text-emerald-600" />
                      </div>
                      <h3 className="mt-2.5 text-base font-black text-slate-900">
                        اختبارات وتقدّم محفوظ
                      </h3>
                      <p className="mt-1.5 text-xs leading-6 text-slate-600">
                        كل درس ساليتيه كيتحفظ فـ حسابك باش تكمل وقتما بغيتي.
                      </p>
                    </div>
                  </article>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* STUDENT REVIEWS WITH STAGGERED SCROLL REVEAL */}
          <section aria-labelledby="reviews-heading">
            <ScrollReveal direction="up">
              <h2
                id="reviews-heading"
                className="mb-5 text-lg font-black text-slate-900 sm:text-2xl"
              >
                آراء الطلبة
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STUDENT_REVIEWS.map((review, index) => (
                <ScrollReveal
                  key={review.name}
                  direction="up"
                  delayMs={index * 90}
                >
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-slate-300">
                    <div>
                      <Quote size={18} className="mb-2.5 text-blue-200" aria-hidden="true" />
                      <p className="text-xs leading-6 text-slate-700 sm:text-sm">
                        «{review.quote}»
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-2.5 border-t border-slate-100 pt-3.5">
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-700"
                      >
                        {review.initial}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {review.name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500 truncate">
                          {review.context}
                        </p>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </section>

          {/* SINGLE BOTTOM WHATSAPP INVITE */}
          {platformSettings.paid_mode_enabled && !isPaidSubscriptionActive(userProfile) && (
            <ScrollReveal direction="up" delayMs={60}>
              <SubscribeInviteCard
                variant="banner"
                settings={platformSettings}
                userEmail={userProfile?.email}
                userName={userProfile?.full_name}
                isAuthenticated={Boolean(isSignedIn)}
              />
            </ScrollReveal>
          )}
        </div>
      </main>

      <Footer />

      <MeetShowcaseModal
        isOpen={isMeetModalOpen}
        onClose={() => setIsMeetModalOpen(false)}
        settings={platformSettings}
        userEmail={userProfile?.email}
        userName={userProfile?.full_name}
      />
    </div>
  );
}
