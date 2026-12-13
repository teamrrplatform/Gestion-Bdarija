import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCurrentUserProfile, supabase } from "../lib/supabase";
import PWAInstallButton from "./PWAInstallButton";

export default function Footer() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      const { profile } = await fetchCurrentUserProfile();
      if (!active) return;
      setIsAdmin(profile?.role === "admin");
    };

    void checkAdmin();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void checkAdmin();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <footer className="border-t border-slate-200 bg-white pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-sm text-slate-500 sm:py-8 md:flex-row md:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center font-extrabold text-slate-900">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-emerald-500 font-mono-num text-[11px] font-black text-white">
            GB
          </span>
          <span dir="ltr">
            Gestion <span className="text-blue-600">Bdarija</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-medium text-slate-500">
            منصة دروس التسيير والمحاسبة
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-semibold text-slate-600 sm:gap-6">
          <Link to="/" className="py-1.5 transition-colors hover:text-blue-600">
            الرئيسية
          </Link>
          <Link to="/modules" className="py-1.5 transition-colors hover:text-blue-600">
            الموديلات
          </Link>
          <Link to="/dashboard" className="py-1.5 transition-colors hover:text-blue-600">
            حسابي
          </Link>
          <Link to="/subscribe" className="py-1.5 transition-colors hover:text-blue-600">
            انضمام
          </Link>
          {isAdmin && (
            <>
              <Link to="/admin/lessons" className="py-1.5 transition-colors hover:text-blue-600">
                إدارة الدروس
              </Link>
              <Link to="/admin/users" className="py-1.5 transition-colors hover:text-blue-600">
                إدارة المشتركين
              </Link>
              <Link to="/admin/worksheet" className="py-1.5 transition-colors hover:text-blue-600">
                أوراق الفيديو PDF
              </Link>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          <PWAInstallButton variant="compact" />
          <p className="text-xs text-slate-400 tabular-nums">
            © 2026 Gestion Bdarija. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
}
