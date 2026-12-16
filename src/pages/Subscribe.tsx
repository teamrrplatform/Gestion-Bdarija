import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  LogIn,
  MessageCircle,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { MODULES_CATALOG } from "../data/curriculum";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  getModulePriceDetails,
  isPaidSubscriptionActive,
  normalizeModuleCodeList,
  type PlatformAccessSettings,
  type StudentProfileRecord,
} from "../lib/accessControl";
import {
  fetchCurrentUserProfile,
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
  supabase,
} from "../lib/supabase";

const FAQ_ITEMS = [
  {
    q: "هل يمكنني تجربة الدروس قبل الاشتراك؟",
    a: "نعم، الدروس المفتوحة متاحة للجميع مباشرة ودون تسجيل.",
  },
  {
    q: "كيف يمكنكم مساعدتي في المراجعة؟",
    a: "أرسل لنا رسالة عبر واتساب توضح فيها الموديل أو الدرس الذي تواجه فيه صعوبة، وسنساعدك في اختيار المسار المناسب لمستواك.",
  },
  {
    q: "ماذا لو كان لدي حساب مسبقاً ونسيت بيانات الدخول؟",
    a: "يمكنك استعادة كلمة المرور من صفحة تسجيل الدخول، أو مراسلتنا عبر واتساب لمساعدتك في استرجاع حسابك.",
  },
];

export default function Subscribe() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfileRecord | null>(null);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const loadInfo = async () => {
    const [user, profileRes, settingsRes] = await Promise.all([
      getAuthenticatedUser(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]);
    setAuthUser(user);
    setProfile(profileRes.profile);
    setSettings(settingsRes.settings);
  };

  useEffect(() => {
    void loadInfo();

    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void loadInfo();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const isPaidActive = isPaidSubscriptionActive(profile);
  const unlockedModules = normalizeModuleCodeList(profile?.unlocked_modules);
  const activeModulesLabel =
    unlockedModules.includes("ALL") ||
    unlockedModules.includes("*") ||
    (unlockedModules.length === 0 && profile?.subscription_tier === "paid")
      ? "جميع الموديلات"
      : unlockedModules.join(" · ");
  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: authUser?.email ?? profile?.email,
    fullName: profile?.full_name,
  });

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-3.5 py-7 sm:px-6 sm:py-12">
        {/* Clean Single Contact Card */}
        <section className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center lg:gap-6">
            <div className="max-w-xl space-y-2">
              <h1 className="text-balance text-2xl font-black text-slate-900 sm:text-3xl">
                مرافقة وتوجيه لمسارك التعليمي
              </h1>
              <p className="text-sm text-slate-600">
                تواصل معنا عبر واتساب للحصول على توجيه مناسب لمستواك أو لتفعيل الاشتراك في الموديلات التي تحتاجها.
              </p>
            </div>

            <div className="shrink-0 sm:min-w-[230px]">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
              >
                <MessageCircle size={18} />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>

          {isPaidActive && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                <span className="min-w-0 break-words">
                  الموديلات المفعّلة في حسابك:{" "}
                  <span dir="ltr" className="font-mono-num text-emerald-800">
                    {activeModulesLabel}
                  </span>
                </span>
              </div>
              <Link
                to="/modules"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                تصفح الموديلات
                <ArrowLeft size={14} />
              </Link>
            </div>
          )}

          {authUser ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs font-bold text-emerald-950">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
              <span className="min-w-0 break-words">
                أنت مسجل الدخول بحساب:{" "}
                <span dir="ltr" className="font-mono-num break-all text-blue-700">
                  {authUser.email}
                </span>
              </span>
            </div>
          ) : (
            <div className="mt-4 flex justify-stretch sm:justify-end">
              <Link
                to="/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:w-auto whitespace-nowrap"
              >
                <LogIn size={15} className="text-blue-600" />
                <span>عندك حساب بالفعل؟ تسجيل الدخول</span>
              </Link>
            </div>
          )}
        </section>

        {/* Short 3-Step Strip */}
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-mono-num text-xs font-black text-emerald-700">01.</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">تواصل معنا عبر واتساب</p>
            <p className="mt-0.5 text-xs text-slate-600">اضغط على زر التواصل في الأعلى</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-mono-num text-xs font-black text-blue-600">02.</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">حدد الموديل أو سؤالك</p>
            <p className="mt-0.5 text-xs text-slate-600">نرشدك للخطوة المناسبة لمراجعتك</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-mono-num text-xs font-black text-emerald-700">03.</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">تابع دراستك بهدوء</p>
            <p className="mt-0.5 text-xs text-slate-600">عبر دروس وتمارين واضحة ومنظمة</p>
          </div>
        </section>

        {/* Per-Module Prices Table when configured */}
        {(() => {
          const pricedModules = MODULES_CATALOG.map((mod) => ({
            ...mod,
            priceDetails: getModulePriceDetails(mod.code, settings),
          })).filter(
            (m): m is typeof m & { priceDetails: NonNullable<typeof m.priceDetails> } =>
              Boolean(m.priceDetails)
          );

          if (pricedModules.length === 0) return null;

          return (
            <section
              aria-label="أثمنة الموديلات"
              className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    أثمنة الموديلات المتاحة
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    تقدر تفعل كل موديل على حدة — أداء مرة واحدة فقط.
                  </p>
                </div>
                {settings.subscription_price_label && (
                  <span className="text-xs font-bold text-emerald-700">
                    {settings.subscription_price_label}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {pricedModules.map((mod) => (
                  <Link
                    key={mod.code}
                    to={`/module/${mod.code}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0">
                      <span dir="ltr" className="font-mono-num text-[11px] font-black text-blue-600">
                        {mod.code}
                      </span>
                      <p dir="ltr" className="mt-0.5 truncate text-right text-xs font-extrabold text-slate-900 sm:text-sm">
                        {mod.name}
                      </p>
                    </div>
                    <div className="shrink-0 text-left whitespace-nowrap">
                      <div className="flex items-baseline justify-end gap-2">
                        {mod.priceDetails.originalLabel && (
                          <span className="font-mono-num text-[11px] font-bold text-slate-400 line-through decoration-rose-400/80">
                            {mod.priceDetails.originalLabel}
                          </span>
                        )}
                        <span className="font-mono-num text-sm font-black text-emerald-700">
                          {mod.priceDetails.currentLabel}
                        </span>
                      </div>
                      {!mod.priceDetails.isFree && (
                        <span className="block text-[10px] font-bold text-emerald-800">
                          أداء مرة واحدة
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Minimal FAQ */}
        <section
          id="faq"
          aria-label="الأسئلة الشائعة"
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"
        >
          <div className="mb-4 flex items-center gap-2">
            <HelpCircle size={18} className="text-blue-600" />
            <h2 className="text-base font-black text-slate-900">أسئلة متكررة</h2>
          </div>

          <div className="divide-y divide-slate-100">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 text-right text-sm font-extrabold text-slate-900 transition-colors hover:text-blue-600"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={17}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-blue-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-1.5 pb-1 text-xs leading-6 text-slate-600 sm:text-sm">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
