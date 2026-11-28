import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageCircle,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { isPaidSubscriptionActive } from "../lib/accessControl";
import { fetchCurrentUserProfile, supabase } from "../lib/supabase";
import PWAInstallButton from "./PWAInstallButton";

const NAV_SUBSCRIBED_CACHE_KEY = "gb_nav_is_subscribed";

function readCachedSubscribedState(): boolean {
  try {
    return sessionStorage.getItem(NAV_SUBSCRIBED_CACHE_KEY) === "1";
  } catch {
    return false;
  }
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(readCachedSubscribedState);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  useEffect(() => {
    let active = true;

    const syncUserState = async () => {
      const { profile } = await fetchCurrentUserProfile();
      if (!active) return;

      const subscribed = isPaidSubscriptionActive(profile);
      setIsSubscribed(subscribed);
      setIsAdmin(profile?.role === "admin");

      try {
        sessionStorage.setItem(NAV_SUBSCRIBED_CACHE_KEY, subscribed ? "1" : "0");
      } catch {
        // Ignore storage restrictions
      }
    };

    void syncUserState();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncUserState();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const isHome = location.pathname === "/";
  const isModules =
    location.pathname === "/modules" || location.pathname.startsWith("/module");
  const isDashboard = location.pathname === "/dashboard";
  const isSubscribe = location.pathname === "/subscribe";
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      <header className="sticky top-0 z-40 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-md md:h-16">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="فتح القائمة"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/80 text-blue-600 transition-colors hover:bg-blue-100 md:hidden"
            >
              <Menu size={20} />
            </button>

            <Link
              to="/"
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 font-mono-num text-sm font-black text-white shadow-xs">
                GB
              </span>
              <span dir="ltr">
                Gestion <span className="text-blue-600">Bdarija</span>
              </span>
            </Link>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                isHome
                  ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              الرئيسية
            </Link>
            <Link
              to="/modules"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                isModules
                  ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              الموديلات
            </Link>
            <Link
              to="/dashboard"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                isDashboard
                  ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              تقدمي ونقاطي
            </Link>
            <Link
              to="/subscribe"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                isSubscribe
                  ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              الاشتراك
            </Link>
            {isAdmin && (
              <Link
                to="/admin/users"
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                  isAdminRoute
                    ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                    : ""
                }`}
              >
                <ShieldCheck size={15} />
                الإدارة
              </Link>
            )}
          </nav>

          {/* Zone 3: Consistent Top-Left CTA ("اشترك" or "حسابي") */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isSubscribed ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <UserCheck size={15} />
                حسابي
              </Link>
            ) : (
              <Link
                to="/subscribe"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                اشترك
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      <div
        onClick={closeMenu}
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-50 bg-slate-950/40 transition-opacity duration-200 md:hidden ${
          menuOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      <aside
        dir="rtl"
        aria-label="القائمة الجانبية"
        className={`fixed right-0 top-0 z-[60] flex h-full w-[290px] max-w-[85vw] flex-col border-l border-slate-200 bg-white p-6 shadow-xl transition-transform duration-200 md:hidden ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2.5 text-lg font-extrabold text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 font-mono-num text-xs font-black text-white">
              GB
            </span>
            <span dir="ltr">
              Gestion <span className="text-blue-600">Bdarija</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={closeMenu}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
            aria-label="إغلاق القائمة"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-2 px-1 text-xs font-bold text-blue-600">مسار التنقل السريع</p>
        <nav className="space-y-1.5">
          <Link
            to="/"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              isHome
                ? "border border-blue-200 bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-blue-50/50"
            }`}
          >
            <BookOpen size={18} />
            الرئيسية
          </Link>

          <Link
            to="/modules"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              isModules
                ? "border border-blue-200 bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-blue-50/50"
            }`}
          >
            <GraduationCap size={18} />
            الموديلات الدراسية
          </Link>

          <Link
            to="/dashboard"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              isDashboard
                ? "border border-blue-200 bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-blue-50/50"
            }`}
          >
            <LayoutDashboard size={18} />
            تقدمي ونقاطي
          </Link>

          <Link
            to="/subscribe"
            onClick={closeMenu}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              isSubscribe
                ? "border border-blue-200 bg-blue-50 text-blue-700"
                : "text-slate-700 hover:bg-blue-50/50"
            }`}
          >
            <MessageCircle size={18} />
            الاشتراك
          </Link>

          {isAdmin && (
            <Link
              to="/admin/users"
              onClick={closeMenu}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                isAdminRoute
                  ? "border border-blue-200 bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-blue-50/50"
              }`}
            >
              <ShieldCheck size={18} />
              الإدارة
            </Link>
          )}
        </nav>

        <div className="mt-auto space-y-2.5">
          <PWAInstallButton variant="compact" className="w-full" />
          {isSubscribed ? (
            <Link
              to="/dashboard"
              onClick={closeMenu}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            >
              <UserCheck size={16} />
              حسابي
            </Link>
          ) : (
            <Link
              to="/subscribe"
              onClick={closeMenu}
              className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            >
              اشترك
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
