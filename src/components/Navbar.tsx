import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { isPaidSubscriptionActive } from "../lib/accessControl";
import { prefetchRoute } from "../lib/routePrefetch";
import {
  fetchCurrentUserProfile,
  getAuthenticatedUser,
  peekCurrentUserProfileCache,
  supabase,
} from "../lib/supabase";
import SubscribeAuthModal from "./SubscribeAuthModal";

const NAV_SUBSCRIBED_CACHE_KEY = "gb_nav_is_subscribed";
const NAV_SIGNED_IN_CACHE_KEY = "gb_nav_is_signed_in";
const NAV_ADMIN_CACHE_KEY = "gb_nav_is_admin";

function readSessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export default function Navbar() {
  const cachedProfile = peekCurrentUserProfileCache();
  const [menuOpen, setMenuOpen] = useState(false);
  const [subscribeModalOpen, setSubscribeModalOpen] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(() =>
    cachedProfile !== undefined
      ? isPaidSubscriptionActive(cachedProfile)
      : readSessionFlag(NAV_SUBSCRIBED_CACHE_KEY)
  );
  const [isSignedIn, setIsSignedIn] = useState<boolean>(() =>
    cachedProfile !== undefined
      ? Boolean(cachedProfile)
      : readSessionFlag(NAV_SIGNED_IN_CACHE_KEY)
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    cachedProfile !== undefined
      ? cachedProfile?.role === "admin"
      : readSessionFlag(NAV_ADMIN_CACHE_KEY)
  );
  const location = useLocation();

  useEffect(() => {
    let active = true;

    const syncUserState = async () => {
      const [user, { profile }] = await Promise.all([
        getAuthenticatedUser(),
        fetchCurrentUserProfile(),
      ]);
      if (!active) return;

      const signedIn = Boolean(user);
      const subscribed = isPaidSubscriptionActive(profile);
      const admin = profile?.role === "admin";
      setIsSignedIn(signedIn);
      setIsSubscribed(subscribed);
      setIsAdmin(admin);

      try {
        sessionStorage.setItem(NAV_SIGNED_IN_CACHE_KEY, signedIn ? "1" : "0");
        sessionStorage.setItem(NAV_SUBSCRIBED_CACHE_KEY, subscribed ? "1" : "0");
        sessionStorage.setItem(NAV_ADMIN_CACHE_KEY, admin ? "1" : "0");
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
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      void syncUserState();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const isHome = location.pathname === "/";
  const isModules =
    location.pathname === "/modules" || location.pathname.startsWith("/module");
  const isDashboard = location.pathname === "/dashboard";
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      <header className="sticky top-0 z-40 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-md md:h-16">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="فتح القائمة"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/80 text-blue-600 transition-colors hover:bg-blue-100 md:hidden"
            >
              <Menu size={20} />
            </button>

            <Link
              to="/"
              className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:gap-2.5 sm:text-lg"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 font-mono-num text-xs font-black text-white shadow-xs sm:h-9 sm:w-9 sm:text-sm">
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
              onPointerEnter={() => prefetchRoute("/modules")}
              onTouchStart={() => prefetchRoute("/modules")}
              onFocus={() => prefetchRoute("/modules")}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                isModules
                  ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                  : ""
              }`}
            >
              الموديلات
            </Link>
            {isSignedIn && (
              <Link
                to="/dashboard"
                onPointerEnter={() => prefetchRoute("/dashboard")}
                onTouchStart={() => prefetchRoute("/dashboard")}
                onFocus={() => prefetchRoute("/dashboard")}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-600 ${
                  isDashboard
                    ? "font-extrabold text-blue-600 underline decoration-blue-500 decoration-2 underline-offset-8"
                    : ""
                }`}
              >
                حسابي
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin/users"
                onPointerEnter={() => prefetchRoute("/admin/users")}
                onTouchStart={() => prefetchRoute("/admin/users")}
                onFocus={() => prefetchRoute("/admin/users")}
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

          {/* Zone 3: Consistent Top-Left CTA ("انضمام" or "حسابي") */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isSubscribed ? (
              <Link
                to="/dashboard"
                onPointerEnter={() => prefetchRoute("/dashboard")}
                onTouchStart={() => prefetchRoute("/dashboard")}
                onFocus={() => prefetchRoute("/dashboard")}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-4 sm:text-sm"
              >
                <UserCheck size={15} />
                حسابي
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSubscribeModalOpen(true)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-5 sm:text-sm"
              >
                انضمام
              </button>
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
        className={`fixed right-0 top-0 z-[60] flex h-full w-[290px] max-w-[85vw] flex-col overflow-y-auto border-l border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl transition-transform duration-200 md:hidden sm:p-6 ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2.5 text-base font-extrabold text-slate-900 sm:text-lg"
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
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
            aria-label="إغلاق القائمة"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto">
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
            الموديلات
          </Link>

          {isSignedIn && (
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
              حسابي
            </Link>
          )}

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

        <div className="mt-auto">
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
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setSubscribeModalOpen(true);
              }}
              className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            >
              انضمام
            </button>
          )}
        </div>
      </aside>

      <SubscribeAuthModal
        open={subscribeModalOpen}
        onClose={() => setSubscribeModalOpen(false)}
      />
    </>
  );
}
