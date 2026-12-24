import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  Lightbulb,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { ChatContent } from "../data/curriculum";
import { evaluateSafeFormula } from "../lib/safeFormula";
import { BidiText } from "./BidiText";

type SoundFn = (type: "pop" | "success" | "error") => void;

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  if (arr.length <= 1) return arr;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure order actually differs from original when possible
  const unchanged = arr.every((item, idx) => item === items[idx]);
  if (unchanged && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function ClassificationBlock({
  data,
  onSound,
}: {
  data: NonNullable<ChatContent["classification"]>;
  onSound: SoundFn;
}) {
  const [selected, setSelected] = useState<Record<number, string>>({});

  const correctCount = data.items.filter(
    (item, idx) => selected[idx] === item.categoryId
  ).length;
  const allAnswered = Object.keys(selected).length === data.items.length;

  return (
    <div className="rounded-xl border border-indigo-300 bg-indigo-100/75 p-3.5 text-center sm:p-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <p dir="auto" className="text-center text-[13px] font-extrabold text-indigo-950">
          {data.title}
        </p>
        <span className="font-mono-num text-[11px] font-bold text-indigo-900">
          ({correctCount}/{data.items.length})
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        {data.items.map((item, idx) => {
          const choice = selected[idx];
          const isRight = choice === item.categoryId;
          return (
            <div
              key={idx}
              className={`rounded-xl border p-3 transition-colors ${
                choice
                  ? isRight
                    ? "border-emerald-400 bg-emerald-50"
                    : "border-rose-300 bg-rose-50"
                  : "border-indigo-200 bg-white"
              }`}
            >
              <p dir="auto" className="text-center text-[13.5px] font-extrabold text-slate-950">
                <BidiText text={item.label} />
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                {data.categories.map((cat) => {
                  const isPicked = choice === cat.id;
                  const isActual = cat.id === item.categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelected((prev) => ({ ...prev, [idx]: cat.id }));
                        onSound(isActual ? "success" : "error");
                      }}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                        isPicked
                          ? isActual
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : "border-rose-700 bg-rose-700 text-white"
                          : choice && isActual
                          ? "border-emerald-400 bg-emerald-100 text-emerald-950"
                          : "border-slate-300 bg-white text-slate-900 hover:border-indigo-400 hover:bg-indigo-50"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
              {choice && (
                <p
                  dir="auto"
                  className={`mt-2 text-center text-xs font-bold leading-5 ${
                    isRight ? "text-emerald-900" : "text-rose-900"
                  }`}
                >
                  {isRight ? (
                    <>
                      برافو! <BidiText text={item.hint ?? "اختيار صحيح."} />
                    </>
                  ) : (
                    <>
                      ماشي هادي، الصحيح هو "<BidiText text={data.categories.find((c) => c.id === item.categoryId)?.label ?? ""} />"
                      {item.hint ? (
                        <>
                          {" — "}
                          <BidiText text={item.hint} />
                        </>
                      ) : null}
                    </>
                  )}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {allAnswered && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-extrabold text-indigo-950">
            {correctCount === data.items.length
              ? "تبارك الله عليك! كلشي صحيح مية فلمية."
              : `جبتي ${correctCount} من ${data.items.length}، حاول تعاود تثبّت الباقي!`}
          </span>
          <button
            type="button"
            onClick={() => {
              setSelected({});
              onSound("pop");
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-900 hover:bg-indigo-50"
          >
            <RotateCcw size={12} />
            <span>إعادة</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function TrueFalseBlock({
  data,
  onSound,
}: {
  data: NonNullable<ChatContent["trueFalse"]>;
  onSound: SoundFn;
}) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-100/80 p-3.5 text-center sm:p-4">
      <p dir="auto" className="text-center text-[13px] font-extrabold text-amber-950">
        {data.title || "صح ولا خطأ؟ (Vrai / Faux)"}
      </p>
      <div className="mt-3 space-y-2.5">
        {data.items.map((item, idx) => {
          const picked = answers[idx];
          const answered = picked !== undefined;
          const isRight = picked === item.isTrue;
          return (
            <div
              key={idx}
              className={`rounded-xl border p-3 transition-colors ${
                answered
                  ? isRight
                    ? "border-emerald-400 bg-emerald-50"
                    : "border-rose-300 bg-rose-50"
                  : "border-amber-200 bg-white"
              }`}
            >
              <p dir="auto" className="text-center text-[13.5px] font-bold leading-6 text-slate-950">
                <BidiText text={item.statement} />
              </p>
              <div className="mt-2.5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, [idx]: true }));
                    onSound(item.isTrue ? "success" : "error");
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-4 py-1.5 text-xs font-extrabold transition-colors ${
                    answered && picked === true
                      ? item.isTrue
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-rose-700 bg-rose-700 text-white"
                      : "border-slate-300 bg-white text-slate-900 hover:border-emerald-500 hover:bg-emerald-50"
                  }`}
                >
                  <Check size={14} />
                  <span>صحيح</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, [idx]: false }));
                    onSound(!item.isTrue ? "success" : "error");
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-4 py-1.5 text-xs font-extrabold transition-colors ${
                    answered && picked === false
                      ? !item.isTrue
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-rose-700 bg-rose-700 text-white"
                      : "border-slate-300 bg-white text-slate-900 hover:border-rose-500 hover:bg-rose-50"
                  }`}
                >
                  <X size={14} />
                  <span>خطأ</span>
                </button>
              </div>
              {answered && (
                <p
                  dir="auto"
                  className={`mt-2 text-center text-xs font-semibold leading-5 ${
                    isRight ? "text-emerald-950" : "text-rose-950"
                  }`}
                >
                  {isRight ? "ممتاز! " : `الجواب الصحيح هو "${item.isTrue ? "صحيح" : "خطأ"}". `}
                  <BidiText text={item.explanation} />
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrderingBlock({
  data,
  seedKey,
  onSound,
}: {
  data: NonNullable<ChatContent["ordering"]>;
  seedKey: string;
  onSound: SoundFn;
}) {
  const initialOrder = useMemo(
    () =>
      deterministicShuffle(
        data.items.map((_, idx) => idx),
        seedKey
      ),
    [data.items, seedKey]
  );
  const [order, setOrder] = useState<number[]>(initialOrder);
  const [checked, setChecked] = useState(false);

  const isAllCorrect = order.every((origIdx, pos) => origIdx === pos);

  const moveItem = (pos: number, dir: -1 | 1) => {
    const nextPos = pos + dir;
    if (nextPos < 0 || nextPos >= order.length) return;
    const next = [...order];
    [next[pos], next[nextPos]] = [next[nextPos], next[pos]];
    setOrder(next);
    setChecked(false);
    onSound("pop");
  };

  return (
    <div className="rounded-xl border border-violet-300 bg-violet-100/75 p-3.5 text-center sm:p-4">
      <p dir="auto" className="text-center text-[13px] font-extrabold text-violet-950">
        {data.title}
      </p>
      <p className="mt-1 text-center text-[11px] font-semibold text-violet-900">
        استعمل الأسهم باش ترتب الخطوات من اللول حتى للأخير
      </p>

      <ol className="mt-3 space-y-2">
        {order.map((origIdx, pos) => {
          const isRightPos = checked && origIdx === pos;
          const isWrongPos = checked && origIdx !== pos;
          return (
            <li
              key={origIdx}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-right transition-colors ${
                isRightPos
                  ? "border-emerald-400 bg-emerald-50"
                  : isWrongPos
                  ? "border-rose-300 bg-rose-50"
                  : "border-violet-200 bg-white"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-black text-white ${
                  isRightPos
                    ? "bg-emerald-700"
                    : isWrongPos
                    ? "bg-rose-700"
                    : "bg-violet-700"
                }`}
              >
                {pos + 1}
              </span>
              <span
                dir="auto"
                className="min-w-0 flex-1 text-center text-[13px] font-bold leading-5 text-slate-950"
              >
                <BidiText text={data.items[origIdx]} />
              </span>
              <div className="flex shrink-0 flex-col gap-0.5">
                <button
                  type="button"
                  disabled={pos === 0}
                  aria-label="تحريك للأعلى"
                  onClick={() => moveItem(pos, -1)}
                  className="flex h-6 w-7 items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-800 hover:bg-violet-100 disabled:opacity-35"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  disabled={pos === order.length - 1}
                  aria-label="تحريك للأسفل"
                  onClick={() => moveItem(pos, 1)}
                  className="flex h-6 w-7 items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-800 hover:bg-violet-100 disabled:opacity-35"
                >
                  <ArrowDown size={12} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setChecked(true);
            onSound(isAllCorrect ? "success" : "error");
          }}
          className="min-h-[38px] rounded-lg bg-violet-700 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-violet-800"
        >
          تأكد من الترتيب
        </button>
        <button
          type="button"
          onClick={() => {
            setOrder(initialOrder);
            setChecked(false);
            onSound("pop");
          }}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-xs font-bold text-violet-900 hover:bg-violet-50"
        >
          <RotateCcw size={13} />
          <span>إعادة</span>
        </button>
      </div>

      {checked && (
        <p
          dir="auto"
          className={`mt-2.5 text-center text-xs font-bold ${
            isAllCorrect ? "text-emerald-900" : "text-rose-900"
          }`}
        >
          {isAllCorrect
            ? data.successMsg || "برافو عليك! الترتيب صحيح مية فلمية."
            : "قرّبتي! شوف العناصر اللي بالأحمر وعاود بدّل الترتيب ديالهم."}
        </p>
      )}
    </div>
  );
}

export function CalculatorBlock({
  data,
}: {
  data: NonNullable<ChatContent["calculator"]>;
}) {
  const defaultValues = useMemo(() => {
    const map: Record<string, number> = {};
    data.inputs.forEach((inp) => {
      map[inp.id] = inp.defaultValue;
    });
    return map;
  }, [data.inputs]);

  const [values, setValues] = useState<Record<string, number>>(defaultValues);

  const formatNum = (val: number) =>
    Number.isInteger(val)
      ? val.toLocaleString("fr-FR")
      : val.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

  return (
    <div className="rounded-xl border border-teal-300 bg-teal-100/75 p-3.5 text-center sm:p-4">
      <div className="inline-flex items-center justify-center gap-1.5 text-[13px] font-extrabold text-teal-950">
        <SlidersHorizontal size={15} className="shrink-0 text-teal-800" />
        <span dir="auto">{data.title}</span>
      </div>
      {data.description && (
        <p dir="auto" className="mt-1 text-center text-xs font-semibold text-slate-900">
          {data.description}
        </p>
      )}

      <div className="mt-3 space-y-2.5 rounded-xl border border-teal-200 bg-white p-3">
        {data.inputs.map((inp) => {
          const val = values[inp.id] ?? inp.defaultValue;
          return (
            <div key={inp.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span dir="auto" className="font-bold text-slate-900">
                  {inp.label}
                </span>
                <span dir="ltr" className="font-mono-num font-extrabold text-teal-900">
                  {formatNum(val)} {inp.unit || ""}
                </span>
              </div>
              <input
                type="range"
                min={inp.min}
                max={inp.max}
                step={inp.step ?? 1}
                value={val}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    [inp.id]: Number(e.target.value),
                  }))
                }
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-teal-100 accent-teal-700"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {data.outputs.map((out, idx) => {
          const result = evaluateSafeFormula(out.formula, values);
          return (
            <div
              key={idx}
              className={`rounded-xl border px-3 py-2.5 text-center ${
                out.highlight
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-teal-200 bg-white text-slate-950"
              }`}
            >
              <p
                dir="auto"
                className={`text-[11px] font-bold ${
                  out.highlight ? "text-teal-100" : "text-slate-600"
                }`}
              >
                {out.label}
              </p>
              <p dir="ltr" className="mt-0.5 font-mono-num text-base font-black tabular-nums">
                {formatNum(result)} {out.unit || ""}
              </p>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setValues(defaultValues)}
        className="mt-2.5 inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-300 bg-white px-3 py-1 text-[11px] font-bold text-teal-900 hover:bg-teal-50"
      >
        <RotateCcw size={12} />
        <span>رجّع الأرقام الأصلية</span>
      </button>
    </div>
  );
}

export function JournalEntryBlock({
  data,
  onSound,
}: {
  data: NonNullable<ChatContent["journalEntry"]>;
  onSound: SoundFn;
}) {
  const [rows, setRows] = useState(() =>
    data.expectedLines.map((line) => ({
      side: line.side as "debit" | "credit",
      accountCode: "",
      amount: "",
    }))
  );
  const [checked, setChecked] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const debitSum = rows
    .filter((r) => r.side === "debit")
    .reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
  const creditSum = rows
    .filter((r) => r.side === "credit")
    .reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
  const isBalanced = debitSum > 0 && Math.abs(debitSum - creditSum) < 0.01;

  const isExactMatch = useMemo(() => {
    if (rows.length !== data.expectedLines.length) return false;
    const expectedUsed = new Set<number>();
    return rows.every((r) => {
      const amt = Number(r.amount);
      if (!r.accountCode || !Number.isFinite(amt)) return false;
      const matchIdx = data.expectedLines.findIndex(
        (exp, idx) =>
          !expectedUsed.has(idx) &&
          exp.side === r.side &&
          exp.accountCode === r.accountCode &&
          Math.abs(exp.amount - amt) < 0.01
      );
      if (matchIdx === -1) return false;
      expectedUsed.add(matchIdx);
      return true;
    });
  }, [rows, data.expectedLines]);

  return (
    <div className="rounded-xl border border-blue-300 bg-blue-200/55 p-3.5 text-center sm:p-4">
      <p dir="auto" className="text-center text-[13px] font-extrabold text-blue-950">
        {data.title}
      </p>
      <p
        dir="auto"
        className="mt-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-center text-xs font-bold leading-6 text-slate-950"
      >
        {data.date ? `[${data.date}] ` : ""}
        {data.operation}
      </p>

      <div className="mt-3 space-y-2">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-1.5 rounded-xl border border-blue-200 bg-white p-2.5 sm:grid-cols-12"
          >
            <select
              aria-label="الجهة (Débit أو Crédit)"
              value={row.side}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...next[idx], side: e.target.value as "debit" | "credit" };
                setRows(next);
                setChecked(false);
              }}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs font-extrabold text-slate-900 sm:col-span-3"
            >
              <option value="debit">Débit (مدين)</option>
              <option value="credit">Crédit (دائن)</option>
            </select>
            <select
              aria-label="رقم الحساب"
              value={row.accountCode}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...next[idx], accountCode: e.target.value };
                setRows(next);
                setChecked(false);
              }}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900 sm:col-span-6"
            >
              <option value="">— اختار الحساب —</option>
              {data.availableAccounts.map((acc) => (
                <option key={acc.code} value={acc.code}>
                  {acc.code} — {acc.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              placeholder="المبلغ"
              value={row.amount}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...next[idx], amount: e.target.value };
                setRows(next);
                setChecked(false);
              }}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-center font-mono-num text-xs font-extrabold text-slate-950 sm:col-span-3"
            />
          </div>
        ))}
      </div>

      <div
        dir="ltr"
        className={`mt-2.5 flex flex-wrap items-center justify-center gap-3 rounded-lg border px-3 py-2 font-mono-num text-xs font-extrabold tabular-nums ${
          isBalanced
            ? "border-emerald-300 bg-emerald-100 text-emerald-950"
            : "border-slate-300 bg-white text-slate-800"
        }`}
      >
        <span>Débit: {debitSum.toLocaleString("fr-FR")}</span>
        <span>·</span>
        <span>Crédit: {creditSum.toLocaleString("fr-FR")}</span>
        <span>{isBalanced ? "✓ متوازن" : "≠ غير متوازن"}</span>
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setChecked(true);
            onSound(isExactMatch ? "success" : "error");
          }}
          className="min-h-[38px] rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-blue-800"
        >
          تحقق من القيد
        </button>
        <button
          type="button"
          onClick={() => setShowSolution((prev) => !prev)}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-50"
        >
          <Eye size={13} />
          <span>{showSolution ? "إخفاء الحل" : "شوف الحل"}</span>
        </button>
      </div>

      {checked && (
        <p
          dir="auto"
          className={`mt-2.5 text-center text-xs font-bold ${
            isExactMatch ? "text-emerald-900" : "text-rose-900"
          }`}
        >
          {isExactMatch
            ? "تبارك الله عليك! القيد متوازن وصحيح مية فلمية."
            : !isBalanced
            ? "رد البال: خاص ديما Total Débit = Total Crédit!"
            : data.hint || "عاود تأكد من رقم الحساب والجهة ديالو (Débit / Crédit)."}
        </p>
      )}

      {showSolution && (
        <div className="mt-2.5 space-y-1 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs">
          <p className="font-extrabold text-emerald-950">القيد الصحيح:</p>
          {data.expectedLines.map((line, i) => {
            const acc = data.availableAccounts.find((a) => a.code === line.accountCode);
            return (
              <p key={i} dir="ltr" className="font-mono-num font-bold text-slate-950">
                {line.side === "debit" ? "Débit" : "Crédit"} · {line.accountCode}{" "}
                {acc?.name ?? ""} : {line.amount.toLocaleString("fr-FR")} DH
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function InteractiveMatchingBlock({
  data,
  seedKey,
  onSound,
}: {
  data: NonNullable<ChatContent["matching"]>;
  seedKey: string;
  onSound: SoundFn;
}) {
  const rightOrder = useMemo(
    () =>
      deterministicShuffle(
        data.pairs.map((_, idx) => idx),
        `${seedKey}-match`
      ),
    [data.pairs, seedKey]
  );

  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<number, number>>({});
  const [wrongFlash, setWrongFlash] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  const matchedRightSet = new Set(Object.values(matchedPairs));
  const doneCount = Object.keys(matchedPairs).length;
  const allDone = doneCount === data.pairs.length;

  const handlePickRight = (origRightIdx: number) => {
    if (selectedLeft === null || matchedRightSet.has(origRightIdx)) return;
    if (origRightIdx === selectedLeft) {
      setMatchedPairs((prev) => ({ ...prev, [selectedLeft]: origRightIdx }));
      setSelectedLeft(null);
      setWrongFlash(null);
      onSound("success");
    } else {
      setWrongFlash(origRightIdx);
      onSound("error");
      window.setTimeout(() => setWrongFlash(null), 700);
    }
  };

  return (
    <div className="rounded-xl border border-blue-300 bg-white p-3.5 text-center sm:p-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <p dir="auto" className="text-center text-[13px] font-extrabold text-blue-950">
          {data.title}
        </p>
        <span className="font-mono-num text-[11px] font-bold text-emerald-800">
          ({doneCount}/{data.pairs.length})
        </span>
      </div>

      {!showAll ? (
        <>
          <p className="mt-1 text-[11px] font-semibold text-slate-700">
            اضغط على المصطلح ثم اختار المعنى المقابل ديالو
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
            <div className="space-y-1.5">
              {data.pairs.map((pair, idx) => {
                const isMatched = matchedPairs[idx] !== undefined;
                const isSelected = selectedLeft === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      setSelectedLeft(isSelected ? null : idx);
                      onSound("pop");
                    }}
                    className={`min-h-[42px] w-full rounded-lg border px-3 py-2 text-center text-xs font-extrabold transition-colors break-words ${
                      isMatched
                        ? "border-emerald-400 bg-emerald-100 text-emerald-950"
                        : isSelected
                        ? "border-blue-700 bg-blue-700 text-white"
                        : "border-blue-300 bg-blue-100/70 text-blue-950 hover:border-blue-500"
                    }`}
                  >
                    {isMatched && <Check size={12} className="ml-1 inline" />}
                    <span dir="auto">
                      <BidiText text={pair.left} />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5">
              {rightOrder.map((origIdx) => {
                const isMatched = matchedRightSet.has(origIdx);
                const isWrong = wrongFlash === origIdx;
                return (
                  <button
                    key={origIdx}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handlePickRight(origIdx)}
                    className={`min-h-[42px] w-full rounded-lg border px-3 py-2 text-center text-xs font-semibold transition-colors break-words ${
                      isMatched
                        ? "border-emerald-400 bg-emerald-100 text-emerald-950"
                        : isWrong
                        ? "border-rose-500 bg-rose-100 text-rose-950"
                        : selectedLeft !== null
                        ? "border-emerald-300 bg-emerald-50 text-slate-950 hover:border-emerald-600 hover:bg-emerald-100"
                        : "border-slate-300 bg-slate-50 text-slate-900"
                    }`}
                  >
                    <span dir="auto">
                      <BidiText text={data.pairs[origIdx].right} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {allDone && (
            <p className="mt-2.5 flex items-center justify-center gap-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 size={14} />
              <span>ممتاز! ربطتي جميع الأزواج بشكل صحيح.</span>
            </p>
          )}
        </>
      ) : (
        <div className="mt-3 space-y-2">
          {data.pairs.map((pair, i) => (
            <div key={i} className="grid grid-cols-1 gap-1.5 text-xs min-[380px]:grid-cols-2 min-[380px]:gap-2">
              <div
                dir="auto"
                className="rounded-lg border border-blue-300 bg-blue-100/75 px-3 py-2 text-center font-extrabold text-blue-950 break-words"
              >
                <BidiText text={pair.left} />
              </div>
              <div
                dir="auto"
                className="rounded-lg border border-emerald-300 bg-emerald-100/80 px-3 py-2 text-center font-semibold text-emerald-950 break-words"
              >
                <BidiText text={pair.right} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-900 hover:bg-blue-100"
        >
          <Eye size={12} />
          <span>{showAll ? "رجوع للعب" : "عرض الحل"}</span>
        </button>
        {!showAll && doneCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setMatchedPairs({});
              setSelectedLeft(null);
              onSound("pop");
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-50"
          >
            <RotateCcw size={12} />
            <span>إعادة</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function FindErrorBlock({
  data,
  onSound,
}: {
  data: NonNullable<ChatContent["findError"]>;
  onSound: SoundFn;
}) {
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const pickedLine = pickedIdx !== null ? data.lines[pickedIdx] : null;

  return (
    <div className="rounded-xl border border-rose-300 bg-rose-100/80 p-3.5 text-center sm:p-4">
      <div className="inline-flex items-center justify-center gap-1.5 text-[13px] font-extrabold text-rose-950">
        <AlertTriangle size={15} className="shrink-0 text-rose-700" />
        <span dir="auto">{data.title}</span>
      </div>
      {data.statement && (
        <p dir="auto" className="mt-1 text-center text-xs font-semibold text-slate-950">
          <BidiText text={data.statement} />
        </p>
      )}
      <p className="mt-1 text-[11px] font-semibold text-rose-900">
        اضغط على السطر اللي فيه الخطأ:
      </p>

      <div className="mt-2.5 space-y-2">
        {data.lines.map((line, idx) => {
          const isPicked = pickedIdx === idx;
          const isErr = Boolean(line.isError);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPickedIdx(idx);
                onSound(isErr ? "success" : "error");
              }}
              className={`min-h-[42px] w-full rounded-xl border px-3 py-2 text-center text-[13px] font-bold leading-6 transition-colors ${
                isPicked
                  ? isErr
                    ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                    : "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-rose-200 bg-white text-slate-950 hover:border-rose-400 hover:bg-rose-50"
              }`}
            >
              <span dir="auto">
                <BidiText text={line.text} />
              </span>
            </button>
          );
        })}
      </div>

      {pickedLine && (
        <div
          className={`mt-3 rounded-xl border p-3 text-xs font-semibold leading-6 ${
            pickedLine.isError
              ? "border-emerald-400 bg-emerald-50 text-slate-950"
              : "border-amber-300 bg-amber-50 text-slate-950"
          }`}
        >
          {pickedLine.isError ? (
            <>
              <p className="font-extrabold text-emerald-900">
                برافو عليك! لقيتي الخطأ بالضبط.
              </p>
              {pickedLine.correction && (
                <p dir="auto" className="mt-1 font-bold text-slate-950">
                  التصحيح: <BidiText text={pickedLine.correction} />
                </p>
              )}
              {pickedLine.explanation && (
                <p dir="auto" className="mt-1 text-slate-900">
                  <BidiText text={pickedLine.explanation} />
                </p>
              )}
            </>
          ) : (
            <p className="inline-flex items-center justify-center gap-1 font-bold text-amber-950">
              <Lightbulb size={14} className="shrink-0 text-amber-700" />
              <span>هاد السطر صحيح! عاود قلّب فسطر آخر.</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function ExerciseCardBlock({
  data,
}: {
  data: NonNullable<ChatContent["exerciseCard"]>;
}) {
  const [showHint, setShowHint] = useState(false);

  return (
    <div className="overflow-hidden rounded-xl border border-teal-300 bg-white text-center shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-center gap-2 border-b border-teal-200 bg-teal-50/90 px-4 py-2.5">
        <ClipboardList size={16} className="shrink-0 text-teal-700" aria-hidden="true" />
        <p dir="auto" className="text-center text-[13.5px] font-extrabold text-teal-950">
          {data.title}
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {/* Context */}
        {data.context && (
          <div className="px-4 py-3">
            {(data.givens?.length || data.tasks?.length || data.table) && (
              <p className="mb-1 text-[11px] font-extrabold text-slate-500">
                السياق
              </p>
            )}
            <p
              dir="auto"
              className="whitespace-pre-line text-center text-[13px] font-semibold leading-6 text-slate-900"
            >
              <BidiText text={data.context} />
            </p>
          </div>
        )}

        {/* Givens */}
        {data.givens && data.givens.length > 0 && (
          <div className="bg-slate-50/60 px-4 py-3">
            <p className="mb-2 text-[11px] font-extrabold text-teal-800">
              المعطيات
            </p>
            <ul className="space-y-1.5">
              {data.givens.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-center text-[13px] font-semibold leading-6 text-slate-900"
                >
                  <span dir="auto" className="whitespace-pre-line">
                    <BidiText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Optional structured table */}
        {data.table && data.table.headers.length > 0 && data.table.rows.length > 0 && (
          <div className="px-3.5 py-3">
            {data.table.title && (
              <p
                dir="auto"
                className="mb-2 text-center text-[11px] font-extrabold text-slate-600"
              >
                {data.table.title}
              </p>
            )}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[260px] border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-900">
                  <tr>
                    {data.table.headers.map((header, i) => (
                      <th
                        key={i}
                        dir="auto"
                        className="border-b border-slate-200 px-3 py-2 text-center font-extrabold"
                      >
                        <BidiText text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.table.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/70">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          dir="auto"
                          className="px-3 py-2 text-center font-semibold text-slate-800"
                        >
                          <BidiText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tasks / Required questions */}
        {data.tasks && data.tasks.length > 0 && (
          <div className="bg-amber-50/70 px-4 py-3">
            <p className="mb-2 text-[11px] font-extrabold text-amber-900">
              المطلوب
            </p>
            <ol className="space-y-1.5">
              {data.tasks.map((task, idx) => (
                <li
                  key={idx}
                  className="flex flex-col items-center gap-1 rounded-lg border border-amber-200/90 bg-white px-3 py-2 text-center text-[13px] font-bold leading-6 text-slate-950 sm:flex-row sm:justify-center sm:gap-2"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-600 font-mono-num text-[11px] font-black text-white">
                    {idx + 1}
                  </span>
                  <span dir="auto" className="whitespace-pre-line">
                    <BidiText text={task} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Optional collapsible hint */}
        {data.hint && (
          <div className="px-4 py-2.5">
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100"
            >
              <Lightbulb size={13} className="shrink-0 text-amber-700" aria-hidden="true" />
              <span>{showHint ? "إخفاء التلميح" : "عرض التلميح"}</span>
            </button>
            {showHint && (
              <p
                dir="auto"
                className="mt-2 whitespace-pre-line rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-center text-xs font-semibold leading-6 text-amber-950"
              >
                <BidiText text={data.hint} />
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
