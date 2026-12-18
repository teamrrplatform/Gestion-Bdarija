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
        if (content.classification) {
          const cats = Array.isArray(content.classification.categories)
            ? content.classification.categories
                .filter((c) => c && typeof c === "object")
                .map((c, idx) => ({
                  id: String((c as { id?: unknown }).id ?? `cat-${idx + 1}`),
                  label: String((c as { label?: unknown }).label ?? `فئة ${idx + 1}`),
                }))
            : [];
          const items = Array.isArray(content.classification.items)
            ? content.classification.items
                .filter((it) => it && typeof it === "object")
                .map((it) => ({
                  label: String((it as { label?: unknown }).label ?? ""),
                  categoryId: String((it as { categoryId?: unknown }).categoryId ?? cats[0]?.id ?? ""),
                  ...(typeof (it as { hint?: unknown }).hint === "string"
                    ? { hint: String((it as { hint?: unknown }).hint) }
                    : {}),
                }))
                .filter((it) => it.label.trim().length > 0)
            : [];
          if (cats.length >= 2 && items.length > 0) {
            content.classification = {
              title: String(content.classification.title ?? "صنّف كل عنصر"),
              categories: cats,
              items,
            };
          } else {
            delete content.classification;
          }
        }
        if (content.trueFalse) {
          const items = Array.isArray(content.trueFalse.items)
            ? content.trueFalse.items
                .filter((it) => it && typeof it === "object")
                .map((it) => ({
                  statement: String((it as { statement?: unknown }).statement ?? ""),
                  isTrue: Boolean((it as { isTrue?: unknown }).isTrue),
                  explanation: String((it as { explanation?: unknown }).explanation ?? ""),
                }))
                .filter((it) => it.statement.trim().length > 0)
            : [];
          if (items.length > 0) {
            content.trueFalse = {
              ...(typeof content.trueFalse.title === "string"
                ? { title: content.trueFalse.title }
                : {}),
              items,
            };
          } else {
            delete content.trueFalse;
          }
        }
        if (content.ordering) {
          const items = Array.isArray(content.ordering.items)
            ? content.ordering.items.map(String).filter((s) => s.trim().length > 0)
            : [];
          if (items.length >= 2) {
            content.ordering = {
              title: String(content.ordering.title ?? "رتّب الخطوات بالترتيب الصحيح"),
              items,
              ...(typeof content.ordering.successMsg === "string"
                ? { successMsg: content.ordering.successMsg }
                : {}),
            };
          } else {
            delete content.ordering;
          }
        }
        if (content.calculator) {
          const inputs = Array.isArray(content.calculator.inputs)
            ? content.calculator.inputs
                .filter((inp) => inp && typeof inp === "object")
                .map((inp, idx) => {
                  const o = inp as Record<string, unknown>;
                  const min = Number.isFinite(Number(o.min)) ? Number(o.min) : 0;
                  const maxRaw = Number.isFinite(Number(o.max)) ? Number(o.max) : 10000;
                  const max = maxRaw > min ? maxRaw : min + 100;
                  const def = Number.isFinite(Number(o.defaultValue))
                    ? Number(o.defaultValue)
                    : min;
                  const step =
                    Number.isFinite(Number(o.step)) && Number(o.step) > 0
                      ? Number(o.step)
                      : 1;
                  return {
                    id: String(o.id ?? `x${idx + 1}`).replace(/[^A-Za-z0-9_]/g, "") || `x${idx + 1}`,
                    label: String(o.label ?? `معطى ${idx + 1}`),
                    defaultValue: Math.min(max, Math.max(min, def)),
                    min,
                    max,
                    step,
                    ...(typeof o.unit === "string" ? { unit: o.unit } : {}),
                  };
                })
            : [];
          const outputs = Array.isArray(content.calculator.outputs)
            ? content.calculator.outputs
                .filter((out) => out && typeof out === "object")
                .map((out) => {
                  const o = out as Record<string, unknown>;
                  return {
                    label: String(o.label ?? "النتيجة"),
                    formula: String(o.formula ?? "0"),
                    ...(typeof o.unit === "string" ? { unit: o.unit } : {}),
                    ...(typeof o.highlight === "boolean" ? { highlight: o.highlight } : {}),
                  };
                })
            : [];
          if (inputs.length > 0 && outputs.length > 0) {
            content.calculator = {
              title: String(content.calculator.title ?? "محاكي حسابي"),
              ...(typeof content.calculator.description === "string"
                ? { description: content.calculator.description }
                : {}),
              inputs,
              outputs,
            };
          } else {
            delete content.calculator;
          }
        }
        if (content.journalEntry) {
          const availableAccounts = Array.isArray(content.journalEntry.availableAccounts)
            ? content.journalEntry.availableAccounts
                .filter((a) => a && typeof a === "object")
                .map((a) => ({
                  code: String((a as { code?: unknown }).code ?? ""),
                  name: String((a as { name?: unknown }).name ?? ""),
                }))
                .filter((a) => a.code.trim().length > 0 || a.name.trim().length > 0)
            : [];
          const expectedLines = Array.isArray(content.journalEntry.expectedLines)
            ? content.journalEntry.expectedLines
                .filter((l) => l && typeof l === "object")
                .map((l) => {
                  const o = l as Record<string, unknown>;
                  return {
                    side: (o.side === "credit" ? "credit" : "debit") as "debit" | "credit",
                    accountCode: String(o.accountCode ?? ""),
                    amount: Number.isFinite(Number(o.amount)) ? Number(o.amount) : 0,
                  };
                })
            : [];
          if (availableAccounts.length >= 2 && expectedLines.length >= 2) {
            content.journalEntry = {
              title: String(content.journalEntry.title ?? "سجّل العملية فاليومية (Journal)"),
              operation: String(content.journalEntry.operation ?? ""),
              ...(typeof content.journalEntry.date === "string"
                ? { date: content.journalEntry.date }
                : {}),
              availableAccounts,
              expectedLines,
              ...(typeof content.journalEntry.hint === "string"
                ? { hint: content.journalEntry.hint }
                : {}),
            };
          } else {
            delete content.journalEntry;
          }
        }
        if (content.findError) {
          const lines = Array.isArray(content.findError.lines)
            ? content.findError.lines
                .filter((l) => l && typeof l === "object")
                .map((l) => {
                  const o = l as Record<string, unknown>;
                  return {
                    text: String(o.text ?? ""),
                    ...(typeof o.isError === "boolean" ? { isError: o.isError } : {}),
                    ...(typeof o.correction === "string" ? { correction: o.correction } : {}),
                    ...(typeof o.explanation === "string" ? { explanation: o.explanation } : {}),
                  };
                })
                .filter((l) => l.text.trim().length > 0)
            : [];
          if (lines.length >= 2) {
            content.findError = {
              title: String(content.findError.title ?? "اكتشف الخطأ"),
              ...(typeof content.findError.statement === "string"
                ? { statement: content.findError.statement }
                : {}),
              lines,
            };
          } else {
            delete content.findError;
          }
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
