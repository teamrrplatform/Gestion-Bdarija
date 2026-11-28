import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  MessageCircle,
  X,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
} from "../lib/accessControl";
import { fetchPlatformAccessSettings } from "../lib/supabase";

export default function MobileBottomNav() {
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );

  useEffect(() => {
    let active = true;
    fetchPlatformAccessSettings().then((res) => {
      if (active) setSettings(res.settings);
    });
    return () => {
      active = false;
    };
  }, []);

  // Hide inside full-screen lesson chat & admin dashboards
  const isLessonView =
    location.pathname.includes("/lesson/") && location.pathname.startsWith("/module/");
  const isAdminRoute = location.pathname.startsWith("/admin");

  if (isLessonView || isAdminRoute) {
    return null;
  }

  const isHome = location.pathname === "/";
  const isModules =
    location.pathname === "/modules" || location.pathname.startsWith("/module");
  const isDashboard = location.pathname === "/dashboard";
  const isSubscribe = location.pathname === "/subscribe";

  const whatsappDisplay = settings.whatsapp_display || "0647400201";
  const whatsappUrl = buildWhatsAppSubscribeUrl(settings);

  return (
    <>
      <nav
        dir="rtl"
        aria-label="شريط التنقل السريع للهاتف"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center px-1">
          <Link
            to="/"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-bold transition-colors ${
              isHome ? "text-blue-600" : "text-slate-500 hover:text-blue-600"
            }`}
          >
            <BookOpen size={20} strokeWidth={isHome ? 2.4 : 1.9} />
            <span>الرئيسية</span>
          </Link>

          <Link
            to="/modules"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-bold transition-colors ${
              isModules ? "text-blue-600" : "text-slate-500 hover:text-blue-600"
            }`}
          >
            <GraduationCap size={20} strokeWidth={isModules ? 2.4 : 1.9} />
            <span>الموديلات</span>
          </Link>

          <Link
            to="/dashboard"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-bold transition-colors ${
              isDashboard ? "text-blue-600" : "text-slate-500 hover:text-blue-600"
            }`}
          >
            <LayoutDashboard size={20} strokeWidth={isDashboard ? 2.4 : 1.9} />
            <span>حسابي</span>
          </Link>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-bold transition-colors ${
              isSubscribe || helpOpen
                ? "text-emerald-700"
                : "text-slate-500 hover:text-emerald-700"
            }`}
          >
            <HelpCircle size={20} strokeWidth={isSubscribe || helpOpen ? 2.4 : 1.9} />
            <span>مساعدة</span>
          </button>
        </div>
      </nav>

      {/* Friendly Help Bottom Sheet */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="المساعدة السريعة"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 backdrop-blur-xs md:hidden"
          onClick={() => setHelpOpen(false)}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-7 shadow-xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                محتاج مساعدة أو بغيتي تشترك؟
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs leading-6 text-slate-600">
              إلا لقيتي أي مشكل فالدخول أو بغيتي تفعّل الموديلات، حنا موجودين معاك فـ واتساب.
            </p>

            <div className="mt-4 grid gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setHelpOpen(false)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle size={18} />
                <span>تواصل معانا فـ واتساب ({whatsappDisplay})</span>
              </a>
              <Link
                to="/subscribe"
                onClick={() => setHelpOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
              >
                الاشتراك، الأثمنة والأسئلة الشائعة
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
