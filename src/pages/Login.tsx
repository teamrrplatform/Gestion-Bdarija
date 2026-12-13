import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { ArrowLeft, CheckCircle2, MessageCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import StudentAuthPanel from "../components/StudentAuthPanel";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformAccessSettings,
} from "../lib/accessControl";
import {
  fetchPlatformAccessSettings,
  getAuthenticatedUser,
  supabase,
} from "../lib/supabase";

function getSafeRedirect(rawRedirect: string | null): string {
  if (!rawRedirect) return "/modules";
  if (rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")) {
    return rawRedirect;
  }
  return "/modules";
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = getSafeRedirect(searchParams.get("redirect"));

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );

  useEffect(() => {
    let active = true;

    Promise.all([getAuthenticatedUser(), fetchPlatformAccessSettings()]).then(
      ([user, settingsRes]) => {
        if (!active) return;
        setAuthUser(user);
        setSettings(settingsRes.settings);
      }
    );

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const whatsappUrl = buildWhatsAppSubscribeUrl(settings, {
    email: authUser?.email,
  });

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-3.5 py-7 sm:px-6 sm:py-10">
        {authUser ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-8">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-black text-slate-900">
                  راك مسجل بالحساب ديالك
                </h1>
                <p className="mt-1 break-words text-sm text-slate-600">
                  الإيميل المسجل:{" "}
                  <span dir="ltr" className="font-mono-num break-all font-bold text-blue-700">
                    {authUser.email}
                  </span>
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Link
                    to={redirectTarget}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 sm:flex-initial whitespace-nowrap"
                  >
                    <span>متابعة القراية</span>
                    <ArrowLeft size={14} />
                  </Link>
                  <Link
                    to="/dashboard"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 sm:flex-initial whitespace-nowrap"
                  >
                    حسابي وتقدمي
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <StudentAuthPanel
              defaultMode="signin"
              title="تسجيل الدخول لحسابك"
              description="دخل الإيميل وكلمة المرور ديالك باش تكمل القراية وتحفظ نقطك."
              onSuccess={() => {
                navigate(redirectTarget, { replace: true });
              }}
            />

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-4 text-xs sm:flex-row sm:items-center sm:px-5">
              <span className="font-bold text-slate-800">
                بغيتي نعاونوك فالمراجعة؟ تواصل معانا
              </span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white transition-colors hover:bg-emerald-700 sm:w-auto whitespace-nowrap"
              >
                <MessageCircle size={15} />
                <span>تواصل فـ واتساب الآن</span>
              </a>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
