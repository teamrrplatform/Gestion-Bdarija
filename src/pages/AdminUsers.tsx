import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Database,
  Download,
  FileText,
  Instagram,
  Layers,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Receipt,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Unlock,
  Users,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { MODULES_CATALOG } from "../data/curriculum";
import {
  buildReceiptReference,
  renderActivationReceiptToCanvas,
} from "../lib/activationReceiptCanvas";
import {
  ADMIN_SQL_SETUP_SCRIPT,
  DEFAULT_PLATFORM_SETTINGS,
  getPriceDisplayDetails,
  isPaidSubscriptionActive,
  normalizeModuleCodeList,
  normalizeModulePricesMap,
  normalizeWhatsAppDigits,
  type PlatformAccessSettings,
  type StudentProfileRecord,
  type SubscriptionStatus,
  type SubscriptionTier,
  type UserRole,
} from "../lib/accessControl";
import {
  fetchAllStudentProfiles,
  fetchCurrentUserProfile,
  fetchPlatformAccessSettings,
  getValidatedSession,
  isSupabaseConfigured,
  supabase,
  updatePlatformAccessSettings,
  updateStudentProfileAdmin,
} from "../lib/supabase";

type UserFilter = "all" | "paid" | "free" | "restricted" | "admin";
type AdminUsersTab = "users" | "settings";

function addDaysIso(days: number): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function formatArabicDate(iso: string | null): string {
  if (!iso) return "غير محدد";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "غير محدد";
  return d.toLocaleDateString("fr-MA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default function AdminUsers() {
  const [session, setSession] = useState<Session | null>(null);
  const [currentProfile, setCurrentProfile] = useState<StudentProfileRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState<AdminUsersTab>("users");
  const [profiles, setProfiles] = useState<StudentProfileRecord[]>([]);
  const [settings, setSettings] = useState<PlatformAccessSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [modulePricesColumnMissing, setModulePricesColumnMissing] = useState(false);
  const [copiedPricesSql, setCopiedPricesSql] = useState(false);
  const [bulkPriceInput, setBulkPriceInput] = useState("");

  const [filter, setFilter] = useState<UserFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [expandedModulesUserId, setExpandedModulesUserId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Official Activation Receipt Generator Modal State
  const receiptCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [receiptTargetUser, setReceiptTargetUser] =
    useState<StudentProfileRecord | null>(null);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receiptAmount, setReceiptAmount] = useState("");
  const [receiptMethod, setReceiptMethod] = useState("");
  const [receiptNote, setReceiptNote] = useState("");
  const [receiptRendering, setReceiptRendering] = useState(false);
  const [receiptCopiedImage, setReceiptCopiedImage] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<StudentProfileRecord | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("student");
  const [editTier, setEditTier] = useState<SubscriptionTier>("free");
  const [editStatus, setEditStatus] = useState<SubscriptionStatus>("active");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editUnlockedModules, setEditUnlockedModules] = useState<string[]>([]);
  const [editPaidUntil, setEditPaidUntil] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setLoadError("");
    setPermissionDenied(false);
    try {
      const [meRes, settingsRes] = await Promise.all([
        fetchCurrentUserProfile(),
        fetchPlatformAccessSettings(),
      ]);
      setCurrentProfile(meRes.profile);
      setSettings(settingsRes.settings);
      setModulePricesColumnMissing(Boolean(settingsRes.modulePricesColumnMissing));

      let isTableMissing = Boolean(meRes.tableMissing || settingsRes.tableMissing);
      let denied = Boolean(meRes.permissionDenied);
      let profilesList: StudentProfileRecord[] = [];
      let profileLoadErr = "";

      if (meRes.profile?.role === "admin") {
        const profilesRes = await fetchAllStudentProfiles();
        profilesList = profilesRes.profiles;
        if (profilesRes.tableMissing) {
          isTableMissing = true;
        }
        if (profilesRes.permissionDenied) {
          denied = true;
        }
        if (
          profilesRes.error &&
          !profilesRes.tableMissing &&
          !profilesRes.permissionDenied
        ) {
          profileLoadErr = profilesRes.error;
        }
      }

      setTableMissing(isTableMissing);
      setProfiles(profilesList);
      setPermissionDenied(denied);
      setLoadError(profileLoadErr);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthChecked(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    void getValidatedSession().then((validSession) => {
      if (cancelled) return;
      setSession(validSession);
      setAuthChecked(true);
      void loadData();
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthChecked(true);
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      void loadData();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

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
      setStatusMessage({
        type: "success",
        text: "تم تسجيل الدخول بنجاح.",
      });
      void loadData();
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatusMessage({ type: "success", text: "تم تسجيل الخروج." });
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_SQL_SETUP_SCRIPT);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const MODULE_PRICES_SQL_SNIPPET =
    "alter table public.platform_settings add column if not exists module_prices jsonb not null default '{}'::jsonb;";

  const handleCopyPricesSql = async () => {
    try {
      await navigator.clipboard.writeText(MODULE_PRICES_SQL_SNIPPET);
      setCopiedPricesSql(true);
      setTimeout(() => setCopiedPricesSql(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const ALL_MODULE_CODES = useMemo(
    () => MODULES_CATALOG.map((m) => m.code.toUpperCase()),
    []
  );

  const resolveEffectiveUnlockedModules = (user: StudentProfileRecord): string[] => {
    const normalized = normalizeModuleCodeList(user.unlocked_modules);
    if (normalized.includes("ALL") || normalized.includes("*")) {
      return ALL_MODULE_CODES;
    }
    if (normalized.length === 0 && user.subscription_tier === "paid") {
      return ALL_MODULE_CODES;
    }
    return normalized;
  };

  const stats = useMemo(() => {
    const total = profiles.length;
    const paidActive = profiles.filter(
      (p) => isPaidSubscriptionActive(p) && p.role !== "admin"
    ).length;
    const freeActive = profiles.filter(
      (p) =>
        p.role !== "admin" &&
        p.is_active &&
        !isPaidSubscriptionActive(p) &&
        p.subscription_status === "active"
    ).length;
    const restricted = profiles.filter(
      (p) =>
        !p.is_active ||
        p.subscription_status === "suspended" ||
        p.subscription_status === "expired" ||
        ((p.subscription_tier === "paid" || p.unlocked_modules.length > 0) &&
          p.paid_until &&
          new Date(p.paid_until).getTime() <= Date.now())
    ).length;
    return { total, paidActive, freeActive, restricted };
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((item) => {
      const isPaid = isPaidSubscriptionActive(item);
      const isRestricted =
        !item.is_active ||
        item.subscription_status === "suspended" ||
        item.subscription_status === "expired" ||
        ((item.subscription_tier === "paid" || item.unlocked_modules.length > 0) &&
          !isPaid);

      const matchesFilter =
        filter === "all" ||
        (filter === "paid" && isPaid && item.role !== "admin") ||
        (filter === "free" &&
          item.is_active &&
          !isPaid &&
          item.subscription_status === "active" &&
          item.role !== "admin") ||
        (filter === "restricted" && isRestricted) ||
        (filter === "admin" && item.role === "admin");

      const matchesSearch =
        !q ||
        item.email.toLowerCase().includes(q) ||
        item.full_name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [profiles, filter, searchQuery]);

  const openReceiptGenerator = (user: StudentProfileRecord) => {
    const notesLower = (user.admin_notes || "").toLowerCase();
    let guessedMethod = "";
    if (notesLower.includes("cih")) guessedMethod = "تحويل بنكي CIH";
    else if (notesLower.includes("cash plus") || notesLower.includes("كاش بلوس"))
      guessedMethod = "Cash Plus";
    else if (notesLower.includes("wafacash") || notesLower.includes("وفاكاش"))
      guessedMethod = "Wafacash";
    else if (notesLower.includes("attijari") || notesLower.includes("التجاري"))
      guessedMethod = "التجاري وفا بنك";
    else if (notesLower.includes("barid") || notesLower.includes("البريد"))
      guessedMethod = "البريد بنك";

    const unlocked = resolveEffectiveUnlockedModules(user);
    let suggestedAmount = "";
    if (unlocked.length === 1) {
      const priceDetail = getPriceDisplayDetails(
        settings.module_prices?.[unlocked[0]]
      );
      if (priceDetail && !priceDetail.isFree) {
        suggestedAmount = priceDetail.currentLabel;
      }
    }

    setReceiptTargetUser(user);
    setReceiptNumber(buildReceiptReference(user.id));
    setReceiptAmount(suggestedAmount);
    setReceiptMethod(guessedMethod);
    setReceiptNote(user.admin_notes || "");
    setReceiptCopiedImage(false);
  };

  useEffect(() => {
    const target = receiptTargetUser;
    const canvas = receiptCanvasRef.current;
    if (!target || !canvas) return;

    let cancelled = false;
    setReceiptRendering(true);

    const unlocked = resolveEffectiveUnlockedModules(target);
    const originUrl =
      typeof window !== "undefined" ? `${window.location.origin}/login` : "https://gestionbdarija.com";

    void renderActivationReceiptToCanvas(canvas, {
      receiptNumber: receiptNumber.trim() || buildReceiptReference(target.id),
      activatedDateLabel: formatArabicDate(new Date().toISOString()),
      studentName: target.full_name,
      studentEmail: target.email,
      studentPhone: target.phone,
      unlockedModuleCodes: unlocked,
      totalCatalogCount: ALL_MODULE_CODES.length,
      paidUntilLabel: target.paid_until ? formatArabicDate(target.paid_until) : "مفتوح",
      amountPaid: receiptAmount,
      paymentMethod: receiptMethod,
      noteText: receiptNote,
      whatsappDisplay: settings.whatsapp_display || "0647400201",
      portalUrl: originUrl,
    })
      .catch(() => {
        // Ignore transient render cancellations
      })
      .finally(() => {
        if (!cancelled) {
          setReceiptRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    receiptTargetUser,
    receiptNumber,
    receiptAmount,
    receiptMethod,
    receiptNote,
    settings.whatsapp_display,
    ALL_MODULE_CODES,
  ]);

  const handleDownloadReceiptPng = () => {
    const canvas = receiptCanvasRef.current;
    if (!canvas || !receiptTargetUser) return;
    const safeName = (
      receiptTargetUser.full_name ||
      receiptTargetUser.email.split("@")[0] ||
      "student"
    )
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, "-");
    const link = document.createElement("a");
    link.download = `وصل-تفعيل-${safeName}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopyReceiptPng = async () => {
    const canvas = receiptCanvasRef.current;
    if (!canvas || typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      handleDownloadReceiptPng();
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setReceiptCopiedImage(true);
      setTimeout(() => setReceiptCopiedImage(false), 2500);
    } catch {
      handleDownloadReceiptPng();
    }
  };

  const handleQuickPatch = async (
    target: StudentProfileRecord,
    patch: Parameters<typeof updateStudentProfileAdmin>[1],
    successText: string
  ) => {
    setBusyUserId(target.id);
    setStatusMessage(null);
    const { profile: updated, error } = await updateStudentProfileAdmin(target.id, patch);
    setBusyUserId(null);

    if (error || !updated) {
      setStatusMessage({
        type: "error",
        text: `تعذر تحديث المشترك: ${error ?? "خطأ غير معروف"}`,
      });
      return;
    }

    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (currentProfile?.id === updated.id) {
      setCurrentProfile(updated);
    }
    if (receiptTargetUser?.id === updated.id) {
      setReceiptTargetUser(updated);
    }
    setStatusMessage({ type: "success", text: successText });
  };

  const handleToggleUserModule = async (
    target: StudentProfileRecord,
    moduleCode: string
  ) => {
    const code = moduleCode.toUpperCase();
    const current = resolveEffectiveUnlockedModules(target);
    const exists = current.includes(code);
    const nextModules = exists
      ? current.filter((c) => c !== code)
      : [...current, code];

    const hasModules = nextModules.length > 0;
    const nextPaidUntil = hasModules
      ? target.paid_until && new Date(target.paid_until).getTime() > Date.now()
        ? target.paid_until
        : addDaysIso(30)
      : null;

    await handleQuickPatch(
      target,
      {
        is_active: true,
        subscription_status: "active",
        subscription_tier: hasModules ? "paid" : "free",
        unlocked_modules: nextModules,
        paid_until: nextPaidUntil,
      },
      exists
        ? `تم إغلاق موديل ${code} عند ${target.email}.`
        : `تم تفعيل موديل ${code} لـ ${target.email}.`
    );
  };

  const openEditModal = (user: StudentProfileRecord) => {
    setEditingUser(user);
    setEditFullName(user.full_name);
    setEditPhone(user.phone);
    setEditRole(user.role);
    setEditTier(user.subscription_tier);
    setEditStatus(user.subscription_status);
    setEditIsActive(user.is_active);
    setEditUnlockedModules(resolveEffectiveUnlockedModules(user));
    setEditPaidUntil(toDateInputValue(user.paid_until));
    setEditNotes(user.admin_notes);
  };

  const handleSaveEditModal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setStatusMessage(null);

    const paidUntilIso = editPaidUntil
      ? new Date(`${editPaidUntil}T23:59:59.000Z`).toISOString()
      : null;

    const normalizedModules = normalizeModuleCodeList(editUnlockedModules);
    const resolvedTier: SubscriptionTier =
      normalizedModules.length > 0 ? "paid" : editTier === "paid" ? "free" : editTier;

    const { profile: updated, error } = await updateStudentProfileAdmin(editingUser.id, {
      full_name: editFullName.trim(),
      phone: editPhone.trim(),
      role: editRole,
      subscription_tier: resolvedTier,
      subscription_status: editStatus,
      is_active: editIsActive,
      unlocked_modules: normalizedModules,
      paid_until: normalizedModules.length > 0 ? paidUntilIso : null,
      admin_notes: editNotes.trim(),
    });
    setSavingEdit(false);

    if (error || !updated) {
      setStatusMessage({
        type: "error",
        text: `تعذر حفظ التعديلات: ${error ?? "خطأ غير معروف"}`,
      });
      return;
    }

    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (currentProfile?.id === updated.id) {
      setCurrentProfile(updated);
    }
    setEditingUser(null);
    setStatusMessage({ type: "success", text: "تم حفظ بيانات المشترك والموديلات بنجاح." });
  };

  const handleSaveSettings = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMessage(null);

    const normalizedWa = normalizeWhatsAppDigits(
      settings.whatsapp_display || settings.whatsapp_number
    );
    const payload: PlatformAccessSettings = {
      ...settings,
      whatsapp_number: normalizedWa,
      whatsapp_display: settings.whatsapp_display.trim() || "0647400201",
      module_prices: normalizeModulePricesMap(settings.module_prices),
    };

    const { error, modulePricesColumnMissing: colMissing } =
      await updatePlatformAccessSettings(payload);
    setSavingSettings(false);

    if (error) {
      setStatusMessage({
        type: "error",
        text: `تعذر حفظ إعدادات الوصول: ${error}`,
      });
      return;
    }

    setSettings(payload);
    if (colMissing) {
      setModulePricesColumnMissing(true);
      setStatusMessage({
        type: "error",
        text: "تم حفظ الإعدادات العامة، لكن عمود أثمنة الموديلات (module_prices) مازال ما تزادش في قاعدة البيانات. شغّل سطر SQL الظاهر فالأعلى ثم أعد الحفظ.",
      });
      return;
    }

    setModulePricesColumnMissing(false);
    setStatusMessage({
      type: "success",
      text: "تم حفظ إعدادات المنصة وأثمنة الموديلات بنجاح.",
    });
  };

  const isAdminUser = currentProfile?.role === "admin";
  const canAccessAdminPanel = Boolean(session && isAdminUser);

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {!authChecked || (session && loading && !currentProfile && !tableMissing && !permissionDenied) ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">جاري التحقق من الصلاحيات...</p>
          </div>
        ) : !isSupabaseConfigured ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-xs text-amber-950">
            <AlertTriangle size={24} className="mx-auto mb-2 text-amber-700" />
            <p className="text-sm font-extrabold">إعدادات Supabase غير مفعلة هنا</p>
            <p className="mt-1.5 leading-6">
              فعّل مفاتيح Supabase فـ .env.local باش تخدم وحدة إدارة المستخدمين.
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              الرجوع للرئيسية
            </Link>
          </div>
        ) : !session ? (
          <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Lock size={20} />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900">
                  دخول المشرف — إدارة المشتركين
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  هاد الصفحة محمية ومخصصة للمشرفين فقط.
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
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {authLoading && <RefreshCw size={15} className="animate-spin" />}
                <span>{authLoading ? "جاري الدخول..." : "دخول المشرف"}</span>
              </button>
            </form>
          </section>
        ) : !isAdminUser ? (
          <div className="space-y-6">
            <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Lock size={22} />
              </div>
              <h1 className="text-lg font-black text-slate-900">
                هاد الصفحة خاصة بالمشرفين فقط
              </h1>
              <p className="mt-2 text-xs leading-6 text-slate-600">
                حسابك مسجل كطالب وماعندوش صلاحيات إدارة المستخدمين والاشتراكات.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Link
                  to="/dashboard"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  رجوع لحسابي
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut size={14} />
                  تسجيل الخروج
                </button>
              </div>
            </section>

            {tableMissing && (
              <section className="rounded-2xl border border-blue-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-black text-slate-900">
                      تأسيس جداول Supabase لأول مرة
                    </h2>
                    <p className="mt-1 text-xs leading-6 text-slate-600">
                      جداول student_profiles / platform_settings مازال ما تنشأوش فـ Supabase. انسخ هاد الكود وشغلو مرة وحدة فـ SQL Editor فـ Supabase، ومن بعد بدّل إيميلك فـ السطر الأخير باش تولي مشرف (admin).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                    {copiedSql ? "تم نسخ SQL" : "نسخ كود SQL"}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="mt-4 max-h-64 overflow-auto rounded-xl bg-slate-950 p-4 font-mono-num text-[11px] leading-5 text-emerald-300"
                >
                  {ADMIN_SQL_SETUP_SCRIPT}
                </pre>
              </section>
            )}
          </div>
        ) : (
          <>
        {/* Admin Navigation Switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div>
            <nav
              aria-label="مسار التنقل"
              className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500"
            >
              <Link to="/" className="text-blue-600 hover:underline">
                الرئيسية
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-slate-900">إدارة المشتركين والوصول</span>
            </nav>

            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              وحدة إدارة المستخدمين والاشتراكات
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              تحكم فالمشتركين المدفوعين والمجانيين وحدد شكون يشوف الدروس وإعدادات الواتساب.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
              <Link
                to="/admin/lessons"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
              >
                <BookOpen size={14} />
                إدارة الدروس
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap">
                <Users size={14} />
                إدارة المشتركين
              </span>
              <Link
                to="/admin/studio"
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap"
              >
                <Instagram size={14} />
                استوديو إنستغرام
              </Link>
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
              onClick={() => setShowSqlModal((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Database size={14} className="text-blue-600" />
              إعداد SQL
            </button>

            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              تحديث
            </button>
          </div>
        </div>

        {/* Supabase Auth Bar */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-700">
              <CheckCircle2 size={17} className="text-emerald-600" />
              <span>مسجل الدخول بـ:</span>
              <span dir="ltr" className="font-mono-num text-slate-900">
                {session.user.email}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-blue-600">صلاحية: مشرف (Admin)</span>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              <LogOut size={14} />
              تسجيل الخروج
            </button>
          </div>
        </section>

        {/* SQL Setup Helper Card */}
        {(tableMissing || permissionDenied || showSqlModal) && (
          <section className="mb-6 rounded-2xl border border-blue-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  كود SQL لتفعيل جداول المستخدمين وصلاحيات الدروس فـ Supabase
                </h2>
                <p className="mt-1 text-xs leading-6 text-slate-600">
                  {permissionDenied
                    ? "جدول student_profiles ناقصينو صلاحيات الوصول (GRANT / RLS). انسخ هاد الكود المحدّث وشغلو فـ Supabase → SQL Editor، ثم ضغط «تحديث»."
                    : tableMissing
                    ? "جداول student_profiles / platform_settings مازال ما تنشأوش فـ Supabase. انسخ هاد الكود وشغلو مرة وحدة فـ SQL Editor فـ Supabase."
                    : "انسخ هاد السكربت إذا بغيتي تحدث الجداول وسياسات الأمان (RLS) فـ Supabase SQL Editor."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopySql()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                  {copiedSql ? "تم نسخ SQL" : "نسخ كود SQL"}
                </button>
                {showSqlModal && (
                  <button
                    type="button"
                    onClick={() => setShowSqlModal(false)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    إخفاء
                  </button>
                )}
              </div>
            </div>
            <pre
              dir="ltr"
              className="mt-4 max-h-64 overflow-auto rounded-xl bg-slate-950 p-4 font-mono-num text-[11px] leading-5 text-emerald-300"
            >
              {ADMIN_SQL_SETUP_SCRIPT}
            </pre>
          </section>
        )}

        {statusMessage && (
          <div
            className={`mb-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-xs font-bold ${
              statusMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="opacity-70 hover:opacity-100"
            >
              إغلاق
            </button>
          </div>
        )}

        {loadError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-800">
            تعذر جلب البيانات: {loadError}
          </div>
        )}

        {/* 4 Clean KPI Cards */}
        <section
          aria-label="إحصائيات المشتركين"
          className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold text-slate-500">إجمالي المسجلين</p>
            <p className="mt-2 font-mono-num text-2xl font-black text-slate-900 tabular-nums">
              {stats.total}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
            <p className="text-xs font-bold text-emerald-700">مشتركين مدفوعين (مفعلين)</p>
            <p className="mt-2 font-mono-num text-2xl font-black text-emerald-700 tabular-nums">
              {stats.paidActive}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5">
            <p className="text-xs font-bold text-blue-600">حسابات مجانية</p>
            <p className="mt-2 font-mono-num text-2xl font-black text-blue-700 tabular-nums">
              {stats.freeActive}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
            <p className="text-xs font-bold text-amber-700">موقوف / منتهي الصلاحية</p>
            <p className="mt-2 font-mono-num text-2xl font-black text-amber-700 tabular-nums">
              {stats.restricted}
            </p>
          </div>
        </section>

        {/* Sub-Tabs: Users vs Access Rules */}
        <div className="mb-6 inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-blue-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "users"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            <Users size={14} />
            المشتركين ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "settings"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            <Settings size={14} />
            الإعدادات وأثمنة الموديلات
          </button>
        </div>

        {/* TAB 1: USERS MANAGEMENT */}
        {activeTab === "users" && (
          <section aria-label="قائمة المشتركين">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                {(
                  [
                    { id: "all", label: "الكل" },
                    { id: "paid", label: "المدفوعين" },
                    { id: "free", label: "المجانيين" },
                    { id: "restricted", label: "موقوف / منتهي" },
                    { id: "admin", label: "المشرفين" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                      filter === tab.id
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاسم، الإيميل أو الهاتف..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-9 pl-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:w-72 sm:text-xs"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : filteredProfiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Users size={30} className="mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-bold text-slate-700">
                  {profiles.length === 0
                    ? "ما كاين حتى حساب مسجل معروض حالياً."
                    : "ما لقيناش حساب بهاد البحث أو الفلتر."}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  أي طالب كيفتح حساب جديد كيبان هنا تلقائياً باش تقدر تفعل ليه الاشتراك.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="divide-y divide-slate-200">
                  {filteredProfiles.map((user) => {
                    const isBusy = busyUserId === user.id;
                    const isPaidActive = isPaidSubscriptionActive(user);
                    const isSuspended = !user.is_active || user.subscription_status === "suspended";
                    const isExpired =
                      user.subscription_status === "expired" ||
                      ((user.subscription_tier === "paid" || user.unlocked_modules.length > 0) &&
                        !isSuspended &&
                        !isPaidActive);

                    const effectiveModules = resolveEffectiveUnlockedModules(user);
                    const isModulesExpanded = expandedModulesUserId === user.id;

                    const userWaDigits = user.phone
                      ? normalizeWhatsAppDigits(user.phone)
                      : "";

                    return (
                      <div
                        key={user.id}
                        className="p-4 transition-colors hover:bg-slate-50/70 sm:p-5"
                      >
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                              {user.role === "admin" ? (
                                <span className="inline-flex items-center gap-1 text-blue-700">
                                  <ShieldCheck size={14} />
                                  مشرف
                                </span>
                              ) : isSuspended ? (
                                <span className="inline-flex items-center gap-1 text-red-600">
                                  <Ban size={14} />
                                  وصول موقوف
                                </span>
                              ) : isExpired ? (
                                <span className="text-amber-700">اشتراك منتهي (دفع مطلوب)</span>
                              ) : isPaidActive ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <Crown size={14} />
                                  مشترك مفعّل ({effectiveModules.length}/{ALL_MODULE_CODES.length} موديلات)
                                </span>
                              ) : (
                                <span className="text-blue-600">حساب مجاني · وصول مفعّل</span>
                              )}

                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>

                              <span dir="ltr" className="font-mono-num break-all text-slate-900">
                                {user.email}
                              </span>

                              {user.phone && (
                                <>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span dir="ltr" className="font-mono-num text-slate-600">
                                    {user.phone}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <span className="text-sm font-extrabold text-slate-900">
                                {user.full_name || "طالب بدون اسم"}
                              </span>
                              {user.role !== "admin" && (
                                <span
                                  className={`font-bold ${
                                    user.is_active ? "text-emerald-700" : "text-red-600"
                                  }`}
                                >
                                  {user.is_active ? "الدخول مفعّل" : "الدخول محظور"}
                                </span>
                              )}
                              {user.role !== "admin" && (
                                <span className="font-mono-num text-blue-700">
                                  {effectiveModules.length === ALL_MODULE_CODES.length
                                    ? "كل الموديلات مفتوحة"
                                    : effectiveModules.length > 0
                                    ? `الموديلات: ${effectiveModules.join(" · ")}`
                                    : "بدون موديلات مدفوعة"}
                                </span>
                              )}
                              {effectiveModules.length > 0 && user.paid_until && (
                                <span className="tabular-nums text-slate-500">
                                  صالح إلى: {formatArabicDate(user.paid_until)}
                                </span>
                              )}
                              {user.admin_notes && (
                                <span className="text-slate-500">
                                  · ملاحظة: {user.admin_notes}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quick Admin Actions */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {user.role !== "admin" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setExpandedModulesUserId((prev) =>
                                    prev === user.id ? null : user.id
                                  )
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                                  isModulesExpanded
                                    ? "bg-blue-700 text-white"
                                    : "bg-blue-600 text-white hover:bg-blue-700"
                                }`}
                              >
                                <Layers size={13} />
                                تفعيل الموديلات ({effectiveModules.length}/{ALL_MODULE_CODES.length})
                              </button>
                            )}

                            {user.role !== "admin" &&
                              (isPaidActive || effectiveModules.length > 0) && (
                                <button
                                  type="button"
                                  onClick={() => openReceiptGenerator(user)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                                >
                                  <Receipt size={13} />
                                  تحميل وصل التفعيل
                                </button>
                              )}

                            {user.role !== "admin" && !user.is_active && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleQuickPatch(
                                    user,
                                    {
                                      is_active: true,
                                      subscription_status: "active",
                                    },
                                    `تمت إعادة تفعيل دخول ${user.email}.`
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                              >
                                <Unlock size={13} />
                                إعادة التفعيل
                              </button>
                            )}

                            {user.role !== "admin" && user.is_active && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleQuickPatch(
                                    user,
                                    {
                                      is_active: false,
                                      subscription_status: "suspended",
                                    },
                                    `تم إيقاف وصول ${user.email} للمنصة.`
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 whitespace-nowrap"
                              >
                                <Ban size={13} />
                                إيقاف الوصول
                              </button>
                            )}

                            {userWaDigits && (
                              <a
                                href={`https://wa.me/${userWaDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                              >
                                <MessageCircle size={13} />
                                واتساب
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                            >
                              <Pencil size={13} />
                              تعديل
                            </button>
                          </div>
                        </div>

                        {/* Expandable Per-Module Activation Drawer */}
                        {user.role !== "admin" && isModulesExpanded && (
                          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-extrabold text-slate-900">
                                اختار الموديلات اللي بغيتي تفعّل لـ {user.full_name || user.email}:
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleQuickPatch(
                                      user,
                                      {
                                        is_active: true,
                                        subscription_status: "active",
                                        subscription_tier: "paid",
                                        unlocked_modules: ALL_MODULE_CODES,
                                        paid_until: addDaysIso(30),
                                      },
                                      `تم فتح كل الموديلات لـ ${user.email} لمدة 30 يوم.`
                                    )
                                  }
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  فتح الكل (30 يوم)
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleQuickPatch(
                                      user,
                                      {
                                        is_active: true,
                                        subscription_status: "active",
                                        subscription_tier: "paid",
                                        unlocked_modules: ALL_MODULE_CODES,
                                        paid_until: addDaysIso(365),
                                      },
                                      `تم فتح كل الموديلات لـ ${user.email} لمدة سنة.`
                                    )
                                  }
                                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  فتح الكل (سنة)
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleQuickPatch(
                                      user,
                                      {
                                        is_active: true,
                                        subscription_status: "active",
                                        subscription_tier: "free",
                                        unlocked_modules: [],
                                        paid_until: null,
                                      },
                                      `تم إلغاء تفعيل كل الموديلات المدفوعة عند ${user.email}.`
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                >
                                  إلغاء كل الموديلات
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                              {MODULES_CATALOG.map((mod) => {
                                const isUnlocked = effectiveModules.includes(mod.code.toUpperCase());
                                return (
                                  <button
                                    key={mod.code}
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleToggleUserModule(user, mod.code)}
                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right transition-colors disabled:opacity-50 ${
                                      isUnlocked
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100"
                                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60"
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <p className="font-mono-num text-xs font-black">
                                        {mod.code}
                                      </p>
                                      <p className="truncate text-[11px] font-semibold opacity-80">
                                        {mod.name_ar}
                                      </p>
                                    </div>
                                    {isUnlocked ? (
                                      <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                                    ) : (
                                      <Lock size={14} className="shrink-0 text-slate-400" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Generate Official Activation Receipt Banner inside Drawer */}
                            {effectiveModules.length > 0 && (
                              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-3.5 sm:flex-row sm:items-center">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                    <Receipt size={18} />
                                  </div>
                                  <div>
                                    <p className="text-xs font-black text-slate-900">
                                      وصل تأكيد تفعيل الاشتراك (صورة احترافية للطالب)
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      حمّل صورة رسمية فيها اسم الطالب، الموديلات المفعّلة، الختم الرقمي وكود QR باش ترسلها ليه فـ واتساب.
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openReceiptGenerator(user)}
                                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
                                >
                                  <Download size={14} />
                                  إنشاء وتحميل الوصل
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ACCESS RULES & MODULE PRICING SETTINGS */}
        {activeTab === "settings" && (
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div>
              <h2 className="text-base font-black text-slate-900">
                نظام تحديد الصلاحيات وأثمنة الموديلات
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                هاد الإعدادات كتتحكم فـ قفل الدروس المدفوعة، شروط الدخول، وثمن كل موديل معروض للطلبة.
              </p>
            </div>

            {modulePricesColumnMissing && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-amber-900">
                      مطلوب خطوة وحدة فـ Supabase لحفظ أثمنة كل موديل
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      انسخ هاد السطر وشغّلو مرة وحدة فـ Supabase SQL Editor باش يتزاد عمود <span dir="ltr" className="font-mono-num font-bold">module_prices</span>:
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyPricesSql()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 whitespace-nowrap"
                  >
                    {copiedPricesSql ? <Check size={13} /> : <Copy size={13} />}
                    {copiedPricesSql ? "تم النسخ" : "نسخ سطر SQL"}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="mt-2.5 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono-num text-[11px] text-emerald-300"
                >
                  {MODULE_PRICES_SQL_SNIPPET}
                </pre>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                <input
                  type="checkbox"
                  checked={settings.paid_mode_enabled}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      paid_mode_enabled: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    تفعيل نظام الدروس المدفوعة والمجانية
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    منين كيكون مفعل، الدروس اللي محددة كـ "مدفوع" فـ إدارة الدروس كتفتح فقط للمشتركين المدفوعين والمشرفين.
                  </p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <input
                  type="checkbox"
                  checked={settings.free_lessons_require_login}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      free_lessons_require_login: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    الدروس المجانية تتطلب تسجيل الدخول
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    إذا فعلتي هاد الخيار، حتى الدروس المجانية خاص الطالب يفتح حساب مجاني أولاً قبل ما يقراها.
                  </p>
                </div>
              </label>
            </div>

            {/* Per-Module Pricing Section */}
            <div className="border-t border-slate-100 pt-5">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="flex items-center gap-2">
                    <Tag size={16} className="text-blue-600" />
                    <h3 className="text-sm font-black text-slate-900">
                      أثمنة الموديلات (لكل موديل على حدة)
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    حدّد الثمن ديال كل موديل (مثلاً: <span className="font-bold">50 درهم</span> أو <span className="font-bold">80 درهم</span>). أي موديل خليتيه خاوي ما غيبانش فيه ثمن مخصص.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={bulkPriceInput}
                    onChange={(e) => setBulkPriceInput(e.target.value)}
                    placeholder="ثمن موحّد مثلاً: 50 درهم"
                    className="h-9 w-44 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = bulkPriceInput.trim();
                      if (!val) return;
                      const next: Record<string, string> = { ...settings.module_prices };
                      MODULES_CATALOG.forEach((mod) => {
                        next[mod.code.toUpperCase()] = val;
                      });
                      setSettings((prev) => ({ ...prev, module_prices: next }));
                    }}
                    className="h-9 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
                  >
                    تطبيق على الكل
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, module_prices: {} }))
                    }
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                  >
                    مسح الكل
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MODULES_CATALOG.map((mod) => {
                  const code = mod.code.toUpperCase();
                  const priceVal = settings.module_prices?.[code] ?? "";
                  const previewDetails = getPriceDisplayDetails(priceVal);
                  return (
                    <div
                      key={mod.code}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                          <span dir="ltr" className="font-mono-num text-blue-600">
                            {mod.code}
                          </span>
                          {mod.freeForSubscribers && (
                            <span className="text-emerald-700">مجاني للمشتركين</span>
                          )}
                        </div>
                        <p dir="ltr" className="mt-1 truncate text-right text-xs font-black text-slate-900">
                          {mod.name}
                        </p>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={priceVal}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setSettings((prev) => ({
                              ...prev,
                              module_prices: {
                                ...prev.module_prices,
                                [code]: nextVal,
                              },
                            }));
                          }}
                          placeholder={
                            mod.freeForSubscribers
                              ? "مجاناً للمشتركين أو حدد ثمن..."
                              : "مثلاً: 50 أو 50 درهم"
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                        />
                        {previewDetails && (
                          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                            <span>{previewDetails.currentLabel}</span>
                            {previewDetails.originalLabel && (
                              <span className="text-slate-400 line-through">
                                {previewDetails.originalLabel}
                              </span>
                            )}
                            {!previewDetails.isFree && (
                              <span className="text-slate-600">· أداء مرة واحدة</span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  رقم الواتساب للتواصل والتفعيل
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.whatsapp_display}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      whatsapp_display: e.target.value,
                      whatsapp_number: normalizeWhatsAppDigits(e.target.value),
                    }))
                  }
                  placeholder="0647400201"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono-num text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  النص العام للأثمنة (عند عدم تحديد ثمن خاص لموديل)
                </label>
                <input
                  type="text"
                  value={settings.subscription_price_label}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      subscription_price_label: e.target.value,
                    }))
                  }
                  placeholder="ابتداءً من 50 درهم / للموديل"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  عنوان دعوة الاشتراك
                </label>
                <input
                  type="text"
                  value={settings.invite_headline}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      invite_headline: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  وصف الدعوة للاشتراك
                </label>
                <textarea
                  rows={2}
                  value={settings.invite_description}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      invite_description: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={savingSettings || !isSupabaseConfigured}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
              >
                {savingSettings ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                {savingSettings ? "جاري الحفظ..." : "حفظ الإعدادات وأثمنة الموديلات"}
              </button>
            </div>
          </form>
        )}
          </>
        )}
      </main>

      {/* Edit User Modal */}
      {canAccessAdminPanel && editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعديل بيانات المشترك"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:p-4"
        >
          <form
            onSubmit={(e) => void handleSaveEditModal(e)}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h2 className="text-base font-black text-slate-900">تعديل حساب المشترك</h2>
                <p dir="ltr" className="font-mono-num break-all text-xs text-slate-500">
                  {editingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="إغلاق"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  رقم الهاتف / الواتساب
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="06XXXXXXXX"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  نوع الباقة
                </label>
                <select
                  value={editTier}
                  onChange={(e) => setEditTier(e.target.value as SubscriptionTier)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="free">مجاني (Free)</option>
                  <option value="paid">مدفوع (Paid)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  حالة الحساب
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as SubscriptionStatus)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="active">مفعل (Active)</option>
                  <option value="expired">منتهي الصلاحية (Expired)</option>
                  <option value="suspended">موقوف (Suspended)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ انتهاء الاشتراك (اختياري)
                </label>
                <input
                  type="date"
                  dir="ltr"
                  value={editPaidUntil}
                  onChange={(e) => setEditPaidUntil(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الدور (Role)
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="student">طالب (Student)</option>
                  <option value="admin">مشرف (Admin)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    الموديلات المفعّلة لهذا المستخدم ({editUnlockedModules.length}/{ALL_MODULE_CODES.length})
                  </label>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setEditUnlockedModules(ALL_MODULE_CODES);
                        setEditTier("paid");
                      }}
                      className="text-blue-600 hover:underline"
                    >
                      تحديد الكل
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditUnlockedModules([]);
                        setEditTier("free");
                      }}
                      className="text-slate-500 hover:underline"
                    >
                      إلغاء الكل
                    </button>
                  </div>
                </div>
                <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 min-[380px]:grid-cols-2">
                  {MODULES_CATALOG.map((mod) => {
                    const checked = editUnlockedModules.includes(mod.code.toUpperCase());
                    return (
                      <label
                        key={mod.code}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                          checked
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editUnlockedModules, mod.code.toUpperCase()]
                              : editUnlockedModules.filter((c) => c !== mod.code.toUpperCase());
                            setEditUnlockedModules(next);
                            setEditTier(next.length > 0 ? "paid" : "free");
                          }}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                        />
                        <span className="font-mono-num font-black">{mod.code}</span>
                        <span className="truncate font-semibold">{mod.name_ar}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={editIsActive}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setEditIsActive(next);
                      if (!next) {
                        setEditStatus("suspended");
                      } else if (editStatus === "suspended") {
                        setEditStatus("active");
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span className="text-xs font-extrabold text-slate-800">
                    وصول المستخدم للمنصة مفعل (<span dir="ltr" className="font-mono-num">is_active</span>)
                  </span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ملاحظات الإدارة (طريقة الأداء...)
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="مثلاً: خلص عبر CIH / تفعيل موديل M104"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
              {editUnlockedModules.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = editingUser;
                    setEditingUser(null);
                    openReceiptGenerator({
                      ...target,
                      full_name: editFullName.trim(),
                      phone: editPhone.trim(),
                      unlocked_modules: editUnlockedModules,
                      paid_until: editPaidUntil
                        ? new Date(`${editPaidUntil}T23:59:59.000Z`).toISOString()
                        : null,
                      admin_notes: editNotes.trim(),
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Receipt size={14} />
                  تحميل وصل التفعيل
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingEdit ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  {savingEdit ? "جاري الحفظ..." : "حفظ التغييرات"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Official Activation Receipt Generator & Download Modal */}
      {canAccessAdminPanel && receiptTargetUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="وصل تأكيد تفعيل الاشتراك"
          onClick={() => setReceiptTargetUser(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-sm font-black text-slate-900 sm:text-base">
                  <Receipt size={18} className="shrink-0 text-emerald-600" />
                  <span className="truncate">
                    وصل تأكيد تفعيل الاشتراك — {receiptTargetUser.full_name || receiptTargetUser.email}
                  </span>
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  صورة رسمية جاهزة للتحميل والإرسال للطالب عبر واتساب لإثبات التفعيل بمصداقية.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTargetUser(null)}
                aria-label="إغلاق"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body: Left Controls + Right Live Canvas Preview */}
            <div className="grid flex-1 gap-5 overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:grid-cols-12">
              {/* Customization Controls */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3.5">
                  <h3 className="text-xs font-black text-slate-900">
                    تفاصيل إضافية فالوصل (اختيارية)
                  </h3>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      رقم المرجع (Référence)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={receiptNumber}
                      onChange={(e) => setReceiptNumber(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono-num text-xs font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      المبلغ المؤدى (مثلاً: 50 درهم أو 100 درهم)
                    </label>
                    <input
                      type="text"
                      value={receiptAmount}
                      onChange={(e) => setReceiptAmount(e.target.value)}
                      placeholder="اتركه فارغاً إذا مابغيتيش يبان الثمن"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 placeholder:font-normal focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      طريقة الأداء
                    </label>
                    <input
                      type="text"
                      value={receiptMethod}
                      onChange={(e) => setReceiptMethod(e.target.value)}
                      placeholder="مثلاً: تحويل بنكي CIH أو Cash Plus"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 placeholder:font-normal focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        "تحويل بنكي CIH",
                        "Cash Plus",
                        "Wafacash",
                        "التجاري وفا بنك",
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setReceiptMethod((prev) => (prev === preset ? "" : preset))
                          }
                          className={`rounded-md border px-2 py-1 text-[10px] font-bold transition-colors ${
                            receiptMethod === preset
                              ? "border-blue-300 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      ملاحظة صغيرة فالوصل
                    </label>
                    <input
                      type="text"
                      value={receiptNote}
                      onChange={(e) => setReceiptNote(e.target.value)}
                      placeholder="مثلاً: اشتراك الفوج المصغّر / مدة شهر"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:font-normal focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <button
                    type="button"
                    disabled={receiptRendering}
                    onClick={handleDownloadReceiptPng}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Download size={15} />
                    تحميل صورة الوصل (PNG)
                  </button>

                  <button
                    type="button"
                    disabled={receiptRendering}
                    onClick={() => void handleCopyReceiptPng()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                  >
                    {receiptCopiedImage ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} />
                    )}
                    {receiptCopiedImage
                      ? "تم نسخ الصورة! لصقها مباشرة فـ WhatsApp Web"
                      : "نسخ الصورة مباشرة (للحاسوب)"}
                  </button>

                  {receiptTargetUser.phone && (
                    <a
                      href={`https://wa.me/${normalizeWhatsAppDigits(
                        receiptTargetUser.phone
                      )}?text=${encodeURIComponent(
                        `السلام عليكم ${
                          receiptTargetUser.full_name || ""
                        }، تم تفعيل اشتراكك فـ منصة Gestion Bdarija بنجاح ✅\nها هو وصل التأكيد الرسمي ديالك، تقدر دابا تسجّل الدخول وتبدا المراجعة.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle size={14} />
                      فتح واتساب الطالب لإرسال الوصل
                    </a>
                  )}
                </div>
              </div>

              {/* Live Canvas Preview */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-200/70 p-3 sm:p-4 lg:col-span-7">
                <div className="relative w-full max-w-[380px] overflow-hidden rounded-xl shadow-lg">
                  <canvas
                    ref={receiptCanvasRef}
                    className="block h-auto w-full bg-white"
                  />
                  {receiptRendering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
                      <RefreshCw size={22} className="animate-spin text-blue-600" />
                    </div>
                  )}
                </div>
                <p className="mt-2.5 text-center text-[11px] font-semibold text-slate-600">
                  معاينة الوصل بجودة عالية (1080×1350) — مناسب للهاتف وواتساب
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
