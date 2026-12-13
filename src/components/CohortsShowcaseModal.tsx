import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Crown,
  Languages,
  MessageCircle,
  Users,
  X,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
} from "../lib/accessControl";

interface CohortsShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings?: PlatformAccessSettings;
  userEmail?: string | null;
  userName?: string | null;
}

export default function CohortsShowcaseModal({
  isOpen,
  onClose,
  settings = DEFAULT_PLATFORM_SETTINGS,
  userEmail,
  userName,
}: CohortsShowcaseModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const freeCohortWhatsAppUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    customMessage:
      "السلام عليكم، بغيت ننضم لفوج المراجعة المجاني (5 متدربين) فـ منصة Gestion Bdarija.",
  });

  const paidCohortWhatsAppUrl = buildWhatsAppSubscribeUrl(settings, {
    email: userEmail,
    fullName: userName,
    customMessage:
      "السلام عليكم، بغيت ننضم لمسار اللغات (35 درهم: الفرنسية والإنجليزية + الحصة الأسبوعية) وباقي دروس منصة Gestion Bdarija.",
  });

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cohorts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-blue-500/30 bg-[#060B18] text-slate-100 shadow-[0_24px_80px_-12px_rgba(37,99,235,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Dark Blue & Warm Gold Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl"
        />

        {/* Top Modal Header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-blue-500/20 bg-slate-950/80 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
            <Users size={16} className="shrink-0 text-blue-400" />
            <span>أفواج 5 متدربين · مراجعة جماعية منظمة</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white"
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="relative flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="text-center">
            <h2
              id="cohorts-modal-title"
              className="text-balance text-xl font-black leading-snug text-white sm:text-2xl"
            >
              اختر طريقة المراجعة المناسبة ليك في{" "}
              <span className="bg-gradient-to-l from-amber-300 via-amber-200 to-blue-300 bg-clip-text text-transparent">
                أفواج 5 متدربين
              </span>
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-300 sm:text-sm">
              كل فوج كيضم 5 متدربين باش كل واحد ياخد وقتو فالفهم والمشاركة بلا ضغط — تقدر تبدأ مجاناً أو تنضم لمسار اللغات والتمارين.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Free Cohort Track */}
            <div className="flex flex-col justify-between rounded-xl border border-blue-500/25 bg-slate-900/75 p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-black text-white">فوج المراجعة</h3>
                  <span className="text-sm font-black text-blue-300 tabular-nums">
                    مجاناً · 0 درهم
                  </span>
                </div>

                <ul className="mt-4 space-y-2.5 text-xs font-bold text-slate-200 sm:text-[13px]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-blue-400" />
                    <span>مجموعة من 5 متدربين للمراجعة المشتركة</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-blue-400" />
                    <span>تبادل الأسئلة والفهم الجماعي</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-blue-400" />
                    <span>الوصول إلى الدروس المفتوحة في المنصة</span>
                  </li>
                </ul>
              </div>

              <a
                href={freeCohortWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-950/60 px-4 py-2 text-xs font-bold text-blue-100 transition-colors hover:border-blue-300 hover:bg-blue-900/70 whitespace-nowrap"
              >
                <MessageCircle size={15} className="text-blue-300" />
                <span>انضم إلى فوج المراجعة</span>
              </a>
            </div>

            {/* Paid 35 DH Track */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-amber-400/50 bg-gradient-to-br from-[#0E1A3B] via-[#0B1430] to-[#1A1510] p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Crown size={16} className="text-amber-300" />
                    <h3 className="text-base font-black text-white">مسار اللغات والمتابعة</h3>
                  </div>
                  <span className="text-xs font-black text-amber-300 tabular-nums sm:text-sm">
                    35 درهم
                  </span>
                </div>

                <ul className="mt-4 space-y-2.5 text-xs font-bold text-slate-100 sm:text-[13px]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-amber-300" />
                    <span>وحدات الفرنسية والإنجليزية المهنية في المنصة</span>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-white">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={15} className="shrink-0 text-amber-300" />
                      <span>+ حصة لغات كل أسبوع</span>
                    </span>
                    <span className="font-black text-amber-300">مجاناً</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-amber-300" />
                    <span>جميع الدروس والتمارين المصححة</span>
                  </li>
                </ul>
              </div>

              <a
                href={paidCohortWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-amber-300 px-4 py-2 text-xs font-black text-slate-950 transition-transform duration-150 hover:brightness-105 active:scale-[0.99] whitespace-nowrap"
              >
                <MessageCircle size={15} />
                <span>انضم للمسار · 35 درهم</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-blue-500/20 bg-slate-950/90 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Languages size={15} className="shrink-0 text-amber-300" />
            <CalendarClock size={14} className="shrink-0 text-blue-300" />
            <span className="font-bold">
              الفرنسية والإنجليزية المهنية + حصة مجانية كل أسبوع (35 درهم)
            </span>
          </div>

          <Link
            to="/modules"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-black text-amber-300 transition-colors hover:text-amber-200 whitespace-nowrap shrink-0"
          >
            <span>تصفح الموديلات</span>
            <ArrowLeft size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
