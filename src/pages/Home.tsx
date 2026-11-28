import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Crown,
  Languages,
  MessageCircle,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SubscribeInviteCard from "../components/SubscribeInviteCard";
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
} from "../lib/supabase";

const STUDENT_REVIEWS = [
  {
    name: "سلمى",
    context: "ofppt· الدار البيضاء",
    quote: "الشرح بالدارجة مع المصطلحات الفرنسية شكرا بزااف فهمت Le Bilan و la partie double فـ نهار واحد.",
  },
  {
    name: "يوسف شبهان",
    context: "ofppt · فاس",
    quote: "زيدونا الحصص فالفرنسية بليييز 😥",
  },
  {
    name: "خديجة خديجة",
    context: "التكوين المهني · مراكش",
    quote: "وأخيرا شي حد تفكرنا 😅 ياريت تزيدونا حصص أكثر حتى فالفرنسية",
  },
];

export default function Home() {
  const [hasProgress, setHasProgress] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<StudentProfileRecord | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchAllStudentProgress(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]).then(([progressResult, profileRes, settingsRes]) => {
      if (!mounted) return;
      setIsSignedIn(progressResult.authenticated);
      setHasProgress(progressResult.authenticated && progressResult.records.length > 0);
      setUserProfile(profileRes.profile);
      setPlatformSettings(settingsRes.settings);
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
          "السلام عليكم، بغيت نحجز مقعد فـ المجموعة المجانية (5 متدربين) مع الحصة الأسبوعية فـ منصة Gestion Bdarija.",
      }),
    [platformSettings, userProfile?.email, userProfile?.full_name]
  );

  const paidCohortWhatsAppUrl = useMemo(
    () =>
      buildWhatsAppSubscribeUrl(platformSettings, {
        email: userProfile?.email,
        fullName: userProfile?.full_name,
        customMessage:
          "السلام عليكم، بغيت ننضم للمجموعة المدفوعة VIP (5 متدربين) مع المرافقة الشاملة والحصة الأسبوعية فـ الإنجليزية والفرنسية.",
      }),
    [platformSettings, userProfile?.email, userProfile?.full_name]
  );

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* REFINED HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-blue-50/90 via-white to-slate-50/40">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-64 max-w-3xl bg-gradient-to-b from-blue-200/35 via-emerald-100/20 to-transparent blur-3xl"
          />

          <div className="relative mx-auto max-w-4xl px-4 py-11 text-center sm:px-6 sm:py-14">
            <p className="text-xs font-extrabold tracking-wide text-blue-700 sm:text-sm">
              منصة التسيير والمحاسبة بالدارجة · التكوين المهني والجامعة
            </p>

            <h1 className="mx-auto mt-3 max-w-3xl text-balance text-3xl font-black leading-[1.2] text-slate-950 sm:text-5xl">
              Gestion Des Entreprises{" "}
              <span className="bg-gradient-to-l from-blue-600 to-emerald-600 bg-clip-text text-transparent">
                بالدارجة وبكل بساطة
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-7 text-slate-600 sm:text-base">
              شرح واضح بالمصطلحات الفرنسية، تمارين فورية بالتصحيح، ومرافقة فـ أفواج صغيرة حتى يوم الامتحان.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/modules"
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-blue-600 px-7 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-base"
              >
                <span>ابدأ دابا</span>
                <ArrowLeft size={18} />
              </Link>

              <a
                href="#cohorts-heading"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <span>أفواج 5 متدربين</span>
              </a>
            </div>
          </div>
        </section>

        {/* COMPACT RESUME STRIP ONLY WHEN STUDENT HAS SAVED PROGRESS */}
        {hasProgress && (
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
        )}

        <section className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-11">
          {/* EXCLUSIVE SMALL COHORTS (5 FREE / 5 PAID) + WEEKLY FRENCH & ENGLISH SESSION */}
          <section aria-labelledby="cohorts-heading">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="cohorts-heading"
                className="text-lg font-black text-slate-900 sm:text-xl"
              >
                أفواج مصغّرة (5 متدربين فقط)
              </h2>
              <span className="text-xs font-bold text-amber-700">
                مقاعد محدودة · متابعة عن قرب
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Free Cohort Card (5 Trainees) */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <Users size={18} />
                      </span>
                      <div>
                        <h3 className="text-base font-black text-slate-900">
                          المجموعة المجانية
                        </h3>
                        <p className="text-xs font-bold text-emerald-700 tabular-nums">
                          5 متدربين فقط
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-black text-slate-900">0 درهم</span>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs font-bold text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                      <span>الدروس المجانية + ملخصات PDF</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                      <span>مراجعة جماعية وسط فوج مصغّر</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                      <span>حصة أسبوعية (فرنسية + إنجليزية)</span>
                    </li>
                  </ul>
                </div>

                <a
                  href={freeCohortWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap"
                >
                  <MessageCircle size={15} className="text-emerald-600" />
                  <span>احجز مقعدك مجاناً</span>
                </a>
              </article>

              {/* Paid Cohort Card (5 Trainees) — High-Contrast Dark + Gold */}
              <article className="flex flex-col justify-between rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-5 text-white">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                        <Crown size={18} />
                      </span>
                      <div>
                        <h3 className="text-base font-black text-white">
                          المجموعة المدفوعة VIP
                        </h3>
                        <p className="text-xs font-bold text-amber-300 tabular-nums">
                          5 متدربين فقط
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                      {platformSettings.subscription_price_label}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs font-bold text-slate-100">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-amber-400" />
                      <span>فتح كل الدروس + تصحيح الامتحانات</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-amber-400" />
                      <span>ملخصات عالية الجودة وتمارين مصححة</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
                      <span>اللغة الفرنسية والانجليزية فابور + حصة لغات أسبوعية</span>
                    </li>
                  </ul>
                </div>

                <a
                  href={paidCohortWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
                >
                  <MessageCircle size={15} />
                  <span>انضم للمجموعة VIP</span>
                </a>
              </article>
            </div>

            {/* Compact Weekly Language Bonus Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-100/80 via-amber-50 to-emerald-50 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/30 text-amber-900">
                  <Languages size={18} />
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1 font-black text-slate-900">
                    <CalendarClock size={14} className="text-amber-700" />
                    <span>+ حصة أسبوعية مباشرة:</span>
                  </span>
                  <span className="font-bold text-slate-700">
                    تطبيق الإنجليزية والفرنسية المهنية من الصفر
                  </span>
                </div>
              </div>

              <Link
                to="/modules"
                className="inline-flex items-center gap-1 text-xs font-black text-amber-900 transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <span>شوف مسارات اللغات</span>
                <ArrowLeft size={14} />
              </Link>
            </div>
          </section>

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

          {/* Single Bottom WhatsApp Invite */}
          {platformSettings.paid_mode_enabled && !isPaidSubscriptionActive(userProfile) && (
            <div className="mt-8">
              <SubscribeInviteCard
                variant="banner"
                settings={platformSettings}
                userEmail={userProfile?.email}
                userName={userProfile?.full_name}
                isAuthenticated={Boolean(isSignedIn)}
              />
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
