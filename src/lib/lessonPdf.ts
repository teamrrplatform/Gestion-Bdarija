import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { LessonData } from "../data/curriculum";
import { buildLessonPath } from "./lessonSlug";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatText(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function isLatinText(value: string): boolean {
  const arabicChars = (value.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (value.match(/[A-Za-z]/g) || []).length;
  return latinChars >= arabicChars;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function renderSectionHeader(indexNum: number, title: string, subtitle?: string): string {
  const padded = String(indexNum).padStart(2, "0");
  return `
    <table dir="rtl" style="width: 100%; border-collapse: collapse; margin-bottom: 9px; border-bottom: 2px solid #cbd5e1;">
      <tr>
        <td style="padding: 0 0 6px 0; text-align: right; vertical-align: middle;">
          <span dir="ltr" style="font-family: 'IBM Plex Mono', monospace; font-size: 12px; font-weight: 700; color: #1d4ed8; margin-left: 6px;">${padded}.</span>
          <span style="font-size: 14.5px; font-weight: 900; color: #0f172a;">${escapeHtml(
            title
          )}</span>
        </td>
        <td style="padding: 0 0 6px 0; text-align: left; vertical-align: middle; width: 150px;">
          ${
            subtitle
              ? `<span dir="ltr" style="font-size: 10.5px; font-weight: 700; color: #64748b;">${escapeHtml(
                  subtitle
                )}</span>`
              : ""
          }
        </td>
      </tr>
    </table>
  `;
}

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
  examples: { title: string; scenario: string; solution?: string }[];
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

function buildSectionBlocksHtml(
  lesson: LessonData,
  data: ExtractedPdfData,
  qrDataUrl: string,
  shareUrl: string,
  displayDomain: string
): string[] {
  const blocks: string[] = [];
  let sectionIdx = 1;

  const metaItems: string[] = [];
  if (data.concepts.length > 0) metaItems.push(`${data.concepts.length} أفكار`);
  if (data.formulas.length > 0) metaItems.push(`${data.formulas.length} قواعد`);
  if (data.vocabs.length > 0) metaItems.push(`${data.vocabs.length} مصطلحات`);
  if (data.examples.length + data.calculations.length > 0) {
    metaItems.push(`${data.examples.length + data.calculations.length} تطبيقات`);
  }
  if (data.importants.length + data.traps.length > 0) {
    metaItems.push(`${data.importants.length + data.traps.length} تنبيهات`);
  }

  const titleDir = isLatinText(lesson.title) ? "ltr" : "rtl";

  // 1. Editorial Study Sheet Masthead (table-based layout: 100% reliable in html2canvas)
  blocks.push(`
    <div class="pdf-block">
      <div style="border: 1px solid #cbd5e1; border-top: 4px solid #1e3a8a; border-radius: 6px; background-color: #ffffff; padding: 15px 18px 13px;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="width: 56px; vertical-align: top; padding-left: 12px;">
              <div style="width: 44px; height: 44px; line-height: 44px; text-align: center; border-radius: 8px; background-color: #1e3a8a; color: #ffffff; font-size: 16px; font-weight: 900;">
                GB
              </div>
            </td>
            <td style="vertical-align: top; text-align: right;">
              <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 4px;">
                <span dir="ltr" style="font-weight: 800; color: #1d4ed8;">Gestion Bdarija</span>
                <span style="margin: 0 5px; color: #94a3b8;">·</span>
                <span dir="ltr" style="font-family: 'IBM Plex Mono', monospace; font-weight: 700; color: #0f172a;">${escapeHtml(
                  lesson.module
                )}</span>
                <span style="margin: 0 5px; color: #94a3b8;">·</span>
                <span style="color: #047857; font-weight: 800;">ملخص للامتحان</span>
              </div>
              <div dir="${titleDir}" style="font-size: 19px; font-weight: 900; line-height: 1.35; color: #0f172a; text-align: right;">
                ${escapeHtml(lesson.title)}
              </div>
              ${
                lesson.subtitle_darija
                  ? `<div style="font-size: 12.5px; line-height: 1.7; color: #475569; margin-top: 4px;">${formatText(
                      lesson.subtitle_darija
                    )}</div>`
                  : ""
              }
            </td>
            <td style="width: 128px; vertical-align: top; text-align: left; border-right: 1px solid #e2e8f0; padding-right: 12px;">
              <div style="font-size: 11px; font-weight: 800; color: #1e3a8a;">Fiche de Révision</div>
              <div style="font-size: 10.5px; font-weight: 700; color: #64748b; margin-top: 3px;">دارجة + فرنسية</div>
            </td>
          </tr>
        </table>
        ${
          metaItems.length > 0
            ? `<table dir="rtl" style="width: 100%; border-collapse: collapse; margin-top: 11px; border-top: 1px solid #e2e8f0;">
                <tr>
                  <td style="padding-top: 8px; text-align: right; font-size: 11px; font-weight: 700; color: #475569;">
                    محتوى الورقة: <span style="color: #0f172a;">${metaItems.join(" &nbsp;·&nbsp; ")}</span>
                  </td>
                  <td dir="ltr" style="padding-top: 8px; text-align: left; font-size: 10.5px; font-weight: 700; color: #64748b; width: 230px;">
                    ${escapeHtml(displayDomain)}
                  </td>
                </tr>
              </table>`
            : ""
        }
      </div>
    </div>
  `);

  // 2. Key Explanations (chunked into 2 items per block for spacious crisp layout)
  if (data.concepts.length > 0) {
    const currentSection = sectionIdx++;
    const conceptChunks = chunkArray(data.concepts, 2);
    let runningConceptNum = 1;

    conceptChunks.forEach((chunk, chunkIdx) => {
      const rowsHtml = chunk
        .map((c, idxInChunk) => {
          const itemNum = runningConceptNum++;
          const isLast = idxInChunk === chunk.length - 1;
          return `
            <tr style="background-color: ${itemNum % 2 === 1 ? "#f8fafc" : "#ffffff"};">
              <td style="width: 38px; padding: 11px 10px 11px 4px; vertical-align: top; text-align: center; border-bottom: ${
                isLast ? "none" : "1px solid #e2e8f0"
              };">
                <div dir="ltr" style="width: 22px; height: 22px; line-height: 20px; text-align: center; margin: 0 auto; font-family: 'IBM Plex Mono', monospace; font-size: 11px; font-weight: 700; color: #1d4ed8; background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 5px;">
                  ${itemNum}
                </div>
              </td>
              <td style="padding: 10px 6px 10px 14px; vertical-align: top; border-bottom: ${
                isLast ? "none" : "1px solid #e2e8f0"
              };">
                ${
                  c.fr
                    ? `<div dir="ltr" style="font-size: 12px; font-weight: 700; line-height: 1.55; color: #1e3a8a; text-align: left; margin-bottom: ${
                        c.darija ? "5px" : "0"
                      };">${formatText(c.fr)}</div>`
                    : ""
                }
                ${
                  c.darija
                    ? `<div dir="rtl" style="font-size: 12.2px; line-height: 1.8; color: #1e293b; text-align: right;">${formatText(
                        c.darija
                      )}</div>`
                    : ""
                }
              </td>
            </tr>
          `;
        })
        .join("");

      blocks.push(`
        <div class="pdf-block">
          ${
            chunkIdx === 0
              ? renderSectionHeader(currentSection, "أهم أفكار الدرس بالدارجة", "Points clés")
              : ""
          }
          <table dir="rtl" style="width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; background-color: #ffffff;">
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      `);
    });
  }

  // 3. Formulas (2 per block)
  if (data.formulas.length > 0) {
    const currentSection = sectionIdx++;
    const formulaChunks = chunkArray(data.formulas, 2);

    formulaChunks.forEach((chunk, chunkIdx) => {
      const formulasHtml = chunk
        .map(
          (f, idx) => `
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; background-color: #ffffff; margin-bottom: ${
            idx === chunk.length - 1 ? "0" : "9px"
          };">
            <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <tr>
                <td style="padding: 7px 12px; text-align: right; font-size: 12px; font-weight: 800; color: #1e3a8a;">
                  ${escapeHtml(f.title)}
                </td>
                <td dir="ltr" style="padding: 7px 12px; text-align: left; width: 90px; font-family: 'IBM Plex Mono', monospace; font-size: 10px; font-weight: 700; color: #64748b;">
                  FORMULE
                </td>
              </tr>
            </table>
            <div style="padding: 10px 14px;">
              <div dir="ltr" style="font-family: 'IBM Plex Mono', monospace; font-size: 13.5px; font-weight: 700; color: #047857; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 5px; padding: 9px 12px; text-align: center; line-height: 1.5;">
                ${escapeHtml(f.equation)}
              </div>
              ${
                f.note
                  ? `<div dir="rtl" style="font-size: 11.8px; line-height: 1.75; color: #334155; margin-top: 7px; text-align: right;">${formatText(
                      f.note
                    )}</div>`
                  : ""
              }
            </div>
          </div>
        `
        )
        .join("");

      blocks.push(`
        <div class="pdf-block">
          ${
            chunkIdx === 0
              ? renderSectionHeader(currentSection, "القواعد والمعادلات الأساسية", "Formules")
              : ""
          }
          ${formulasHtml}
        </div>
      `);
    });
  }

  // 4. Vocabulary Glossary (2-column compact bilingual grid, chunked by 6 terms)
  if (data.vocabs.length > 0) {
    const currentSection = sectionIdx++;
    const vocabChunks = chunkArray(data.vocabs, 6);

    vocabChunks.forEach((chunk, chunkIdx) => {
      const pairs = chunkArray(chunk, 2);
      const rowsHtml = pairs
        .map((pair, pIdx) => {
          const isLastRow = pIdx === pairs.length - 1;
          const renderCell = (
            v: { fr: string; ar: string; hint?: string } | undefined,
            isFirstCol: boolean
          ) => {
            const borderStyle = `border-bottom: ${
              isLastRow ? "none" : "1px solid #e2e8f0"
            }; ${isFirstCol ? "border-left: 1px solid #e2e8f0;" : ""}`;
            if (!v) {
              return `<td style="width: 50%; padding: 9px 12px; ${borderStyle}"></td>`;
            }
            return `
              <td style="width: 50%; padding: 9px 12px; vertical-align: top; ${borderStyle}">
                <div dir="ltr" style="font-size: 11.8px; font-weight: 800; color: #1e3a8a; text-align: left; line-height: 1.45;">
                  ${escapeHtml(v.fr)}
                </div>
                <div dir="rtl" style="font-size: 11.8px; font-weight: 700; color: #065f46; margin-top: 3px; text-align: right; line-height: 1.6;">
                  ${escapeHtml(v.ar)}
                </div>
                ${
                  v.hint
                    ? `<div dir="rtl" style="font-size: 10.5px; color: #64748b; margin-top: 3px; line-height: 1.55; text-align: right;">${formatText(
                        v.hint
                      )}</div>`
                    : ""
                }
              </td>
            `;
          };
          return `
            <tr style="background-color: ${pIdx % 2 === 0 ? "#ffffff" : "#f8fafc"};">
              ${renderCell(pair[0], true)}
              ${renderCell(pair[1], false)}
            </tr>
          `;
        })
        .join("");

      blocks.push(`
        <div class="pdf-block">
          ${
            chunkIdx === 0
              ? renderSectionHeader(currentSection, "قاموس المصطلحات المهمة", "Lexique FR / AR")
              : ""
          }
          <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed; border: 1px solid #cbd5e1; background-color: #ffffff;">
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      `);
    });
  }

  // 5. Comparisons (each as its own block)
  if (data.comparisons.length > 0) {
    const currentSection = sectionIdx++;
    data.comparisons.forEach((comp, idx) => {
      blocks.push(`
        <div class="pdf-block">
          ${
            idx === 0
              ? renderSectionHeader(currentSection, "مقارنة مركزة", "Tableau comparatif")
              : ""
          }
          <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed; border: 1px solid #cbd5e1; background-color: #ffffff;">
            <thead>
              <tr>
                <th style="width: 50%; background-color: #ecfdf5; color: #065f46; padding: 9px 12px; font-size: 12px; font-weight: 800; text-align: right; border-bottom: 1px solid #a7f3d0; border-left: 1px solid #cbd5e1;">
                  ${escapeHtml(comp.leftTitle)}
                </th>
                <th style="width: 50%; background-color: #eff6ff; color: #1e3a8a; padding: 9px 12px; font-size: 12px; font-weight: 800; text-align: right; border-bottom: 1px solid #bfdbfe;">
                  ${escapeHtml(comp.rightTitle)}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="width: 50%; vertical-align: top; padding: 10px 12px; border-left: 1px solid #e2e8f0; background-color: #ffffff; text-align: right;">
                  ${comp.leftItems
                    .map(
                      (item) =>
                        `<div style="font-size: 11.5px; line-height: 1.7; color: #1e293b; margin-bottom: 5px;">• ${formatText(
                          item
                        )}</div>`
                    )
                    .join("")}
                </td>
                <td style="width: 50%; vertical-align: top; padding: 10px 12px; background-color: #ffffff; text-align: right;">
                  ${comp.rightItems
                    .map(
                      (item) =>
                        `<div style="font-size: 11.5px; line-height: 1.7; color: #1e293b; margin-bottom: 5px;">• ${formatText(
                          item
                        )}</div>`
                    )
                    .join("")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      `);
    });
  }

  // 6. Steps
  if (data.stepsList.length > 0) {
    const currentSection = sectionIdx++;
    data.stepsList.forEach((steps, sIdx) => {
      const stepRows = steps.items
        .map(
          (item, idx) => `
          <tr>
            <td style="width: 34px; padding: 7px 10px 7px 4px; vertical-align: top; text-align: center;">
              <div dir="ltr" style="width: 20px; height: 20px; line-height: 20px; text-align: center; margin: 2px auto 0; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 700; color: #ffffff; background-color: #047857; border-radius: 4px;">
                ${idx + 1}
              </div>
            </td>
            <td style="padding: 6px 4px 6px 12px; vertical-align: top; font-size: 12px; line-height: 1.75; color: #1e293b; text-align: right;">
              ${formatText(item)}
            </td>
          </tr>
        `
        )
        .join("");

      blocks.push(`
        <div class="pdf-block">
          ${
            sIdx === 0
              ? renderSectionHeader(currentSection, "منهجية وخطوات العمل", "Méthodologie")
              : ""
          }
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; background-color: #ffffff;">
            <div style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 8px 13px; font-size: 12.5px; font-weight: 800; color: #0f172a; text-align: right;">
              ${escapeHtml(steps.title)}
            </div>
            <table dir="rtl" style="width: 100%; border-collapse: collapse; margin: 4px 0;">
              <tbody>
                ${stepRows}
              </tbody>
            </table>
          </div>
        </div>
      `);
    });
  }

  // 7. Tables (chunked every 8 rows with repeated header so tall tables never shrink)
  if (data.tables.length > 0) {
    const currentSection = sectionIdx++;
    data.tables.forEach((tbl, tIdx) => {
      const rowChunks = chunkArray(tbl.rows, 8);
      if (rowChunks.length === 0) return;

      rowChunks.forEach((rowsSlice, sliceIdx) => {
        blocks.push(`
          <div class="pdf-block">
            ${
              tIdx === 0 && sliceIdx === 0
                ? renderSectionHeader(currentSection, tbl.title || "الجدول التلخيصي", "Tableau")
                : sliceIdx === 0 && tbl.title
                ? `<div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 6px; text-align: right;">${escapeHtml(
                    tbl.title
                  )}</div>`
                : ""
            }
            <table dir="ltr" style="width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; font-size: 11.5px; text-align: left; font-variant-numeric: tabular-nums; background-color: #ffffff;">
              <thead>
                <tr style="background-color: #1e3a8a; color: #ffffff;">
                  ${tbl.headers
                    .map(
                      (h) =>
                        `<th style="padding: 8px 10px; font-weight: 700; border: 1px solid #1e3a8a;">${escapeHtml(
                          h
                        )}</th>`
                    )
                    .join("")}
                </tr>
              </thead>
              <tbody>
                ${rowsSlice
                  .map(
                    (row, rIdx) => `
                  <tr style="background-color: ${rIdx % 2 === 0 ? "#ffffff" : "#f8fafc"};">
                    ${row
                      .map(
                        (cell) =>
                          `<td style="padding: 7px 10px; color: #0f172a; border: 1px solid #cbd5e1;">${formatText(
                            cell
                          )}</td>`
                      )
                      .join("")}
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `);
      });
    });
  }

  // 8. Calculation Matrices & Practical Examples
  if (data.calculations.length > 0 || data.examples.length > 0) {
    const currentSection = sectionIdx++;
    let headerRendered = false;
    const maybeHeader = () => {
      if (headerRendered) return "";
      headerRendered = true;
      return renderSectionHeader(currentSection, "تطبيقات وأمثلة محلولة", "Applications");
    };

    data.calculations.forEach((calc) => {
      blocks.push(`
        <div class="pdf-block">
          ${maybeHeader()}
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; background-color: #ffffff;">
            <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <tr>
                <td style="padding: 8px 13px; text-align: right; font-size: 12.5px; font-weight: 800; color: #0f172a;">
                  ${escapeHtml(calc.title)}
                </td>
                <td dir="ltr" style="padding: 8px 13px; text-align: left; width: 90px; font-family: 'IBM Plex Mono', monospace; font-size: 10px; font-weight: 700; color: #64748b;">
                  CALCUL
                </td>
              </tr>
            </table>
            <table dir="rtl" style="width: 100%; border-collapse: collapse;">
              <tbody>
                ${calc.steps
                  .map(
                    (s, idx) => `
                  <tr>
                    <td style="padding: 7px 13px; font-size: 11.8px; color: #334155; text-align: right; border-bottom: ${
                      idx === calc.steps.length - 1 ? "none" : "1px solid #f1f5f9"
                    };">
                      ${escapeHtml(s.label)}
                    </td>
                    <td dir="ltr" style="padding: 7px 13px; font-family: 'IBM Plex Mono', monospace; font-size: 11.8px; font-weight: 700; color: #0f172a; text-align: left; width: 160px; font-variant-numeric: tabular-nums; border-bottom: ${
                      idx === calc.steps.length - 1 ? "none" : "1px solid #f1f5f9"
                    };">
                      ${escapeHtml(s.value)}
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
            <div dir="ltr" style="background-color: #047857; color: #ffffff; text-align: center; padding: 8px 12px; font-family: 'IBM Plex Mono', monospace; font-size: 12.5px; font-weight: 700;">
              ${escapeHtml(calc.finalResult)}
            </div>
          </div>
        </div>
      `);
    });

    data.examples.forEach((ex) => {
      blocks.push(`
        <div class="pdf-block">
          ${maybeHeader()}
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; background-color: #ffffff;">
            <table dir="rtl" style="width: 100%; border-collapse: collapse; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <tr>
                <td style="padding: 8px 13px; text-align: right; font-size: 12.5px; font-weight: 800; color: #1e3a8a;">
                  ${escapeHtml(ex.title)}
                </td>
                <td style="padding: 8px 13px; text-align: left; width: 110px; font-size: 10.5px; font-weight: 800; color: #047857;">
                  مثال تطبيقي
                </td>
              </tr>
            </table>
            <div style="padding: 10px 13px;">
              <div dir="rtl" style="font-size: 12px; line-height: 1.75; color: #334155; text-align: right;">
                ${formatText(ex.scenario)}
              </div>
              ${
                ex.solution
                  ? `<div dir="rtl" style="margin-top: 8px; border-radius: 5px; border: 1px solid #a7f3d0; background-color: #f0fdf4; padding: 8px 11px; font-size: 12px; font-weight: 700; line-height: 1.7; color: #065f46; text-align: right;">
                      الحل: ${formatText(ex.solution)}
                    </div>`
                  : ""
              }
            </div>
          </div>
        </div>
      `);
    });
  }

  // 9. Exam Tips & Traps (chunked cleanly, no duplicate prefixes, pure HTML marker badges)
  if (data.importants.length > 0 || data.traps.length > 0) {
    const currentSection = sectionIdx++;
    const combinedItems: Array<{ kind: "important" | "trap"; text: string }> = [
      ...data.importants.map((text) => ({
        kind: "important" as const,
        text: text.replace(/^(عقل\s*مزيان|ملاحظة\s*مهمة)\s*[:\-–]\s*/i, "").trim() || text,
      })),
      ...data.traps.map((text) => ({
        kind: "trap" as const,
        text: text.replace(/^فخ\s*(الامتحان)?\s*[:\-–]\s*/i, "").trim() || text,
      })),
    ];
    const tipChunks = chunkArray(combinedItems, 4);

    tipChunks.forEach((chunk, chunkIdx) => {
      const itemsHtml = chunk
        .map((item, idx) => {
          const isTrap = item.kind === "trap";
          return `
            <div style="border-radius: 6px; background-color: ${
              isTrap ? "#fef2f2" : "#fffbeb"
            }; border: 1px solid ${
              isTrap ? "#fecaca" : "#fde68a"
            }; margin-bottom: ${idx === chunk.length - 1 ? "0" : "7px"};">
              <table dir="rtl" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="width: 34px; padding: 10px 10px 10px 2px; vertical-align: top; text-align: center;">
                    <div dir="ltr" style="width: 20px; height: 20px; line-height: 20px; text-align: center; margin: 1px auto 0; border-radius: 4px; background-color: ${
                      isTrap ? "#dc2626" : "#d97706"
                    }; color: #ffffff; font-family: 'IBM Plex Mono', monospace; font-size: 12px; font-weight: 800;">
                      ${isTrap ? "!" : "*"}
                    </div>
                  </td>
                  <td style="padding: 9px 6px 9px 12px; vertical-align: top; text-align: right;">
                    <div style="font-size: 10.8px; font-weight: 800; color: ${
                      isTrap ? "#b91c1c" : "#b45309"
                    }; margin-bottom: 2px;">
                      ${isTrap ? "فخ شائع في الامتحان" : "نقطة أساسية للامتحان"}
                    </div>
                    <div style="font-size: 12px; line-height: 1.75; color: ${
                      isTrap ? "#7f1d1d" : "#78350f"
                    }; font-weight: 600;">
                      ${formatText(item.text)}
                    </div>
                  </td>
                </tr>
              </table>
            </div>
          `;
        })
        .join("");

      blocks.push(`
        <div class="pdf-block">
          ${
            chunkIdx === 0
              ? renderSectionHeader(currentSection, "نقاط أساسية وفخاخ الامتحان", "Attention Examen")
              : ""
          }
          ${itemsHtml}
        </div>
      `);
    });
  }

  // 10. Interactive Companion & Scannable QR Strip (table-based layout)
  blocks.push(`
    <div class="pdf-block pdf-promo-block">
      <div style="border: 1px solid #bfdbfe; border-top: 3px solid #1d4ed8; border-radius: 8px; background-color: #f8fafc; padding: 13px 16px;">
        <table dir="rtl" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td style="vertical-align: middle; text-align: right; padding-left: 14px;">
              <div style="margin-bottom: 5px;">
                <span dir="ltr" style="display: inline-block; width: 22px; height: 22px; line-height: 22px; text-align: center; border-radius: 5px; background-color: #1e3a8a; color: #ffffff; font-size: 10px; font-weight: 900; margin-left: 7px; vertical-align: middle;">GB</span>
                <span style="font-size: 13px; font-weight: 900; color: #0f172a; vertical-align: middle;">
                  تدرّب على هذا الدرس بالتصحيح الفوري
                </span>
              </div>
              <div style="font-size: 11px; color: #475569; margin: 4px 0 6px; line-height: 1.65;">
                افتح النسخة التفاعلية على <strong dir="ltr" style="color: #1d4ed8;">Gestion Bdarija</strong> للاستفادة من:
              </div>
              <div style="font-size: 11px; font-weight: 700; color: #065f46; line-height: 1.8;">
                <div><span style="color: #059669; margin-left: 5px;">&#10003;</span>نطق صوتي واضح للمصطلحات بالفرنسية</div>
                <div><span style="color: #059669; margin-left: 5px;">&#10003;</span>أسئلة وتطبيقات بالتصحيح الفوري وحفظ التقدم</div>
              </div>
              <div dir="ltr" style="margin-top: 7px; display: inline-block; font-family: 'IBM Plex Mono', monospace; font-size: 10.5px; font-weight: 700; color: #1d4ed8; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 9px;">
                ${escapeHtml(displayDomain)}
              </div>
            </td>
            ${
              qrDataUrl
                ? `<td style="width: 112px; vertical-align: middle; text-align: center;">
                    <div style="background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px; display: inline-block;">
                      <img src="${qrDataUrl}" alt="QR Code" style="width: 78px; height: 78px; display: block; margin: 0 auto;" />
                      <div style="font-size: 9.5px; font-weight: 800; color: #1e3a8a; margin-top: 4px;">امسح لفتح الدرس</div>
                    </div>
                  </td>`
                : ""
            }
          </tr>
        </table>
      </div>
    </div>
  `);

  void shareUrl;
  return blocks;
}

export async function downloadLessonWorksheetPdf(
  lesson: LessonData,
  moduleCode?: string,
  lessonId?: string
): Promise<void> {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://gestion-bdarija.app";
  const targetPath =
    moduleCode && lessonId
      ? buildLessonPath(moduleCode, { id: lessonId, title: lesson.title })
      : moduleCode
      ? `/module/${encodeURIComponent(moduleCode)}`
      : "/";
  const shareUrl = `${origin}${targetPath}`;
  const displayDomain =
    typeof window !== "undefined" ? window.location.host : "Gestion Bdarija";

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(shareUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });
  } catch {
    qrDataUrl = "";
  }

  const extracted = extractLessonPdfData(lesson);
  const blocksHtml = buildSectionBlocksHtml(
    lesson,
    extracted,
    qrDataUrl,
    shareUrl,
    displayDomain
  );

  // Isolated iframe prevents Tailwind v4 oklch/oklab styles from breaking html2canvas color parsing
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "794px";
  iframe.style.height = "1400px";
  iframe.style.border = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error("Could not initialize PDF print frame");
    }

    const htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link id="pdf-fonts-link" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      width: 760px;
      background-color: #ffffff;
      color: #0f172a;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
    }
    .pdf-block {
      width: 720px;
      padding: 3px;
      margin-bottom: 12px;
      background-color: #ffffff;
    }
    .pdf-footer-strip {
      width: 720px;
      padding: 8px 3px 2px 3px;
      border-top: 1px solid #cbd5e1;
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
      background-color: #ffffff;
    }
  </style>
</head>
<body>
  <div id="pdf-blocks-root">
    ${blocksHtml.join("\n")}
  </div>
  <div id="pdf-footer-template" class="pdf-footer-strip">
    <table dir="rtl" style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="text-align: right;">
          <strong dir="ltr" style="color:#1e3a8a;">Gestion Bdarija</strong> · <span dir="ltr" style="font-family: 'IBM Plex Mono', monospace;">${escapeHtml(
            lesson.module
          )}</span> · ملخص التسيير والمحاسبة بالدارجة
        </td>
        <td dir="ltr" style="text-align: left; width: 230px;">
          ${escapeHtml(displayDomain)}
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;

    iframeDoc.open();
    iframeDoc.write(htmlDoc);
    iframeDoc.close();

    // Wait for stylesheet link load + font faces so Cairo & IBM Plex Mono metrics are exact
    const fontLink = iframeDoc.getElementById("pdf-fonts-link") as HTMLLinkElement | null;
    if (fontLink) {
      await new Promise<void>((resolve) => {
        if (fontLink.sheet) {
          resolve();
          return;
        }
        const timer = window.setTimeout(resolve, 1400);
        fontLink.addEventListener(
          "load",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
        fontLink.addEventListener(
          "error",
          () => {
            window.clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    }

    await Promise.race([
      iframeDoc.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1400)),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 150));

    const blockNodes = Array.from(
      iframeDoc.querySelectorAll<HTMLElement>("#pdf-blocks-root > .pdf-block")
    );
    const footerNode = iframeDoc.getElementById("pdf-footer-template");

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const marginX = 11;
    const marginTop = 10;
    const footerHeightReserve = 14;
    const maxContentY = pageHeight - footerHeightReserve - 3;
    const printableWidth = pageWidth - marginX * 2; // 188mm

    let footerImgData: string | null = null;
    let footerImgHeightMm = 6.5;
    if (footerNode) {
      const footerCanvas = await html2canvas(footerNode, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 794,
      });
      footerImgData = footerCanvas.toDataURL("image/png");
      footerImgHeightMm = (footerCanvas.height * printableWidth) / footerCanvas.width;
    }

    let cursorY = marginTop;

    for (const block of blockNodes) {
      const canvas = await html2canvas(block, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 794,
      });

      const imgData = canvas.toDataURL("image/png");
      const blockHeightMm = (canvas.height * printableWidth) / canvas.width;
      const availableOnPage = maxContentY - marginTop;

      if (cursorY > marginTop && cursorY + blockHeightMm > maxContentY) {
        pdf.addPage();
        cursorY = marginTop;
      }

      if (blockHeightMm > availableOnPage) {
        const scaleRatio = availableOnPage / blockHeightMm;
        const scaledWidth = printableWidth * scaleRatio;
        const offsetX = marginX + (printableWidth - scaledWidth) / 2;
        pdf.addImage(imgData, "PNG", offsetX, cursorY, scaledWidth, availableOnPage);
        cursorY += availableOnPage + 3;
      } else {
        pdf.addImage(imgData, "PNG", marginX, cursorY, printableWidth, blockHeightMm);
        if (block.classList.contains("pdf-promo-block")) {
          pdf.link(marginX, cursorY, printableWidth, blockHeightMm, {
            url: shareUrl,
          });
        }
        cursorY += blockHeightMm + 3;
      }
    }

    const totalPages = pdf.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      pdf.setPage(page);
      if (footerImgData) {
        const footerY = pageHeight - footerImgHeightMm - 6.5;
        pdf.addImage(
          footerImgData,
          "PNG",
          marginX,
          footerY,
          printableWidth,
          footerImgHeightMm
        );
        pdf.link(marginX, footerY, printableWidth, footerImgHeightMm, {
          url: origin,
        });
      }
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`${page} / ${totalPages}`, pageWidth / 2, pageHeight - 3.2, {
        align: "center",
      });
    }

    const safeTitle =
      lesson.title
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-") || "lesson";
    pdf.save(`Gestion-Bdarija-${lesson.module}-${safeTitle}.pdf`);
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
