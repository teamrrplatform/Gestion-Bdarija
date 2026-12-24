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

function toSafeText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    const body =
      typeof obj.text === "string"
        ? obj.text.trim()
        : typeof obj.message === "string"
        ? obj.message.trim()
        : typeof obj.content === "string"
        ? obj.content.trim()
        : typeof obj.description === "string"
        ? obj.description.trim()
        : "";
    if (title && body) return `${title}: ${body}`;
    if (body) return body;
    if (title) return title;
  }
  return "";
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(toSafeText).map((s) => s.trim()).filter(Boolean);
  }
  const single = toSafeText(value).trim();
  return single ? [single] : [];
}

function extractComparisonSide(
  sideObj: unknown,
  fallbackTitle: string
): { title: string; items: string[] } | null {
  if (!sideObj || typeof sideObj !== "object" || Array.isArray(sideObj)) return null;
  const o = sideObj as Record<string, unknown>;
  const title = toSafeText(o.title || o.label || o.heading).trim() || fallbackTitle;
  const items: string[] = [];
  if (Array.isArray(o.items)) {
    items.push(...toStringArray(o.items));
  } else {
    const example = toSafeText(o.example).trim();
    const desc = toSafeText(o.description || o.text || o.desc).trim();
    if (example) items.push(example);
    if (desc) items.push(desc);
  }
  return items.length > 0 || title ? { title, items } : null;
}

export function normalizeChatContent(raw: unknown): ChatContent {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const src = raw as Record<string, unknown>;
  const content: ChatContent = {};

  const fr = toSafeText(src.fr).trim();
  if (fr) content.fr = fr;

  const darija = toSafeText(src.darija).trim();
  if (darija) content.darija = darija;

  const important = toSafeText(src.important).trim();
  if (important) content.important = important;

  const trap = toSafeText(src.trap).trim();
  if (trap) content.trap = trap;

  if (src.imageUrl !== undefined && src.imageUrl !== null) {
    content.imageUrl = isSafeImageUrl(src.imageUrl) ? src.imageUrl.trim() : null;
  }
  if (typeof src.imageCaption === "string" && src.imageCaption.trim()) {
    content.imageCaption = src.imageCaption.trim();
  }
  if (
    src.imageAspect !== undefined &&
    VALID_IMAGE_ASPECTS.has(String(src.imageAspect))
  ) {
    content.imageAspect = src.imageAspect as ChatContent["imageAspect"];
  }

  if (src.formula && typeof src.formula === "object" && !Array.isArray(src.formula)) {
    const f = src.formula as Record<string, unknown>;
    const equation = toSafeText(f.equation).trim();
    if (equation) {
      const note = toSafeText(f.note_darija || f.note).trim();
      content.formula = {
        title: toSafeText(f.title).trim() || "قاعدة أساسية",
        equation,
        ...(note ? { note_darija: note } : {}),
      };
    }
  }

  if (src.vocab) {
    const rawItems = Array.isArray(src.vocab)
      ? src.vocab
      : typeof src.vocab === "object" &&
        Array.isArray((src.vocab as Record<string, unknown>).items)
      ? ((src.vocab as Record<string, unknown>).items as unknown[])
      : [];
    const vocab = rawItems
      .filter((it) => it && typeof it === "object")
      .map((it) => {
        const o = it as Record<string, unknown>;
        const frVal = toSafeText(o.fr || o.term || o.word).trim();
        const arVal = toSafeText(o.ar || o.darija || o.meaning || o.translation).trim();
        const hintVal = toSafeText(o.hint || o.note || o.example).trim();
        return {
          fr: frVal,
          ar: arVal,
          ...(hintVal ? { hint: hintVal } : {}),
        };
      })
      .filter((it) => it.fr || it.ar);
    if (vocab.length > 0) {
      content.vocab = vocab;
    }
  }

  if (src.comparison && typeof src.comparison === "object" && !Array.isArray(src.comparison)) {
    const c = src.comparison as Record<string, unknown>;
    if (Array.isArray(c.leftItems) || Array.isArray(c.rightItems)) {
      const leftItems = toStringArray(c.leftItems);
      const rightItems = toStringArray(c.rightItems);
      if (leftItems.length > 0 || rightItems.length > 0) {
        content.comparison = {
          leftTitle: toSafeText(c.leftTitle).trim() || "المجموعة الأولى",
          leftItems,
          rightTitle: toSafeText(c.rightTitle).trim() || "المجموعة الثانية",
          rightItems,
        };
      }
    } else if (c.left || c.right) {
      const left = extractComparisonSide(c.left, "المجموعة الأولى");
      const right = extractComparisonSide(c.right, "المجموعة الثانية");
      if (left && right) {
        content.comparison = {
          leftTitle: left.title,
          leftItems: left.items,
          rightTitle: right.title,
          rightItems: right.items,
        };
      }
    }
  }

  if (src.table && typeof src.table === "object" && !Array.isArray(src.table)) {
    const t = src.table as Record<string, unknown>;
    if (Array.isArray(t.headers) && Array.isArray(t.rows)) {
      const headers = t.headers.map(toSafeText);
      const rows = t.rows
        .filter((row): row is unknown[] => Array.isArray(row))
        .map((row) => row.map(toSafeText));
      if (headers.length > 0 && rows.length > 0) {
        const title = toSafeText(t.title).trim();
        content.table = {
          ...(title ? { title } : {}),
          headers,
          rows,
        };
      }
    }
  }

  if (src.steps) {
    if (Array.isArray(src.steps)) {
      const items = toStringArray(src.steps);
      if (items.length > 0) {
        content.steps = { title: "الخطوات الأساسية", items };
      }
    } else if (typeof src.steps === "object") {
      const s = src.steps as Record<string, unknown>;
      const items = toStringArray(s.items);
      if (items.length > 0) {
        content.steps = {
          title: toSafeText(s.title).trim() || "الخطوات الأساسية",
          items,
        };
      }
    }
  }

  if (src.example && typeof src.example === "object" && !Array.isArray(src.example)) {
    const e = src.example as Record<string, unknown>;
    const scenario = toSafeText(e.scenario || e.text || e.description).trim();
    const solution = toSafeText(e.solution || e.answer).trim();
    const solutionLabel = toSafeText(e.solutionLabel || e.label).trim();
    if (scenario) {
      content.example = {
        title: toSafeText(e.title).trim() || "مثال تطبيقي",
        scenario,
        ...(solution ? { solution } : {}),
        ...(solutionLabel ? { solutionLabel } : {}),
      };
    }
  }

  if (
    src.exerciseCard &&
    typeof src.exerciseCard === "object" &&
    !Array.isArray(src.exerciseCard)
  ) {
    const ec = src.exerciseCard as Record<string, unknown>;
    const toLineArray = (val: unknown): string[] => {
      if (Array.isArray(val)) {
        return val
          .map(toSafeText)
          .flatMap((line) => line.split(/\r?\n+/))
          .map((s) => s.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean);
      }
      const single = toSafeText(val).trim();
      if (!single) return [];
      return single
        .split(/\r?\n+/)
        .map((s) => s.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean);
    };

    const context = toSafeText(ec.context || ec.scenario || ec.statement).trim();
    const givens = toLineArray(ec.givens ?? ec.data ?? ec.données ?? ec.donnees);
    const tasks = toLineArray(ec.tasks ?? ec.questions ?? ec.required ?? ec.demande);
    const hint = toSafeText(ec.hint || ec.note).trim();

    let table: { title?: string; headers: string[]; rows: string[][] } | undefined;
    if (ec.table && typeof ec.table === "object" && !Array.isArray(ec.table)) {
      const t = ec.table as Record<string, unknown>;
      if (Array.isArray(t.headers) && Array.isArray(t.rows)) {
        const headers = t.headers.map(toSafeText);
        const rows = t.rows
          .filter((row): row is unknown[] => Array.isArray(row))
          .map((row) => row.map(toSafeText));
        if (headers.length > 0 && rows.length > 0) {
          const tableTitle = toSafeText(t.title).trim();
          table = {
            ...(tableTitle ? { title: tableTitle } : {}),
            headers,
            rows,
          };
        }
      }
    }

    if (context || givens.length > 0 || tasks.length > 0 || table) {
      content.exerciseCard = {
        title: toSafeText(ec.title).trim() || "معطيات التمرين",
        ...(context ? { context } : {}),
        ...(givens.length > 0 ? { givens } : {}),
        ...(table ? { table } : {}),
        ...(tasks.length > 0 ? { tasks } : {}),
        ...(hint ? { hint } : {}),
      };
    }
  }

  if (
    src.calculationMatrix &&
    typeof src.calculationMatrix === "object" &&
    !Array.isArray(src.calculationMatrix)
  ) {
    const cm = src.calculationMatrix as Record<string, unknown>;
    const steps = Array.isArray(cm.steps)
      ? cm.steps
          .filter((s) => s && typeof s === "object")
          .map((s) => ({
            label: toSafeText((s as Record<string, unknown>).label).trim(),
            value: toSafeText((s as Record<string, unknown>).value).trim(),
          }))
          .filter((s) => s.label || s.value)
      : [];
    const finalResult = toSafeText(cm.finalResult).trim();
    if (steps.length > 0 && finalResult) {
      content.calculationMatrix = {
        title: toSafeText(cm.title).trim() || "الحساب خطوة بخطوة",
        steps,
        finalResult,
      };
    }
  }

  if (src.matching && typeof src.matching === "object" && !Array.isArray(src.matching)) {
    const m = src.matching as Record<string, unknown>;
    const rawPairs = Array.isArray(m.pairs) ? m.pairs : [];
    const pairs = rawPairs
      .filter((p) => p && typeof p === "object")
      .map((p) => {
        const o = p as Record<string, unknown>;
        return {
          left: toSafeText(o.left || o.term || o.key).trim(),
          right: toSafeText(o.right || o.meaning || o.value).trim(),
        };
      })
      .filter((p) => p.left && p.right);
    if (pairs.length >= 2) {
      content.matching = {
        title: toSafeText(m.title).trim() || "ربط كل عنصر بالمعنى ديالو",
        pairs,
      };
    }
  }

  if (src.roleplay && typeof src.roleplay === "object" && !Array.isArray(src.roleplay)) {
    const r = src.roleplay as Record<string, unknown>;
    const scenario = toSafeText(r.scenario).trim();
    const task = toSafeText(r.task).trim();
    if (scenario || task) {
      content.roleplay = { scenario, task };
    }
  }

  if (src.analogy && typeof src.analogy === "object" && !Array.isArray(src.analogy)) {
    const a = src.analogy as Record<string, unknown>;
    const realWorld = toSafeText(a.realWorld).trim();
    const connection = toSafeText(a.connection).trim();
    if (realWorld || connection) {
      content.analogy = { realWorld, connection };
    }
  }

  if (src.fillBlanks && typeof src.fillBlanks === "object" && !Array.isArray(src.fillBlanks)) {
    const fb = src.fillBlanks as Record<string, unknown>;
    const sentenceParts = Array.isArray(fb.sentenceParts)
      ? fb.sentenceParts.map(toSafeText)
      : [];
    const options = toStringArray(fb.options);
    const correctAnswer = toSafeText(fb.correctAnswer).trim();
    const successMsg = toSafeText(fb.successMsg).trim();
    if (sentenceParts.length > 0 && options.length > 0 && correctAnswer) {
      content.fillBlanks = {
        sentenceParts,
        options,
        correctAnswer,
        ...(successMsg ? { successMsg } : {}),
      };
    }
  }

  if (src.revealCard && typeof src.revealCard === "object" && !Array.isArray(src.revealCard)) {
    const rc = src.revealCard as Record<string, unknown>;
    const question = toSafeText(rc.question).trim();
    const hiddenAnswer = toSafeText(rc.hiddenAnswer || rc.answer).trim();
    const hintMsg = toSafeText(rc.hintMsg || rc.hint).trim();
    if (question && hiddenAnswer) {
      content.revealCard = {
        question,
        hiddenAnswer,
        ...(hintMsg ? { hintMsg } : {}),
      };
    }
  }

  if (src.chatMockup && typeof src.chatMockup === "object" && !Array.isArray(src.chatMockup)) {
    const cm = src.chatMockup as Record<string, unknown>;
    const messages = Array.isArray(cm.messages)
      ? cm.messages
          .filter((msg) => msg && typeof msg === "object")
          .map((msg) => {
            const o = msg as Record<string, unknown>;
            const sender = o.sender === "owner" ? "owner" : "client";
            const text = toSafeText(o.text).trim();
            const time = toSafeText(o.time).trim();
            return {
              sender: sender as "client" | "owner",
              text,
              ...(time ? { time } : {}),
            };
          })
          .filter((msg) => msg.text)
      : [];
    if (messages.length > 0) {
      content.chatMockup = {
        title: toSafeText(cm.title).trim() || "حوار تطبيقي",
        messages,
      };
    }
  }

  if (
    src.confidenceCheck &&
    typeof src.confidenceCheck === "object" &&
    !Array.isArray(src.confidenceCheck)
  ) {
    const cc = src.confidenceCheck as Record<string, unknown>;
    const question = toSafeText(cc.question).trim();
    if (question) {
      content.confidenceCheck = { question };
    }
  }

  if (
    src.classification &&
    typeof src.classification === "object" &&
    !Array.isArray(src.classification)
  ) {
    const cl = src.classification as Record<string, unknown>;
    const cats = Array.isArray(cl.categories)
      ? cl.categories
          .filter((c) => c && typeof c === "object")
          .map((c, idx) => ({
            id: toSafeText((c as { id?: unknown }).id).trim() || `cat-${idx + 1}`,
            label: toSafeText((c as { label?: unknown }).label).trim() || `فئة ${idx + 1}`,
          }))
      : [];
    const items = Array.isArray(cl.items)
      ? cl.items
          .filter((it) => it && typeof it === "object")
          .map((it) => {
            const o = it as Record<string, unknown>;
            const hint = toSafeText(o.hint).trim();
            return {
              label: toSafeText(o.label).trim(),
              categoryId: toSafeText(o.categoryId).trim() || cats[0]?.id || "",
              ...(hint ? { hint } : {}),
            };
          })
          .filter((it) => it.label.length > 0)
      : [];
    if (cats.length >= 2 && items.length > 0) {
      content.classification = {
        title: toSafeText(cl.title).trim() || "صنّف كل عنصر",
        categories: cats,
        items,
      };
    }
  }

  if (src.trueFalse && typeof src.trueFalse === "object" && !Array.isArray(src.trueFalse)) {
    const tf = src.trueFalse as Record<string, unknown>;
    const items = Array.isArray(tf.items)
      ? tf.items
          .filter((it) => it && typeof it === "object")
          .map((it) => {
            const o = it as Record<string, unknown>;
            return {
              statement: toSafeText(o.statement).trim(),
              isTrue: Boolean(o.isTrue),
              explanation: toSafeText(o.explanation).trim(),
            };
          })
          .filter((it) => it.statement.length > 0)
      : [];
    if (items.length > 0) {
      const title = toSafeText(tf.title).trim();
      content.trueFalse = {
        ...(title ? { title } : {}),
        items,
      };
    }
  }

  if (src.ordering && typeof src.ordering === "object" && !Array.isArray(src.ordering)) {
    const ord = src.ordering as Record<string, unknown>;
    const items = toStringArray(ord.items);
    if (items.length >= 2) {
      const successMsg = toSafeText(ord.successMsg).trim();
      content.ordering = {
        title: toSafeText(ord.title).trim() || "رتّب الخطوات بالترتيب الصحيح",
        items,
        ...(successMsg ? { successMsg } : {}),
      };
    }
  }

  if (src.calculator && typeof src.calculator === "object" && !Array.isArray(src.calculator)) {
    const calc = src.calculator as Record<string, unknown>;
    const inputs = Array.isArray(calc.inputs)
      ? calc.inputs
          .filter((inp) => inp && typeof inp === "object")
          .map((inp, idx) => {
            const o = inp as Record<string, unknown>;
            const min = Number.isFinite(Number(o.min)) ? Number(o.min) : 0;
            const maxRaw = Number.isFinite(Number(o.max)) ? Number(o.max) : 10000;
            const max = maxRaw > min ? maxRaw : min + 100;
            const def = Number.isFinite(Number(o.defaultValue)) ? Number(o.defaultValue) : min;
            const step =
              Number.isFinite(Number(o.step)) && Number(o.step) > 0 ? Number(o.step) : 1;
            const unit = toSafeText(o.unit).trim();
            return {
              id:
                toSafeText(o.id).replace(/[^A-Za-z0-9_]/g, "") || `x${idx + 1}`,
              label: toSafeText(o.label).trim() || `معطى ${idx + 1}`,
              defaultValue: Math.min(max, Math.max(min, def)),
              min,
              max,
              step,
              ...(unit ? { unit } : {}),
            };
          })
      : [];
    const outputs = Array.isArray(calc.outputs)
      ? calc.outputs
          .filter((out) => out && typeof out === "object")
          .map((out) => {
            const o = out as Record<string, unknown>;
            const unit = toSafeText(o.unit).trim();
            return {
              label: toSafeText(o.label).trim() || "النتيجة",
              formula: toSafeText(o.formula).trim() || "0",
              ...(unit ? { unit } : {}),
              ...(typeof o.highlight === "boolean" ? { highlight: o.highlight } : {}),
            };
          })
      : [];
    if (inputs.length > 0 && outputs.length > 0) {
      const description = toSafeText(calc.description).trim();
      content.calculator = {
        title: toSafeText(calc.title).trim() || "محاكي حسابي",
        ...(description ? { description } : {}),
        inputs,
        outputs,
      };
    }
  }

  if (
    src.journalEntry &&
    typeof src.journalEntry === "object" &&
    !Array.isArray(src.journalEntry)
  ) {
    const je = src.journalEntry as Record<string, unknown>;
    const availableAccounts = Array.isArray(je.availableAccounts)
      ? je.availableAccounts
          .filter((a) => a && typeof a === "object")
          .map((a) => ({
            code: toSafeText((a as { code?: unknown }).code).trim(),
            name: toSafeText((a as { name?: unknown }).name).trim(),
          }))
          .filter((a) => a.code.length > 0 || a.name.length > 0)
      : [];
    const expectedLines = Array.isArray(je.expectedLines)
      ? je.expectedLines
          .filter((l) => l && typeof l === "object")
          .map((l) => {
            const o = l as Record<string, unknown>;
            return {
              side: (o.side === "credit" ? "credit" : "debit") as "debit" | "credit",
              accountCode: toSafeText(o.accountCode).trim(),
              amount: Number.isFinite(Number(o.amount)) ? Number(o.amount) : 0,
            };
          })
      : [];
    if (availableAccounts.length >= 2 && expectedLines.length >= 2) {
      const date = toSafeText(je.date).trim();
      const hint = toSafeText(je.hint).trim();
      content.journalEntry = {
        title: toSafeText(je.title).trim() || "سجّل العملية فاليومية (Journal)",
        operation: toSafeText(je.operation).trim(),
        ...(date ? { date } : {}),
        availableAccounts,
        expectedLines,
        ...(hint ? { hint } : {}),
      };
    }
  }

  if (src.findError && typeof src.findError === "object" && !Array.isArray(src.findError)) {
    const fe = src.findError as Record<string, unknown>;
    const lines = Array.isArray(fe.lines)
      ? fe.lines
          .filter((l) => l && typeof l === "object")
          .map((l) => {
            const o = l as Record<string, unknown>;
            const correction = toSafeText(o.correction).trim();
            const explanation = toSafeText(o.explanation).trim();
            return {
              text: toSafeText(o.text).trim(),
              ...(typeof o.isError === "boolean" ? { isError: o.isError } : {}),
              ...(correction ? { correction } : {}),
              ...(explanation ? { explanation } : {}),
            };
          })
          .filter((l) => l.text.length > 0)
      : [];
    if (lines.length >= 2) {
      const statement = toSafeText(fe.statement).trim();
      content.findError = {
        title: toSafeText(fe.title).trim() || "اكتشف الخطأ",
        ...(statement ? { statement } : {}),
        lines,
      };
    }
  }

  return content;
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
      .map((message) => normalizeChatContent(message));

    const rawChoices = Array.isArray(node.choices) ? node.choices : [];
    const choices: ChatChoice[] = rawChoices
      .filter((choice) => choice && typeof choice === "object")
      .map((choice) => {
        const item = choice as Record<string, unknown>;
        return {
          text: toSafeText(item.text).trim() || "متابعة",
          ...(typeof item.isCorrect === "boolean" ? { isCorrect: item.isCorrect } : {}),
          ...(typeof item.nextNodeId === "string" ? { nextNodeId: item.nextNodeId } : {}),
        };
      });

    const declaredType = typeof node.type === "string" ? node.type : "concept";
    const type: ChatNode["type"] =
      declaredType === "quiz" || declaredType === "input_quiz" || declaredType === "end"
        ? declaredType
        : "concept";

    const wrongFeedback = toSafeText(node.wrong_feedback).trim();

    return {
      id: typeof node.id === "string" && node.id.trim() ? node.id.trim() : `node-${nodeIndex + 1}`,
      type,
      messages,
      choices,
      ...(wrongFeedback ? { wrong_feedback: wrongFeedback } : {}),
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
