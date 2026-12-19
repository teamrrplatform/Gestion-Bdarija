import {
  createClient,
  type Session,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import {
  LESSONS_CATALOG,
  MODULES_CATALOG,
  type LessonAccessLevel,
  type LessonData,
  type LessonRow,
  type ModuleRow,
} from "../data/curriculum";
import {
  DEFAULT_PLATFORM_SETTINGS,
  evaluateLessonAccess,
  normalizeModuleCodeList,
  normalizeModulePricesMap,
  type AccessDecision,
  type PlatformAccessSettings,
  type StudentProfileRecord,
  type SubscriptionStatus,
  type SubscriptionTier,
  type UserRole,
} from "./accessControl";
import {
  decodeLessonParam,
  isUuidLike,
  slugifyLessonTitle,
} from "./lessonSlug";

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawSupabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
) as string | undefined;

const supabaseUrl = rawSupabaseUrl?.trim();
const supabaseAnonKey = rawSupabaseKey?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_AUTH_MS = 12_000;
const CACHE_TTL_PUBLIC_MS = 45_000;

let cachedUserEntry: CacheEntry<User | null> | null = null;
let inflightUserPromise: Promise<User | null> | null = null;

let cachedProfileEntry: CacheEntry<{
  profile: StudentProfileRecord | null;
  tableMissing: boolean;
  permissionDenied?: boolean;
}> | null = null;
let inflightProfilePromise: Promise<{
  profile: StudentProfileRecord | null;
  tableMissing: boolean;
  permissionDenied?: boolean;
}> | null = null;

let cachedModulesEntry: CacheEntry<ModuleRow[]> | null = null;
let inflightModulesPromise: Promise<ModuleRow[]> | null = null;

let cachedSettingsEntry: CacheEntry<{
  settings: PlatformAccessSettings;
  tableMissing: boolean;
  modulePricesColumnMissing?: boolean;
}> | null = null;
let inflightSettingsPromise: Promise<{
  settings: PlatformAccessSettings;
  tableMissing: boolean;
  modulePricesColumnMissing?: boolean;
}> | null = null;

let cachedLessonCountsEntry: CacheEntry<Record<string, number>> | null = null;
let inflightLessonCountsPromise: Promise<Record<string, number>> | null = null;
const cachedModuleLessonsMap = new Map<
  string,
  CacheEntry<{ module: ModuleRow | null; lessons: LessonRow[] }>
>();
const inflightModuleLessonsMap = new Map<
  string,
  Promise<{ module: ModuleRow | null; lessons: LessonRow[] }>
>();
const cachedLessonByKeyMap = new Map<string, CacheEntry<FetchLessonResult>>();
const inflightLessonByKeyMap = new Map<string, Promise<FetchLessonResult>>();
let inflightRefreshPromise: Promise<{
  session: Session | null;
  refreshed: boolean;
  fatalError: boolean;
}> | null = null;

export function invalidateUserCaches(): void {
  cachedUserEntry = null;
  inflightUserPromise = null;
  cachedProfileEntry = null;
  inflightProfilePromise = null;
  cachedLessonByKeyMap.clear();
  inflightLessonByKeyMap.clear();
}

export function invalidateLessonCaches(): void {
  cachedLessonCountsEntry = null;
  inflightLessonCountsPromise = null;
  cachedModuleLessonsMap.clear();
  inflightModuleLessonsMap.clear();
  cachedLessonByKeyMap.clear();
  inflightLessonByKeyMap.clear();
}

export function peekModulesCache(): ModuleRow[] | null {
  if (cachedModulesEntry && cachedModulesEntry.expiresAt > Date.now()) {
    return cachedModulesEntry.value;
  }
  return null;
}

export function peekPublishedLessonCountsCache(): Record<string, number> | null {
  if (cachedLessonCountsEntry && cachedLessonCountsEntry.expiresAt > Date.now()) {
    return cachedLessonCountsEntry.value;
  }
  return null;
}

export function peekCurrentUserProfileCache(): StudentProfileRecord | null | undefined {
  if (cachedProfileEntry && cachedProfileEntry.expiresAt > Date.now()) {
    return cachedProfileEntry.value.profile;
  }
  return undefined;
}

export function peekPlatformAccessSettingsCache(): PlatformAccessSettings | null {
  if (cachedSettingsEntry && cachedSettingsEntry.expiresAt > Date.now()) {
    return cachedSettingsEntry.value.settings;
  }
  return null;
}

if (supabase) {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "INITIAL_SESSION") return;
    invalidateUserCaches();
  });
}

function isJwtAuthError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toUpperCase();
  return (
    code === "PGRST301" ||
    code === "PGRST302" ||
    msg.includes("jwt") ||
    msg.includes("unauthorized")
  );
}

function isFatalInvalidSessionError(
  error: { code?: string; message?: string; status?: number; name?: string } | null | undefined
): boolean {
  if (!error) return false;
  const name = (error.name ?? "").toLowerCase();
  const code = (error.code ?? "").toLowerCase();
  const msg = (error.message ?? "").toLowerCase();
  const status = typeof error.status === "number" ? error.status : undefined;

  if (
    name.includes("retryable") ||
    status === 0 ||
    status === 429 ||
    (status !== undefined && status >= 500) ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("aborted") ||
    msg.includes("timeout")
  ) {
    return false;
  }

  if (
    code === "refresh_token_not_found" ||
    code === "refresh_token_already_used" ||
    code === "invalid_refresh_token" ||
    code === "invalid_grant" ||
    code === "session_not_found" ||
    code === "session_expired" ||
    code === "user_not_found" ||
    code === "user_banned" ||
    code === "bad_jwt"
  ) {
    return true;
  }

  return (
    msg.includes("invalid refresh token") ||
    msg.includes("refresh token not found") ||
    msg.includes("refresh_token_already_used") ||
    msg.includes("already used") ||
    msg.includes("invalid grant") ||
    msg.includes("session from session_id claim in jwt does not exist") ||
    msg.includes("user from sub claim in jwt does not exist") ||
    msg.includes("user is banned")
  );
}

async function clearStaleLocalSession(): Promise<void> {
  invalidateUserCaches();
  inflightRefreshPromise = null;
  if (!supabase) return;
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Ignore cleanup errors
  }
}

export async function refreshSessionSafely(): Promise<{
  session: Session | null;
  refreshed: boolean;
  fatalError: boolean;
}> {
  if (!supabase) {
    return { session: null, refreshed: false, fatalError: false };
  }
  if (inflightRefreshPromise) {
    return inflightRefreshPromise;
  }

  inflightRefreshPromise = (async () => {
    try {
      const { data: currentData } = await supabase.auth.getSession();
      const currentSession = currentData.session;
      if (!currentSession) {
        return { session: null, refreshed: false, fatalError: false };
      }

      const { data, error } = await supabase.auth.refreshSession();
      if (data.session) {
        cachedUserEntry = {
          value: data.session.user,
          expiresAt: Date.now() + CACHE_TTL_AUTH_MS,
        };
        return { session: data.session, refreshed: true, fatalError: false };
      }

      if (isFatalInvalidSessionError(error)) {
        await clearStaleLocalSession();
        return { session: null, refreshed: false, fatalError: true };
      }

      // Transient network or rate-limit failure: preserve existing local session
      return { session: currentSession, refreshed: false, fatalError: false };
    } catch {
      try {
        const { data: fallback } = await supabase.auth.getSession();
        return {
          session: fallback.session ?? null,
          refreshed: false,
          fatalError: false,
        };
      } catch {
        return { session: null, refreshed: false, fatalError: false };
      }
    } finally {
      inflightRefreshPromise = null;
    }
  })();

  return inflightRefreshPromise;
}

export async function getValidatedSession(): Promise<Session | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session) return null;

    const expiresAtMs = (session.expires_at ?? 0) * 1000;
    if (expiresAtMs > 0 && expiresAtMs <= Date.now() + 90_000) {
      const refreshRes = await refreshSessionSafely();
      return refreshRes.session;
    }

    return session;
  } catch {
    return null;
  }
}

export async function fetchModules(): Promise<ModuleRow[]> {
  if (!supabase) {
    return MODULES_CATALOG;
  }

  if (cachedModulesEntry && cachedModulesEntry.expiresAt > Date.now()) {
    return cachedModulesEntry.value;
  }
  if (inflightModulesPromise) {
    return inflightModulesPromise;
  }

  inflightModulesPromise = (async () => {

  try {
    let { data, error } = await supabase
      .from("modules")
      .select("*")
      .order("id", { ascending: true });

    if (isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed || refreshRes.fatalError || !refreshRes.session) {
        const retry = await supabase
          .from("modules")
          .select("*")
          .order("id", { ascending: true });
        data = retry.data;
        error = retry.error;
      }
    }

    if (error || !data || data.length === 0) {
      return MODULES_CATALOG;
    }

    const mapped: ModuleRow[] = data.map((row) => {
      const localMatch = MODULES_CATALOG.find((m) => m.code === row.code);
      return {
        ...localMatch,
        ...row,
        name_ar: row.name_ar ?? localMatch?.name_ar ?? row.name,
        category: (row.category as ModuleRow["category"]) ?? localMatch?.category ?? "management",
        categoryLabel: row.categoryLabel ?? localMatch?.categoryLabel ?? "التكوين الأساسي",
        isExtraTrack: localMatch?.isExtraTrack,
        freeForSubscribers: localMatch?.freeForSubscribers,
      };
    });
    const existingCodes = new Set(mapped.map((m) => m.code.toUpperCase()));
    MODULES_CATALOG.forEach((localMod) => {
      if (!existingCodes.has(localMod.code.toUpperCase())) {
        mapped.push(localMod);
      }
    });
    cachedModulesEntry = {
      value: mapped,
      expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
    };
    return mapped;
  } catch {
    return MODULES_CATALOG;
  } finally {
    inflightModulesPromise = null;
  }
  })();

  return inflightModulesPromise;
}

export async function fetchModuleWithLessons(moduleCode: string): Promise<{
  module: ModuleRow | null;
  lessons: LessonRow[];
}> {
  const normalizedModuleCode = moduleCode.trim().toUpperCase();
  const localModule = MODULES_CATALOG.find((m) => m.code === normalizedModuleCode) ?? null;
  const localLessons = LESSONS_CATALOG.filter((l) => l.module_code === normalizedModuleCode);

  if (!supabase) {
    return { module: localModule, lessons: localLessons };
  }

  const cached = cachedModuleLessonsMap.get(normalizedModuleCode);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const inflight = inflightModuleLessonsMap.get(normalizedModuleCode);
  if (inflight) {
    return inflight;
  }

  const promise = (async () => {
    try {
      const [{ data: moduleData }, rpcRes] = await Promise.all([
        supabase
          .from("modules")
          .select("*")
          .eq("code", normalizedModuleCode)
          .eq("is_published", true)
          .maybeSingle(),
        supabase.rpc("get_module_lesson_catalog", { p_module_code: normalizedModuleCode }),
      ]);

      const mergedModule = moduleData
        ? {
            ...localModule,
            ...moduleData,
            name_ar: moduleData.name_ar ?? localModule?.name_ar ?? moduleData.name,
            category: localModule?.category ?? "management",
            categoryLabel: localModule?.categoryLabel ?? "التكوين الأساسي",
          }
        : localModule;

      const rpcRows =
        !rpcRes.error && Array.isArray(rpcRes.data)
          ? (rpcRes.data as Array<{
              id: string;
              module_code: string;
              title: string;
              subtitle_darija?: string;
              access_level?: string;
              created_at: string;
            }>)
          : null;

      if (rpcRows && rpcRows.length > 0) {
        const catalogLessons: LessonRow[] = rpcRows.map((row) => {
          const level: LessonAccessLevel =
            row.access_level === "paid" ? "paid" : "free";
          return {
            id: String(row.id),
            module_code: normalizedModuleCode,
            title: String(row.title),
            subtitle_darija: row.subtitle_darija || "درس تفاعلي",
            duration_min: 12,
            access_level: level,
            created_at: String(row.created_at),
            content: {
              module: normalizedModuleCode,
              title: String(row.title),
              subtitle_darija: row.subtitle_darija || "درس تفاعلي",
              access_level: level,
              nodes: [],
            },
          };
        });

        const value = { module: mergedModule, lessons: catalogLessons };
        cachedModuleLessonsMap.set(normalizedModuleCode, {
          value,
          expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
        });
        return value;
      }

      // Fallback only when RPC is unavailable or returned no rows: fetch metadata without heavy content JSON.
      let lessonQueryRes = await supabase
        .from("lessons")
        .select("id,module_code,title,access_level,created_at")
        .eq("module_code", normalizedModuleCode)
        .eq("is_published", true)
        .order("created_at", { ascending: true });

      let lessonData = lessonQueryRes.data as Array<{
        id: unknown;
        module_code: unknown;
        title: unknown;
        access_level?: unknown;
        created_at: unknown;
      }> | null;

      if (
        lessonQueryRes.error &&
        (lessonQueryRes.error.code === "42703" ||
          lessonQueryRes.error.message.includes("access_level"))
      ) {
        const fallback = await supabase
          .from("lessons")
          .select("id,module_code,title,created_at")
          .eq("module_code", normalizedModuleCode)
          .eq("is_published", true)
          .order("created_at", { ascending: true });
        lessonData = fallback.data
          ? fallback.data.map((r) => ({ ...r, access_level: undefined }))
          : null;
      }

      const mergedLessons: LessonRow[] =
        lessonData && lessonData.length > 0
          ? lessonData.map((row) => {
              const level: LessonAccessLevel =
                row.access_level === "paid" ? "paid" : "free";
              return {
                id: String(row.id),
                module_code: normalizedModuleCode,
                title: String(row.title),
                subtitle_darija: "درس تفاعلي",
                duration_min: 12,
                access_level: level,
                created_at: String(row.created_at),
                content: {
                  module: normalizedModuleCode,
                  title: String(row.title),
                  access_level: level,
                  nodes: [],
                },
              };
            })
          : localLessons;

      const value = { module: mergedModule, lessons: mergedLessons };
      cachedModuleLessonsMap.set(normalizedModuleCode, {
        value,
        expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
      });
      return value;
    } catch {
      return { module: localModule, lessons: localLessons };
    } finally {
      inflightModuleLessonsMap.delete(normalizedModuleCode);
    }
  })();

  inflightModuleLessonsMap.set(normalizedModuleCode, promise);
  return promise;
}

export interface FetchLessonResult {
  lesson: LessonData | null;
  accessDenied: boolean;
  accessReason?: AccessDecision["reason"];
  accessLevel: LessonAccessLevel;
  lessonTitle?: string;
  lessonId?: string;
}

interface RawLessonRow {
  id?: unknown;
  title?: unknown;
  access_level?: unknown;
  content?: unknown;
}

export async function fetchLessonById(
  moduleCode: string | undefined,
  lessonParam: string | undefined
): Promise<FetchLessonResult> {
  if (!lessonParam) {
    return { lesson: null, accessDenied: false, accessLevel: "free" };
  }

  const normalizedModuleCode = moduleCode?.trim().toUpperCase();
  const decodedParam = decodeLessonParam(lessonParam).trim();
  const targetSlug = slugifyLessonTitle(decodedParam);

  const matchesLessonIdentifier = (idValue: unknown, titleValue: unknown): boolean => {
    const idStr = String(idValue ?? "");
    if (idStr && idStr === decodedParam) return true;
    if (!targetSlug) return false;
    return slugifyLessonTitle(String(titleValue ?? "")) === targetSlug;
  };

  const localLesson = LESSONS_CATALOG.find(
    (l) =>
      (!normalizedModuleCode || l.module_code === normalizedModuleCode) &&
      matchesLessonIdentifier(l.id, l.title)
  );

  if (!supabase) {
    const level: LessonAccessLevel = localLesson?.access_level ?? "free";
    return {
      lesson: localLesson?.content ?? null,
      accessDenied: false,
      accessLevel: level,
      lessonTitle: localLesson?.title,
      lessonId: localLesson?.id ?? decodedParam,
    };
  }

  const cacheKey = `${normalizedModuleCode ?? "ANY"}::${targetSlug || decodedParam}`;
  const cachedLesson = cachedLessonByKeyMap.get(cacheKey);
  if (cachedLesson && cachedLesson.expiresAt > Date.now()) {
    return cachedLesson.value;
  }
  const inflightLesson = inflightLessonByKeyMap.get(cacheKey);
  if (inflightLesson) {
    return inflightLesson;
  }

  const runLookup = async (): Promise<FetchLessonResult> => {
  try {
    const [authUser, profileRes, settingsRes] = await Promise.all([
      getAuthenticatedUser(),
      fetchCurrentUserProfile(),
      fetchPlatformAccessSettings(),
    ]);

    const profile = profileRes.profile;
    const settings = settingsRes.settings;
    const isAdmin = profile?.role === "admin";
    const directUuidLookup = isUuidLike(decodedParam);

    let data: RawLessonRow | null = null;
    let error: { code?: string; message: string } | null = null;
    let targetLessonId: string | null = directUuidLookup ? decodedParam : null;
    let matchedCatalogMeta: { id: string; title: string; access_level?: string } | null = null;
    let checkedCatalogRpc = false;

    const findMatchInCatalog = (
      rows: Array<{ id: string; title: string; access_level?: string }>
    ) => rows.find((item) => matchesLessonIdentifier(item.id, item.title)) ?? null;

    const fetchSingleLessonById = async (id: string) => {
      let query = supabase!
        .from("lessons")
        .select("id, title, access_level, content")
        .eq("id", id);

      if (normalizedModuleCode) {
        query = query.eq("module_code", normalizedModuleCode);
      }

      if (!isAdmin) {
        query = query.eq("is_published", true);
      }

      const res = await query.maybeSingle();
      let rowData = (res.data as RawLessonRow | null) ?? null;
      let rowError = res.error;

      if (rowError && (rowError.code === "42703" || rowError.message.includes("access_level"))) {
        let fallbackQuery = supabase!
          .from("lessons")
          .select("id, title, content")
          .eq("id", id);
        if (normalizedModuleCode) {
          fallbackQuery = fallbackQuery.eq("module_code", normalizedModuleCode);
        }
        if (!isAdmin) {
          fallbackQuery = fallbackQuery.eq("is_published", true);
        }
        const fallbackRes = await fallbackQuery.maybeSingle();
        rowData = fallbackRes.data
          ? { ...(fallbackRes.data as RawLessonRow), access_level: undefined }
          : null;
        rowError = fallbackRes.error;
      }

      return { rowData, rowError };
    };

    if (!targetLessonId && normalizedModuleCode) {
      // 1) Instant lookup from warm module catalog cache (0 network bytes)
      const cachedModule = cachedModuleLessonsMap.get(normalizedModuleCode);
      if (cachedModule && cachedModule.expiresAt > Date.now()) {
        const match = findMatchInCatalog(
          cachedModule.value.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            access_level: l.access_level,
          }))
        );
        if (match) {
          targetLessonId = match.id;
          matchedCatalogMeta = match;
        }
      }

      // 2) Lightweight public RPC metadata lookup (~7-10 KB instead of 1+ MB of content JSON)
      if (!targetLessonId) {
        checkedCatalogRpc = true;
        const catalogRes = await supabase.rpc("get_module_lesson_catalog", {
          p_module_code: normalizedModuleCode,
        });
        if (!catalogRes.error && Array.isArray(catalogRes.data)) {
          const match = findMatchInCatalog(
            catalogRes.data as Array<{
              id: string;
              title: string;
              access_level?: string;
            }>
          );
          if (match) {
            targetLessonId = String(match.id);
            matchedCatalogMeta = {
              id: String(match.id),
              title: String(match.title),
              access_level: match.access_level,
            };
          }
        }
      }

      // 3) Lightweight table metadata fallback without heavy content column (covers admin drafts & RPC fallback)
      if (!targetLessonId) {
        let metaQuery = supabase
          .from("lessons")
          .select("id, title, access_level")
          .eq("module_code", normalizedModuleCode);
        if (!isAdmin) {
          metaQuery = metaQuery.eq("is_published", true);
        }
        const metaRes = await metaQuery;
        let metaRows = (metaRes.data as Array<{ id: unknown; title: unknown; access_level?: unknown }> | null) ?? [];
        if (
          metaRes.error &&
          (metaRes.error.code === "42703" || metaRes.error.message.includes("access_level"))
        ) {
          let fallbackMetaQuery = supabase
            .from("lessons")
            .select("id, title")
            .eq("module_code", normalizedModuleCode);
          if (!isAdmin) {
            fallbackMetaQuery = fallbackMetaQuery.eq("is_published", true);
          }
          const fallbackMetaRes = await fallbackMetaQuery;
          metaRows = (fallbackMetaRes.data as Array<{ id: unknown; title: unknown }> | null) ?? [];
        }
        const matched = metaRows.find((row) => matchesLessonIdentifier(row.id, row.title));
        if (matched?.id) {
          targetLessonId = String(matched.id);
          matchedCatalogMeta = {
            id: String(matched.id),
            title: String(matched.title ?? ""),
            access_level: typeof matched.access_level === "string" ? matched.access_level : undefined,
          };
        }
      }
    }

    // Fast-fail paid lessons before fetching heavy JSON if user clearly lacks access
    if (matchedCatalogMeta && !isAdmin) {
      const preLevel: LessonAccessLevel =
        matchedCatalogMeta.access_level === "paid" ? "paid" : "free";
      const preDecision = evaluateLessonAccess(
        preLevel,
        profile,
        settings,
        Boolean(authUser),
        normalizedModuleCode
      );
      if (!preDecision.allowed) {
        return {
          lesson: null,
          accessDenied: true,
          accessReason: preDecision.reason,
          accessLevel: preLevel,
          lessonTitle: matchedCatalogMeta.title,
          lessonId: matchedCatalogMeta.id,
        };
      }
    }

    if (targetLessonId) {
      const singleRes = await fetchSingleLessonById(targetLessonId);
      data = singleRes.rowData;
      error = singleRes.rowError;
    }

    const fetchedContent = data?.content as LessonData | undefined;
    const rowAccessLevel = data?.access_level ?? matchedCatalogMeta?.access_level;
    const resolvedModuleCode =
      normalizedModuleCode ?? fetchedContent?.module ?? localLesson?.module_code;
    let resolvedLessonId = data?.id
      ? String(data.id)
      : targetLessonId ?? localLesson?.id ?? decodedParam;

    // If RLS hid a paid Supabase lesson row, inspect the public catalog RPC metadata
    let catalogMatchedInDb = Boolean(matchedCatalogMeta);
    if (!data && !matchedCatalogMeta && !checkedCatalogRpc && normalizedModuleCode) {
      const catalogRes = await supabase.rpc("get_module_lesson_catalog", {
        p_module_code: normalizedModuleCode,
      });
      if (!catalogRes.error && Array.isArray(catalogRes.data)) {
        const match = findMatchInCatalog(
          catalogRes.data as Array<{
            id: string;
            title: string;
            access_level?: string;
          }>
        );

        if (match) {
          catalogMatchedInDb = true;
          resolvedLessonId = String(match.id);
          const catalogLevel: LessonAccessLevel =
            match.access_level === "paid" ? "paid" : "free";
          const catalogDecision = evaluateLessonAccess(
            catalogLevel,
            profile,
            settings,
            Boolean(authUser),
            normalizedModuleCode
          );
          if (!catalogDecision.allowed) {
            return {
              lesson: null,
              accessDenied: true,
              accessReason: catalogDecision.reason,
              accessLevel: catalogLevel,
              lessonTitle: String(match.title),
              lessonId: resolvedLessonId,
            };
          }
        }
      }
    }

    const resolvedLevel: LessonAccessLevel =
      rowAccessLevel === "paid" || fetchedContent?.access_level === "paid"
        ? "paid"
        : rowAccessLevel === "free" || fetchedContent?.access_level === "free"
        ? "free"
        : localLesson?.access_level ?? "free";

    const decision = evaluateLessonAccess(
      resolvedLevel,
      profile,
      settings,
      Boolean(authUser),
      resolvedModuleCode
    );

    if (!decision.allowed) {
      return {
        lesson: null,
        accessDenied: true,
        accessReason: decision.reason,
        accessLevel: resolvedLevel,
        lessonTitle: data?.title ? String(data.title) : matchedCatalogMeta?.title ?? localLesson?.title,
        lessonId: resolvedLessonId,
      };
    }

    if (!error && fetchedContent) {
      const okResult: FetchLessonResult = {
        lesson: { ...fetchedContent, access_level: resolvedLevel },
        accessDenied: false,
        accessReason: decision.reason,
        accessLevel: resolvedLevel,
        lessonTitle: data?.title ? String(data.title) : fetchedContent.title,
        lessonId: resolvedLessonId,
      };
      cachedLessonByKeyMap.set(cacheKey, {
        value: okResult,
        expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
      });
      return okResult;
    }

    // If RLS denied reading a paid lesson directly from DB while client lacked full profile
    if (error) {
      const lowerMsg = (error.message ?? "").toLowerCase();
      if (lowerMsg.includes("permission") || lowerMsg.includes("rls") || error.code === "42501") {
        return {
          lesson: null,
          accessDenied: true,
          accessReason: "paid_required",
          accessLevel: "paid",
          lessonTitle: localLesson?.title,
          lessonId: resolvedLessonId,
        };
      }
    }

    if (localLesson && !catalogMatchedInDb) {
      const localDecision = evaluateLessonAccess(
        localLesson.access_level,
        profile,
        settings,
        Boolean(authUser),
        resolvedModuleCode
      );
      if (!localDecision.allowed) {
        return {
          lesson: null,
          accessDenied: true,
          accessReason: localDecision.reason,
          accessLevel: localLesson.access_level,
          lessonTitle: localLesson.title,
          lessonId: localLesson.id,
        };
      }
      return {
        lesson: localLesson.content,
        accessDenied: false,
        accessReason: localDecision.reason,
        accessLevel: localLesson.access_level,
        lessonTitle: localLesson.title,
        lessonId: localLesson.id,
      };
    }

    return {
      lesson: null,
      accessDenied: false,
      accessLevel: resolvedLevel,
      lessonId: resolvedLessonId,
    };
  } catch {
    return {
      lesson: null,
      accessDenied: false,
      accessLevel: localLesson?.access_level ?? "free",
      lessonTitle: localLesson?.title,
      lessonId: localLesson?.id ?? decodedParam,
    };
  }
  };

  const promise = runLookup().finally(() => {
    inflightLessonByKeyMap.delete(cacheKey);
  });
  inflightLessonByKeyMap.set(cacheKey, promise);
  return promise;
}

export async function fetchPublishedLessonCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  LESSONS_CATALOG.forEach((lesson) => {
    counts[lesson.module_code] = (counts[lesson.module_code] ?? 0) + 1;
  });

  if (!supabase) {
    return counts;
  }

  if (cachedLessonCountsEntry && cachedLessonCountsEntry.expiresAt > Date.now()) {
    return cachedLessonCountsEntry.value;
  }
  if (inflightLessonCountsPromise) {
    return inflightLessonCountsPromise;
  }

  inflightLessonCountsPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from("lessons")
        .select("module_code")
        .eq("is_published", true);

      if (error || !data) {
        return counts;
      }

      const supaCounts: Record<string, number> = {};
      data.forEach((row) => {
        const code = String(row.module_code);
        supaCounts[code] = (supaCounts[code] ?? 0) + 1;
      });

      cachedLessonCountsEntry = {
        value: supaCounts,
        expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
      };
      return supaCounts;
    } catch {
      return counts;
    } finally {
      inflightLessonCountsPromise = null;
    }
  })();

  return inflightLessonCountsPromise;
}

export interface AdminLessonRecord {
  id: string;
  module_code: string;
  title: string;
  is_published: boolean;
  access_level: LessonAccessLevel;
  created_at: string;
  content: LessonData;
}

export interface AdminLessonPayload {
  module_code: string;
  title: string;
  is_published: boolean;
  access_level?: LessonAccessLevel;
  content: LessonData;
}

export async function fetchAllAdminLessons(): Promise<{
  lessons: AdminLessonRecord[];
  source: "supabase" | "local";
  error?: string;
}> {
  if (!supabase) {
    return {
      lessons: LESSONS_CATALOG.map((item) => ({
        id: item.id,
        module_code: item.module_code,
        title: item.title,
        is_published: true,
        access_level: item.access_level,
        created_at: item.created_at,
        content: item.content,
      })),
      source: "local",
    };
  }

  const runSelect = async (cols: string) =>
    supabase!.from("lessons").select(cols).order("created_at", { ascending: false });

  try {
    let res = await runSelect(
      "id, module_code, title, is_published, access_level, created_at, subtitle_darija:content->>subtitle_darija"
    );

    if (res.error && (res.error.code === "42703" || res.error.message.includes("access_level"))) {
      res = await runSelect(
        "id, module_code, title, is_published, created_at, subtitle_darija:content->>subtitle_darija"
      );
    } else if (res.error) {
      res = await runSelect("id, module_code, title, is_published, access_level, created_at");
    }

    if (isJwtAuthError(res.error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        res = await runSelect(
          "id, module_code, title, is_published, access_level, created_at, subtitle_darija:content->>subtitle_darija"
        );
      }
    }

    if (res.error) {
      return {
        lessons: [],
        source: "supabase",
        error: res.error.message,
      };
    }

    const rows = (res.data ?? []) as unknown as Array<Record<string, unknown>>;
    const mapped: AdminLessonRecord[] = rows.map((row) => {
      const moduleCode = String(row.module_code);
      const title = String(row.title);
      const colLevel = row.access_level;
      const accessLevel: LessonAccessLevel = colLevel === "paid" ? "paid" : "free";
      const subtitle =
        typeof row.subtitle_darija === "string" && row.subtitle_darija.trim()
          ? row.subtitle_darija.trim()
          : undefined;
      return {
        id: String(row.id),
        module_code: moduleCode,
        title,
        is_published: Boolean(row.is_published),
        access_level: accessLevel,
        created_at: String(row.created_at ?? new Date().toISOString()),
        content: {
          module: moduleCode,
          title,
          ...(subtitle ? { subtitle_darija: subtitle } : {}),
          access_level: accessLevel,
          nodes: [],
        },
      };
    });

    return { lessons: mapped, source: "supabase" };
  } catch (err) {
    return {
      lessons: [],
      source: "supabase",
      error: err instanceof Error ? err.message : "تعذر الاتصال بـ Supabase.",
    };
  }
}

export async function fetchAdminLessonContent(id: string): Promise<{
  content: LessonData | null;
  error?: string;
}> {
  if (!supabase || !id) {
    const local = LESSONS_CATALOG.find((l) => l.id === id);
    return { content: local?.content ?? null };
  }

  try {
    let { data, error } = await supabase
      .from("lessons")
      .select("content")
      .eq("id", id)
      .maybeSingle();

    if (isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase
          .from("lessons")
          .select("content")
          .eq("id", id)
          .maybeSingle();
        data = retry.data;
        error = retry.error;
      }
    }

    if (error) {
      return { content: null, error: error.message };
    }

    if (!data?.content) {
      return { content: null, error: "محتوى الدرس غير موجود." };
    }

    return { content: data.content as LessonData };
  } catch (err) {
    return {
      content: null,
      error: err instanceof Error ? err.message : "تعذر تحميل محتوى الدرس.",
    };
  }
}

function isForeignKeyModuleError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toUpperCase();
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "23503" ||
    msg.includes("lessons_module_code_fkey") ||
    msg.includes("foreign key constraint")
  );
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toUpperCase();
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    msg.includes("column") ||
    msg.includes("schema cache")
  );
}

async function ensureModuleExistsInSupabase(moduleCode: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, error: "Supabase غير مربوط." };
  }

  const normalizedCode = moduleCode.trim().toUpperCase();
  const existing = await supabase
    .from("modules")
    .select("code")
    .eq("code", normalizedCode)
    .maybeSingle();

  if (!existing.error && existing.data) {
    return { ok: true };
  }

  const localMod = MODULES_CATALOG.find((m) => m.code.toUpperCase() === normalizedCode);
  const modName = localMod?.name ?? normalizedCode;
  const modDescription = localMod?.description?.trim() || modName;
  const modIcon = localMod?.icon ?? "BookOpen";

  let { error } = await supabase
    .from("modules")
    .upsert(
      {
        code: normalizedCode,
        name: modName,
        description: modDescription,
        icon: modIcon,
        is_published: true,
      },
      { onConflict: "code" }
    );

  if (error && isMissingColumnError(error)) {
    const fallbackWithDesc = await supabase
      .from("modules")
      .upsert(
        {
          code: normalizedCode,
          name: modName,
          description: modDescription,
        },
        { onConflict: "code" }
      );
    error = fallbackWithDesc.error;

    if (error && isMissingColumnError(error)) {
      const minimal = await supabase
        .from("modules")
        .upsert(
          {
            code: normalizedCode,
            name: modName,
          },
          { onConflict: "code" }
        );
      error = minimal.error;
    }
  }

  if (error) {
    return { ok: false, error: error.message };
  }

  cachedModulesEntry = null;
  return { ok: true };
}

function formatMissingModuleHint(moduleCode: string): string {
  const normalizedCode = moduleCode.trim().toUpperCase();
  const localMod = MODULES_CATALOG.find((m) => m.code.toUpperCase() === normalizedCode);
  const modName = (localMod?.name ?? normalizedCode).replace(/'/g, "''");
  const modDescription = (localMod?.description?.trim() || modName).replace(/'/g, "''");
  return `الموديل "${normalizedCode}" مازال ما مسجلش فـ جدول modules فـ Supabase. نفّذ هاد السطر فـ Supabase SQL Editor وعاود الحفظ:\ninsert into public.modules (code, name, description) values ('${normalizedCode}', '${modName}', '${modDescription}') on conflict (code) do nothing;`;
}

function isUniqueViolationError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toUpperCase();
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "23505" ||
    msg.includes("duplicate key") ||
    msg.includes("unique constraint")
  );
}

export async function createSupabaseLesson(
  payload: AdminLessonPayload
): Promise<{ lesson?: AdminLessonRecord; error?: string }> {
  if (!supabase) {
    return { error: "Supabase غير مربوط بعد. تأكد من ملف .env.local." };
  }

  const normalizedModuleCode = payload.module_code.trim().toUpperCase();
  const accessLevel: LessonAccessLevel =
    payload.access_level ?? payload.content.access_level ?? "free";
  const nextContent: LessonData = {
    ...payload.content,
    module: normalizedModuleCode,
    access_level: accessLevel,
  };

  const modSync = await ensureModuleExistsInSupabase(normalizedModuleCode);
  if (!modSync.ok) {
    return { error: formatMissingModuleHint(normalizedModuleCode) };
  }

  const runInsert = async () => {
    let res = await supabase!
      .from("lessons")
      .insert({
        module_code: normalizedModuleCode,
        title: payload.title,
        is_published: payload.is_published,
        access_level: accessLevel,
        content: nextContent,
      })
      .select("id, module_code, title, is_published, created_at, content")
      .single();

    if (res.error && (res.error.code === "42703" || res.error.message.includes("access_level"))) {
      res = await supabase!
        .from("lessons")
        .insert({
          module_code: normalizedModuleCode,
          title: payload.title,
          is_published: payload.is_published,
          content: nextContent,
        })
        .select("id, module_code, title, is_published, created_at, content")
        .single();
    }
    return res;
  };

  let { data, error } = await runInsert();

  if (error && isForeignKeyModuleError(error)) {
    return { error: formatMissingModuleHint(normalizedModuleCode) };
  }

  if (error && isUniqueViolationError(error)) {
    return {
      error: `كاين درس آخر مسجل بنفس العنوان (${payload.title}) فـ Supabase. بدّل العنوان شوية وعاود الحفظ.`,
    };
  }

  if (error || !data) {
    return { error: error?.message ?? "تعذر إنشاء الدرس." };
  }

  invalidateLessonCaches();
  return {
    lesson: {
      id: String(data.id),
      module_code: String(data.module_code),
      title: String(data.title),
      is_published: Boolean(data.is_published),
      access_level: accessLevel,
      created_at: String(data.created_at ?? new Date().toISOString()),
      content: data.content as LessonData,
    },
  };
}

export async function updateSupabaseLesson(
  id: string,
  payload: AdminLessonPayload
): Promise<{ lesson?: AdminLessonRecord; error?: string }> {
  if (!supabase) {
    return { error: "Supabase غير مربوط بعد. تأكد من ملف .env.local." };
  }

  const normalizedModuleCode = payload.module_code.trim().toUpperCase();
  const accessLevel: LessonAccessLevel =
    payload.access_level ?? payload.content.access_level ?? "free";
  const nextContent: LessonData = {
    ...payload.content,
    module: normalizedModuleCode,
    access_level: accessLevel,
  };

  const modSync = await ensureModuleExistsInSupabase(normalizedModuleCode);
  if (!modSync.ok) {
    return { error: formatMissingModuleHint(normalizedModuleCode) };
  }

  const runUpdate = async () => {
    let res = await supabase!
      .from("lessons")
      .update({
        module_code: normalizedModuleCode,
        title: payload.title,
        is_published: payload.is_published,
        access_level: accessLevel,
        content: nextContent,
      })
      .eq("id", id)
      .select("id, module_code, title, is_published, created_at, content")
      .single();

    if (res.error && (res.error.code === "42703" || res.error.message.includes("access_level"))) {
      res = await supabase!
        .from("lessons")
        .update({
          module_code: normalizedModuleCode,
          title: payload.title,
          is_published: payload.is_published,
          content: nextContent,
        })
        .eq("id", id)
        .select("id, module_code, title, is_published, created_at, content")
        .single();
    }
    return res;
  };

  let { data, error } = await runUpdate();

  if (error && isForeignKeyModuleError(error)) {
    return { error: formatMissingModuleHint(normalizedModuleCode) };
  }

  if (error && isUniqueViolationError(error)) {
    return {
      error: `كاين درس آخر مسجل بنفس العنوان (${payload.title}) فـ Supabase. بدّل العنوان شوية وعاود الحفظ.`,
    };
  }

  if (error || !data) {
    return { error: error?.message ?? "تعذر تحديث الدرس." };
  }

  invalidateLessonCaches();
  return {
    lesson: {
      id: String(data.id),
      module_code: String(data.module_code),
      title: String(data.title),
      is_published: Boolean(data.is_published),
      access_level: accessLevel,
      created_at: String(data.created_at ?? new Date().toISOString()),
      content: data.content as LessonData,
    },
  };
}

export async function toggleSupabaseLessonAccess(
  id: string,
  content: LessonData,
  access_level: LessonAccessLevel
): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: "Supabase غير مربوط بعد." };
  }

  let baseContent = content;
  if (!Array.isArray(baseContent?.nodes) || baseContent.nodes.length === 0) {
    const fetched = await fetchAdminLessonContent(id);
    if (fetched.error || !fetched.content) {
      return { error: fetched.error ?? "تعذر جلب محتوى الدرس لتحديث الصلاحية." };
    }
    baseContent = fetched.content;
  }

  const nextContent: LessonData = { ...baseContent, access_level };

  let { error } = await supabase
    .from("lessons")
    .update({ access_level, content: nextContent })
    .eq("id", id);

  if (error && (error.code === "42703" || error.message.includes("access_level"))) {
    const retry = await supabase
      .from("lessons")
      .update({ content: nextContent })
      .eq("id", id);
    error = retry.error;
  }

  if (!error) {
    invalidateLessonCaches();
  }
  return error ? { error: error.message } : {};
}

export async function bulkUpdateLessonsAccess(
  records: AdminLessonRecord[],
  access_level: LessonAccessLevel
): Promise<{ updatedIds: string[]; error?: string }> {
  if (!supabase) {
    return { updatedIds: [], error: "Supabase غير مربوط بعد." };
  }

  const updatedIds: string[] = [];
  for (const record of records) {
    const res = await toggleSupabaseLessonAccess(record.id, record.content, access_level);
    if (res.error) {
      return { updatedIds, error: res.error };
    }
    updatedIds.push(record.id);
  }
  invalidateLessonCaches();
  return { updatedIds };
}

export async function toggleSupabaseLessonPublish(
  id: string,
  is_published: boolean
): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: "Supabase غير مربوط بعد." };
  }

  const { error } = await supabase
    .from("lessons")
    .update({ is_published })
    .eq("id", id);

  if (!error) {
    invalidateLessonCaches();
  }
  return error ? { error: error.message } : {};
}

export async function deleteSupabaseLesson(
  id: string
): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: "Supabase غير مربوط بعد." };
  }

  const { error } = await supabase.from("lessons").delete().eq("id", id);
  if (!error) {
    invalidateLessonCaches();
  }
  return error ? { error: error.message } : {};
}

export async function deleteAllSupabaseLessons(): Promise<{
  deletedCount: number;
  error?: string;
}> {
  if (!supabase) {
    return { deletedCount: 0, error: "Supabase غير مربوط بعد." };
  }

  const { data, error } = await supabase
    .from("lessons")
    .delete()
    .not("id", "is", null)
    .select("id");

  if (error) {
    return { deletedCount: 0, error: error.message };
  }

  invalidateLessonCaches();

  return { deletedCount: data?.length ?? 0 };
}

export async function seedBuiltInCurriculumToSupabase(): Promise<{
  inserted: number;
  error?: string;
}> {
  if (!supabase) {
    return { inserted: 0, error: "Supabase غير مربوط بعد." };
  }

  if (LESSONS_CATALOG.length === 0) {
    return { inserted: 0, error: "لا توجد دروس مدمجة للاستيراد." };
  }

  const rowsWithAccess = LESSONS_CATALOG.map((item) => ({
    module_code: item.module_code,
    title: item.title,
    is_published: true,
    access_level: item.access_level,
    content: { ...item.content, access_level: item.access_level },
  }));

  const runSeed = async () => {
    let res = await supabase!
      .from("lessons")
      .insert(rowsWithAccess)
      .select("id");

    if (res.error && (res.error.code === "42703" || res.error.message.includes("access_level"))) {
      const rowsFallback = LESSONS_CATALOG.map((item) => ({
        module_code: item.module_code,
        title: item.title,
        is_published: true,
        content: { ...item.content, access_level: item.access_level },
      }));
      res = await supabase!.from("lessons").insert(rowsFallback).select("id");
    }
    return res;
  };

  let { data, error } = await runSeed();

  if (error && isForeignKeyModuleError(error)) {
    const uniqueCodes = Array.from(new Set(LESSONS_CATALOG.map((item) => item.module_code)));
    for (const code of uniqueCodes) {
      await ensureModuleExistsInSupabase(code);
    }
    const retried = await runSeed();
    data = retried.data;
    error = retried.error;
  }

  if (error) {
    return { inserted: 0, error: error.message };
  }

  return { inserted: data?.length ?? rowsWithAccess.length };
}

export interface StudentProgressRecord {
  lesson_id: string;
  module_code: string;
  current_node_idx: number;
  score: number;
  completed: boolean;
  pinned_messages: string[];
  chat_history: unknown[];
  updated_at: string;
}

export interface StudentProgressPayload {
  lesson_id: string;
  module_code: string;
  current_node_idx: number;
  score: number;
  completed: boolean;
  pinned_messages: string[];
  chat_history: unknown[];
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toUpperCase();
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

export async function getAuthenticatedUser() {
  if (!supabase) return null;
  if (cachedUserEntry && cachedUserEntry.expiresAt > Date.now()) {
    return cachedUserEntry.value;
  }
  if (inflightUserPromise) {
    return inflightUserPromise;
  }

  inflightUserPromise = (async () => {
    try {
      const session = await getValidatedSession();
      const user = session?.user ?? null;
      cachedUserEntry = { value: user, expiresAt: Date.now() + CACHE_TTL_AUTH_MS };
      return user;
    } catch {
      return null;
    } finally {
      inflightUserPromise = null;
    }
  })();

  return inflightUserPromise;
}

export async function fetchHasAnyStudentProgress(): Promise<boolean> {
  if (!supabase) return false;
  const user = await getAuthenticatedUser();
  if (!user) return false;

  try {
    let { count, error } = await supabase
      .from("student_progress")
      .select("lesson_id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (error && isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase
          .from("student_progress")
          .select("lesson_id", { count: "exact", head: true })
          .eq("user_id", refreshRes.session.user.id);
        count = retry.count;
        error = retry.error;
      } else if (refreshRes.fatalError || !refreshRes.session) {
        return false;
      }
    }

    if (error) return false;
    return (count ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function fetchAllStudentProgress(options?: {
  includeChatHistory?: boolean;
}): Promise<{
  records: StudentProgressRecord[];
  authenticated: boolean;
  tableMissing?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { records: [], authenticated: false };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { records: [], authenticated: false };
  }

  const includeChatHistory = options?.includeChatHistory !== false;
  const selectCols = includeChatHistory
    ? "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, chat_history, updated_at"
    : "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, updated_at";

  try {
    let { data, error } = await supabase
      .from("student_progress")
      .select(selectCols)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error && isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase
          .from("student_progress")
          .select(selectCols)
          .eq("user_id", refreshRes.session.user.id)
          .order("updated_at", { ascending: false });
        data = retry.data;
        error = retry.error;
      } else if (refreshRes.fatalError || !refreshRes.session) {
        return { records: [], authenticated: false };
      }
    }

    if (error) {
      return {
        records: [],
        authenticated: true,
        tableMissing: isMissingTableError(error),
        error: error.message,
      };
    }

    const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
    const records: StudentProgressRecord[] = rows.map((row) => ({
      lesson_id: String(row.lesson_id),
      module_code: String(row.module_code),
      current_node_idx: Number(row.current_node_idx ?? 0),
      score: Number(row.score ?? 0),
      completed: Boolean(row.completed),
      pinned_messages: Array.isArray(row.pinned_messages)
        ? row.pinned_messages.filter((id): id is string => typeof id === "string")
        : [],
      chat_history:
        includeChatHistory && Array.isArray(row.chat_history)
          ? (row.chat_history as StudentProgressRecord["chat_history"])
          : [],
      updated_at: String(row.updated_at ?? new Date().toISOString()),
    }));

    return { records, authenticated: true };
  } catch (err) {
    return {
      records: [],
      authenticated: true,
      error: err instanceof Error ? err.message : "تعذر جلب التقدم من قاعدة البيانات.",
    };
  }
}

export async function fetchModuleStudentProgress(
  moduleCode: string,
  options?: { includeChatHistory?: boolean }
): Promise<{
  records: StudentProgressRecord[];
  authenticated: boolean;
}> {
  if (!supabase || !moduleCode) {
    return { records: [], authenticated: false };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { records: [], authenticated: false };
  }

  const includeChatHistory = options?.includeChatHistory !== false;
  const selectCols = includeChatHistory
    ? "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, chat_history, updated_at"
    : "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, updated_at";

  try {
    let { data, error } = await supabase
      .from("student_progress")
      .select(selectCols)
      .eq("user_id", user.id)
      .eq("module_code", moduleCode);

    if (error && isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase
          .from("student_progress")
          .select(selectCols)
          .eq("user_id", refreshRes.session.user.id)
          .eq("module_code", moduleCode);
        data = retry.data;
        error = retry.error;
      } else if (refreshRes.fatalError || !refreshRes.session) {
        return { records: [], authenticated: false };
      }
    }

    if (error) {
      return { records: [], authenticated: true };
    }

    const rows = (data ?? []) as unknown as Array<Record<string, unknown>>;
    return {
      authenticated: true,
      records: rows.map((row) => ({
        lesson_id: String(row.lesson_id),
        module_code: String(row.module_code),
        current_node_idx: Number(row.current_node_idx ?? 0),
        score: Number(row.score ?? 0),
        completed: Boolean(row.completed),
        pinned_messages: Array.isArray(row.pinned_messages)
          ? row.pinned_messages.filter((id): id is string => typeof id === "string")
          : [],
        chat_history:
          includeChatHistory && Array.isArray(row.chat_history)
            ? (row.chat_history as StudentProgressRecord["chat_history"])
            : [],
        updated_at: String(row.updated_at ?? new Date().toISOString()),
      })),
    };
  } catch {
    return { records: [], authenticated: true };
  }
}

export async function fetchLessonProgress(lessonId: string): Promise<{
  record: StudentProgressRecord | null;
  authenticated: boolean;
  tableMissing?: boolean;
}> {
  if (!supabase || !lessonId) {
    return { record: null, authenticated: false };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { record: null, authenticated: false };
  }

  try {
    let { data, error } = await supabase
      .from("student_progress")
      .select(
        "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, chat_history, updated_at"
      )
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle();

    if (error && isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase
          .from("student_progress")
          .select(
            "lesson_id, module_code, current_node_idx, score, completed, pinned_messages, chat_history, updated_at"
          )
          .eq("user_id", refreshRes.session.user.id)
          .eq("lesson_id", lessonId)
          .maybeSingle();
        data = retry.data;
        error = retry.error;
      } else if (refreshRes.fatalError || !refreshRes.session) {
        return { record: null, authenticated: false };
      }
    }

    if (error) {
      return {
        record: null,
        authenticated: true,
        tableMissing: isMissingTableError(error),
      };
    }

    if (!data) {
      return { record: null, authenticated: true };
    }

    return {
      authenticated: true,
      record: {
        lesson_id: String(data.lesson_id),
        module_code: String(data.module_code),
        current_node_idx: Number(data.current_node_idx ?? 0),
        score: Number(data.score ?? 0),
        completed: Boolean(data.completed),
        pinned_messages: Array.isArray(data.pinned_messages)
          ? data.pinned_messages.filter((id): id is string => typeof id === "string")
          : [],
        chat_history: Array.isArray(data.chat_history) ? data.chat_history : [],
        updated_at: String(data.updated_at ?? new Date().toISOString()),
      },
    };
  } catch {
    return { record: null, authenticated: true };
  }
}

export async function upsertLessonProgress(
  payload: StudentProgressPayload
): Promise<{
  ok: boolean;
  authenticated: boolean;
  tableMissing?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, authenticated: false, error: "Supabase غير مربوط بعد." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, authenticated: false };
  }

  try {
    let { error } = await supabase.from("student_progress").upsert(
      {
        user_id: user.id,
        lesson_id: payload.lesson_id,
        module_code: payload.module_code,
        current_node_idx: payload.current_node_idx,
        score: payload.score,
        completed: payload.completed,
        pinned_messages: payload.pinned_messages,
        chat_history: payload.chat_history,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" }
    );

    if (error && isJwtAuthError(error)) {
      const refreshRes = await refreshSessionSafely();
      if (refreshRes.refreshed && refreshRes.session) {
        const retry = await supabase.from("student_progress").upsert(
          {
            user_id: refreshRes.session.user.id,
            lesson_id: payload.lesson_id,
            module_code: payload.module_code,
            current_node_idx: payload.current_node_idx,
            score: payload.score,
            completed: payload.completed,
            pinned_messages: payload.pinned_messages,
            chat_history: payload.chat_history,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,lesson_id" }
        );
        error = retry.error;
      } else if (refreshRes.fatalError || !refreshRes.session) {
        return { ok: false, authenticated: false };
      }
    }

    if (error) {
      return {
        ok: false,
        authenticated: true,
        tableMissing: isMissingTableError(error),
        error: error.message,
      };
    }

    return { ok: true, authenticated: true };
  } catch (err) {
    return {
      ok: false,
      authenticated: true,
      error: err instanceof Error ? err.message : "تعذر حفظ التقدم.",
    };
  }
}

export async function deleteLessonProgress(lessonId: string): Promise<{ error?: string }> {
  if (!supabase || !lessonId) return {};
  const user = await getAuthenticatedUser();
  if (!user) return {};

  const { error } = await supabase
    .from("student_progress")
    .delete()
    .eq("user_id", user.id)
    .eq("lesson_id", lessonId);

  return error ? { error: error.message } : {};
}

export async function resetAllStudentProgress(): Promise<{ error?: string }> {
  if (!supabase) return { error: "Supabase غير مربوط بعد." };
  const user = await getAuthenticatedUser();
  if (!user) return { error: "يجب تسجيل الدخول أولاً." };

  const { error } = await supabase
    .from("student_progress")
    .delete()
    .eq("user_id", user.id);

  return error ? { error: error.message } : {};
}

function mapStudentProfile(row: Record<string, unknown>): StudentProfileRecord {
  const role: UserRole = row.role === "admin" ? "admin" : "student";
  const tier: SubscriptionTier = row.subscription_tier === "paid" ? "paid" : "free";
  const status: SubscriptionStatus =
    row.subscription_status === "suspended"
      ? "suspended"
      : row.subscription_status === "expired"
      ? "expired"
      : "active";

  return {
    id: String(row.id),
    email: String(row.email ?? ""),
    full_name: String(row.full_name ?? ""),
    phone: String(row.phone ?? ""),
    role,
    subscription_tier: tier,
    subscription_status: status,
    is_active: row.is_active === false ? false : true,
    unlocked_modules: normalizeModuleCodeList(row.unlocked_modules),
    paid_until: row.paid_until ? String(row.paid_until) : null,
    admin_notes: String(row.admin_notes ?? ""),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function ensureStudentProfile(
  user: User,
  extra?: { full_name?: string; phone?: string }
): Promise<void> {
  if (!supabase || !user?.id) return;

  try {
    const { data: existing, error: readErr } = await supabase
      .from("student_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (readErr || existing) return;

    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const fullName =
      extra?.full_name?.trim() ||
      (typeof meta.full_name === "string" ? meta.full_name.trim() : "");
    const phone =
      extra?.phone?.trim() ||
      (typeof meta.phone === "string" ? meta.phone.trim() : "");

    await supabase.from("student_profiles").insert({
      id: user.id,
      email: user.email ?? "",
      full_name: fullName,
      phone,
    });
  } catch {
    // Ignore when student_profiles table is not yet created
  }
}

function isPermissionDeniedError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toUpperCase();
  const msg = (error.message ?? "").toLowerCase();
  return code === "42501" || msg.includes("permission denied");
}

export async function fetchCurrentUserProfile(): Promise<{
  profile: StudentProfileRecord | null;
  tableMissing: boolean;
  permissionDenied?: boolean;
}> {
  if (!supabase) return { profile: null, tableMissing: false };

  if (cachedProfileEntry && cachedProfileEntry.expiresAt > Date.now()) {
    return cachedProfileEntry.value;
  }
  if (inflightProfilePromise) {
    return inflightProfilePromise;
  }

  inflightProfilePromise = (async () => {
    const user = await getAuthenticatedUser();
    if (!user) {
      const empty = { profile: null, tableMissing: false };
      cachedProfileEntry = { value: empty, expiresAt: Date.now() + CACHE_TTL_AUTH_MS };
      return empty;
    }

    try {
      let { data, error } = await supabase
        .from("student_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error && isJwtAuthError(error)) {
        const refreshRes = await refreshSessionSafely();
        if (refreshRes.refreshed && refreshRes.session) {
          const retry = await supabase
            .from("student_profiles")
            .select("*")
            .eq("id", refreshRes.session.user.id)
            .maybeSingle();
          data = retry.data;
          error = retry.error;
        }
      }

      if (error) {
        if (isMissingTableError(error)) {
          return { profile: null, tableMissing: true };
        }
        if (isPermissionDeniedError(error)) {
          return { profile: null, tableMissing: false, permissionDenied: true };
        }
        return { profile: null, tableMissing: false };
      }

      if (!data) {
        await ensureStudentProfile(user);
        const retry = await supabase
          .from("student_profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (retry.data) {
          const result = { profile: mapStudentProfile(retry.data), tableMissing: false };
          cachedProfileEntry = { value: result, expiresAt: Date.now() + CACHE_TTL_AUTH_MS };
          return result;
        }
        return { profile: null, tableMissing: false };
      }

      const result = { profile: mapStudentProfile(data), tableMissing: false };
      cachedProfileEntry = { value: result, expiresAt: Date.now() + CACHE_TTL_AUTH_MS };
      return result;
    } catch {
      return { profile: null, tableMissing: false };
    } finally {
      inflightProfilePromise = null;
    }
  })();

  return inflightProfilePromise;
}

export async function fetchPlatformAccessSettings(): Promise<{
  settings: PlatformAccessSettings;
  tableMissing: boolean;
  modulePricesColumnMissing?: boolean;
}> {
  if (!supabase) {
    return { settings: DEFAULT_PLATFORM_SETTINGS, tableMissing: false };
  }

  if (cachedSettingsEntry && cachedSettingsEntry.expiresAt > Date.now()) {
    return cachedSettingsEntry.value;
  }
  if (inflightSettingsPromise) {
    return inflightSettingsPromise;
  }

  inflightSettingsPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("*")
        .eq("id", "global")
        .maybeSingle();

      if (error) {
        return {
          settings: DEFAULT_PLATFORM_SETTINGS,
          tableMissing: isMissingTableError(error),
        };
      }

      if (!data) {
        const res = { settings: DEFAULT_PLATFORM_SETTINGS, tableMissing: false };
        cachedSettingsEntry = { value: res, expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS };
        return res;
      }

      const hasModulePricesCol = Object.prototype.hasOwnProperty.call(data, "module_prices");

      const res = {
        tableMissing: false,
        modulePricesColumnMissing: !hasModulePricesCol,
        settings: {
          paid_mode_enabled:
            typeof data.paid_mode_enabled === "boolean"
              ? data.paid_mode_enabled
              : DEFAULT_PLATFORM_SETTINGS.paid_mode_enabled,
          free_lessons_require_login:
            typeof data.free_lessons_require_login === "boolean"
              ? data.free_lessons_require_login
              : DEFAULT_PLATFORM_SETTINGS.free_lessons_require_login,
          whatsapp_number:
            typeof data.whatsapp_number === "string" && data.whatsapp_number.trim()
              ? data.whatsapp_number.trim()
              : DEFAULT_PLATFORM_SETTINGS.whatsapp_number,
          whatsapp_display:
            typeof data.whatsapp_display === "string" && data.whatsapp_display.trim()
              ? data.whatsapp_display.trim()
              : DEFAULT_PLATFORM_SETTINGS.whatsapp_display,
          subscription_price_label:
            typeof data.subscription_price_label === "string" &&
            data.subscription_price_label.trim()
              ? data.subscription_price_label.trim()
              : DEFAULT_PLATFORM_SETTINGS.subscription_price_label,
          module_prices: normalizeModulePricesMap(data.module_prices),
          invite_headline:
            typeof data.invite_headline === "string" && data.invite_headline.trim()
              ? data.invite_headline.trim()
              : DEFAULT_PLATFORM_SETTINGS.invite_headline,
          invite_description:
            typeof data.invite_description === "string" && data.invite_description.trim()
              ? data.invite_description.trim()
              : DEFAULT_PLATFORM_SETTINGS.invite_description,
        },
      };
      cachedSettingsEntry = { value: res, expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS };
      return res;
    } catch {
      return { settings: DEFAULT_PLATFORM_SETTINGS, tableMissing: false };
    } finally {
      inflightSettingsPromise = null;
    }
  })();

  return inflightSettingsPromise;
}

export async function updatePlatformAccessSettings(
  settings: PlatformAccessSettings
): Promise<{ error?: string; modulePricesColumnMissing?: boolean }> {
  if (!supabase) return { error: "Supabase غير مربوط بعد." };

  const normalizedPrices = normalizeModulePricesMap(settings.module_prices);
  const cleanSettings: PlatformAccessSettings = {
    ...settings,
    module_prices: normalizedPrices,
  };

  const basePayload = {
    id: "global",
    paid_mode_enabled: cleanSettings.paid_mode_enabled,
    free_lessons_require_login: cleanSettings.free_lessons_require_login,
    whatsapp_number: cleanSettings.whatsapp_number,
    whatsapp_display: cleanSettings.whatsapp_display,
    subscription_price_label: cleanSettings.subscription_price_label,
    invite_headline: cleanSettings.invite_headline,
    invite_description: cleanSettings.invite_description,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("platform_settings").upsert(
    {
      ...basePayload,
      module_prices: normalizedPrices,
    },
    { onConflict: "id" }
  );

  if (error && isMissingColumnError(error)) {
    const fallbackRes = await supabase
      .from("platform_settings")
      .upsert(basePayload, { onConflict: "id" });

    if (!fallbackRes.error) {
      cachedSettingsEntry = {
        value: {
          settings: cleanSettings,
          tableMissing: false,
          modulePricesColumnMissing: true,
        },
        expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
      };
      return { modulePricesColumnMissing: true };
    }
    return { error: fallbackRes.error.message, modulePricesColumnMissing: true };
  }

  if (!error) {
    cachedSettingsEntry = {
      value: {
        settings: cleanSettings,
        tableMissing: false,
        modulePricesColumnMissing: false,
      },
      expiresAt: Date.now() + CACHE_TTL_PUBLIC_MS,
    };
  }

  return error ? { error: error.message } : {};
}

export async function fetchAllStudentProfiles(): Promise<{
  profiles: StudentProfileRecord[];
  tableMissing: boolean;
  permissionDenied?: boolean;
  error?: string;
}> {
  if (!supabase) {
    return { profiles: [], tableMissing: false, error: "Supabase غير مربوط بعد." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { profiles: [], tableMissing: false };
  }

  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      const missing = isMissingTableError(error);
      const denied = isPermissionDeniedError(error);
      return {
        profiles: [],
        tableMissing: missing,
        permissionDenied: denied,
        error: error.message,
      };
    }

    return {
      profiles: (data ?? []).map((row) => mapStudentProfile(row)),
      tableMissing: false,
    };
  } catch (err) {
    return {
      profiles: [],
      tableMissing: false,
      error: err instanceof Error ? err.message : "تعذر جلب لائحة المستخدمين.",
    };
  }
}

export async function updateStudentProfileAdmin(
  id: string,
  patch: Partial<
    Pick<
      StudentProfileRecord,
      | "full_name"
      | "phone"
      | "role"
      | "subscription_tier"
      | "subscription_status"
      | "is_active"
      | "unlocked_modules"
      | "paid_until"
      | "admin_notes"
    >
  >
): Promise<{ profile?: StudentProfileRecord; error?: string }> {
  if (!supabase) return { error: "Supabase غير مربوط بعد." };

  const normalizedPatch = {
    ...patch,
    ...(patch.unlocked_modules !== undefined
      ? { unlocked_modules: normalizeModuleCodeList(patch.unlocked_modules) }
      : {}),
  };

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("student_profiles")
    .update({
      ...normalizedPatch,
      updated_at: nowIso,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    const msgLower = error.message.toLowerCase();
    const isMissingColumn =
      error.code === "42703" ||
      msgLower.includes("is_active") ||
      msgLower.includes("unlocked_modules");

    if (isMissingColumn) {
      const {
        is_active: _omitActive,
        unlocked_modules: _omitModules,
        ...fallbackPatch
      } = normalizedPatch;
      const retry = await supabase
        .from("student_profiles")
        .update({
          ...fallbackPatch,
          updated_at: nowIso,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (!retry.error && retry.data) {
        invalidateUserCaches();
        return { profile: mapStudentProfile(retry.data) };
      }
      return { error: retry.error?.message ?? "تعذر تحديث بيانات المشترك." };
    }

    return { error: error.message ?? "تعذر تحديث بيانات المشترك." };
  }

  if (!data) {
    return { error: "تعذر تحديث بيانات المشترك." };
  }

  invalidateUserCaches();
  return { profile: mapStudentProfile(data) };
}


