import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Languages,
  LayoutDashboard,
  Quote,
  Scale,
  X,
} from "lucide-react";

const MODAL_REVIEWS = [
  {
    name: "سلمى",
    context: "OFPPT · الدار البيضاء",
    quote: "الشرح بالدارجة مع المصطلحات الفرنسية عاونّي نفهم Le Bilan و la partie double بوضوح.",
  },
  {
    name: "يوسف شبهان",
    context: "OFPPT · فاس",
    quote: "زيدونا الحصص فالفرنسية بليييز",
  },
  {
    name: "خديجة",
    context: "التكوين المهني · مراكش",
    quote: "وأخيرا شي حد تفكرنا، ياريت تزيدونا حصص أكثر حتى فالفرنسية.",
  },
];

interface PlatformContentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PlatformContentModal({
  isOpen,
  onClose,
}: PlatformContentModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="platform-content-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-blue-500/30 bg-[#060B18] text-slate-100 shadow-[0_24px_80px_-12px_rgba(37,99,235,0.5)]"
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
            <BookOpen size={16} className="shrink-0 text-blue-400" />
            <span>محتوى المنصة · التسيير والمحاسبة بالدارجة</span>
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

        {/* Scrollable Content Body */}
        <div className="relative flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="text-center">
            <h2
              id="platform-content-modal-title"
              className="text-balance text-xl font-black leading-snug text-white sm:text-2xl"
            >
              شنو غادي تلقى داخل{" "}
              <span className="bg-gradient-to-l from-amber-300 via-amber-200 to-blue-300 bg-clip-text text-transparent">
                منصة Gestion Bdarija
              </span>
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-300 sm:text-sm">
              كل وحدة مقسّمة لدروس تفاعلية بالدارجة، مصطلحات مهنية بالفرنسية، وتمارين تساعدك على التحضير للامتحان.
            </p>
          </div>

          {/* Bento Showcase inside Modal */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Primary Preview: Accounting Ledger */}
            <article className="flex flex-col justify-between rounded-xl border border-blue-500/25 bg-gradient-to-br from-[#0B1530] via-[#091229] to-[#12101B] p-5 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-amber-300 tabular-nums">
                    01. المحاسبة التطبيقية
                  </span>
                  <Scale size={17} className="text-blue-400" />
                </div>

                <h3 className="mt-2 text-base font-black text-white">
                  شرح بالدارجة وتطبيق عملي فـ Journal
                </h3>
                <p className="mt-1 text-xs leading-6 text-slate-300">
                  أمثلة واضحة من المخطط المحاسبي المغربي CGNC باش تفهم المنطق وتخدم التمارين بثقة.
                </p>
              </div>

              <div
                dir="ltr"
                className="mt-4 overflow-hidden rounded-xl border border-blue-500/25 bg-slate-950/75"
              >
                <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr] border-b border-slate-800 bg-slate-900/90 px-2.5 py-2 text-[11px] font-bold text-slate-300 sm:px-3.5">
                  <span>Compte (CGNC)</span>
                  <span className="text-right">Débit</span>
                  <span className="text-right">Crédit</span>
                </div>
                <div className="divide-y divide-slate-800/80 text-[11px] sm:text-xs">
                  <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr] items-center gap-1 px-2.5 py-2.5 sm:px-3.5">
                    <span className="truncate font-bold text-slate-100">
                      <span className="font-mono-num text-blue-400">5141</span> Banque
                    </span>
                    <span className="text-right font-mono-num font-bold text-amber-300 tabular-nums whitespace-nowrap">
                      15 000,00
                    </span>
                    <span className="text-right font-mono-num text-slate-500 tabular-nums">
                      —
                    </span>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr] items-center gap-1 px-2.5 py-2.5 sm:px-3.5">
                    <span className="truncate font-bold text-slate-100">
                      <span className="font-mono-num text-slate-400">1111</span> Capital Social
                    </span>
                    <span className="text-right font-mono-num text-slate-500 tabular-nums">
                      —
                    </span>
                    <span className="text-right font-mono-num font-bold text-blue-200 tabular-nums whitespace-nowrap">
                      15 000,00
                    </span>
                  </div>
                </div>
              </div>
            </article>

            {/* Secondary Cards */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <article className="flex flex-1 flex-col justify-between rounded-xl border border-amber-400/30 bg-slate-900/75 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-amber-300 tabular-nums">
                      02. اللغات المهنية
                    </span>
                    <Languages size={17} className="text-amber-300" />
                  </div>
                  <h3 className="mt-2 text-sm font-black text-white">
                    الفرنسية والإنجليزية ديال المقاولة
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-300">
                    مصطلحات الشغل والتواصل المهني من الصفر.
                  </p>
                </div>
              </article>

              <article className="flex flex-1 flex-col justify-between rounded-xl border border-blue-500/25 bg-slate-900/75 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-blue-300 tabular-nums">
                      03. متابعة الإنجاز
                    </span>
                    <LayoutDashboard size={17} className="text-blue-400" />
                  </div>
                  <h3 className="mt-2 text-sm font-black text-white">
                    اختبارات وتقدّم محفوظ
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-300">
                    كل درس ساليتيه كيتحفظ فـ حسابك باش تكمل وقتما بغيتي.
                  </p>
                </div>
              </article>
            </div>
          </div>

          {/* Compact Student Reviews Strip */}
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {MODAL_REVIEWS.map((review) => (
              <div
                key={review.name}
                className="rounded-xl border border-slate-800 bg-slate-900/65 p-3.5"
              >
                <Quote size={14} className="mb-1.5 text-amber-300/60" aria-hidden="true" />
                <p className="text-xs leading-5 text-slate-200">«{review.quote}»</p>
                <p className="mt-2 text-[11px] font-bold text-blue-300">
                  {review.name} · <span className="text-slate-400">{review.context}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA Strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-blue-500/20 bg-slate-950/90 px-4 py-3.5 sm:px-6">
          <span className="text-xs font-bold text-slate-300">
            الدروس المفتوحة متاحة مباشرة دون تسجيل
          </span>

          <Link
            to="/modules"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-amber-300 px-5 py-2 text-xs font-black text-slate-950 transition-transform duration-150 hover:brightness-105 active:scale-[0.98] whitespace-nowrap sm:w-auto"
          >
            <span>تصفح كل الموديلات</span>
            <ArrowLeft size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
