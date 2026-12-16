import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  FileText,
  Lock,
  LogIn,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";
import type { LessonRow } from "../data/curriculum";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  getModulePriceDetails,
  getPriceDisplayDetails,
  isSubscriberBonusModule,
  type AccessDecisionReason,
  type PlatformAccessSettings,
} from "../lib/accessControl";
import { buildLessonPath } from "../lib/lessonSlug";

interface PaidLessonModalProps {
  lesson: LessonRow | null;
  moduleCode?: string;
  moduleName?: string;
  reason?: AccessDecisionReason;
  settings?: PlatformAccessSettings;
  userEmail?: string | null;
  userName?: string | null;
  isAuthenticated?: boolean;
  onClose: () => void;
}

export default function PaidLessonModal({
  lesson,
  moduleCode,
  moduleName,
  reason = "paid_required",
  settings = DEFAULT_PLATFORM_SETTINGS,
  userEmail,
  userName,
  isAuthenticated = false,
  onClose,
}: PaidLessonModalProps) {
  useEffect(() => {
    if (!lesson) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [lesson, onClose]);

  if (!lesson) return null;

  const targetModule = moduleCode || lesson.module_code;
  const lessonPath = buildLessonPath(targetModule, lesson);
  const loginPath = `/login?redirect=${encodeURIComponent(lessonPath)}`;

  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    moduleCode: targetModule,
    moduleName,
    lessonTitle: lesson.title,
  });

  const isSuspended = reason === "suspended";
  const isExpired = reason === "expired";
  const isBonusForSubscribers = isSubscriberBonusModule(targetModule);
  const modulePriceDetails = getModulePriceDetails(targetModule, settings);
  const displayPriceDetails =
    modulePriceDetails || getPriceDisplayDetails(settings.subscription_price_label);

  const badgeLabel = isSuspended
    ? "الحساب معلّق مؤقتاً"
    : isExpired
    ? "انتهت فترة الاشتراك"
    : isBonusForSubscribers
    ? "ميزة إضافية للمشتركين"
    : "متاح ضمن الاشتراك";

  const headline = isSuspended
    ? "هذا الحساب غير مفعّل حالياً"
    : isExpired
    ? "انتهت فترة تفعيل هذا الموديل في حسابك"
    : isBonusForSubscribers
    ? "هذا المسار متاح تلقائياً مع اشتراكك"
    : "هذا الدرس متاح ضمن الاشتراك";

  const subtext = isSuspended
    ? "تواصل معانا عبر واتساب باش نراجعو وضعية حسابك ونعاونوك تسترجع الدخول."
    : isExpired
    ? "إلا بغيتي تكمل المراجعة ديال هذا الموديل، تقدر تجدّد التفعيل عبر واتساب وتواصل من النقطة فين وقفتي."
    : isBonusForSubscribers
    ? "بمجرد اشتراكك في أي وحدة دراسية، كيتفتح ليك مسار الفرنسية المهنية تلقائياً باش تطور لغتك:"
    : "باش تتابع الشرح التفاعلي وتستفد من التمارين المصححة ديال هذا الدرس، يمكنك الانضمام عبر الاشتراك:";

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paid-lesson-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">
            <Lock size={13} className="shrink-0" />
            <span>{badgeLabel}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
            <span className="font-mono-num text-blue-600">{targetModule}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="min-w-0 break-words font-semibold text-slate-700">
              {lesson.title}
            </span>
          </div>

          <h2
            id="paid-lesson-modal-title"
            className="mt-1.5 text-lg font-black leading-snug text-slate-900 sm:text-xl"
          >
            {headline}
          </h2>

          <p className="mt-1.5 text-xs leading-6 text-slate-600 sm:text-sm">
            {subtext}
          </p>
        </div>

        {!isSuspended && (
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs font-semibold text-slate-700">
            {displayPriceDetails && (
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/75 px-3 py-2 text-xs">
                <div className="font-black text-slate-900">
                  {modulePriceDetails ? `ثمن موديل ${targetModule}` : "ثمن الاشتراك"}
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
              <span>مرافقة وتوجيه عبر واتساب عند الحاجة لأي توضيح</span>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <MessageCircle size={18} />
            <span>تواصل عبر واتساب</span>
          </a>

          {!isAuthenticated && (
            <Link
              to={loginPath}
              onClick={onClose}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 whitespace-nowrap"
            >
              <LogIn size={15} className="text-blue-600" />
              <span>عندك حساب بالفعل؟ تسجيل الدخول</span>
            </Link>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs font-bold">
          <span className="text-slate-500">الدروس المفتوحة متاحة مباشرة داخل الموديل</span>
          <button
            type="button"
            onClick={onClose}
            className="text-blue-600 hover:underline whitespace-nowrap"
          >
            الرجوع إلى الدروس
          </button>
        </div>
      </div>
    </div>
  );
}
