export type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'neg'; arg: ExprNode }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { kind: 'call'; fn: string; args: ExprNode[] };

export interface CompiledExpr {
  source: string;
  root: ExprNode;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  sinh: (x) => Math.sinh(x),
  cosh: (x) => Math.cosh(x),
  tanh: (x) => Math.tanh(x),
  exp: (x) => Math.exp(x),
  ln: (x) => (x > 0 ? Math.log(x) : Number.NaN),
  log: (x) => (x > 0 ? Math.log(x) : Number.NaN),
  log10: (x) => (x > 0 ? Math.log10(x) : Number.NaN),
  sqrt: (x) => (x >= 0 ? Math.sqrt(x) : Number.NaN),
  cbrt: (x) => Math.cbrt(x),
  abs: (x) => Math.abs(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  sign: (x) => Math.sign(x),
  max: (...args) => (args.length > 0 ? Math.max(...args) : Number.NaN),
  min: (...args) => (args.length > 0 ? Math.min(...args) : Number.NaN),
};

const ALLOWED_VARS = new Set(['x', 'y', 't', 'theta', 'a', 'b', 'c', 'k', 'm', 'n']);

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'bar' }
  | { type: 'comma' };

function tokenize(raw: string): Token[] {
  const input = raw.trim().replace(/π/g, 'pi').replace(/θ/g, 'theta').replace(/·/g, '*').replace(/×/g, '*');
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dots = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dots += 1;
        if (dots > 1) throw new Error(`数字格式有误：${numStr}.`);
        numStr += input[i];
        i += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error(`无效数字：${numStr}`);
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '|') {
      tokens.push({ type: 'bar' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }
    throw new Error(`不支持的字符「${ch}」`);
  }

  // Insert implicit multiplication tokens where mathematically standard:
  // e.g. 2x, 2(x+1), (x+1)(x-1), x sin(x), a x, x pi
  const out: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const cur = tokens[idx];
    const prev = out[out.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.type === 'num'
        || prev.type === 'rparen'
        || (prev.type === 'ident' && !FUNCTIONS[prev.value]);
      const curStartsAtom =
        cur.type === 'num'
        || cur.type === 'ident'
        || cur.type === 'lparen';
      if (prevEndsAtom && curStartsAtom) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

class Parser {
  private readonly tokens: Token[];
  private pos = 0;
  private absDepth = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    this.pos += 1;
    return tok;
  }

  parse(): ExprNode {
    if (this.tokens.length === 0) throw new Error('请输入数学表达式');
    const node = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error('表达式存在多余符号或括号不匹配');
    }
    return node;
  }

  private parseAddSub(): ExprNode {
    let left = this.parseMulDiv();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseMulDiv();
        left = { kind: 'bin', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseMulDiv(): ExprNode {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.consume();
        const right = this.parseUnary();
        left = { kind: 'bin', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): ExprNode {
    const tok = this.peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const arg = this.parseUnary();
      return tok.value === '-' ? { kind: 'neg', arg } : arg;
    }
    return this.parsePower();
  }

  private parsePower(): ExprNode {
    const base = this.parsePrimary();
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      return { kind: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePrimary(): ExprNode {
    const tok = this.peek();
    if (!tok) throw new Error('表达式不完整');

    if (tok.type === 'num') {
      this.consume();
      return { kind: 'num', value: tok.value };
    }

    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      const close = this.peek();
      if (close?.type !== 'rparen') throw new Error('缺少右括号 )');
      this.consume();
      return inner;
    }

    if (tok.type === 'bar') {
      this.consume();
      this.absDepth += 1;
      const inner = this.parseAddSub();
      this.absDepth -= 1;
      const close = this.peek();
      if (close?.type !== 'bar') throw new Error('绝对值竖线 |...| 未闭合');
      this.consume();
      return { kind: 'call', fn: 'abs', args: [inner] };
    }

    if (tok.type === 'ident') {
      this.consume();
      const name = tok.value;
      if (FUNCTIONS[name]) {
        const next = this.peek();
        if (next?.type === 'lparen') {
          this.consume();
          const args: ExprNode[] = [];
          if (this.peek()?.type !== 'rparen') {
            args.push(this.parseAddSub());
            while (this.peek()?.type === 'comma') {
              this.consume();
              args.push(this.parseAddSub());
            }
          }
          if (this.peek()?.type !== 'rparen') throw new Error(`函数 ${name}(...) 缺少右括号`);
          this.consume();
          if ((name !== 'max' && name !== 'min') && args.length !== 1) {
            throw new Error(`函数 ${name} 需要 1 个参数`);
          }
          if ((name === 'max' || name === 'min') && args.length < 2) {
            throw new Error(`函数 ${name} 至少需要 2 个参数`);
          }
          return { kind: 'call', fn: name, args };
        }
        // Allow shorthand like sin x
        const arg = this.parseUnary();
        return { kind: 'call', fn: name, args: [arg] };
      }
      if (name in CONSTANTS) {
        return { kind: 'num', value: CONSTANTS[name] };
      }
      if (ALLOWED_VARS.has(name)) {
        return { kind: 'var', name };
      }
      throw new Error(`未知标识符「${name}」（支持变量 x, y, t, theta 及参数 a, b, c, k）`);
    }

    throw new Error('语法错误，请检查运算符或括号');
  }
}

export function compileExpression(input: string): { ok: true; expr: CompiledExpr } | { ok: false; error: string } {
  try {
    const tokens = tokenize(input);
    const parser = new Parser(tokens);
    const root = parser.parse();
    return { ok: true, expr: { source: input.trim(), root } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '表达式解析失败' };
  }
}

function evalNode(node: ExprNode, vars: Record<string, number>): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var':
      return vars[node.name] ?? 0;
    case 'neg':
      return -evalNode(node.arg, vars);
    case 'bin': {
      const l = evalNode(node.left, vars);
      const r = evalNode(node.right, vars);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return Math.abs(r) < 1e-15 ? Number.NaN : l / r;
        case '^':
          return l ** r;
      }
    }
    case 'call': {
      const fn = FUNCTIONS[node.fn];
      if (!fn) return Number.NaN;
      const args = node.args.map((a) => evalNode(a, vars));
      return fn(...args);
    }
  }
}

export function evaluateExpression(expr: CompiledExpr, vars: Record<string, number>): number {
  const val = evalNode(expr.root, vars);
  return Number.isFinite(val) ? val : Number.NaN;
}

export function numericalDerivative(
  expr: CompiledExpr,
  x: number,
  vars: Record<string, number>,
  h = 1e-5,
): number {
  const yPlus = evaluateExpression(expr, { ...vars, x: x + h });
  const yMinus = evaluateExpression(expr, { ...vars, x: x - h });
  if (!Number.isFinite(yPlus) || !Number.isFinite(yMinus)) return Number.NaN;
  const slope = (yPlus - yMinus) / (2 * h);
  return Number.isFinite(slope) ? slope : Number.NaN;
}

export function simpsonIntegral(
  expr: CompiledExpr,
  a: number,
  b: number,
  vars: Record<string, number>,
  steps = 200,
): number {
  if (a === b) return 0;
  const sign = a < b ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = Math.max(2, steps % 2 === 0 ? steps : steps + 1);
  const h = (hi - lo) / n;
  let sum = 0;

  for (let i = 0; i <= n; i += 1) {
    const x = lo + i * h;
    const y = evaluateExpression(expr, { ...vars, x });
    if (!Number.isFinite(y)) return Number.NaN;
    const weight = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * y;
  }
  return sign * (sum * h) / 3;
}

function bisectRoot(
  fn: (x: number) => number,
  lo: number,
  hi: number,
  iterations = 28,
): number | null {
  let a = lo;
  let b = hi;
  let fa = fn(a);
  let fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa * fb > 0) return null;

  for (let i = 0; i < iterations; i += 1) {
    const mid = (a + b) * 0.5;
    const fm = fn(mid);
    if (!Number.isFinite(fm)) return null;
    if (Math.abs(fm) < 1e-12) return mid;
    if (fa * fm <= 0) {
      b = mid;
      fb = fm;
    } else {
      a = mid;
      fa = fm;
    }
  }
  const root = (a + b) * 0.5;
  const fr = fn(root);
  // Reject poles/discontinuities where function value jumps wildly instead of crossing 0 smoothly.
  if (!Number.isFinite(fr) || Math.abs(fr) > 0.05) return null;
  return root;
}

export function findRootsInRange(
  expr: CompiledExpr,
  xMin: number,
  xMax: number,
  vars: Record<string, number>,
  samples = 240,
): number[] {
  const fn = (x: number) => evaluateExpression(expr, { ...vars, x });
  const roots: number[] = [];
  const dx = (xMax - xMin) / samples;

  let prevX = xMin;
  let prevY = fn(prevX);
  for (let i = 1; i <= samples; i += 1) {
    const curX = xMin + i * dx;
    const curY = fn(curX);
    if (Number.isFinite(prevY) && Number.isFinite(curY)) {
      if (Math.abs(curY) < 1e-9) {
        roots.push(curX);
      } else if (prevY * curY < 0 && Math.abs(curY - prevY) < 20) {
        const root = bisectRoot(fn, prevX, curX);
        if (root !== null) roots.push(root);
      }
    }
    prevX = curX;
    prevY = curY;
  }

  return roots.filter((r, idx) => idx === 0 || Math.abs(r - roots[idx - 1]) > dx * 1.5);
}

export function findExtremaInRange(
  expr: CompiledExpr,
  xMin: number,
  xMax: number,
  vars: Record<string, number>,
  samples = 220,
): { x: number; y: number; kind: 'max' | 'min' }[] {
  const fp = (x: number) => numericalDerivative(expr, x, vars, 1e-4);
  const extrema: { x: number; y: number; kind: 'max' | 'min' }[] = [];
  const dx = (xMax - xMin) / samples;

  let prevX = xMin;
  let prevD = fp(prevX);
  for (let i = 1; i <= samples; i += 1) {
    const curX = xMin + i * dx;
    const curD = fp(curX);
    if (Number.isFinite(prevD) && Number.isFinite(curD) && prevD * curD < 0 && Math.abs(curD - prevD) < 50) {
      const root = bisectRoot(fp, prevX, curX, 24);
      if (root !== null) {
        const y = evaluateExpression(expr, { ...vars, x: root });
        if (Number.isFinite(y)) {
          const kind = prevD > 0 && curD < 0 ? 'max' : 'min';
          if (extrema.length === 0 || Math.abs(root - extrema[extrema.length - 1].x) > dx * 1.5) {
            extrema.push({ x: root, y, kind });
          }
        }
      }
    }
    prevX = curX;
    prevD = curD;
  }
  return extrema;
}
