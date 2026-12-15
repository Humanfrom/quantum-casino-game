export const binary = ["−", "×", "÷", "^"] as const;
export const unary = ["log₂", "√", "x²", "|x|", "!"] as const;
type Binary = (typeof binary)[number];
type Unary = (typeof unary)[number];
export type Card = number | Binary | Unary;
export type Bracket = "(" | ")";
// Addition is generated between adjacent numbers, never dealt as a card.
export type Token = Card | Bracket | "+";

export const cardType = (card: Card) => (typeof card === "number" ? "number" : isBinary(card) ? "binary" : "unary");
export const label = (card: Card) =>
  typeof card === "number" ? (card > 0 ? "+" : card < 0 ? "−" : "") + Math.abs(card) : card;

export const formatNumber = (value: number) =>
  Number.isFinite(value) ? String(Number(value.toPrecision(10))).replace("-", "−") : "—";

export const rangeParts = (min: number, max: number) =>
  [formatNumber(min), min < 0 ? "…" : "–", formatNumber(max)] as const;

export const formatRange = (min: number, max: number) => rangeParts(min, max).join("");

const precedence = { "+": 1, "−": 1, "×": 2, "÷": 2, "^": 3 };
const isBinary = (t: Token): t is Binary | "+" => Object.hasOwn(precedence, t);
const isUnary = (t: Token): t is Unary => unary.some((op) => op === t);

// A signed card on its own adds its value. After an operator it is a literal operand.
function expand(tokens: Token[]) {
  const result: Token[] = [];
  let hasOperand = false;
  for (let token of tokens) {
    if (hasOperand && typeof token === "number") {
      result.push(token < 0 ? "−" : "+");
      token = Math.abs(token);
    } else if (hasOperand && token === "(") result.push("×");
    result.push(token);
    hasOperand = token === ")" || isUnary(token) || typeof token === "number";
  }
  return result;
}

type Term = { value: number; text: string };
export type Calculation = {
  formula: string;
  value: number | null;
  error?: string;
  warning?: string;
  syntaxError?: boolean;
};

const literal = (n: number) => (n < 0 ? "(−" + Math.abs(n) + ")" : String(n));

export function calculate(tokens: Token[]): Calculation {
  const input = expand(tokens);
  let cursor = 0;
  let domainError = "";
  const check = (value: number, message = "Результат вне допустимого диапазона") => {
    if (!Number.isFinite(value)) domainError ||= message;
    return value;
  };

  function apply(op: Binary | "+", a: number, b: number): number {
    switch (op) {
      case "+":
        return check(a + b);
      case "−":
        return check(a - b);
      case "×":
        return check(a * b);
      case "÷":
        return check(a / b, b === 0 ? "Делить на ноль нельзя" : undefined);
      case "^":
        return check(a ** b, "Эта степень не даёт конечного действительного числа");
    }
  }

  // A minus between operands subtracts. Without a right operand it acts
  // like the other postfix cards, e.g. [10][−][×][3] gives (−10) × 3.
  function postfixMinus() {
    if (input[cursor] !== "−") return false;
    let next = cursor + 1;
    while (input[next] === "−") next++;
    return typeof input[next] !== "number" && input[next] !== "(";
  }

  function negate(term: Term): Term {
    return { value: -term.value, text: "(−" + term.text + ")" };
  }

  function primary(): Term {
    const token = input[cursor++];
    // In operand position a prefix minus binds after exponentiation.
    if (token === "−") return negate(expression(precedence["^"]));
    let term: Term;
    if (typeof token === "number") term = { value: token, text: literal(token) };
    else if (token === "(") {
      const sub = expression(1);
      if (input[cursor++] !== ")") throw new Error("Закройте скобку");
      term = { value: sub.value, text: "(" + sub.text + ")" };
    } else throw new Error("Добавьте число после знака или открывающей скобки");

    while (isUnary(input[cursor]) || postfixMinus()) {
      const op = input[cursor++];
      const { value, text }: Term = term;
      switch (op) {
        case "−":
          term = negate(term);
          break;
        case "!": {
          let product = 1;
          if (!Number.isInteger(value) || value < 0) {
            product = check(NaN, "Факториал определён только для целых неотрицательных чисел");
          } else if (value > 170) {
            product = check(Infinity, "Слишком большой факториал. Максимальный аргумент — 170");
          } else {
            for (let i = 2; i <= value; i++) product *= i;
          }
          term = { value: product, text: (text.endsWith("!") ? "(" + text + ")" : text) + "!" };
          break;
        }
        case "√":
          term = { value: check(Math.sqrt(value), "Корень из отрицательного числа"), text: "√(" + text + ")" };
          break;
        case "log₂":
          term = {
            value: check(Math.log2(value), "Для логарифма нужно положительное число"),
            text: "log₂(" + text + ")"
          };
          break;
        case "x²":
          term = { value: check(value ** 2), text: "(" + text + ")²" };
          break;
        case "|x|":
          term = { value: Math.abs(value), text: "|" + text + "|" };
          break;
      }
    }
    return term;
  }

  function expression(min: number): Term {
    let left = primary();
    while (cursor < input.length) {
      const op = input[cursor];
      if (!isBinary(op) || precedence[op] < min) break;
      cursor++;
      // Exponentiation associates to the right.
      const right = expression(precedence[op] + (op === "^" ? 0 : 1));
      left = { value: apply(op, left.value, right.value), text: [left.text, op, right.text].join(" ") };
    }
    return left;
  }
  try {
    const result = expression(1);
    if (cursor !== input.length) throw new Error("Лишняя закрывающая скобка");
    return domainError
      ? { formula: result.text, value: null, error: domainError }
      : { formula: result.text, value: result.value };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      formula: input.map((t) => (typeof t === "number" ? literal(t) : t)).join(" "),
      value: null,
      error: error.message,
      syntaxError: true
    };
  }
}
