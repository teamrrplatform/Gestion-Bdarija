import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Instagram,
  Lock,
  LogOut,
  Pencil,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { type StudentProfileRecord } from "../lib/accessControl";
import {
  INSTAGRAM_FORMATS,
  INSTAGRAM_PRESETS,
  INSTAGRAM_THEMES,
  parseInstagramDesignJson,
  renderInstagramPostToCanvas,
  type InstagramDesignState,
  type InstagramFormatId,
  type InstagramLayoutId,
  type InstagramThemeId,
} from "../lib/instagramCanvas";
import {
  fetchCurrentUserProfile,
  isSupabaseConfigured,
  supabase,
} from "../lib/supabase";

const DEFAULT_DESIGN: InstagramDesignState = {
  format: "post_portrait",
  showSafeZone: true,
  ...INSTAGRAM_PRESETS[0].state,
};

const LAYOUT_OPTIONS: { id: InstagramLayoutId; label: string }[] = [
  { id: "roadmap", label: "خارطة طريق" },
  { id: "tip_card", label: "قاعدة ونصيحة" },
  { id: "versus_trap", label: "فخ ومقارنة" },
  { id: "reels_hook", label: "غلاف ريلز" },
];

export default function AdminInstagramStudio() {
  const [session, setSession] = useState<Session | null>(null);
  const [currentProfile, setCurrentProfile] = useState<StudentProfileRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [design, setDesign] = useState<InstagramDesignState>(DEFAULT_DESIGN);
  const [activePresetId, setActivePresetId] = useState<string>(INSTAGRAM_PRESETS[0].id);
  const [editorMode, setEditorMode] = useState<"visual" | "json">("visual");
  const [jsonDraft, setJsonDraft] = useState<string>(() =>
    JSON.stringify(
      {
        format: DEFAULT_DESIGN.format,
        theme: DEFAULT_DESIGN.theme,
        layout: DEFAULT_DESIGN.layout,
        badgeText: DEFAULT_DESIGN.badgeText,
        headline: DEFAULT_DESIGN.headline,
        highlightBox: DEFAULT_DESIGN.highlightBox,
        point1: DEFAULT_DESIGN.point1,
        point2: DEFAULT_DESIGN.point2,
        point3: DEFAULT_DESIGN.point3,
        point4: DEFAULT_DESIGN.point4,
        ctaText: DEFAULT_DESIGN.ctaText,
        handleText: DEFAULT_DESIGN.handleText,
      },
      null,
      2
    )
  );
  const [jsonError, setJsonError] = useState("");
  const [jsonApplied, setJsonApplied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadedOnce, setDownloadedOnce] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadAdminProfile = async () => {
    const meRes = await fetchCurrentUserProfile();
    setCurrentProfile(meRes.profile);
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthChecked(true);
      return;
    }

    client.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { error } = await client.auth.getUser();
        if (error) {
          await client.auth.signOut({ scope: "local" });
          setSession(null);
          setAuthChecked(true);
          return;
        }
      }
      setSession(data.session ?? null);
      setAuthChecked(true);
      void loadAdminProfile();
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthChecked(true);
      void loadAdminProfile();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        if (active) setFontsLoaded(true);
      });
    } else {
      setFontsLoaded(true);
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderInstagramPostToCanvas(canvas, design, {
      includeSafeZoneOverlay: design.showSafeZone,
    });
  }, [design, fontsLoaded]);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });
    setAuthLoading(false);
    if (error) {
      setAuthError(error.message);
    } else {
      setAuthPassword("");
      void loadAdminProfile();
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const serializeDesignForJson = (state: InstagramDesignState) =>
    JSON.stringify(
      {
        format: state.format,
        theme: state.theme,
        layout: state.layout,
        badgeText: state.badgeText,
        headline: state.headline,
        highlightBox: state.highlightBox,
        point1: state.point1,
        point2: state.point2,
        point3: state.point3,
        point4: state.point4,
        ctaText: state.ctaText,
        handleText: state.handleText,
      },
      null,
      2
    );

  const applyPreset = (presetId: string) => {
    const found = INSTAGRAM_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    const nextState: InstagramDesignState = {
      ...design,
      ...found.state,
      format:
        found.state.layout === "reels_hook"
          ? "reels_cover"
          : design.format === "reels_cover"
          ? "post_portrait"
          : design.format,
    };
    setDesign(nextState);
    setJsonDraft(serializeDesignForJson(nextState));
    setJsonError("");
  };

  const handleReset = () => {
    setActivePresetId(INSTAGRAM_PRESETS[0].id);
    setDesign(DEFAULT_DESIGN);
    setJsonDraft(serializeDesignForJson(DEFAULT_DESIGN));
    setJsonError("");
  };

  const handleSwitchEditorMode = (mode: "visual" | "json") => {
    if (mode === "json") {
      setJsonDraft(serializeDesignForJson(design));
      setJsonError("");
      setEditorMode("json");
      return;
    }

    try {
      const parsed = parseInstagramDesignJson(jsonDraft, design);
      setDesign(parsed);
      setJsonError("");
      setEditorMode("visual");
    } catch (err) {
      setJsonError(
        err instanceof Error ? err.message : "صيغة JSON غير صحيحة، أصلحها قبل الرجوع."
      );
    }
  };

  const handleApplyJson = () => {
    try {
      const parsed = parseInstagramDesignJson(jsonDraft, design);
      setDesign(parsed);
      setJsonDraft(serializeDesignForJson(parsed));
      setJsonError("");
      setJsonApplied(true);
      setTimeout(() => setJsonApplied(false), 2200);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "تحقق من صحة كود JSON.");
    }
  };

  const handleCopyInstagramPrompt = async () => {
    const promptText = `أنت مصمم محتوى لمنصة "Gestion Bdarija". أعطني منشور إنستغرام بصيغة Strict JSON فقط (كل المفاتيح بين "..." بدون trailing comma):
{
  "format": "post_portrait | post_square | reels_cover",
  "theme": "vip_navy | brand_blue | gold_languages | emerald_pro",
  "layout": "roadmap | tip_card | versus_trap | reels_hook",
  "badgeText": "شارة الموديل",
  "headline": "عنوان خطاف قصير بالدارجة",
  "highlightBox": "قاعدة أو عرض مميز",
  "point1": "نقطة 1 مختصرة",
  "point2": "نقطة 2 مختصرة",
  "point3": "نقطة 3 مختصرة",
  "point4": "نقطة 4 اختيارية",
  "ctaText": "دعوة لاتخاذ إجراء",
  "handleText": "@gestionbdarija"
}
الموضوع المطلوب: [اكتب الموضوع هنا]`;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
      }
      const offscreen = document.createElement("canvas");
      renderInstagramPostToCanvas(offscreen, design, {
        includeSafeZoneOverlay: false,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        offscreen.toBlob((result) => resolve(result), "image/png", 1)
      );

      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `gestion-bdarija-${design.format}-${design.theme}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const dataUrl = offscreen.toDataURL("image/png", 1);
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `gestion-bdarija-${design.format}-${design.theme}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setDownloadedOnce(true);
      setTimeout(() => setDownloadedOnce(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const isAdminUser = !isSupabaseConfigured || currentProfile?.role === "admin";
  const formatSpec = INSTAGRAM_FORMATS[design.format];
  const isVersusLayout = design.layout === "versus_trap";

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {!authChecked ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">جاري التحقق من الصلاحيات...</p>
          </div>
        ) : isSupabaseConfigured && !session ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock size={20} />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900">
                  دخول المشرف — استوديو إنستغرام
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  سجل الدخول بحساب المشرف باش تصمم وتحمل منشورات المنصة.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleSignIn(e)} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@example.com"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
              {authError && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs font-bold text-red-700">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="h-10 w-full rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {authLoading ? "جاري الدخول..." : "دخول المشرف"}
              </button>
            </form>
          </section>
        ) : !isAdminUser ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle size={22} />
            </div>
            <h1 className="text-lg font-black text-slate-900">
              هاد الصفحة خاصة بالمشرف فقط
            </h1>
            <p className="mt-2 text-xs leading-6 text-slate-600">
              مسجل حالياً بحساب طالب (<span dir="ltr">{session?.user.email}</span>).
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/modules"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                الرجوع للموديلات
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <LogOut size={14} />
                تسجيل الخروج
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Top Bar & Admin Switcher */}
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
              <div>
                <nav
                  aria-label="مسار التنقل"
                  className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"
                >
                  <Link to="/" className="text-blue-600 hover:underline">
                    الرئيسية
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-bold text-slate-900">استوديو إنستغرام</span>
                </nav>
                <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
                  استوديو تصميم منشورات وريلز إنستغرام
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  صاوب بوستات (4:5 أو 1:1) وأغلفة ريلز (9:16) بهوية Gestion Bdarija وحملهم بصيغة PNG عالية الدقة.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
                  <Link
                    to="/admin/lessons"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <BookOpen size={14} />
                    إدارة الدروس
                  </Link>
                  <Link
                    to="/admin/users"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <Users size={14} />
                    إدارة المشتركين
                  </Link>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap">
                    <Instagram size={14} />
                    استوديو إنستغرام
                  </span>
                  <Link
                    to="/admin/worksheet"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
                  >
                    <FileText size={14} />
                    أوراق الفيديو PDF
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw size={14} />
                  إعادة ضبط
                </button>
              </div>
            </div>

            {/* Studio Grid: Controls + Live Canvas Preview */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* LEFT / START CONTROLS */}
              <section
                aria-label="إعدادات التصميم"
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
              >
                {/* Editor Mode Switcher: Visual vs JSON */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorMode("visual")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      editorMode === "visual"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Pencil size={14} />
                    <span>تعديل مرئي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchEditorMode("json")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      editorMode === "json"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Code2 size={14} />
                    <span>إضافة عبر JSON</span>
                  </button>
                </div>

                {editorMode === "json" ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        لصّق كود JSON ديال المنشور
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyInstagramPrompt()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                      >
                        {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedPrompt ? "تم نسخ البرومبت" : "نسخ برومبت JSON"}</span>
                      </button>
                    </div>

                    <textarea
                      dir="ltr"
                      rows={18}
                      value={jsonDraft}
                      onChange={(e) => {
                        setJsonDraft(e.target.value);
                        setJsonError("");
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-slate-950 p-3.5 font-mono-num text-xs leading-5 text-emerald-300 focus:border-blue-500 focus:outline-none"
                    />

                    {jsonError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-bold text-red-800">
                        {jsonError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleApplyJson}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
                    >
                      {jsonApplied ? (
                        <>
                          <Check size={15} />
                          <span>تم تطبيق JSON على المعاينة!</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={15} />
                          <span>تطبيق JSON على التصميم</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <>
                {/* Presets */}
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-black text-slate-900">
                    <Sparkles size={14} className="text-amber-600" />
                    <span>نماذج جاهزة للتعديل السريع</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {INSTAGRAM_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.id)}
                        className={`rounded-xl border px-3 py-2 text-right text-xs font-bold transition-colors ${
                          activePresetId === preset.id
                            ? "border-blue-600 bg-blue-50 text-blue-800"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dimensions / Format */}
                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">
                      الأبعاد (Format Instagram)
                    </span>
                    <span className="font-mono-num text-xs font-bold text-slate-500">
                      {formatSpec.ratioLabel} px
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                    {(Object.keys(INSTAGRAM_FORMATS) as InstagramFormatId[]).map((fid) => {
                      const item = INSTAGRAM_FORMATS[fid];
                      const active = design.format === fid;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setDesign((prev) => ({ ...prev, format: fid }))}
                          className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                            active
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {item.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {design.format === "reels_cover" && (
                    <button
                      type="button"
                      onClick={() =>
                        setDesign((prev) => ({ ...prev, showSafeZone: !prev.showSafeZone }))
                      }
                      className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-amber-800 hover:text-amber-950"
                    >
                      {design.showSafeZone ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>
                        {design.showSafeZone
                          ? "إخفاء خطوط الأمان للريلز (ما كتبانش فالتحميل)"
                          : "إظهار خطوط الأمان للريلز (حدود البروفايل 4:5)"}
                      </span>
                    </button>
                  )}
                </div>

                {/* Brand Themes */}
                <div className="border-t border-slate-100 pt-4">
                  <span className="mb-2 block text-xs font-black text-slate-900">
                    هوية الألوان
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(INSTAGRAM_THEMES) as InstagramThemeId[]).map((tid) => {
                      const t = INSTAGRAM_THEMES[tid];
                      const active = design.theme === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => setDesign((prev) => ({ ...prev, theme: tid }))}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                            active
                              ? "border-blue-600 bg-blue-50/70 text-slate-950"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                            style={{
                              background: `linear-gradient(135deg, ${t.bgStart}, ${t.accent})`,
                            }}
                          />
                          <span className="truncate">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Layout Selector */}
                <div className="border-t border-slate-100 pt-4">
                  <span className="mb-2 block text-xs font-black text-slate-900">
                    تخطيط البطاقة
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 sm:grid-cols-4">
                    {LAYOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDesign((prev) => ({ ...prev, layout: opt.id }))}
                        className={`rounded-lg px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          design.layout === opt.id
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Content Fields */}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      شارة الموديل أو التنبيه (الفوق)
                    </label>
                    <input
                      type="text"
                      value={design.badgeText}
                      onChange={(e) =>
                        setDesign((prev) => ({ ...prev, badgeText: e.target.value }))
                      }
                      placeholder="مثال: M104 · المحاسبة العامة 1"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      العنوان الرئيسي (الخطاف)
                    </label>
                    <textarea
                      rows={2}
                      value={design.headline}
                      onChange={(e) =>
                        setDesign((prev) => ({ ...prev, headline: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs font-semibold leading-5 text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      الإطار المميز (قاعدة، جملة أجنبية، أو سعر)
                    </label>
                    <input
                      type="text"
                      value={design.highlightBox}
                      onChange={(e) =>
                        setDesign((prev) => ({ ...prev, highlightBox: e.target.value }))
                      }
                      placeholder="اختياري — خليها خاوية إلا ما احتاجيتيهاش"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {isVersusLayout ? "الخطأ الشائع (البطاقة الحمراء)" : "النقطة 1"}
                      </label>
                      <input
                        type="text"
                        value={design.point1}
                        onChange={(e) =>
                          setDesign((prev) => ({ ...prev, point1: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {isVersusLayout ? "القاعدة الصحيحة — السطر 1 (الخضراء)" : "النقطة 2"}
                      </label>
                      <input
                        type="text"
                        value={design.point2}
                        onChange={(e) =>
                          setDesign((prev) => ({ ...prev, point2: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {isVersusLayout ? "القاعدة الصحيحة — السطر 2" : "النقطة 3"}
                      </label>
                      <input
                        type="text"
                        value={design.point3}
                        onChange={(e) =>
                          setDesign((prev) => ({ ...prev, point3: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    {!isVersusLayout && design.layout !== "reels_hook" && (
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          النقطة 4 (اختياري)
                        </label>
                        <input
                          type="text"
                          value={design.point4}
                          onChange={(e) =>
                            setDesign((prev) => ({ ...prev, point4: e.target.value }))
                          }
                          placeholder="اختياري"
                          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        نص الشريط التحتاني (CTA)
                      </label>
                      <input
                        type="text"
                        value={design.ctaText}
                        onChange={(e) =>
                          setDesign((prev) => ({ ...prev, ctaText: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        حساب إنستغرام / الموقع
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={design.handleText}
                        onChange={(e) =>
                          setDesign((prev) => ({ ...prev, handleText: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono-num text-xs font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
                  </>
                )}
              </section>

              {/* RIGHT / LIVE CANVAS PREVIEW & DOWNLOAD */}
              <section
                aria-label="المعاينة والتحميل"
                className="lg:sticky lg:top-24 lg:col-span-7"
              >
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <p className="text-sm font-black text-slate-900">
                        معاينة مباشرة ({formatSpec.label})
                      </p>
                      <p className="mt-0.5 font-mono-num text-xs font-semibold text-slate-500">
                        الدقة الكاملة للتصدير: {formatSpec.ratioLabel} px
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={downloading}
                      onClick={() => void handleDownloadPng()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
                    >
                      {downloadedOnce ? (
                        <>
                          <Check size={16} />
                          <span>تم التحميل بنجاح</span>
                        </>
                      ) : (
                        <>
                          <Download size={16} />
                          <span>
                            {downloading ? "جاري التصدير..." : "تحميل الصورة (PNG)"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-center rounded-xl bg-slate-100 p-4 sm:p-6">
                    <canvas
                      ref={previewCanvasRef}
                      className="max-h-[680px] w-auto max-w-full rounded-xl shadow-md"
                    />
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
