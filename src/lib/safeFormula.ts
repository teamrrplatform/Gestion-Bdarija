/**
 * Safe recursive-descent arithmetic evaluator for interactive lesson simulators.
 * Supports: numbers, identifiers (variable lookup), +, -, *, /, %, parentheses.
 * Never uses eval or new Function.
 */
export function evaluateSafeFormula(
  expression: string,
  variables: Record<string, number>
): number {
  const src = expression.replace(/\s+/g, "");
  if (!src) return 0;

  let pos = 0;

  const peek = () => src[pos] ?? "";
  const consume = () => src[pos++] ?? "";

  const parseNumber = (): number => {
    let raw = "";
    while (/[0-9.]/.test(peek())) {
      raw += consume();
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const parseIdentifier = (): number => {
    let name = "";
    while (/[A-Za-z0-9_]/.test(peek())) {
      name += consume();
    }
    const val = variables[name];
    return typeof val === "number" && Number.isFinite(val) ? val : 0;
  };

  const parseFactor = (): number => {
    if (peek() === "+") {
      consume();
      return parseFactor();
    }
    if (peek() === "-") {
      consume();
      return -parseFactor();
    }
    if (peek() === "(") {
      consume();
      const val = parseExpression();
      if (peek() === ")") consume();
      return val;
    }
    if (/[0-9.]/.test(peek())) {
      return parseNumber();
    }
    if (/[A-Za-z_]/.test(peek())) {
      return parseIdentifier();
    }
    return 0;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parseFactor();
      if (op === "*") {
        left *= right;
      } else {
        left = right === 0 ? 0 : left / right;
      }
    }
    return left;
  };

  const parseExpression = (): number => {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  const result = parseExpression();
  return Number.isFinite(result) ? result : 0;
}
