import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  GraduationCap,
  HelpCircle,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import StudentAuthPanel from "../components/StudentAuthPanel";
import { MODULES_CATALOG } from "../data/curriculum";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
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

const PAYMENT_METHODS = [
  {
    name: "CIH Bank",
    detail: "تحويل سريع عبر تطبيق CIH Mobile فـ دقيقة",
  },
  {
    name: "Cash Plus / Wafacash",
    detail: "أداء نقدي فـ أقرب وكالة ليك بلا حساب بنكي",
  },
  {
    name: "Barid Bank",
    detail: "تحويل عبر بريد بنك أو تطبيق Barid Bank Mobile",
  },
  {
    name: "تفعيل فوري",
    detail: "غير تصيفط لينا الوصل فـ واتساب كيتفتح الموديل مباشرة",
  },
];

const FAQ_ITEMS = [
  {
    q: "واش نقدر نجرب المنصة قبل ما نشترك؟",
    a: "أكيد! كاينين دروس مجانية مفتوحة فـ الموديلات تقدر تقراهم وتجرب التمارين وملخصات PDF بلا ما تخلص حتى درهم وبلا تسجيل.",
  },
  {
    q: "واش خاصني بطاقة بنكية دولية باش نخلص؟",
    a: "لا نهائياً. الأداء كيكون بطرق مغربية بسيطة بحال تحويل CIH Bank، أو تخلص كاش فـ Cash Plus / Wafacash / Barid Bank.",
  },
  {
    q: "شنو الفرق بين تفعيل موديل واحد والباقة الكاملة؟",
    a: "عندك حرية كاملة: إلا محتاج غير موديل واحد للامتحان كتفعّلو بوحدو، وإلا بغيتي تقرا جميع الموديلات كتفعّل الباقة الكاملة بثمن اقتصادي.",
  },
  {
    q: "كيفاش نرجع لحسابي إلا بدلت التلفون ولا فتحتو من الحاسوب؟",
    a: "كاع نقطك، ملاحظاتك، واشتراكك محفوظين فـ الإيميل لي تسجلتي بيه. يكفي تدخل بنفس الإيميل وكلمة المرور من أي جهاز.",
  },
  {
    q: "إلا نسيت كلمة المرور ولا لقيت مشكل فالدخول؟",
    a: "تقدر تضغط على «نسيتي كلمة المرور؟» فـ خانة الدخول باش توصلك رسالة فـ الإيميل، أو تواصل معانا مباشرة فـ واتساب ونعاونوك فالحين.",
  },
];

export default function Subscribe() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfileRecord | null>(null);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [copiedPhone, setCopiedPhone] = useState(false);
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
  const whatsappDisplay = settings.whatsapp_display || "0647400201";
  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: authUser?.email ?? profile?.email,
    fullName: profile?.full_name,
  });

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(whatsappDisplay);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {/* Hero Header */}
        <section className="rounded-2xl border border-blue-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600">
                <GraduationCap size={16} />
                <span>الاشتراك في Gestion Bdarija</span>
              </p>
              <h1 className="text-balance text-2xl font-black text-slate-900 sm:text-4xl">
                {settings.invite_headline}
              </h1>
              <p className="text-sm leading-7 text-slate-600 sm:text-base">
                {settings.invite_description}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shrink-0 lg:min-w-[280px]">
              <p className="text-xs font-bold text-emerald-800">للاشتراك السريع عبر واتساب</p>
              <p dir="ltr" className="font-mono-num text-2xl font-black text-slate-900">
                {whatsappDisplay}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
              >
                <MessageCircle size={18} />
                <span>راسلنا فـ واتساب دابا</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-emerald-50"
              >
                {copiedPhone ? (
                  <>
                    <Check size={14} className="text-emerald-600" />
                    <span>تم نسخ الرقم</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>نسخ رقم الواتساب</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isPaidActive && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-950">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                <span>
                  حسابك مفعّل — الموديلات المفتوحة:{" "}
                  <span dir="ltr" className="font-mono-num text-emerald-800">
                    {activeModulesLabel}
                  </span>
                </span>
              </div>
              <Link
                to="/modules"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                دخول للموديلات
                <ArrowLeft size={14} />
              </Link>
            </div>
          )}
        </section>

        {/* Simple Plan Comparison */}
        <section aria-label="الباقات المتوفرة" className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <p className="text-xs font-extrabold text-slate-500">للتجربة والبداية</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">الحساب المجاني</h2>
              <p className="mt-1 font-mono-num text-2xl font-black text-slate-800">
                0 درهم
              </p>

              <ul className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>الولوج للدروس المجانية المفتوحة</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>شرح مبسط بالدارجة + مصطلحات فرنسية</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>حفظ التقدم والنقاط فـ حسابك</span>
                </li>
              </ul>
            </div>

            <Link
              to="/modules"
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100"
            >
              تصفح الدروس المجانية
              <ArrowLeft size={15} />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border-2 border-blue-500 bg-blue-50/35 p-6">
            <div>
              <p className="text-xs font-extrabold text-blue-600">تفعيل مرن حسب اختيارك</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">
                تفعيل موديل واحد أو باقة كاملة
              </h2>
              <p className="mt-1 font-mono-num text-2xl font-black text-blue-700">
                {settings.subscription_price_label}
              </p>

              <ul className="mt-5 space-y-3 text-sm text-slate-800">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>
                    اختار تفعّل موديل واحد على حدا أو جميع الموديلات ({MODULES_CATALOG.length} موديلات)
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>فتح جميع الدروس المدفوعة وملخصات PDF داخل الموديل المفعّل</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>تمارين تطبيقية وأسئلة امتحان بالتصحيح المباشر</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>تفعيل فوري من عند الإدارة عبر واتساب</span>
                </li>
              </ul>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <MessageCircle size={17} />
              <span>اشترك عبر واتساب ({whatsappDisplay})</span>
            </a>
          </div>
        </section>

        {/* Moroccan Payment Methods */}
        <section
          aria-label="طرق الأداء المتاحة"
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-blue-600" />
              <h2 className="text-base font-black text-slate-900">
                طرق الأداء المغربية المتاحة (بلا بطاقة دولية)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
              <ShieldCheck size={15} />
              أداء آمن وتفعيل مضمون
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PAYMENT_METHODS.map((method) => (
              <div
                key={method.name}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <p dir="ltr" className="text-right text-sm font-black text-slate-900">
                  {method.name}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{method.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3 Clear Steps */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-black text-slate-900">
            كيفاش كيتفعل الاشتراك ديالك فـ 3 خطوات؟
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="font-mono-num text-xs font-black text-blue-600">01.</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900">افتح حساب طالب</p>
              <p className="mt-1 text-xs leading-6 text-slate-600">
                سجل بالإيميل ديالك لتحت باش يكون عندك حساب خاص بك فـ المنصة.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="font-mono-num text-xs font-black text-blue-600">02.</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900">صيفط رسالة فـ واتساب</p>
              <p className="mt-1 text-xs leading-6 text-slate-600">
                اضغط على زر واتساب وصيفط لينا الإيميل اللي سجلتي بيه على {whatsappDisplay}.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="font-mono-num text-xs font-black text-emerald-700">03.</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900">تفعيل فوري للحساب</p>
              <p className="mt-1 text-xs leading-6 text-slate-600">
                مباشرة من بعد التفعيل كيتفتحو ليك كاع الدروس المدفوعة والملخصات.
              </p>
            </div>
          </div>
        </section>

        {/* Inline Auth Panel if not logged in */}
        {!authUser && (
          <section className="mt-8">
            <StudentAuthPanel
              title="الخطوة 1: سجل الدخول أو فتح حساب جديد قبل التواصل فـ واتساب"
              description="ملي كيكون عندك حساب، كتقدر ترسل لينا الإيميل ديالك فـ واتساب ونفعّلو ليك الاشتراك مباشرة."
              onSuccess={() => void loadInfo()}
            />
          </section>
        )}

        {/* FAQ Accordion */}
        <section
          id="faq"
          aria-label="الأسئلة الشائعة"
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="mb-4 flex items-center gap-2">
            <HelpCircle size={18} className="text-blue-600" />
            <h2 className="text-base font-black text-slate-900">
              الأسئلة الشائعة عند الطلبة
            </h2>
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
                    <p className="mt-2 pb-1 text-xs leading-6 text-slate-600 sm:text-sm">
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
