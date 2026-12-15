import { describe, expect, it } from "vitest";
import { calculate, type Token } from "../src/engine/game/expression";

describe("fusion circuit calculation", () => {
  const cases: [Token[], number, string][] = [
    [[10, 1, -4, "(", 10, "×", 6, ")"], -229, "10 + 1 − 4 × (10 × 6)"],
    [[10, 1, -4, 0], 7, "10 + 1 − 4 + 0"],
    [[10, "×", -4], -40, "10 × (−4)"],
    [[10, "−", -4], 14, "10 − (−4)"],
    [[10, "+", -4], 6, "10 + (−4)"],
    [[10, "÷", 4, "×", 2], 5, "10 ÷ 4 × 2"],
    [[10, -3, "×", 6], -8, "10 − 3 × 6"],
    [["(", 10, -3, ")", "×", 6], 42, "(10 − 3) × 6"],
    [[10, "×", "(", 1, "+", 3, ")", 6], 46, "10 × (1 + 3) + 6"],
    [[2, "^", 3, "^", 2], 512, "2 ^ 3 ^ 2"],
    [[2, "^", -3], 0.125, "2 ^ (−3)"],
    [[2, "×", -3, "^", 2], 18, "2 × (−3) ^ 2"],
    [[10, 16, "log₂"], 14, "10 + log₂(16)"],
    [["(", 10, -6, ")", "√"], 2, "√((10 − 6))"],
    [[10, "÷", 2, "x²"], 2.5, "10 ÷ (2)²"],
    [[10, "+", -12, "|x|"], 22, "10 + |(−12)|"],
    [[0, "!"], 1, "0!"],
    [[1, "!"], 1, "1!"],
    [[0, 8, "!", "÷", 2], 20160, "0 + 8! ÷ 2"],
    [["(", 2, 3, ")", "!"], 120, "(2 + 3)!"],
    [[3, "!", "!"], 720, "(3!)!"],
    [[10, "−"], -10, "(−10)"],
    [[10, "−", "×", 3], -30, "(−10) × 3"],
    [[10, "×", "−", 3], -30, "10 × (−3)"],
    [[10, "−", "−", 4], 14, "10 − (−4)"],
    [[10, "×", "−", "(", 2, 3, ")"], -50, "10 × (−(2 + 3))"],
    [["(", 10, 3, ")", "−"], -13, "(−(10 + 3))"],
    [[4, "×", 5, "x²", "−"], -100, "4 × (−(5)²)"],
    [["−", 2, "^", 2], -4, "(−2 ^ 2)"]
  ];
  it.each(cases)("evaluates %j and renders the same formula", (input, value, formula) => {
    expect(calculate(input)).toEqual({ value, formula });
  });

  const invalid: Token[][] = [
    [],
    [10, "+"],
    [10, "÷", "×", 2],
    [10, ")"],
    ["(", 10],
    [10, "(", ")"],
    ["√", 1],
    ["!", 3],
    ["−"],
    [10, "×", "−"]
  ];
  it.each(invalid.map((tokens) => ({ tokens })))("detects incomplete syntax $tokens", ({ tokens }) => {
    expect(calculate(tokens)).toMatchObject({ value: null, syntaxError: true, error: expect.any(String) });
  });

  const undefinedCases: Token[][] = [
    [1, "÷", 0],
    [-1, "!"],
    [0.5, "!"],
    [171, "!"],
    [28000, "!"],
    [10, "×", -3, "!"],
    [0, "log₂"],
    [-1, "√"],
    [-1, "^", "(", 1, "÷", 2, ")"],
    [20, "^", 20, "^", 20]
  ];
  it.each(undefinedCases.map((tokens) => ({ tokens })))("avoids undefined results $tokens", ({ tokens }) => {
    expect(calculate(tokens)).toMatchObject({ value: null, error: expect.any(String) });
  });
});
