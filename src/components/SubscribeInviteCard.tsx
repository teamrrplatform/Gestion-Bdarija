import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Copy,
  Lock,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type AccessDecisionReason,
  type PlatformAccessSettings,
} from "../lib/accessControl";

interface SubscribeInviteCardProps {
  variant?: "gate" | "banner";
  reason?: AccessDecisionReason;
  lessonTitle?: string;
  moduleCode?: string;
  moduleName?: string;
  settings?: PlatformAccessSettings;
  userEmail?: string | null;
  userName?: string | null;
  isAuthenticated?: boolean;
  onOpenAuth?: () => void;
}

export default function SubscribeInviteCard({
  variant = "banner",
  reason = "paid_required",
  lessonTitle,
  moduleCode,
  moduleName,
  settings = DEFAULT_PLATFORM_SETTINGS,
  userEmail,
  userName,
  isAuthenticated = false,
  onOpenAuth,
}: SubscribeInviteCardProps) {
  const [copiedPhone, setCopiedPhone] = useState(false);

  const whatsappDisplay = settings.whatsapp_display || "0647400201";
  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    moduleCode,
    moduleName,
    lessonTitle,
  });

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(whatsappDisplay);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (variant === "banner") {
    return (
      <section
        dir="rtl"
        aria-label="دعوة للاشتراك"
        className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-blue-600">
              <Sparkles size={15} />
              <span>اشتراك Gestion Bdarija</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-emerald-700 tabular-nums">
                {settings.subscription_price_label}
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900 sm:text-lg">
              {settings.invite_headline}
            </h2>
            <p className="max-w-2xl text-xs leading-6 text-slate-600 sm:text-sm">
              {settings.invite_description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
            >
              <MessageCircle size={16} />
              <span>تواصل فـ واتساب ({whatsappDisplay})</span>
            </a>

            <Link
              to="/subscribe"
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-bold text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap"
            >
              <span>تفاصيل الاشتراك</span>
              <ArrowLeft size={14} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Gate variant for locked lessons
  const isSuspended = reason === "suspended";
  const isExpired = reason === "expired";
  const isLoginOnly = reason === "login_required";

  const gateTitle = isSuspended
    ? "هاد الحساب موقوف مؤقتاً"
    : isExpired
    ? "سالات مدة الاشتراك ديالك"
    : isLoginOnly
    ? "سجل الدخول باش تقرا هاد الدرس المجاني"
    : moduleCode
    ? `هاد الدرس خاص بالمشتركين فـ موديل ${moduleCode}`
    : "هاد الدرس خاص بالمشتركين المدفوعين";

  const gateSubtitle = isSuspended
    ? "تواصل معنا عبر واتساب باش نراجعو الوضعية ديال الحساب ونعاودو نفتحوه ليك."
    : isExpired
    ? "باش تكمل القراية فـ هاد الموديل، تواصل معنا فـ واتساب لتجديد الاشتراك."
    : isLoginOnly
    ? "فتح حساب مجاني فـ أقل من دقيقة باش يتفتح ليك الدرس ويتحفظ تقدمك تلقائياً."
    : moduleCode
    ? `تقدر تفعّل موديل ${moduleCode} بوحدو ولا تفعّل باقي الموديلات عبر واتساب وتستافد من الدروس وملخصات PDF.`
    : "تقدر تفعّل الموديل اللي بغيتي أو جميع الموديلات عبر واتساب.";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-xl rounded-2xl border border-blue-200 bg-white p-6 text-right shadow-sm sm:p-8"
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
            isSuspended
              ? "bg-red-50 text-red-600"
              : isExpired
              ? "bg-amber-50 text-amber-700"
              : "bg-blue-50 text-blue-600"
          }`}
        >
          {isSuspended ? <ShieldAlert size={24} /> : <Lock size={24} />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
            {moduleCode && (
              <span className="font-mono-num text-blue-600">{moduleCode}</span>
            )}
            {moduleCode && lessonTitle && <span aria-hidden="true">·</span>}
            {lessonTitle && (
              <span dir="ltr" className="truncate font-semibold text-slate-700">
                {lessonTitle}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-xl font-black text-slate-900">{gateTitle}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{gateSubtitle}</p>
        </div>
      </div>

      {!isLoginOnly && !isSuspended && (
        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-6 text-slate-700">
          <p className="font-extrabold text-blue-950">
            طريقة التفعيل سهلة وبسيطة ({settings.subscription_price_label}):
          </p>
          <p className="mt-1">
            1. إذا باقي ماعندكش حساب، فتح حساب مجاني بالإيميل ديالك.
          </p>
          <p>
            2. اضغط على زر واتساب لتحت وصيفط لينا الإيميل ديالك لرقم{" "}
            <span dir="ltr" className="font-mono-num font-extrabold text-blue-700">
              {whatsappDisplay}
            </span>
            .
          </p>
          <p>3. كنفتحو ليك جميع الدروس والملخصات فوراً.</p>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        {isLoginOnly && onOpenAuth ? (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            دخول / حساب جديد
          </button>
        ) : (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <MessageCircle size={18} />
            <span>تفعيل عبر واتساب ({whatsappDisplay})</span>
          </a>
        )}

        {!isAuthenticated && !isLoginOnly && onOpenAuth && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            عندي حساب / تسجيل الدخول
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleCopyNumber()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
        >
          {copiedPhone ? (
            <>
              <Check size={14} className="text-emerald-600" />
              <span>تم نسخ الرقم</span>
            </>
          ) : (
            <>
              <Copy size={14} />
              <span dir="ltr" className="font-mono-num">
                {whatsappDisplay}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-bold">
        <Link
          to={moduleCode ? `/module/${moduleCode}` : "/modules"}
          className="text-blue-600 hover:underline"
        >
          رجوع للائحة الدروس
        </Link>
        <Link to="/subscribe" className="text-slate-500 hover:text-blue-600">
          صفحة تفاصيل الاشتراك ←
        </Link>
      </div>
    </div>
  );
}
