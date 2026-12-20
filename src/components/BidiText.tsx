import { Fragment } from "react";

const NUM = String.raw`[+\-−]?\d+(?:[.,:/]\d+)*(?:[ \u00A0]\d{3}(?!\d))*(?:\s*(?:DH|DHS|MAD|€|\$|%)(?![A-Za-zÀ-ÿ]))?`;
const OP = String.raw`[+\-−×÷*=≠≤≥<>]|\/`;
const BIDI_LTR_RE = new RegExp(
  String.raw`(?:\(\s*${NUM}(?:\s*(?:${OP})\s*${NUM})*\s*\)(?:\s*(?:${OP})\s*${NUM})*|${NUM}(?:\s*(?:${OP})\s*(?:\(\s*${NUM}(?:\s*(?:${OP})\s*${NUM})*\s*\)|${NUM}))*)`,
  "g"
);

/**
 * Isolates numbers, amounts (e.g. "500 000 DH"), percentages, dates, and math
 * expressions inside <bdi dir="ltr"> so RTL Arabic paragraphs never reverse them.
 */
export function BidiText({ text }: { text?: string | null }) {
  if (typeof text !== "string" || !text) return null;

  const nodes: Array<{ value: string; isLtr: boolean }> = [];
  let lastIndex = 0;

  BIDI_LTR_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BIDI_LTR_RE.exec(text)) !== null) {
    if (match[0].length === 0) {
      BIDI_LTR_RE.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      nodes.push({ value: text.slice(lastIndex, match.index), isLtr: false });
    }
    nodes.push({ value: match[0], isLtr: true });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push({ value: text.slice(lastIndex), isLtr: false });
  }

  if (nodes.length === 1 && !nodes[0].isLtr) {
    return <>{text}</>;
  }

  return (
    <>
      {nodes.map((part, idx) =>
        part.isLtr ? (
          <bdi key={idx} dir="ltr" className="tabular-nums [unicode-bidi:isolate]">
            {part.value}
          </bdi>
        ) : (
          <Fragment key={idx}>{part.value}</Fragment>
        )
      )}
    </>
  );
}
