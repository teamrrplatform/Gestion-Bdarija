import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Gift,
  GraduationCap,
  Layers,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import homeHeroImage from "../assets/images/homeimage.jpeg";
import { prefetchRoute, warmStudentRoutes } from "../lib/routePrefetch";
import { fetchHasAnyStudentProgress } from "../lib/supabase";

interface StudyStep {
  num: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
  accentClass: string;
}

const STUDY_STEPS: StudyStep[] = [
  {
    num: "01",
    title: "اختار الموديل والدرس",
    description:
      "تصفّح مواد الشعبة بحال المحاسبة العامة والتدبير، وابدأ مباشرة بالدروس المجانية المفتوحة بلا تسجيل مسبق.",
    icon: Layers,
    accentClass: "bg-blue-50 text-blue-600 ring-1 ring-blue-200",
  },
  {
    num: "02",
    title: "افهم بالدارجة والفرنسية",
    description:
      "كل فقرة كتعطيك المصطلح الرسمي بالفرنسية كما كيتحط فالامتحان، وتحتو شرح مبسّط بالدارجة مع الجداول والأمثلة.",
    icon: BookOpen,
    accentClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  },
  {
    num: "03",
    title: "طبّق وشوف التصحيح فالحين",
    description:
      "وسط كل درس كاينين أسئلة وتمارين حسابية تفاعلية كيعطيوك التصحيح والشرح مباشرة باش تثبت الفهم ديالك.",
    icon: ClipboardCheck,
    accentClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  },
  {
    num: "04",
    title: "احفظ تقدمك وكمّل وقتما بغيتي",
    description:
      "كل درس كتكملو كيتسجل فمسارك باش ترجع ليه بسرعة من الهاتف أو الحاسوب وتراجع قبل الفروض والامتحانات.",
    icon: GraduationCap,
    accentClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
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
  const [hasProgress, setHasProgress] = useState<boolean>(readCachedProgressFlag);

  useEffect(() => {
    let mounted = true;
    const prefetchTimer = window.setTimeout(() => {
      warmStudentRoutes();
    }, 1500);

    fetchHasAnyStudentProgress().then((nextHasProgress) => {
      if (!mounted) return;
      setHasProgress(nextHasProgress);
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
      window.clearTimeout(prefetchTimer);
    };
  }, []);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex flex-1 flex-col">
        {/* Compact Resume Strip Only When Returning Student Has Saved Progress */}
        {hasProgress && (
          <section className="border-b border-blue-200 bg-blue-50/75">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-950">
                <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
                <span>مرحبا بيك من جديد، تقدمك فالدروس محفوظ.</span>
              </div>
              <Link
                to="/dashboard"
                onPointerEnter={() => prefetchRoute("/dashboard")}
                onTouchStart={() => prefetchRoute("/dashboard")}
                onFocus={() => prefetchRoute("/dashboard")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                متابعة التعلم
                <ArrowLeft size={14} />
              </Link>
            </div>
          </section>
        )}

        {/* HERO SECTION — Single Focused Entry Point */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-blue-50/85 via-white to-slate-50">
          <div
            aria-hidden="true"
            className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_at_top,black_35%,transparent_78%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-64 max-w-4xl bg-[radial-gradient(ellipse_at_top,rgba(191,219,254,0.42),rgba(209,250,229,0.2)_45%,transparent_75%)]"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Right Column (RTL): Minimal Platform Name, Short Description & Big Start CTA */}
              <div className="text-center lg:col-span-5 lg:text-right">
                <h1
                  dir="ltr"
                  className="animate-hero-in text-balance text-center text-4xl font-black leading-[1.15] tracking-tight text-slate-950 sm:text-5xl lg:text-right lg:text-[54px]"
                >
                  Gestion <span className="text-blue-600">Bdarija</span>
                </h1>

                <p
                  style={{ animationDelay: "80ms" }}
                  className="animate-hero-in mx-auto mt-4 max-w-md text-base font-semibold leading-relaxed text-slate-600 sm:text-lg lg:mx-0"
                >
                  دروس مبسّطة بالدارجة لموديلات تسيير المقاولات، مع أمثلة تطبيقية وتمارين بتصحيح فوري.
                </p>

                {/* Big, Clear Single Primary CTA Button */}
                <div
                  style={{ animationDelay: "150ms" }}
                  className="animate-hero-in mt-7 flex justify-center lg:justify-start"
                >
                  <Link
                    to="/modules"
                    onPointerEnter={() => prefetchRoute("/modules")}
                    onTouchStart={() => prefetchRoute("/modules")}
                    onFocus={() => prefetchRoute("/modules")}
                    className="group inline-flex min-h-[56px] w-full max-w-[260px] items-center justify-center gap-3 rounded-2xl bg-blue-600 px-10 py-3.5 text-lg font-black text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
                  >
                    <span>ابدأ</span>
                    <ArrowLeft
                      size={22}
                      className="transition-transform duration-200 group-hover:-translate-x-1"
                    />
                  </Link>
                </div>
              </div>

              {/* Left Column (RTL): Welcome Illustration with 'لأول مرة في المغرب' Gift Ribbon */}
              <div
                style={{ animationDelay: "140ms" }}
                className="animate-hero-in lg:col-span-7"
              >
                <div className="relative mx-auto max-w-xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-sm lg:max-w-none">
                  <span
                    aria-label="لأول مرة في المغرب"
                    className="pointer-events-none absolute top-[27px] -right-[48px] z-10 flex w-[172px] rotate-45 items-center justify-center gap-1 bg-gradient-to-r from-rose-600 via-pink-500 to-amber-500 py-1 text-[9.5px] font-black text-white shadow-md whitespace-nowrap sm:top-[32px] sm:-right-[56px] sm:w-[204px] sm:py-1.5 sm:text-[11px]"
                  >
                    <Gift size={12} className="shrink-0 sm:h-[13px] sm:w-[13px]" />
                    <span>لأول مرة في المغرب</span>
                  </span>
                  <img
                    src={homeHeroImage}
                    alt="منصة Gestion Bdarija لشرح موديلات شعبة تسيير المقاولات مع تمارين تطبيقية وتعلم اللغات"
                    width={1248}
                    height={832}
                    fetchPriority="high"
                    decoding="async"
                    className="block h-auto w-full rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SIMPLE EXPLANATION OF HOW STUDYING ON THE PLATFORM WORKS */}
        <section
          aria-label="كيفية الدراسة في المنصة"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-9 sm:px-6 sm:py-12"
        >
          <div className="mb-6 flex flex-col items-start justify-between gap-2 border-b border-slate-200/90 pb-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold text-blue-700">
                كيفية الدراسة في المنصة
              </p>
              <h2 className="mt-1 text-xl font-black text-slate-950 sm:text-2xl">
                كيفاش كتقرا وتراجع في Gestion Bdarija؟
              </h2>
            </div>
            <p className="text-xs font-semibold text-slate-500 sm:text-sm">
              منهجية واضحة وبسيطة بلا تعقيد ولا تشتت
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* 4 Numbered Study Steps (7 cols) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {STUDY_STEPS.map((step) => {
                const StepIcon = step.icon;
                return (
                  <article
                    key={step.num}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-blue-300"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${step.accentClass}`}
                        >
                          <StepIcon size={19} />
                        </span>
                        <span className="font-mono-num text-sm font-black text-slate-300 tabular-nums">
                          {step.num}
                        </span>
                      </div>

                      <h3 className="mt-4 text-base font-black text-slate-900">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-xs font-medium leading-6 text-slate-600 sm:text-[13px]">
                        {step.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Realistic Lesson Anatomy Preview (5 cols) */}
            <aside
              aria-label="مثال توضيحي لشكل الدرس داخل المنصة"
              className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <p className="text-xs font-black text-slate-900">
                  شنو كتلقى داخل كل درس؟
                </p>
                <span dir="ltr" className="font-mono-num text-[11px] font-bold text-blue-600">
                  M104 · نموذج توضيحي
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {/* Step A: Bilingual Concept */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5">
                  <p className="text-[11px] font-extrabold text-blue-700">
                    1. القاعدة الرسمية + الشرح بالدارجة
                  </p>
                  <p
                    dir="ltr"
                    className="mt-2 rounded-lg bg-white px-3 py-2 text-left font-mono-num text-xs font-semibold leading-relaxed text-slate-800 ring-1 ring-slate-200/80"
                  >
                    Le Bilan présente la situation patrimoniale de l&apos;entreprise : Actif (emplois) et Passif (ressources).
                  </p>
                  <p className="mt-2 text-xs font-semibold leading-6 text-slate-700">
                    <span className="font-black text-slate-900">بالدارجة:</span> الحصيلة هي جدول كيقسّم أموال الشركة لجوج جهات: فين تحطّات الفلوس (Actif) ومنين جات (Passif).
                  </p>
                </div>

                {/* Step B: Instant Practice Feedback */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-3.5">
                  <p className="text-[11px] font-extrabold text-emerald-800">
                    2. تمرين تطبيقي بتصحيح فوري
                  </p>
                  <p className="mt-1.5 text-xs font-bold text-slate-900">
                    فين كيتسجل رأس المال (<span dir="ltr" className="font-mono-num">Capital social</span>) فالحصيلة؟
                  </p>
                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-900">
                    <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                    <span dir="ltr" className="font-mono-num">
                      Passif (Financement permanent)
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium leading-5 text-emerald-900">
                    صحيح! حيت رأس المال هو مصدر التمويل الدائم ديال الشركة، داكشي علاش كيتحط فـ Passif.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
