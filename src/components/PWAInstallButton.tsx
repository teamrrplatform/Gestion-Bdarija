import { useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  variant?: "compact" | "banner";
  className?: string;
}

export default function PWAInstallButton({
  variant = "compact",
  className = "",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  // Show when browser offers native prompt, on iOS, or inside banner mode as helpful quick install guide
  const shouldRender = isInstallable || isIOS || variant === "banner";
  if (!shouldRender) {
    return null;
  }

  return (
    <>
      {variant === "banner" ? (
        <div
          className={`flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-white p-5 sm:flex-row sm:items-center ${className}`}
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Smartphone size={22} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                ثبّت منصة Gestion Bdarija فـ هاتفك بحال التطبيق
              </h3>
              <p className="mt-0.5 text-xs leading-6 text-slate-600">
                افتح الدروس بضغطة وحدة من شاشة الهاتف بلا ما تعاود تقلب على الرابط فالمتصفح.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            <Download size={16} />
            <span>{isInstallable ? "تثبيت التطبيق دابا" : "كيفاش نثبت التطبيق؟"}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap ${className}`}
        >
          <Smartphone size={15} />
          <span>{isInstallable ? "تثبيت التطبيق" : "أضف للشاشة الرئيسية"}</span>
        </button>
      )}

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="طريقة تثبيت التطبيق على الهاتف"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-600">
                <Smartphone size={20} />
                <h3 className="text-base font-black text-slate-900">
                  تثبيت التطبيق فـ هاتفك
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs leading-6 text-slate-700">
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">1.</span> ضغط على أيقونة المشاركة{" "}
                  <span className="inline-flex items-center gap-1 font-bold text-blue-600">
                    <Share size={13} /> (Share)
                  </span>{" "}
                  فـ أسفل متصفح Safari.
                </li>
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">2.</span> هبط لتحت واختار{" "}
                  <span className="font-bold text-slate-900">«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</span>.
                </li>
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">3.</span> ضغط على{" "}
                  <span className="font-bold text-emerald-700">«إضافة» (Add)</span> باش تبان الأيقونة فالشاشة.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs leading-6 text-slate-700">
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">1.</span> فتح قائمة المتصفح (3 نقط الفوق على اليمين أو الشمال).
                </li>
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">2.</span> اختار{" "}
                  <span className="font-bold text-slate-900">«تثبيت التطبيق»</span> أو{" "}
                  <span className="font-bold text-slate-900">«الإضافة إلى الشاشة الرئيسية»</span>.
                </li>
                <li className="rounded-xl bg-slate-50 p-3">
                  <span className="font-extrabold text-slate-900">3.</span> أكد التثبيت وغادي يولي عندك تطبيق سريع فالتلفون.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 h-10 w-full rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
            >
              فهمت، شكراً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
