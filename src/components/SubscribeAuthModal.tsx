import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  CheckCircle2,
  LogIn,
  MessageCircle,
  X,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
} from "../lib/accessControl";
import {
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
} from "../lib/supabase";

interface SubscribeAuthModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SubscribeAuthModal({
  open,
  onClose,
}: SubscribeAuthModalProps) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );

  useEffect(() => {
    if (!open) return;
    let active = true;

    Promise.all([getAuthenticatedUser(), fetchPlatformAccessSettings()]).then(
      ([user, settingsRes]) => {
        if (!active) return;
        setAuthUser(user);
        setSettings(settingsRes.settings);
      }
    );

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);

    return () => {
      active = false;
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open, onClose]);

  if (!open) return null;

  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: authUser?.email,
  });

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="subscribe-modal-title"
              className="text-lg font-black leading-snug text-slate-900 sm:text-xl"
            >
              محتاج توجيه أو بغيتي تنضم لينا؟
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              تواصل معانا عبر واتساب، وغادي نوضحو ليك طريقة الانضمام ونعاونوك تختار المسار المناسب لمستواك.
            </p>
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

        {authUser && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-bold text-emerald-950">
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
            <span className="min-w-0 break-words">
              مسجل الدخول بحساب:{" "}
              <span dir="ltr" className="font-mono-num break-all text-blue-700">
                {authUser.email}
              </span>
            </span>
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <MessageCircle size={18} />
            <span>تواصل عبر واتساب</span>
          </a>

          {!authUser && (
            <Link
              to="/login"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <LogIn size={15} className="text-blue-600" />
              <span>عندك حساب بالفعل؟ تسجيل الدخول</span>
            </Link>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs font-bold">
          <Link
            to="/modules"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1 text-blue-600 hover:underline"
          >
            <span>تصفح الموديلات والدروس</span>
            <ArrowLeft size={13} />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-2 text-slate-500 hover:text-slate-800"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
