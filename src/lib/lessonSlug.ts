const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidLike(value: string | undefined | null): boolean {
  if (!value) return false;
  return UUID_PATTERN.test(value.trim());
}

export function decodeLessonParam(value: string | undefined | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function slugifyLessonTitle(title: string): string {
  if (!title) return "";
  return title
    .normalize("NFD")
    // Remove Latin diacritics and Arabic tashkeel marks
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "-")
    // Keep ASCII letters/digits and Arabic letters/digits, replace everything else with '-'
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getLessonSlug(lesson: { id: string; title?: string | null }): string {
  const slug = lesson.title ? slugifyLessonTitle(lesson.title) : "";
  return slug || lesson.id;
}

export function buildLessonPath(
  moduleCode: string,
  lesson: { id: string; title?: string | null }
): string {
  const safeModule = encodeURIComponent(moduleCode);
  const safeSlug = encodeURIComponent(getLessonSlug(lesson));
  return `/module/${safeModule}/lesson/${safeSlug}`;
}
