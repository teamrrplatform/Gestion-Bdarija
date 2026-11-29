import type { ChatChoice, ChatContent, ChatNode, LessonData } from "../data/curriculum";

const SAFE_RASTER_DATA_IMAGE_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_IMAGE_URL_CHARS = 950_000;
const VALID_IMAGE_ASPECTS = new Set(["auto", "16:9", "4:3", "4:5", "1:1", "3:4"]);

export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  if (trimmed.startsWith("data:image/")) {
    return (
      trimmed.length <= MAX_DATA_IMAGE_URL_CHARS &&
      SAFE_RASTER_DATA_IMAGE_RE.test(trimmed)
    );
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizeLessonData(raw: unknown): LessonData {
  if (!raw || typeof raw !== "object") {
    throw new Error("ملف JSON خاص يكون عبارة عن Object.");
  }

  const source = raw as Record<string, unknown>;
  if (!Array.isArray(source.nodes) || source.nodes.length === 0) {
    throw new Error("خاص تكون مصفوفة 'nodes' موجودة وعامرة.");
  }

  const nodes: ChatNode[] = source.nodes.map((rawNode, nodeIndex) => {
    if (!rawNode || typeof rawNode !== "object") {
      throw new Error(`العنصر رقم ${nodeIndex + 1} غير صالح.`);
    }

    const node = rawNode as Record<string, unknown>;
    const rawMessages = Array.isArray(node.messages) ? node.messages : [];
    const messages: ChatContent[] = rawMessages
      .filter((message) => message && typeof message === "object")
      .map((message) => {
        const content = { ...(message as ChatContent) };
        if (Array.isArray(content.table?.headers) && Array.isArray(content.table?.rows)) {
          content.table = {
            ...content.table,
            headers: content.table.headers.map(String),
            rows: content.table.rows.map((row) => row.map(String)),
          };
        }
        if (content.imageUrl !== undefined && content.imageUrl !== null) {
          content.imageUrl = isSafeImageUrl(content.imageUrl)
            ? content.imageUrl.trim()
            : null;
        }
        if (
          content.imageAspect !== undefined &&
          !VALID_IMAGE_ASPECTS.has(String(content.imageAspect))
        ) {
          delete content.imageAspect;
        }
        return content;
      });

    const rawChoices = Array.isArray(node.choices) ? node.choices : [];
    const choices: ChatChoice[] = rawChoices
      .filter((choice) => choice && typeof choice === "object")
      .map((choice) => {
        const item = choice as Record<string, unknown>;
        return {
          text: typeof item.text === "string" ? item.text : String(item.text ?? "متابعة"),
          ...(typeof item.isCorrect === "boolean" ? { isCorrect: item.isCorrect } : {}),
          ...(typeof item.nextNodeId === "string" ? { nextNodeId: item.nextNodeId } : {}),
        };
      });

    const declaredType = typeof node.type === "string" ? node.type : "concept";
    const type: ChatNode["type"] =
      declaredType === "quiz" || declaredType === "input_quiz" || declaredType === "end"
        ? declaredType
        : "concept";

    return {
      id: typeof node.id === "string" && node.id.trim() ? node.id.trim() : `node-${nodeIndex + 1}`,
      type,
      messages,
      choices,
      ...(typeof node.wrong_feedback === "string" && node.wrong_feedback.trim()
        ? { wrong_feedback: node.wrong_feedback }
        : {}),
      ...(typeof node.expected_answer === "string" || typeof node.expected_answer === "number"
        ? { expected_answer: node.expected_answer }
        : {}),
    };
  });

  const accessLevel =
    source.access_level === "paid" || source.access_level === "free"
      ? source.access_level
      : undefined;

  return {
    module: typeof source.module === "string" && source.module.trim() ? source.module.trim() : "M104",
    title: typeof source.title === "string" && source.title.trim() ? source.title.trim() : "درس تفاعلي",
    ...(typeof source.subtitle_darija === "string" && source.subtitle_darija.trim()
      ? { subtitle_darija: source.subtitle_darija.trim() }
      : {}),
    ...(accessLevel ? { access_level: accessLevel } : {}),
    nodes,
  };
}
