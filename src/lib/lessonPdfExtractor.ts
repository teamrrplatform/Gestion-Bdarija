import type { LessonData } from "../data/curriculum";

export interface ExtractedPdfData {
  concepts: { fr?: string; darija?: string }[];
  formulas: { title: string; equation: string; note?: string }[];
  vocabs: { fr: string; ar: string; hint?: string }[];
  comparisons: {
    leftTitle: string;
    leftItems: string[];
    rightTitle: string;
    rightItems: string[];
  }[];
  stepsList: { title: string; items: string[] }[];
  tables: { title?: string; headers: string[]; rows: string[][] }[];
  calculations: {
    title: string;
    steps: { label: string; value: string }[];
    finalResult: string;
  }[];
  examples: { title: string; scenario: string; solution?: string; solutionLabel?: string }[];
  importants: string[];
  traps: string[];
}

export function extractLessonPdfData(lesson: LessonData): ExtractedPdfData {
  const concepts: { fr?: string; darija?: string }[] = [];
  const formulas: { title: string; equation: string; note?: string }[] = [];
  const vocabs: { fr: string; ar: string; hint?: string }[] = [];
  const comparisons: ExtractedPdfData["comparisons"] = [];
  const stepsList: ExtractedPdfData["stepsList"] = [];
  const tables: ExtractedPdfData["tables"] = [];
  const calculations: ExtractedPdfData["calculations"] = [];
  const examples: ExtractedPdfData["examples"] = [];
  const importants: string[] = [];
  const traps: string[] = [];

  lesson.nodes.forEach((node) => {
    node.messages.forEach((m) => {
      // Only include concept explanations in the summary (skip unanswered quiz prompts & end message)
      if ((m.fr || m.darija) && node.type === "concept") {
        concepts.push({ fr: m.fr, darija: m.darija });
      }
      if (m.formula) {
        formulas.push({
          title: m.formula.title,
          equation: m.formula.equation,
          note: m.formula.note_darija,
        });
      }
      if (m.vocab && m.vocab.length > 0) {
        vocabs.push(...m.vocab);
      }
      if (m.comparison) {
        comparisons.push(m.comparison);
      }
      if (m.steps) {
        stepsList.push(m.steps);
      }
      if (m.table) {
        tables.push(m.table);
      }
      if (m.calculationMatrix) {
        calculations.push(m.calculationMatrix);
      }
      if (m.example) {
        examples.push(m.example);
      }
      if (m.exerciseCard) {
        if (m.exerciseCard.table) {
          tables.push(m.exerciseCard.table);
        }
        const parts: string[] = [];
        if (m.exerciseCard.context) {
          parts.push(m.exerciseCard.context);
        }
        if (m.exerciseCard.givens && m.exerciseCard.givens.length > 0) {
          parts.push(
            `المعطيات:\n${m.exerciseCard.givens.map((g) => `• ${g}`).join("\n")}`
          );
        }
        if (m.exerciseCard.tasks && m.exerciseCard.tasks.length > 0) {
          parts.push(
            `المطلوب:\n${m.exerciseCard.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n")}`
          );
        }
        if (parts.length > 0) {
          examples.push({
            title: m.exerciseCard.title,
            scenario: parts.join("\n\n"),
            ...(m.exerciseCard.hint
              ? { solution: m.exerciseCard.hint, solutionLabel: "تلميح" }
              : {}),
          });
        }
      }
      if (m.important) {
        importants.push(m.important);
      }
      if (m.trap) {
        traps.push(m.trap);
      }
    });
  });

  return {
    concepts,
    formulas,
    vocabs,
    comparisons,
    stepsList,
    tables,
    calculations,
    examples,
    importants,
    traps,
  };
}
