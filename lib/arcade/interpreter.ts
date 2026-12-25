import { initialState, isWall, move, type Direction, type State } from "./engine";
import type { Level } from "./levels";

type Token = { value: string; line: number };
type Expr = { kind: "literal"; value: number | boolean } | { kind: "variable"; name: string } |
  { kind: "call"; name: string } | { kind: "unary"; op: string; arg: Expr } |
  { kind: "binary"; op: string; left: Expr; right: Expr };
type Statement = { line: number } & (
  { kind: "declare"; name: string; value: Expr; constant: boolean } |
  { kind: "assign"; name: string; value?: Expr; change?: number } |
  { kind: "call"; name: string } |
  { kind: "if"; condition: Expr; yes: Statement[]; no: Statement[] } |
  { kind: "while"; condition: Expr; body: Statement[] } |
  { kind: "for"; init: Statement; condition: Expr; update: Statement; body: Statement[] } |
  { kind: "function"; name: string; body: Statement[] } | { kind: "break" });

const sensors = new Set(["isWallAhead", "hasKey", "isAtGoal", "isWallUp", "isWallDown", "isWallLeft", "isWallRight"]);
const moves = new Set(["moveUp", "moveDown", "moveLeft", "moveRight"]);
const reserved = new Set(["window", "document", "fetch", "eval", "Function", "constructor", "prototype", "__proto__", "globalThis", "process", "this", ...sensors, ...moves]);
function tokenize(source: string): Token[] {
  if (!source.trim() || source.length > 10000) throw new Error("Nhập từ 1 đến 10.000 ký tự code.");
  const tokens: Token[] = [];
  let i = 0, line = 1;
  while (i < source.length) {
    const rest = source.slice(i);
    if (source[i] === "\n") { line++; i++; continue; }
    if (/\s/.test(source[i])) { i++; continue; }
    if (rest.startsWith("//")) { while (i < source.length && source[i] !== "\n") i++; continue; }
    if (rest.startsWith("/*")) {
      const end = source.indexOf("*/", i + 2);
      if (end < 0) throw new Error(`Dòng ${line}: thiếu */ để kết thúc chú thích.`);
      line += source.slice(i, end + 2).split("\n").length - 1; i = end + 2; continue;
    }
    const value = rest.match(/^(?:[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|===|!==|==|!=|<=|>=|\+\+|--|&&|\|\||[{}();=+\-*\/%<>!])/ )?.[0];
    if (!value) throw new Error(`Dòng ${line}: ký tự '${source[i]}' không được hỗ trợ. Game chỉ chạy JavaScript giới hạn; không có chuỗi, mảng hay truy cập thuộc tính.`);
    tokens.push({ value, line }); i += value.length;
    if (tokens.length > 4000) throw new Error("Chương trình quá dài: tối đa 4.000 token.");
  }
  tokens.push({ value: "EOF", line }); return tokens;
}

class Parser {
  tokens: Token[]; index = 0; depth = 0;
  constructor(source: string) { this.tokens = tokenize(source); }
  peek() { return this.tokens[this.index]; }
  take() { return this.tokens[this.index++]; }
  eat(value: string) { if (this.peek().value === value) { this.index++; return true; } return false; }
  fail(message: string): never { throw new Error(`Dòng ${this.peek().line}: ${message}`); }
  expect(value: string) { if (!this.eat(value)) this.fail(`thiếu '${value}', nhận '${this.peek().value}'.`); }
  name() { const value = this.peek().value; if (!/^[A-Za-z_]\w*$/.test(value) || value === "EOF") this.fail("cần tên biến hoặc hàm."); this.take(); return value; }
  block(): Statement[] {
    this.expect("{");
    if (++this.depth > 32) this.fail("quá nhiều khối lồng nhau.");
    const body: Statement[] = [];
    while (!this.eat("}")) { if (this.peek().value === "EOF") this.fail("thiếu '}' kết thúc khối."); body.push(this.statement()); }
    this.depth--; return body;
  }
  simple(semicolon = true): Statement {
    const line = this.peek().line;
    let node: Statement;
    if (["let", "const"].includes(this.peek().value)) {
      const constant = this.take().value === "const", name = this.name();
      if (reserved.has(name)) this.fail("không được khai báo đè API game.");
      this.expect("="); node = { kind: "declare", name, constant, value: this.expression(), line };
    } else {
      const name = this.name();
      if (this.eat("(")) { this.expect(")"); node = { kind: "call", name, line }; }
      else if (this.eat("++")) node = { kind: "assign", name, change: 1, line };
      else if (this.eat("--")) node = { kind: "assign", name, change: -1, line };
      else { this.expect("="); node = { kind: "assign", name, value: this.expression(), line }; }
    }
    if (semicolon) this.expect(";");
    return node;
  }
  statement(): Statement {
    const line = this.peek().line;
    if (this.eat("function")) {
      if (this.depth > 0) this.fail("MVP chỉ hỗ trợ khai báo hàm ở cấp ngoài cùng.");
      const name = this.name(); if (reserved.has(name)) this.fail("không được khai báo đè API game.");
      this.expect("("); this.expect(")"); return { kind: "function", name, body: this.block(), line };
    }
    if (this.eat("if")) {
      this.expect("("); const condition = this.expression(); this.expect(")"); const yes = this.block();
      const no = this.eat("else") ? this.block() : []; return { kind: "if", condition, yes, no, line };
    }
    if (this.eat("while")) {
      this.expect("("); const condition = this.expression(); this.expect(")"); return { kind: "while", condition, body: this.block(), line };
    }
    if (this.eat("for")) {
      this.expect("("); const init = this.simple(); const condition = this.expression(); this.expect(";"); const update = this.simple(false); this.expect(")");
      if (init.kind !== "declare" || update.kind !== "assign") this.fail("for cần khai báo let và cập nhật biến đếm.");
      return { kind: "for", init, condition, update, body: this.block(), line };
    }
    if (this.eat("break")) { this.expect(";"); return { kind: "break", line }; }
    return this.simple();
  }
  expression(min = 0): Expr {
    if (++this.depth > 48) this.fail("biểu thức lồng nhau quá sâu.");
    const priority: Record<string, number> = { "||": 1, "&&": 2, "==": 3, "===": 3, "!=": 3, "!==": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6 };
    let left: Expr;
    if (["!", "-", "+"].includes(this.peek().value)) { const op = this.take().value; left = { kind: "unary", op, arg: this.expression(7) }; }
    else if (this.eat("(")) { left = this.expression(); this.expect(")"); }
    else if (/^\d/.test(this.peek().value)) left = { kind: "literal", value: Number(this.take().value) };
    else if (["true", "false"].includes(this.peek().value)) left = { kind: "literal", value: this.take().value === "true" };
    else { const name = this.name(); if (this.eat("(")) { this.expect(")"); left = { kind: "call", name }; } else left = { kind: "variable", name }; }
    while ((priority[this.peek().value] ?? -1) >= min) {
      const op = this.take().value; left = { kind: "binary", left, op, right: this.expression(priority[op] + 1) };
    }
    this.depth--; return left;
  }
  parse() { const nodes: Statement[] = []; while (this.peek().value !== "EOF") nodes.push(this.statement()); return nodes; }
}

type Value = number | boolean;
type Binding = { value: Value; constant: boolean };
export type Frame = { state: State; line: number };
export type Execution = { state: State; frames: Frame[]; error?: string };
class BreakSignal extends Error {}

export function* execute(level: Level, source: string): Generator<Frame, State> {
  const program = new Parser(source).parse();
  let state = initialState(level), budget = 6000, callDepth = 0, currentLine = 1;
  const global = new Map<string, Binding>();
  const functions = new Map<string, { body: Statement[]; scopes: Map<string, Binding>[] }>();
  function tick() { if (--budget < 0) throw new Error("Vòng lặp vô hạn hoặc quá nhiều phép tính: vượt giới hạn 6.000 thao tác."); }
  function find(scopes: Map<string, Binding>[], name: string) {
    for (const scope of [...scopes].reverse()) if (scope.has(name)) return scope.get(name)!;
    throw new Error(`Biến '${name}' chưa được khai báo.`);
  }
  function value(expr: Expr, scopes: Map<string, Binding>[]): Value {
    tick();
    if (expr.kind === "literal") return expr.value;
    if (expr.kind === "variable") return find(scopes, expr.name).value;
    if (expr.kind === "call") {
      if (!sensors.has(expr.name)) throw new Error(`'${expr.name}' không phải cảm biến được hỗ trợ.`);
      if (expr.name === "hasKey") return state.key;
      if (expr.name === "isAtGoal") return state.won;
      const dir = expr.name === "isWallAhead" ? state.facing : expr.name.slice(6) as Direction;
      return isWall(level, state, dir);
    }
    if (expr.kind === "unary") { const a = value(expr.arg, scopes); return expr.op === "!" ? !a : expr.op === "-" ? -Number(a) : Number(a); }
    const a = value(expr.left, scopes);
    if (expr.op === "&&") return Boolean(a) && Boolean(value(expr.right, scopes));
    if (expr.op === "||") return Boolean(a) || Boolean(value(expr.right, scopes));
    const b = value(expr.right, scopes);
    const x = Number(a), y = Number(b);
    switch (expr.op) {
      case "==": case "===": return a === b;
      case "!=": case "!==": return a !== b;
      case "<": return x < y; case ">": return x > y; case "<=": return x <= y; case ">=": return x >= y;
      case "+": return x + y; case "-": return x - y; case "*": return x * y;
      case "/": case "%": if (y === 0) throw new Error("Không thể chia cho 0."); return expr.op === "/" ? x / y : x % y;
      default: throw new Error("Toán tử không được hỗ trợ.");
    }
  }
  function* block(nodes: Statement[], scopes: Map<string, Binding>[], inLoop = false): Generator<Frame> {
    const local = new Map<string, Binding>(); const stack = [...scopes, local];
    for (const node of nodes) {
      if (state.won) return;
      tick(); currentLine = node.line;
      if (node.kind === "declare") {
        if (local.has(node.name)) throw new Error(`Biến '${node.name}' đã được khai báo.`);
        local.set(node.name, { value: value(node.value, stack), constant: node.constant });
      } else if (node.kind === "assign") {
        const binding = find(stack, node.name); if (binding.constant) throw new Error("Không thể thay đổi biến const.");
        binding.value = node.value ? value(node.value, stack) : Number(binding.value) + node.change!;
      } else if (node.kind === "call") {
        if (moves.has(node.name)) { state = move(level, state, node.name.slice(4) as Direction); yield { state, line: node.line }; }
        else if (sensors.has(node.name)) value({ kind: "call", name: node.name }, stack);
        else {
          const fn = functions.get(node.name); if (!fn) throw new Error(`Hàm '${node.name}' không được hỗ trợ hoặc chưa khai báo.`);
          if (++callDepth > 24) throw new Error("Gọi hàm quá sâu; kiểm tra đệ quy.");
          yield* block(fn.body, fn.scopes); callDepth--;
        }
      } else if (node.kind === "function") {
        if (functions.has(node.name)) throw new Error(`Hàm '${node.name}' đã được khai báo.`);
        functions.set(node.name, { body: node.body, scopes: stack });
      } else if (node.kind === "if") yield* block(value(node.condition, stack) ? node.yes : node.no, stack, inLoop);
      else if (node.kind === "break") { if (!inLoop) throw new Error("break chỉ dùng bên trong vòng lặp."); throw new BreakSignal(); }
      else {
        const loopScope = new Map<string, Binding>(); const loopStack = [...stack, loopScope];
        if (node.kind === "for" && node.init.kind === "declare") loopScope.set(node.init.name, { value: value(node.init.value, stack), constant: node.init.constant });
        while (!state.won && value(node.condition, loopStack)) {
          tick(); currentLine = node.line;
          try { yield* block(node.body, loopStack, true); } catch (error) { if (error instanceof BreakSignal) break; throw error; }
          if (node.kind === "for" && node.update.kind === "assign") {
            const binding = find(loopStack, node.update.name); if (binding.constant) throw new Error("Biến đếm for không được là const.");
            binding.value = node.update.value ? value(node.update.value, loopStack) : Number(binding.value) + node.update.change!;
          }
        }
      }
    }
  }
  // Only our AST is interpreted. No user code reaches the JavaScript runtime.
  try { yield* block(program, [global]); } catch (error) {
    throw new Error(`Dòng ${currentLine}: ${error instanceof Error ? error.message : "Lỗi thực thi."}`);
  }
  return state;
}

export function runGame(level: Level, source: string): Execution {
  const frames: Frame[] = []; let state = initialState(level);
  try {
    const iterator = execute(level, source);
    for (;;) { const next = iterator.next(); if (next.done) return { state: next.value, frames }; state = next.value.state; frames.push(next.value); }
  } catch (error) { return { state, frames, error: error instanceof Error ? error.message : "Không chạy được chương trình." }; }
}
