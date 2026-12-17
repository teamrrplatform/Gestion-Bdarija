import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  Phone,
  UserCheck,
  UserPlus,
} from "lucide-react";
import {
  buildWhatsAppSubscribeUrl,
  DEFAULT_PLATFORM_SETTINGS,
} from "../lib/accessControl";
import { ensureStudentProfile, isSupabaseConfigured, supabase } from "../lib/supabase";

interface StudentAuthPanelProps {
  title?: string;
  description?: string;
  onSuccess?: (user: User) => void;
  compact?: boolean;
  defaultMode?: "signin" | "signup";
}

export default function StudentAuthPanel({
  title = "سجل الدخول لحفظ تقدمك",
  description = "سجّل دخولك باش يتحفظ تقدمك في الدروس والنقاط وتكمل المراجعة من أي جهاز.",
  onSuccess,
  compact = false,
  defaultMode = "signin",
}: StudentAuthPanelProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">(defaultMode);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const whatsappHelpUrl = buildWhatsAppSubscribeUrl(DEFAULT_PLATFORM_SETTINGS, {
    email: email.trim() || undefined,
  });

  const mapAuthError = (message: string) => {
    const lower = message.toLowerCase();
    if (lower.includes("invalid login credentials")) {
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من المعطيات أو استخدم خيار «نسيت كلمة المرور؟».";
    }
    if (lower.includes("email not confirmed")) {
      return "الحساب يحتاج إلى تأكيد: افتح بريدك الإلكتروني واضغط على رابط التفعيل.";
    }
    if (lower.includes("user already registered")) {
      return "هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.";
    }
    if (lower.includes("password should be at least")) {
      return "كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل.";
    }
    if (lower.includes("rate limit") || lower.includes("too many requests")) {
      return "تم تسجيل عدة محاولات متتالية. انتظر دقيقة ثم حاول مجدداً.";
    }
    return "حدث خطأ أثناء الاتصال. تأكد من معطياتك أو تواصل معنا عبر واتساب للمساعدة.";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("يرجى إدخال بريد إلكتروني صحيح (مثال: ahmed@gmail.com).");
      return;
    }

    if (mode !== "reset" && password.length < 6) {
      setErrorMsg("كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setInfoMsg("");

    try {
      if (mode === "reset") {
        const redirectTo = `${window.location.origin}/dashboard?reset=1`;
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.message));
          return;
        }
        setInfoMsg(
          "أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني. يرجى تفقد صندوق الوارد."
        );
        return;
      }

      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.message));
          return;
        }
        if (data.user) {
          await ensureStudentProfile(data.user);
          setPassword("");
          onSuccess?.(data.user);
        }
      } else {
        const cleanFullName = fullName.trim();
        const cleanPhone = phone.trim();
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options:
            cleanFullName || cleanPhone
              ? {
                  data: {
                    ...(cleanFullName ? { full_name: cleanFullName } : {}),
                    ...(cleanPhone ? { phone: cleanPhone } : {}),
                  },
                }
              : undefined,
        });
        if (error) {
          setErrorMsg(mapAuthError(error.message));
          return;
        }
        if (data.session && data.user) {
          await ensureStudentProfile(data.user, {
            full_name: cleanFullName,
            phone: cleanPhone,
          });
          setPassword("");
          onSuccess?.(data.user);
        } else {
          setInfoMsg(
            "تم إنشاء حسابك بنجاح. يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك، ثم تسجيل الدخول."
          );
          setMode("signin");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        تسجيل الحسابات غير مفعل حالياً في هذه النسخة.
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={`rounded-2xl border border-blue-200 bg-white ${
        compact ? "p-4 sm:p-5" : "p-4 sm:p-7"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-blue-600">
            <Lock size={15} className="text-blue-600" />
            <span>حسابك التعليمي لحفظ التقدم</span>
          </div>
          <h2 className="mt-1.5 text-lg font-black text-slate-900">{title}</h2>
          <p className="mt-1 text-xs leading-6 text-slate-600 sm:text-sm">
            {description}
          </p>
        </div>

        <div className="inline-flex w-full shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:flex-initial whitespace-nowrap ${
              mode === "signin"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:text-blue-600"
            }`}
          >
            <LogIn size={13} />
            عندي حساب
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:flex-initial whitespace-nowrap ${
              mode === "signup"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:text-emerald-700"
            }`}
          >
            <UserPlus size={13} />
            حساب جديد
          </button>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 grid gap-3 sm:grid-cols-12">
        {mode === "signup" && (
          <>
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                الاسم الكامل (اختياري)
              </label>
              <div className="relative">
                <UserCheck
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثلاً: سلمى العلمي"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                رقم الواتساب (اختياري)
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06XXXXXXXX"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-left text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>
            </div>
          </>
        )}

        <div
          className={
            mode === "reset"
              ? "sm:col-span-8"
              : mode === "signup"
              ? "sm:col-span-6"
              : "sm:col-span-5"
          }
        >
          <label className="mb-1 block text-xs font-bold text-slate-700">
            البريد الإلكتروني
          </label>
          <div className="relative">
            <Mail
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ahmed@gmail.com"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-left text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>
        </div>

        {mode !== "reset" && (
          <div className={mode === "signup" ? "sm:col-span-6" : "sm:col-span-4"}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                كلمة المرور
              </label>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setErrorMsg("");
                    setInfoMsg("");
                  }}
                  className="min-h-[28px] text-[11px] font-bold text-blue-600 hover:underline"
                >
                  نسيت كلمة المرور؟
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                dir="ltr"
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-11 text-left text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-800"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        )}

        <div
          className={
            mode === "reset"
              ? "sm:col-span-4 sm:self-end"
              : mode === "signup"
              ? "sm:col-span-12"
              : "sm:col-span-3 sm:self-end"
          }
        >
          <button
            type="submit"
            disabled={loading}
            className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white transition-colors disabled:opacity-60 whitespace-nowrap ${
              mode === "signup"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              mode === "reset" && <KeyRound size={15} />
            )}
            <span>
              {loading
                ? "جاري التحقق..."
                : mode === "reset"
                ? "إرسال رابط الاسترجاع"
                : mode === "signin"
                ? "دخول"
                : "إنشاء الحساب"}
            </span>
          </button>
        </div>
      </form>

      {mode === "reset" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className="font-bold text-blue-600 hover:underline"
          >
            ← الرجوع لتسجيل الدخول
          </button>
          <a
            href={whatsappHelpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:underline"
          >
            <MessageCircle size={14} />
            واجهت مشكلة؟ تواصل معنا عبر واتساب
          </a>
        </div>
      )}

      {errorMsg && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{errorMsg}</span>
          <a
            href={whatsappHelpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-emerald-700 underline whitespace-nowrap"
          >
            <MessageCircle size={13} />
            طلب المساعدة عبر واتساب
          </a>
        </div>
      )}
      {infoMsg && (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
          {infoMsg}
        </p>
      )}
    </div>
  );
}
