import type { LessonAccessLevel } from "../data/curriculum";

export type UserRole = "student" | "admin";
export type SubscriptionTier = "free" | "paid";
export type SubscriptionStatus = "active" | "expired" | "suspended";

export interface StudentProfileRecord {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  subscription_tier: SubscriptionTier;
  subscription_status: SubscriptionStatus;
  is_active: boolean;
  unlocked_modules: string[];
  paid_until: string | null;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface PlatformAccessSettings {
  paid_mode_enabled: boolean;
  free_lessons_require_login: boolean;
  whatsapp_number: string;
  whatsapp_display: string;
  subscription_price_label: string;
  module_prices: Record<string, string>;
  invite_headline: string;
  invite_description: string;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformAccessSettings = {
  paid_mode_enabled: true,
  free_lessons_require_login: false,
  whatsapp_number: "212647400201",
  whatsapp_display: "0647400201",
  subscription_price_label: "ابتداءً من 50 درهم / للموديل",
  module_prices: {},
  invite_headline: "تحتاج مساعدة في المراجعة؟ تواصل معنا",
  invite_description:
    "تواصل معنا عبر واتساب، وسنساعدك على فهم الدروس وتنظيم مراجعتك.",
};

export type AccessDecisionReason =
  | "admin"
  | "paid_member"
  | "free_lesson"
  | "open_mode"
  | "login_required"
  | "paid_required"
  | "expired"
  | "suspended";

export interface AccessDecision {
  allowed: boolean;
  reason: AccessDecisionReason;
}

export function normalizeModuleCodeList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const clean = item.trim().toUpperCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

export function normalizeModulePricesMap(value: unknown): Record<string, string> {
  let rawObj: Record<string, unknown> | null = null;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        rawObj = parsed as Record<string, unknown>;
      }
    } catch {
      rawObj = null;
    }
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    rawObj = value as Record<string, unknown>;
  }

  if (!rawObj) return {};

  const normalized: Record<string, string> = {};
  for (const [key, rawPrice] of Object.entries(rawObj)) {
    const cleanCode = key.trim().toUpperCase();
    if (!cleanCode || typeof rawPrice !== "string") continue;
    const cleanPrice = rawPrice.trim();
    if (!cleanPrice) continue;
    normalized[cleanCode] = cleanPrice;
  }
  return normalized;
}

export interface PriceDisplayDetails {
  currentLabel: string;
  originalLabel: string | null;
  isFree: boolean;
}

export function formatPriceDisplay(rawPrice: string): string {
  const clean = rawPrice.trim();
  if (!clean) return "";

  if (/^0+(?:[.,]0+)?$/.test(clean)) {
    return "مجاناً";
  }

  // If admin typed only a number (e.g. "50" or "49.5"), append "درهم"
  if (/^\d+(?:[.,]\d+)?$/.test(clean)) {
    return `${clean} درهم`;
  }

  // If admin typed "50dh" / "50 dh" / "50 mad", normalize to Arabic currency label
  const dhMatch = clean.match(/^(\d+(?:[.,]\d+)?)\s*(?:dh|dhs|mad)$/i);
  if (dhMatch) {
    return `${dhMatch[1]} درهم`;
  }

  return clean;
}

export function getPriceDisplayDetails(
  rawPrice: string | null | undefined
): PriceDisplayDetails | null {
  if (!rawPrice) return null;
  const clean = rawPrice.trim();
  if (!clean) return null;

  const formatted = formatPriceDisplay(clean);
  if (!formatted) return null;

  if (
    formatted === "مجاناً" ||
    /^(?:مجانا|مجاناً|مجاني|free|gratuit)$/i.test(clean)
  ) {
    return {
      currentLabel: "مجاناً",
      originalLabel: null,
      isFree: true,
    };
  }

  const numMatch = clean.match(/^(\d+(?:[.,]\d+)?)(?:\s*(.*))?$/);
  let originalLabel: string | null = null;
  if (numMatch) {
    const amount = Number.parseFloat(numMatch[1].replace(",", "."));
    if (Number.isFinite(amount) && amount > 0) {
      const doubled = amount * 2;
      const doubledText = Number.isInteger(doubled)
        ? String(doubled)
        : doubled.toFixed(2).replace(/\.?0+$/, "");
      originalLabel = `${doubledText} درهم`;
    }
  }

  return {
    currentLabel: formatted,
    originalLabel,
    isFree: false,
  };
}

export function getModulePriceLabel(
  moduleCode: string | undefined,
  settings: Pick<PlatformAccessSettings, "module_prices"> | null | undefined
): string | null {
  if (!moduleCode || !settings?.module_prices) return null;
  const cleanCode = moduleCode.trim().toUpperCase();
  const price = settings.module_prices[cleanCode];
  if (typeof price !== "string") return null;
  const formatted = formatPriceDisplay(price);
  return formatted || null;
}

export function getModulePriceDetails(
  moduleCode: string | undefined,
  settings: Pick<PlatformAccessSettings, "module_prices"> | null | undefined
): PriceDisplayDetails | null {
  if (!moduleCode || !settings?.module_prices) return null;
  const cleanCode = moduleCode.trim().toUpperCase();
  const price = settings.module_prices[cleanCode];
  return getPriceDisplayDetails(price);
}

export const SUBSCRIBER_BONUS_MODULES = ["FR-PRO"] as const;

export function isSubscriberBonusModule(moduleCode?: string): boolean {
  if (!moduleCode) return false;
  const clean = moduleCode.trim().toUpperCase();
  return (SUBSCRIBER_BONUS_MODULES as readonly string[]).includes(clean);
}

export function isPaidSubscriptionActive(
  profile: Pick<
    StudentProfileRecord,
    | "role"
    | "subscription_tier"
    | "subscription_status"
    | "is_active"
    | "unlocked_modules"
    | "paid_until"
  > | null,
  moduleCode?: string
): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  if (profile.is_active === false) return false;
  if (profile.subscription_status !== "active") return false;

  if (profile.paid_until) {
    const expiry = new Date(profile.paid_until).getTime();
    if (!Number.isNaN(expiry) && expiry <= Date.now()) {
      return false;
    }
  }

  const unlocked = normalizeModuleCodeList(profile.unlocked_modules);
  const hasAnyPaidAccess = unlocked.length > 0 || profile.subscription_tier === "paid";

  if (moduleCode) {
    const target = moduleCode.trim().toUpperCase();
    if (unlocked.includes("ALL") || unlocked.includes("*") || unlocked.includes(target)) {
      return true;
    }
    if (isSubscriberBonusModule(target) && hasAnyPaidAccess) {
      return true;
    }
    // Backward compatibility for legacy full-paid accounts created before per-module activation
    return unlocked.length === 0 && profile.subscription_tier === "paid";
  }

  return hasAnyPaidAccess;
}

export function evaluateLessonAccess(
  lessonAccessLevel: LessonAccessLevel | undefined,
  profile: StudentProfileRecord | null,
  settings: PlatformAccessSettings,
  isAuthenticated: boolean,
  moduleCode?: string
): AccessDecision {
  const level: LessonAccessLevel = lessonAccessLevel === "paid" ? "paid" : "free";

  if (profile?.role === "admin") {
    return { allowed: true, reason: "admin" };
  }

  if (profile?.is_active === false || profile?.subscription_status === "suspended") {
    return { allowed: false, reason: "suspended" };
  }

  if (!settings.paid_mode_enabled) {
    if (settings.free_lessons_require_login && !isAuthenticated) {
      return { allowed: false, reason: "login_required" };
    }
    return { allowed: true, reason: "open_mode" };
  }

  if (level === "free") {
    if (settings.free_lessons_require_login && !isAuthenticated) {
      return { allowed: false, reason: "login_required" };
    }
    return { allowed: true, reason: "free_lesson" };
  }

  // Paid lesson checks
  if (!isAuthenticated) {
    return { allowed: false, reason: "paid_required" };
  }

  if (profile) {
    const hasAnyPaidConfig =
      profile.subscription_tier === "paid" ||
      normalizeModuleCodeList(profile.unlocked_modules).length > 0;

    if (hasAnyPaidConfig) {
      if (profile.subscription_status === "expired") {
        return { allowed: false, reason: "expired" };
      }
      if (profile.paid_until) {
        const expiry = new Date(profile.paid_until).getTime();
        if (!Number.isNaN(expiry) && expiry <= Date.now()) {
          return { allowed: false, reason: "expired" };
        }
      }
    }

    if (isPaidSubscriptionActive(profile, moduleCode)) {
      return { allowed: true, reason: "paid_member" };
    }
  }

  return { allowed: false, reason: "paid_required" };
}

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "212647400201";
  if (digits.startsWith("0") && digits.length === 10) {
    return `212${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppSubscribeUrl(
  settings: Pick<PlatformAccessSettings, "whatsapp_number" | "whatsapp_display">,
  context?: {
    email?: string | null;
    fullName?: string | null;
    moduleCode?: string | null;
    moduleName?: string | null;
    lessonTitle?: string | null;
    intent?: "free_account" | "subscribe";
    customMessage?: string | null;
  }
): string {
  const digits = normalizeWhatsAppDigits(
    settings.whatsapp_number || settings.whatsapp_display || "0647400201"
  );

  const lines = [
    context?.customMessage?.trim()
      ? context.customMessage.trim()
      : context?.moduleCode
      ? `السلام عليكم، بغيت تعاونوني فالمراجعة ديال موديل ${context.moduleCode} فـ منصة Gestion Bdarija.`
      : "السلام عليكم، بغيت تعاونوني فالمراجعة فـ منصة Gestion Bdarija.",
  ];
  if (context?.fullName?.trim()) {
    lines.push(`الاسم: ${context.fullName.trim()}`);
  }
  if (context?.email?.trim()) {
    lines.push(`البريد الإلكتروني: ${context.email.trim()}`);
  }
  if (context?.moduleCode?.trim()) {
    const label = context.moduleName?.trim()
      ? `${context.moduleCode.trim()} — ${context.moduleName.trim()}`
      : context.moduleCode.trim();
    lines.push(`الموديل المطلوب: ${label}`);
  }
  if (context?.lessonTitle?.trim()) {
    lines.push(`الدرس: ${context.lessonTitle.trim()}`);
  }

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${digits}?text=${encoded}`;
}

export const ADMIN_SQL_SETUP_SCRIPT = `-- 1) جدول ملفات المستخدمين والاشتراكات (student_profiles) + is_active + unlocked_modules
create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  subscription_tier text not null default 'free' check (subscription_tier in ('free', 'paid')),
  subscription_status text not null default 'active' check (subscription_status in ('active', 'expired', 'suspended')),
  is_active boolean not null default true,
  unlocked_modules text[] not null default '{}'::text[],
  paid_until timestamptz null,
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_profiles
  add column if not exists is_active boolean not null default true;

alter table public.student_profiles
  add column if not exists unlocked_modules text[] not null default '{}'::text[];

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'users'
  ) then
    execute 'alter table public.users add column if not exists is_active boolean not null default true';
  end if;
end $$;

-- 2) جدول إعدادات المنصة والوصول
create table if not exists public.platform_settings (
  id text primary key,
  paid_mode_enabled boolean not null default true,
  free_lessons_require_login boolean not null default false,
  whatsapp_number text not null default '212647400201',
  whatsapp_display text not null default '0647400201',
  subscription_price_label text not null default 'ابتداءً من 50 درهم / للموديل',
  module_prices jsonb not null default '{}'::jsonb,
  invite_headline text not null default 'فعّل الموديل اللي بغيتي فـ Gestion Bdarija',
  invite_description text not null default 'تقدر تفعّل كل موديل على حدا ولا جميع الموديلات عبر واتساب، وتستافد من الدروس التفاعلية وملخصات PDF.',
  updated_at timestamptz not null default now()
);

alter table public.platform_settings
  add column if not exists module_prices jsonb not null default '{}'::jsonb;

insert into public.platform_settings (id)
values ('global')
on conflict (id) do nothing;

-- 3) عمود مستوى الوصول فـ جدول الدروس (مجاني أو مدفوع)
alter table public.lessons
  add column if not exists access_level text not null default 'free'
  check (access_level in ('free', 'paid'));

-- 4) دوال التحقق الأمني من المشرف وصلاحية كل موديل على حدا
create or replace function public.is_gb_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.student_profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

drop policy if exists "Access controlled read lessons" on public.lessons;
drop function if exists public.can_access_lesson(text);

create or replace function public.can_access_lesson(
  target_access_level text,
  target_module_code text default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when public.is_gb_admin() then true
      when exists (
        select 1 from public.student_profiles sp
        where sp.id = auth.uid()
          and (sp.is_active = false or sp.subscription_status = 'suspended')
      ) then false
      when coalesce((select paid_mode_enabled from public.platform_settings where id = 'global'), true) = false then
        case
          when coalesce((select free_lessons_require_login from public.platform_settings where id = 'global'), false) = true
            then auth.uid() is not null
          else true
        end
      when coalesce(target_access_level, 'free') = 'free' then
        case
          when coalesce((select free_lessons_require_login from public.platform_settings where id = 'global'), false) = true
            then auth.uid() is not null
          else true
        end
      else exists (
        select 1
        from public.student_profiles sp
        where sp.id = auth.uid()
          and sp.is_active = true
          and sp.subscription_status = 'active'
          and (sp.paid_until is null or sp.paid_until > now())
          and (
            (
              target_module_code is not null
              and upper(trim(target_module_code)) = any(coalesce(sp.unlocked_modules, '{}'::text[]))
            )
            or (
              target_module_code is not null
              and upper(trim(target_module_code)) = 'FR-PRO'
              and (
                coalesce(array_length(sp.unlocked_modules, 1), 0) > 0
                or sp.subscription_tier = 'paid'
              )
            )
            or 'ALL' = any(coalesce(sp.unlocked_modules, '{}'::text[]))
            or (
              coalesce(array_length(sp.unlocked_modules, 1), 0) = 0
              and sp.subscription_tier = 'paid'
            )
          )
      )
    end;
$$;

-- 5) تفعيل RLS ومنح الصلاحيات الأساسية للجداول والدوال
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.student_profiles to authenticated;
grant select, insert, update, delete on table public.platform_settings to authenticated;
grant select on table public.platform_settings to anon;
grant select, insert, update, delete on table public.lessons to authenticated;
grant select on table public.lessons to anon;
grant execute on function public.is_gb_admin() to anon, authenticated;
grant execute on function public.can_access_lesson(text, text) to anon, authenticated;

do $$
declare
  has_name_ar boolean;
  has_desc boolean;
  has_icon boolean;
  has_pub boolean;
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'modules'
  ) then
    execute 'grant select on table public.modules to anon, authenticated';
    execute 'grant insert, update on table public.modules to authenticated';
    execute 'alter table public.modules enable row level security';
    execute 'drop policy if exists "Public read modules" on public.modules';
    execute 'create policy "Public read modules" on public.modules for select using (true)';
    execute 'drop policy if exists "Admins manage modules" on public.modules';
    execute 'create policy "Admins manage modules" on public.modules for all using (public.is_gb_admin()) with check (public.is_gb_admin())';

    insert into public.modules (code, name, description)
    values
      ('M101', 'Métier et formation', 'اكتشاف قطاع التسيير، محيط المقاولة، ومسار التكوين والفرص المهنية.'),
      ('M102', 'Droit fondamental', 'الأسس القانونية، القانون التجاري، قانون الالتزامات والعقود، والإطار القانوني للشركات.'),
      ('M103', 'Management des organisations', 'هيكلة المقاولة، وظائف التسيير، التنظيم الإداري واتخاذ القرار.'),
      ('M104', 'Comptabilité générale 1', 'المفاهيم الأساسية، الحصيلة (Bilan)، حساب العائدات والتكاليف (CPC) والقيود اليومية.'),
      ('M105', 'Gestion électronique des données', 'إتقان الأدوات المكتبية (Excel المتقدم، Word) ومعالجة وتحليل المعطيات.'),
      ('M106', 'Marketing', 'دراسة السوق، سلوك المستهلك، والمزيج التسويقي (4P).'),
      ('M107', 'Comptabilité générale 2', 'أشغال نهاية السنة، الاهتلاكات (Amortissements)، المؤونات والتسويات المحاسبية.'),
      ('M108', 'Écrits professionnels', 'تحرير الرسائل التجارية، التقارير، المحاضر ومذكرات المصلحة باحترافية.'),
      ('M109', 'Statistique', 'الإحصاء الوصفي، تحليل المعطيات الرقمية، المتوسطات والمؤشرات الاقتصادية.'),
      ('M110', 'Logiciel de Gestion Commerciale', 'التطبيق العملي على برمجيات التدبير (مثل Sage) للفوترة والمحاسبة.'),
      ('FR-PRO', 'Français Professionnel', 'تعلّم الفرنسية المهنية من الصفر: التواصل فالشركة، كتابة الإيميلات، والمصطلحات العملية (مجاني للمشتركين).'),
      ('EN-PRO', 'Business English', 'تعلّم الإنجليزية المهنية من الصفر: أساسيات الشغل، المحادثات اليومية، ومراسلات العمل.')
    on conflict (code) do nothing;

    select exists (select 1 from information_schema.columns where table_schema='public' and table_name='modules' and column_name='name_ar') into has_name_ar;
    select exists (select 1 from information_schema.columns where table_schema='public' and table_name='modules' and column_name='description') into has_desc;
    select exists (select 1 from information_schema.columns where table_schema='public' and table_name='modules' and column_name='icon') into has_icon;
    select exists (select 1 from information_schema.columns where table_schema='public' and table_name='modules' and column_name='is_published') into has_pub;

    if has_name_ar then
      execute $q$update public.modules set name_ar = 'الفرنسية المهنية من الصفر' where code = 'FR-PRO' and coalesce(name_ar, '') = ''$q$;
      execute $q$update public.modules set name_ar = 'الإنجليزية المهنية من الصفر' where code = 'EN-PRO' and coalesce(name_ar, '') = ''$q$;
    end if;
    if has_desc then
      execute $q$update public.modules set description = 'تعلّم الفرنسية المهنية من الصفر: التواصل فالشركة، كتابة الإيميلات، والمصطلحات العملية (مجاني للمشتركين).' where code = 'FR-PRO' and coalesce(description, '') = ''$q$;
      execute $q$update public.modules set description = 'تعلّم الإنجليزية المهنية من الصفر: أساسيات الشغل، المحادثات اليومية، ومراسلات العمل.' where code = 'EN-PRO' and coalesce(description, '') = ''$q$;
    end if;
    if has_icon then
      execute $q$update public.modules set icon = 'Languages' where code = 'FR-PRO' and coalesce(icon, '') = ''$q$;
      execute $q$update public.modules set icon = 'Globe' where code = 'EN-PRO' and coalesce(icon, '') = ''$q$;
    end if;
    if has_pub then
      execute $q$update public.modules set is_published = true where code in ('FR-PRO', 'EN-PRO')$q$;
    end if;
  end if;
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'student_progress'
  ) then
    execute 'grant select, insert, update, delete on table public.student_progress to authenticated';
  end if;
end $$;

alter table public.student_profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.lessons enable row level security;

drop policy if exists "Users read own profile" on public.student_profiles;
create policy "Users read own profile"
on public.student_profiles for select
using (auth.uid() = id or public.is_gb_admin());

drop policy if exists "Users insert own free profile" on public.student_profiles;
create policy "Users insert own free profile"
on public.student_profiles for insert
with check (
  auth.uid() = id
  and role = 'student'
  and subscription_tier = 'free'
  and subscription_status = 'active'
  and is_active = true
  and coalesce(array_length(unlocked_modules, 1), 0) = 0
);

drop policy if exists "Admins manage all profiles" on public.student_profiles;
create policy "Admins manage all profiles"
on public.student_profiles for all
using (public.is_gb_admin())
with check (public.is_gb_admin());

drop policy if exists "Public read platform settings" on public.platform_settings;
create policy "Public read platform settings"
on public.platform_settings for select
using (true);

drop policy if exists "Admins manage platform settings" on public.platform_settings;
create policy "Admins manage platform settings"
on public.platform_settings for all
using (public.is_gb_admin())
with check (public.is_gb_admin());

-- 6) حماية الدروس المدفوعة على مستوى قاعدة البيانات (حسب الموديل ومستوى الدرس)
update public.lessons
set access_level = 'paid'
where coalesce(content->>'access_level', '') = 'paid'
  and access_level <> 'paid';

drop policy if exists "Public read published lessons" on public.lessons;
drop policy if exists "Access controlled read lessons" on public.lessons;
create policy "Access controlled read lessons"
on public.lessons for select
using (
  public.is_gb_admin()
  or (
    is_published = true
    and public.can_access_lesson(
      case
        when access_level = 'paid' or coalesce(content->>'access_level', '') = 'paid' then 'paid'
        else 'free'
      end,
      module_code
    )
  )
);

drop policy if exists "Admins manage lessons" on public.lessons;
create policy "Admins manage lessons"
on public.lessons for all
using (public.is_gb_admin())
with check (public.is_gb_admin());

-- دالة عرض عناوين الدروس المنشورة (بدون تسريب محتوى الدروس المدفوعة)
create or replace function public.get_module_lesson_catalog(p_module_code text)
returns table (
  id uuid,
  module_code text,
  title text,
  subtitle_darija text,
  access_level text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    l.id,
    l.module_code,
    l.title,
    coalesce(l.content->>'subtitle_darija', 'درس تفاعلي') as subtitle_darija,
    case
      when l.access_level = 'paid' or coalesce(l.content->>'access_level', '') = 'paid' then 'paid'
      else 'free'
    end as access_level,
    l.created_at
  from public.lessons l
  where upper(trim(l.module_code)) = upper(trim(p_module_code))
    and l.is_published = true
  order by l.created_at asc;
$$;

-- 7) إنشاء ملف الطالب تلقائياً عند التسجيل + استيراد الحسابات الحالية
create or replace function public.handle_new_gb_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.student_profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_gb on auth.users;
create trigger on_auth_user_created_gb
after insert on auth.users
for each row execute procedure public.handle_new_gb_user();

insert into public.student_profiles (id, email, full_name, phone)
select
  id,
  coalesce(email, ''),
  coalesce(raw_user_meta_data->>'full_name', ''),
  coalesce(raw_user_meta_data->>'phone', '')
from auth.users
on conflict (id) do nothing;

-- 8) مهم: حول حسابك الشخصي إلى مشرف (بدّل الإيميل بإيميلك):
-- update public.student_profiles set role = 'admin', subscription_tier = 'paid' where email = 'your-admin@email.com';
`;
