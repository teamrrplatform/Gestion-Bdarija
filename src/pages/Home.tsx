import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  FileDown,
  GraduationCap,
  Target,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PWAInstallButton from "../components/PWAInstallButton";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
import { LESSONS_CATALOG, MODULES_CATALOG } from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  isPaidSubscriptionActive,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  fetchAllStudentProgress,
  fetchCurrentUserProfile,
  fetchModules,
  fetchPlatformAccessSettings,
  fetchPublishedLessonCounts,
} from "../lib/supabase";

const QUICK_STEPS = [
  {
    step: "01",
    title: "اختار الموديل",
    short: "تصفح الموديلات وابدأ بالمجاني",
    icon: Target,
    accent: "bg-blue-50 text-blue-600",
  },
  {
    step: "02",
    title: "فهم بالدارجة وتمرن",
    short: "مصطلحات فرنسية + تصحيح فوري",
    icon: GraduationCap,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    step: "03",
    title: "حمل ملخص PDF",
    short: "ورقة مراجعة جاهزة للامتحان",
    icon: FileDown,
    accent: "bg-amber-50 text-amber-700",
  },
];

const STUDENT_REVIEWS = [
  {
    name: "سلمى",
    context: "تدبير المقاولات · الدار البيضاء",
    quote: "الشرح بالدارجة مع المصطلحات الفرنسية خلاني نفهم Le Bilan فـ نهار واحد.",
  },
  {
    name: "يوسف شبهان",
    context: "المحاسبة · فاس",
    quote: "كل فكرة قصيرة وموراها سؤال بالتصحيح، وملخصات PDF نفعوني ليلة الامتحان.",
  },
  {
    name: "خديجة خديجة",
    context: "التكوين المهني · مراكش",
    quote: "المنصة ساهلة ومنظمة فالتلفون وما فيهاش كترة التعقيد.",
  },
];

export default function Home() {
  const [modulesCount, setModulesCount] = useState(MODULES_CATALOG.length);
  const [lessonCounts, setLessonCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    LESSONS_CATALOG.forEach((lesson) => {
      initial[lesson.module_code] = (initial[lesson.module_code] ?? 0) + 1;
    });
    return initial;
  });
  const [hasProgress, setHasProgress] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchModules(),
      fetchPublishedLessonCounts(),
      fetchAllStudentProgress(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]).then(([data, counts, progressResult, profileRes, settingsRes]) => {
      if (!mounted) return;
      if (data.length > 0) {
        setModulesCount(data.length);
      }
      setLessonCounts(counts);
      setIsSignedIn(progressResult.authenticated);
      setHasProgress(progressResult.authenticated && progressResult.records.length > 0);
      setUserProfile(profileRes.profile);
      setPlatformSettings(settingsRes.settings);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const totalPublishedLessons = useMemo(
    () => Object.values(lessonCounts).reduce((sum, count) => sum + count, 0),
    [lessonCounts]
  );

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* CLEAN CENTERED HERO — SIMPLE & ORGANIZED */}
        <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50/75 via-white to-white">
          <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
            <h1 className="text-balance text-3xl font-black leading-[1.25] text-slate-900 sm:text-5xl">
             Gestion Des Entreprises{" "}
              <span className="text-blue-600">بالدارجة وبكل بساطة</span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              شرح واضح بالدارجة مع المصطلحات الفرنسية، تمارين فورية بالتصحيح، وملخص PDF جاهز للامتحان.
            </p>

            <div className="mt-7 flex justify-center">
              <Link
                to="/modules"
                className="inline-flex min-h-[50px] items-center gap-2.5 rounded-xl bg-blue-600 px-8 py-3.5 text-base font-bold text-white shadow-xs transition-colors hover:bg-blue-700 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                ابدأ دابا
                <ArrowLeft size={19} />
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-600" />
                {modulesCount} موديلات ({totalPublishedLessons} دروس)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-blue-600" />
                دارجة + مصطلحات فرنسية
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-amber-600" />
                ملخصات PDF للتحميل
              </span>
            </div>
          </div>
        </section>

        {/* COMPACT ACCOUNT / RESUME STRIP */}
        {hasProgress ? (
          <section className="border-b border-blue-200 bg-blue-50/70">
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
        ) : isSignedIn === false ? (
          <section className="border-b border-blue-200 bg-blue-50/70">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <span className="text-sm font-bold text-blue-950">
                افتح حساب مجاني باش يتحفظ تقدمك ونقاطك.
              </span>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                دخول / حساب جديد
                <ArrowLeft size={14} />
              </Link>
            </div>
          </section>
        ) : null}

        {/* COMPACT 3-STEP STRIP (SHORT LABELS, NO PARAGRAPHS) */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          <h2 className="mb-4 text-lg font-black text-slate-900 sm:text-xl">
            كيفاش كتخدم المنصة؟
          </h2>

          <div className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-3 md:divide-x md:divide-x-reverse md:divide-y-0">
            {QUICK_STEPS.map((item) => {
              const StepIcon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex items-center gap-3.5 p-5"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <StepIcon size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900">
                      <span className="ml-1.5 font-mono-num text-xs font-black text-blue-600">
                        {item.step}.
                      </span>
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {item.short}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Student Reviews */}
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-black text-slate-900 sm:text-xl">
              آراء الطلبة
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STUDENT_REVIEWS.map((review) => (
                <article
                  key={review.name}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <p className="text-xs leading-6 text-slate-700 sm:text-sm">
                    «{review.quote}»
                  </p>
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <p className="text-xs font-extrabold text-slate-900">{review.name}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {review.context}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* PWA Install & Subscribe Banner */}
          <div className="mt-8 space-y-5">
            <PWAInstallButton variant="banner" />

            {platformSettings.paid_mode_enabled && !isPaidSubscriptionActive(userProfile) && (
              <SubscribeInviteCard
                variant="banner"
                settings={platformSettings}
                userEmail={userProfile?.email}
                userName={userProfile?.full_name}
                isAuthenticated={Boolean(isSignedIn)}
              />
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
