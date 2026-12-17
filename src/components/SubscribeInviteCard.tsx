import { Link, useLocation } from "react-router-dom";
import {
  CheckCircle2,
  FileText,
  Lock,
  LogIn,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  getModulePriceDetails,
  getPriceDisplayDetails,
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
}: SubscribeInviteCardProps) {
  const location = useLocation();
  const loginPath = `/login?redirect=${encodeURIComponent(location.pathname)}`;

  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    moduleCode,
    moduleName,
    lessonTitle,
  });

  const modulePriceDetails = getModulePriceDetails(moduleCode, settings);
  const displayPriceDetails =
    modulePriceDetails || getPriceDisplayDetails(settings.subscription_price_label);

  if (variant === "banner") {
    return (
      <section
        dir="rtl"
        aria-label="تواصل للمساعدة فالمراجعة"
        className="rounded-2xl border border-emerald-200 bg-emerald-50/55 p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-slate-900 sm:text-lg">
              محتاج مساعدة فالمراجعة أو باغي تفتح باقي الدروس؟
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              تواصل معانا عبر واتساب، وغادي نرشدوك للخطوات المناسبة لمتابعة جميع دروس الوحدة.
            </p>
            {displayPriceDetails && (
              <div className="inline-flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto rounded-lg border border-emerald-200 bg-white/90 px-2.5 py-1.5 text-[11px] whitespace-nowrap sm:gap-2.5 sm:px-3 sm:text-xs">
                <span className="shrink-0 font-bold text-slate-700">
                  {modulePriceDetails ? "ثمن الموديل:" : "الثمن:"}
                </span>
                <span className="shrink-0 font-mono-num font-black text-emerald-700">
                  {displayPriceDetails.currentLabel}
                </span>
                {displayPriceDetails.originalLabel && (
                  <span className="shrink-0 font-mono-num text-[10px] font-bold text-slate-400 line-through decoration-rose-400/80 sm:text-[11px]">
                    {displayPriceDetails.originalLabel}
                  </span>
                )}
                {!displayPriceDetails.isFree && (
                  <>
                    <span aria-hidden="true" className="shrink-0 text-slate-300">·</span>
                    <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800 sm:text-xs">
                      أداء مرة واحدة
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <MessageCircle size={16} />
            <span>تواصل عبر واتساب</span>
          </a>
        </div>
      </section>
    );
  }

  // Gate variant for direct visits to locked/non-free lessons
  const isSuspended = reason === "suspended";
  const isExpired = reason === "expired";

  const badgeLabel = isSuspended
    ? "الحساب معلّق مؤقتاً"
    : isExpired
    ? "انتهت فترة الاشتراك"
    : "متاح ضمن الاشتراك";

  const gateTitle = isSuspended
    ? "هذا القسم غير متاح في حسابك حالياً"
    : isExpired
    ? "انتهت فترة تفعيل هذا الموديل في حسابك"
    : "هذا الدرس متاح للمشتركين";

  const gateSubtitle = isSuspended
    ? "تواصل معانا عبر واتساب باش نراجعو وضعية حسابك ونعاونوك تسترجع الدخول."
    : isExpired
    ? "يمكنك تجديد الاشتراك عبر واتساب ومتابعة المراجعة من النقطة التي توقفت عندها."
    : "هذا الدرس جزء من المسار الكامل للمادة. عند الاشتراك يمكنك متابعة جميع الدروس والتمارين:";

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-sm sm:p-7"
    >
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">
        {isSuspended ? <ShieldAlert size={13} /> : <Lock size={13} />}
        <span>{badgeLabel}</span>
      </div>

      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
          {moduleCode && (
            <span className="font-mono-num text-blue-600">{moduleCode}</span>
          )}
          {moduleCode && lessonTitle && <span aria-hidden="true">·</span>}
          {lessonTitle && (
            <span dir="ltr" className="min-w-0 break-words font-semibold text-slate-700">
              {lessonTitle}
            </span>
          )}
        </div>
        <h2 className="mt-1.5 text-lg font-black text-slate-900 sm:text-xl">
          {gateTitle}
        </h2>
        <p className="mt-1.5 text-xs leading-6 text-slate-600 sm:text-sm">
          {gateSubtitle}
        </p>
      </div>

      {!isSuspended && (
        <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs font-semibold text-slate-700">
          {displayPriceDetails && (
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/75 px-3 py-2 text-xs">
              <div className="font-black text-slate-900">
                {modulePriceDetails && moduleCode
                  ? `ثمن موديل ${moduleCode}`
                  : "ثمن الاشتراك"}
                {!displayPriceDetails.isFree && (
                  <span className="block text-[11px] font-bold text-emerald-700">
                    أداء مرة واحدة
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-sm font-black text-emerald-800">
                  {displayPriceDetails.currentLabel}
                </span>
                {displayPriceDetails.originalLabel && (
                  <span className="font-mono-num text-[11px] font-bold text-slate-400 line-through decoration-rose-400/80">
                    {displayPriceDetails.originalLabel}
                  </span>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <Sparkles size={15} className="shrink-0 text-blue-600" />
            <span>شرح تفاعلي بالدارجة خطوة بخطوة مع تمارين مصححة</span>
          </div>
          <div className="flex items-center gap-2.5">
            <FileText size={15} className="shrink-0 text-emerald-600" />
            <span>ملخصات مركّزة ومنظمة تساعدك في المراجعة</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>مرافقة وتوجيه عبر واتساب عند الحاجة</span>
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
        >
          <MessageCircle size={18} />
          <span>تواصل عبر واتساب</span>
        </a>

        {!isAuthenticated && (
          <Link
            to={loginPath}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 whitespace-nowrap"
          >
            <LogIn size={15} className="text-blue-600" />
            <span>عندك حساب بالفعل؟ تسجيل الدخول</span>
          </Link>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs font-bold">
        <Link
          to={moduleCode ? `/module/${moduleCode}` : "/modules"}
          className="text-blue-600 hover:underline"
        >
          الرجوع إلى لائحة الدروس
        </Link>
      </div>
    </div>
  );
}
