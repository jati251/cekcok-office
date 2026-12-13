import type { CellNumberFormat, SheetCell } from "@/types/office";

export type FormulaError =
  | "#CYCLE!"
  | "#DIV/0!"
  | "#VALUE!"
  | "#NAME?"
  | "#ERROR!";

export type EvaluatedValue = string | number;

const FORMULA_ERRORS = new Set<string>([
  "#CYCLE!",
  "#DIV/0!",
  "#VALUE!",
  "#NAME?",
  "#ERROR!",
]);

export function isFormulaError(val: unknown): val is FormulaError {
  return typeof val === "string" && FORMULA_ERRORS.has(val);
}

class EvalErrorSignal extends Error {
  readonly code: FormulaError;

  constructor(code: FormulaError) {
    super(code);
    this.code = code;
  }
}

/**
 * Convert 0-based column index to Excel column letters (0 -> "A", 25 -> "Z", 26 -> "AA").
 */
export function colIndexToLetter(index: number): string {
  if (index < 0 || !Number.isFinite(index)) return "A";
  let n = Math.floor(index);
  let result = "";
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Convert Excel column letters to 0-based column index ("A" -> 0, "AA" -> 26).
 */
export function colLetterToIndex(letters: string): number {
  const clean = letters.replace(/\$/g, "").toUpperCase();
  let result = 0;
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    result = result * 26 + (code - 64);
  }
  return result - 1;
}

/**
 * Convert 0-based row and col to canonical cell key ("A1").
 */
export function cellKey(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}

/**
 * Parse a cell key ("A1", "$B$12") into 0-based { row, col }.
 */
export function parseCellKey(key: string): { row: number; col: number } | null {
  const match = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(key.trim());
  if (!match) return null;
  const col = colLetterToIndex(match[1]);
  const row = Number.parseInt(match[2], 10) - 1;
  if (col < 0 || row < 0 || !Number.isFinite(row)) return null;
  return { row, col };
}

/**
 * Expand a cell range ("A1", "B3") into all canonical cell keys in row-major order.
 */
export function expandRange(startKey: string, endKey: string): string[] {
  const start = parseCellKey(startKey);
  const end = parseCellKey(endKey);
  if (!start || !end) return [];

  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);

  const keys: string[] = [];
  // Guard against accidental huge ranges
  const total = (maxRow - minRow + 1) * (maxCol - minCol + 1);
  if (total > 50_000) return [];

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      keys.push(cellKey(r, c));
    }
  }
  return keys;
}

// ============================================================================
// Tokenizer & Recursive Descent Parser
// ============================================================================

type TokenType =
  | "NUMBER"
  | "STRING"
  | "CELL"
  | "IDENT"
  | "OP"
  | "COMP"
  | "LPAREN"
  | "RPAREN"
  | "COMMA"
  | "COLON"
  | "EOF";

interface Token {
  type: TokenType;
  value: string;
}

const CELL_REF_REGEX = /^\$?[A-Za-z]{1,3}\$?[1-9]\d*$/;

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    // Whitespace
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }

    // String literal
    if (ch === '"') {
      i++;
      let str = "";
      while (i < len) {
        if (input[i] === '"') {
          if (i + 1 < len && input[i + 1] === '"') {
            str += '"';
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          str += input[i];
          i++;
        }
      }
      tokens.push({ type: "STRING", value: str });
      continue;
    }

    // Number literal
    if ((ch >= "0" && ch <= "9") || (ch === "." && i + 1 < len && input[i + 1] >= "0" && input[i + 1] <= "9")) {
      let numStr = "";
      let hasDot = false;
      while (i < len) {
        const c = input[i];
        if (c >= "0" && c <= "9") {
          numStr += c;
          i++;
        } else if (c === "." && !hasDot) {
          hasDot = true;
          numStr += c;
          i++;
        } else {
          break;
        }
      }
      // Optional percentage suffix (e.g. 15%)
      if (i < len && input[i] === "%") {
        i++;
        const num = Number.parseFloat(numStr) / 100;
        tokens.push({ type: "NUMBER", value: String(num) });
      } else {
        tokens.push({ type: "NUMBER", value: numStr });
      }
      continue;
    }

    // Multi-char comparison operators
    if (i + 1 < len) {
      const two = input.slice(i, i + 2);
      if (two === "<>" || two === "<=" || two === ">=" || two === "!=") {
        tokens.push({ type: "COMP", value: two === "!=" ? "<>" : two });
        i += 2;
        continue;
      }
    }

    // Single-char comparison operators
    if (ch === "=" || ch === "<" || ch === ">") {
      tokens.push({ type: "COMP", value: ch });
      i++;
      continue;
    }

    // Arithmetic / concat operators
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^" || ch === "&") {
      tokens.push({ type: "OP", value: ch });
      i++;
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "LPAREN", value: ch });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN", value: ch });
      i++;
      continue;
    }
    if (ch === "," || ch === ";") {
      tokens.push({ type: "COMMA", value: "," });
      i++;
      continue;
    }
    if (ch === ":") {
      tokens.push({ type: "COLON", value: ch });
      i++;
      continue;
    }

    // Identifiers & Cell references ($A$1, SUM, TRUE, etc.)
    if (
      (ch >= "A" && ch <= "Z") ||
      (ch >= "a" && ch <= "z") ||
      ch === "$" ||
      ch === "_"
    ) {
      let ident = "";
      while (i < len) {
        const c = input[i];
        if (
          (c >= "A" && c <= "Z") ||
          (c >= "a" && c <= "z") ||
          (c >= "0" && c <= "9") ||
          c === "$" ||
          c === "_"
        ) {
          ident += c;
          i++;
        } else {
          break;
        }
      }
      // Look ahead: if followed by '(', treat as function identifier
      let look = i;
      while (look < len && input[look] === " ") look++;
      const isCall = look < len && input[look] === "(";

      if (!isCall && CELL_REF_REGEX.test(ident)) {
        tokens.push({ type: "CELL", value: ident.toUpperCase() });
      } else {
        tokens.push({ type: "IDENT", value: ident.toUpperCase() });
      }
      continue;
    }

    throw new EvalErrorSignal("#ERROR!");
  }

  tokens.push({ type: "EOF", value: "" });
  return tokens;
}

type EvalResult = EvaluatedValue | boolean;

interface RangeArg {
  readonly kind: "range";
  readonly values: EvaluatedValue[];
}

type FuncArg = EvalResult | RangeArg;

function isRangeArg(arg: FuncArg): arg is RangeArg {
  return typeof arg === "object" && arg !== null && arg.kind === "range";
}

function toNumber(val: EvalResult): number {
  if (typeof val === "number") {
    if (!Number.isFinite(val)) throw new EvalErrorSignal("#VALUE!");
    return val;
  }
  if (typeof val === "boolean") return val ? 1 : 0;
  if (isFormulaError(val)) throw new EvalErrorSignal(val);
  const trimmed = val.trim();
  if (trimmed === "") return 0;
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    throw new EvalErrorSignal("#VALUE!");
  }
  return parsed;
}

function toBoolean(val: EvalResult): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val !== 0;
  if (isFormulaError(val)) throw new EvalErrorSignal(val);
  const upper = val.trim().toUpperCase();
  if (upper === "TRUE") return true;
  if (upper === "FALSE" || upper === "") return false;
  const num = Number(upper);
  if (!Number.isNaN(num)) return num !== 0;
  throw new EvalErrorSignal("#VALUE!");
}

function toDisplayString(val: EvalResult): string {
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (typeof val === "number") return String(val);
  return val;
}

function collectNumericValues(args: FuncArg[]): number[] {
  const nums: number[] = [];
  for (const arg of args) {
    if (isRangeArg(arg)) {
      for (const v of arg.values) {
        if (isFormulaError(v)) throw new EvalErrorSignal(v);
        if (typeof v === "number" && Number.isFinite(v)) {
          nums.push(v);
        } else if (typeof v === "string" && v.trim() !== "") {
          const parsed = Number(v.trim());
          if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
            nums.push(parsed);
          }
        }
      }
    } else {
      if (typeof arg === "string" && isFormulaError(arg)) {
        throw new EvalErrorSignal(arg);
      }
      if (typeof arg === "number" && Number.isFinite(arg)) {
        nums.push(arg);
      } else if (typeof arg === "boolean") {
        nums.push(arg ? 1 : 0);
      } else if (typeof arg === "string" && arg.trim() !== "") {
        const parsed = Number(arg.trim());
        if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
          nums.push(parsed);
        }
      }
    }
  }
  return nums;
}

function flattenAllValues(args: FuncArg[]): EvaluatedValue[] {
  const out: EvaluatedValue[] = [];
  for (const arg of args) {
    if (isRangeArg(arg)) {
      out.push(...arg.values);
    } else if (typeof arg === "boolean") {
      out.push(arg ? "TRUE" : "FALSE");
    } else {
      out.push(arg);
    }
  }
  return out;
}

function invokeFunction(name: string, args: FuncArg[]): EvalResult {
  switch (name) {
    case "SUM": {
      const nums = collectNumericValues(args);
      return nums.reduce((acc, n) => acc + n, 0);
    }
    case "AVERAGE":
    case "AVG": {
      const nums = collectNumericValues(args);
      if (nums.length === 0) throw new EvalErrorSignal("#DIV/0!");
      return nums.reduce((acc, n) => acc + n, 0) / nums.length;
    }
    case "MIN": {
      const nums = collectNumericValues(args);
      if (nums.length === 0) return 0;
      let minVal = nums[0];
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] < minVal) minVal = nums[i];
      }
      return minVal;
    }
    case "MAX": {
      const nums = collectNumericValues(args);
      if (nums.length === 0) return 0;
      let maxVal = nums[0];
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] > maxVal) maxVal = nums[i];
      }
      return maxVal;
    }
    case "COUNT": {
      return collectNumericValues(args).length;
    }
    case "COUNTA": {
      const vals = flattenAllValues(args);
      return vals.filter((v) => v !== "" && v !== undefined && v !== null).length;
    }
    case "MEDIAN": {
      const nums = collectNumericValues(args).sort((a, b) => a - b);
      if (nums.length === 0) throw new EvalErrorSignal("#VALUE!");
      const mid = Math.floor(nums.length / 2);
      return nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
    }
    case "PRODUCT": {
      const nums = collectNumericValues(args);
      if (nums.length === 0) return 0;
      return nums.reduce((acc, n) => acc * n, 1);
    }
    case "IF": {
      if (args.length < 2 || args.length > 3) throw new EvalErrorSignal("#ERROR!");
      const condArg = args[0];
      if (isRangeArg(condArg)) throw new EvalErrorSignal("#VALUE!");
      const condition = toBoolean(condArg);
      const chosen = condition ? args[1] : (args[2] ?? false);
      if (isRangeArg(chosen)) throw new EvalErrorSignal("#VALUE!");
      return chosen;
    }
    case "ROUND": {
      if (args.length < 1 || args.length > 2) throw new EvalErrorSignal("#ERROR!");
      const valArg = args[0];
      const digitsArg = args[1];
      if (isRangeArg(valArg) || (digitsArg && isRangeArg(digitsArg))) {
        throw new EvalErrorSignal("#VALUE!");
      }
      const n = toNumber(valArg);
      const digits = digitsArg !== undefined ? Math.trunc(toNumber(digitsArg)) : 0;
      const factor = 10 ** digits;
      return Math.round(n * factor) / factor;
    }
    case "FLOOR": {
      if (args.length < 1 || args.length > 2) throw new EvalErrorSignal("#ERROR!");
      const valArg = args[0];
      const sigArg = args[1];
      if (isRangeArg(valArg) || (sigArg && isRangeArg(sigArg))) {
        throw new EvalErrorSignal("#VALUE!");
      }
      const n = toNumber(valArg);
      const sig = sigArg !== undefined ? toNumber(sigArg) : 1;
      if (sig === 0) throw new EvalErrorSignal("#DIV/0!");
      return Math.floor(n / sig) * sig;
    }
    case "CEIL":
    case "CEILING": {
      if (args.length < 1 || args.length > 2) throw new EvalErrorSignal("#ERROR!");
      const valArg = args[0];
      const sigArg = args[1];
      if (isRangeArg(valArg) || (sigArg && isRangeArg(sigArg))) {
        throw new EvalErrorSignal("#VALUE!");
      }
      const n = toNumber(valArg);
      const sig = sigArg !== undefined ? toNumber(sigArg) : 1;
      if (sig === 0) throw new EvalErrorSignal("#DIV/0!");
      return Math.ceil(n / sig) * sig;
    }
    case "ABS": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      return Math.abs(toNumber(args[0]));
    }
    case "POWER": {
      if (args.length !== 2 || isRangeArg(args[0]) || isRangeArg(args[1])) {
        throw new EvalErrorSignal("#VALUE!");
      }
      const res = Math.pow(toNumber(args[0]), toNumber(args[1]));
      if (!Number.isFinite(res)) throw new EvalErrorSignal("#VALUE!");
      return res;
    }
    case "SQRT": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      const n = toNumber(args[0]);
      if (n < 0) throw new EvalErrorSignal("#VALUE!");
      return Math.sqrt(n);
    }
    case "CONCAT":
    case "CONCATENATE": {
      const vals = flattenAllValues(args);
      for (const v of vals) {
        if (isFormulaError(v)) throw new EvalErrorSignal(v);
      }
      return vals.map((v) => String(v)).join("");
    }
    case "UPPER": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      const s = toDisplayString(args[0]);
      if (isFormulaError(s)) throw new EvalErrorSignal(s);
      return s.toUpperCase();
    }
    case "LOWER": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      const s = toDisplayString(args[0]);
      if (isFormulaError(s)) throw new EvalErrorSignal(s);
      return s.toLowerCase();
    }
    case "LEN": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      const s = toDisplayString(args[0]);
      if (isFormulaError(s)) throw new EvalErrorSignal(s);
      return s.length;
    }
    case "TRIM": {
      if (args.length !== 1 || isRangeArg(args[0])) throw new EvalErrorSignal("#VALUE!");
      const s = toDisplayString(args[0]);
      if (isFormulaError(s)) throw new EvalErrorSignal(s);
      return s.trim().replace(/\s+/g, " ");
    }
    case "TODAY": {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
    case "NOW": {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      const hh = String(now.getHours()).padStart(2, "0");
      const min = String(now.getMinutes()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
    }
    default:
      throw new EvalErrorSignal("#NAME?");
  }
}

class FormulaParser {
  private readonly tokens: Token[];
  private pos = 0;
  private readonly resolveCell: (key: string) => EvaluatedValue;

  constructor(tokens: Token[], resolveCell: (key: string) => EvaluatedValue) {
    this.tokens = tokens;
    this.resolveCell = resolveCell;
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? { type: "EOF", value: "" };
  }

  private consume(): Token {
    const tok = this.peek();
    this.pos++;
    return tok;
  }

  parse(): EvalResult {
    const result = this.parseComparison();
    if (this.peek().type !== "EOF") {
      throw new EvalErrorSignal("#ERROR!");
    }
    return result;
  }

  private parseComparison(): EvalResult {
    let left = this.parseConcat();
    while (this.peek().type === "COMP") {
      const op = this.consume().value;
      const right = this.parseConcat();
      left = this.compareValues(left, right, op);
    }
    return left;
  }

  private compareValues(left: EvalResult, right: EvalResult, op: string): boolean {
    if (typeof left === "string" && isFormulaError(left)) {
      throw new EvalErrorSignal(left);
    }
    if (typeof right === "string" && isFormulaError(right)) {
      throw new EvalErrorSignal(right);
    }

    let cmp: number;
    if (typeof left === "number" && typeof right === "number") {
      cmp = left - right;
    } else if (typeof left === "boolean" && typeof right === "boolean") {
      cmp = Number(left) - Number(right);
    } else {
      const lNum = typeof left === "number" ? left : Number(left);
      const rNum = typeof right === "number" ? right : Number(right);
      if (
        left !== "" &&
        right !== "" &&
        typeof left !== "boolean" &&
        typeof right !== "boolean" &&
        !Number.isNaN(lNum) &&
        !Number.isNaN(rNum)
      ) {
        cmp = lNum - rNum;
      } else {
        const lStr = toDisplayString(left).toLowerCase();
        const rStr = toDisplayString(right).toLowerCase();
        cmp = lStr < rStr ? -1 : lStr > rStr ? 1 : 0;
      }
    }

    switch (op) {
      case "=":
        return cmp === 0;
      case "<>":
        return cmp !== 0;
      case "<":
        return cmp < 0;
      case "<=":
        return cmp <= 0;
      case ">":
        return cmp > 0;
      case ">=":
        return cmp >= 0;
      default:
        throw new EvalErrorSignal("#ERROR!");
    }
  }

  private parseConcat(): EvalResult {
    let left = this.parseAdditive();
    while (this.peek().type === "OP" && this.peek().value === "&") {
      this.consume();
      const right = this.parseAdditive();
      left = toDisplayString(left) + toDisplayString(right);
    }
    return left;
  }

  private parseAdditive(): EvalResult {
    let left = this.parseMultiplicative();
    while (
      this.peek().type === "OP" &&
      (this.peek().value === "+" || this.peek().value === "-")
    ) {
      const op = this.consume().value;
      const right = this.parseMultiplicative();
      const a = toNumber(left);
      const b = toNumber(right);
      left = op === "+" ? a + b : a - b;
    }
    return left;
  }

  private parseMultiplicative(): EvalResult {
    let left = this.parsePower();
    while (
      this.peek().type === "OP" &&
      (this.peek().value === "*" || this.peek().value === "/")
    ) {
      const op = this.consume().value;
      const right = this.parsePower();
      const a = toNumber(left);
      const b = toNumber(right);
      if (op === "/") {
        if (b === 0) throw new EvalErrorSignal("#DIV/0!");
        left = a / b;
      } else {
        left = a * b;
      }
    }
    return left;
  }

  private parsePower(): EvalResult {
    const base = this.parseUnary();
    if (this.peek().type === "OP" && this.peek().value === "^") {
      this.consume();
      const exp = this.parsePower();
      const res = Math.pow(toNumber(base), toNumber(exp));
      if (!Number.isFinite(res)) throw new EvalErrorSignal("#VALUE!");
      return res;
    }
    return base;
  }

  private parseUnary(): EvalResult {
    if (
      this.peek().type === "OP" &&
      (this.peek().value === "-" || this.peek().value === "+")
    ) {
      const op = this.consume().value;
      const val = this.parseUnary();
      const num = toNumber(val);
      return op === "-" ? -num : num;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): EvalResult {
    const tok = this.peek();

    if (tok.type === "NUMBER") {
      this.consume();
      return Number.parseFloat(tok.value);
    }

    if (tok.type === "STRING") {
      this.consume();
      return tok.value;
    }

    if (tok.type === "LPAREN") {
      this.consume();
      const val = this.parseComparison();
      if (this.peek().type !== "RPAREN") {
        throw new EvalErrorSignal("#ERROR!");
      }
      this.consume();
      return val;
    }

    if (tok.type === "CELL") {
      this.consume();
      const canonical = tok.value.replace(/\$/g, "");
      const val = this.resolveCell(canonical);
      if (isFormulaError(val)) throw new EvalErrorSignal(val);
      return val;
    }

    if (tok.type === "IDENT") {
      this.consume();
      if (this.peek().type === "LPAREN") {
        return this.parseFunctionCall(tok.value);
      }
      if (tok.value === "TRUE") return true;
      if (tok.value === "FALSE") return false;
      throw new EvalErrorSignal("#NAME?");
    }

    throw new EvalErrorSignal("#ERROR!");
  }

  private parseFunctionCall(funcName: string): EvalResult {
    this.consume(); // '('
    const args: FuncArg[] = [];

    if (this.peek().type !== "RPAREN") {
      while (true) {
        // Check for cell range like A1:B10
        if (
          this.peek(0).type === "CELL" &&
          this.peek(1).type === "COLON" &&
          this.peek(2).type === "CELL"
        ) {
          const startCell = this.consume().value.replace(/\$/g, "");
          this.consume(); // ':'
          const endCell = this.consume().value.replace(/\$/g, "");
          const keys = expandRange(startCell, endCell);
          const values = keys.map((k) => this.resolveCell(k));
          args.push({ kind: "range", values });
        } else {
          args.push(this.parseComparison());
        }

        if (this.peek().type === "COMMA") {
          this.consume();
        } else {
          break;
        }
      }
    }

    if (this.peek().type !== "RPAREN") {
      throw new EvalErrorSignal("#ERROR!");
    }
    this.consume(); // ')'

    return invokeFunction(funcName, args);
  }
}

// ============================================================================
// Public Evaluation & Formatting API
// ============================================================================

function parseRawLiteral(raw: string): EvaluatedValue {
  const trimmed = raw.trim();
  if (trimmed === "") return "";
  // Numeric literal (avoid converting things like leading-zero IDs if desired, or standard number)
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  // Percentage input like "12.5%"
  if (/^-?\d+(\.\d+)?%$/.test(trimmed)) {
    const num = Number(trimmed.slice(0, -1)) / 100;
    if (Number.isFinite(num)) return num;
  }
  return raw;
}

/**
 * Evaluate a single cell with cycle detection and optional shared memoization.
 */
export function evaluateCell(
  key: string,
  cells: Record<string, SheetCell>,
  memo: Map<string, EvaluatedValue> = new Map(),
  visiting: Set<string> = new Set()
): EvaluatedValue {
  const canonical = key.replace(/\$/g, "").toUpperCase();
  if (memo.has(canonical)) {
    return memo.get(canonical) ?? "";
  }

  const cell = cells[canonical];
  if (!cell || cell.raw === "") {
    memo.set(canonical, "");
    return "";
  }

  const raw = cell.raw;
  if (!raw.startsWith("=")) {
    const lit = parseRawLiteral(raw);
    memo.set(canonical, lit);
    return lit;
  }

  if (visiting.has(canonical)) {
    return "#CYCLE!";
  }

  visiting.add(canonical);
  let evaluated: EvaluatedValue;

  try {
    const expr = raw.slice(1).trim();
    if (expr === "") {
      evaluated = "";
    } else {
      const tokens = tokenize(expr);
      const parser = new FormulaParser(tokens, (refKey) =>
        evaluateCell(refKey, cells, memo, visiting)
      );
      const result = parser.parse();
      if (typeof result === "boolean") {
        evaluated = result ? "TRUE" : "FALSE";
      } else if (typeof result === "number") {
        // Normalize floating-point artifacts (e.g., 0.1 + 0.2)
        evaluated = Number.isFinite(result)
          ? Math.abs(result) < 1e-12
            ? 0
            : Number(result.toPrecision(12))
          : "#VALUE!";
      } else {
        evaluated = result;
      }
    }
  } catch (err) {
    if (err instanceof EvalErrorSignal) {
      evaluated = err.code;
    } else {
      evaluated = "#ERROR!";
    }
  } finally {
    visiting.delete(canonical);
  }

  memo.set(canonical, evaluated);
  return evaluated;
}

/**
 * Evaluate all cells in a worksheet using a shared memoization table.
 */
export function evaluateSheet(
  cells: Record<string, SheetCell>
): Record<string, EvaluatedValue> {
  const memo = new Map<string, EvaluatedValue>();
  const result: Record<string, EvaluatedValue> = {};

  for (const key of Object.keys(cells)) {
    result[key] = evaluateCell(key, cells, memo, new Set());
  }

  return result;
}

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const idrFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format an evaluated cell value according to its CellNumberFormat.
 */
export function formatCellValue(
  value: string | number,
  format: CellNumberFormat = "general"
): string {
  if (value === "" || value === undefined || value === null) return "";
  if (typeof value === "string" && isFormulaError(value)) return value;

  const num =
    typeof value === "number"
      ? value
      : value.trim() !== "" && !Number.isNaN(Number(value))
        ? Number(value)
        : null;

  switch (format) {
    case "general": {
      if (typeof value === "number") {
        return Number.isInteger(value)
          ? String(value)
          : String(Number(value.toPrecision(10)));
      }
      return value;
    }
    case "number": {
      if (num === null) return String(value);
      return numberFormatter.format(num);
    }
    case "currency-usd": {
      if (num === null) return String(value);
      return usdFormatter.format(num);
    }
    case "currency-idr": {
      if (num === null) return String(value);
      const sign = num < 0 ? "-" : "";
      return `${sign}Rp ${idrFormatter.format(Math.abs(Math.round(num)))}`;
    }
    case "percent": {
      if (num === null) return String(value);
      const pct = num * 100;
      const formatted = Number.isInteger(pct)
        ? String(pct)
        : pct.toFixed(1).replace(/\.0$/, "");
      return `${formatted}%`;
    }
    case "date": {
      if (typeof value === "string") {
        const parsed = Date.parse(value);
        if (!Number.isNaN(parsed)) {
          const d = new Date(parsed);
          return d.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        }
        return value;
      }
      if (typeof value === "number" && value > 0) {
        // Handle Excel serial date (days since 1899-12-30)
        const excelEpoch = Date.UTC(1899, 11, 30);
        const ms = value > 1_000_000_000 ? value : excelEpoch + value * 86_400_000;
        const d = new Date(ms);
        if (!Number.isNaN(d.getTime())) {
          return d.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        }
      }
      return String(value);
    }
    default:
      return String(value);
  }
}
