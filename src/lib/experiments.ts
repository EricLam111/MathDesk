export type PathKind = 'linear' | 'parabola';

export function pathPoint(kind: PathKind, k: number, x: number): [number, number] {
  return [x, kind === 'linear' ? k * x : k * x * x];
}

export function pathFunctionValue(kind: PathKind, k: number, x: number) {
  if (x === 0) return 0;
  return kind === 'linear' ? k / (1 + k * k) : (k * x) / (1 + k * k * x * x);
}

export function pathLimit(kind: PathKind, k: number) {
  return kind === 'linear' ? k / (1 + k * k) : 0;
}

export type RiemannFunctionId = 'square' | 'sine' | 'exp' | 'ln1p' | 'inv1p' | 'sqrt';
export type RiemannMethod = 'left' | 'right' | 'midpoint' | 'trapezoid';

export const riemannFunctions: Record<
  RiemannFunctionId,
  { label: string; fn: (x: number) => number; a: number; b: number; exact: number; maxY: number }
> = {
  square: { label: 'x²', fn: (x: number) => x * x, a: 0, b: 1, exact: 1 / 3, maxY: 1 },
  sine: { label: 'sin x', fn: Math.sin, a: 0, b: Math.PI, exact: 2, maxY: 1 },
  exp: { label: 'eˣ', fn: Math.exp, a: 0, b: 1, exact: Math.E - 1, maxY: Math.E },
  ln1p: { label: 'ln(1+x)', fn: (x: number) => Math.log(1 + x), a: 0, b: 1, exact: 2 * Math.LN2 - 1, maxY: Math.LN2 },
  inv1p: { label: '1/(1+x²)', fn: (x: number) => 1 / (1 + x * x), a: 0, b: 1, exact: Math.PI / 4, maxY: 1 },
  sqrt: { label: '√x', fn: Math.sqrt, a: 0, b: 1, exact: 2 / 3, maxY: 1 },
};

export function riemannSum(id: RiemannFunctionId, method: RiemannMethod, n: number) {
  const config = riemannFunctions[id];
  const h = (config.b - config.a) / n;
  if (method === 'trapezoid') {
    let sum = (config.fn(config.a) + config.fn(config.b)) / 2;
    for (let i = 1; i < n; i += 1) sum += config.fn(config.a + i * h);
    return sum * h;
  }
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const offset = method === 'left' ? 0 : method === 'right' ? 1 : 0.5;
    sum += config.fn(config.a + (i + offset) * h);
  }
  return sum * h;
}

export type TaylorFunctionId = 'sin' | 'cos' | 'exp' | 'ln1p' | 'tan' | 'binomial' | 'powerBase' | 'arctan';

export interface TaylorFunctionConfig {
  label: string;
  fn: (x: number, param?: number) => number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  sliderMin: number;
  sliderMax: number;
  radius: number | null;
}

export const taylorFunctions: Record<TaylorFunctionId, TaylorFunctionConfig> = {
  sin: { label: 'sin x', fn: (x) => Math.sin(x), minX: -6, maxX: 6, minY: -2, maxY: 2, sliderMin: -3, sliderMax: 3, radius: null },
  cos: { label: 'cos x', fn: (x) => Math.cos(x), minX: -6, maxX: 6, minY: -2, maxY: 2, sliderMin: -3, sliderMax: 3, radius: null },
  exp: { label: 'eˣ', fn: (x) => Math.exp(x), minX: -3, maxX: 3, minY: -2, maxY: 8, sliderMin: -2.5, sliderMax: 2.5, radius: null },
  ln1p: { label: 'ln(1+x)', fn: (x) => Math.log(1 + x), minX: -0.92, maxX: 2.2, minY: -2.8, maxY: 1.8, sliderMin: -0.85, sliderMax: 1.8, radius: 1 },
  tan: { label: 'tan x', fn: (x) => Math.tan(x), minX: -1.48, maxX: 1.48, minY: -5, maxY: 5, sliderMin: -1.35, sliderMax: 1.35, radius: Math.PI / 2 },
  binomial: { label: '(1+x)^α', fn: (x, alpha = 0.5) => (1 + x) ** alpha, minX: -0.92, maxX: 2.2, minY: -1, maxY: 4, sliderMin: -0.85, sliderMax: 1.8, radius: 1 },
  powerBase: { label: '(1+a)ˣ', fn: (x, a = 1) => (1 + a) ** x, minX: -3, maxX: 3, minY: -1, maxY: 8, sliderMin: -2.5, sliderMax: 2.5, radius: null },
  arctan: { label: 'arctan x', fn: (x) => Math.atan(x), minX: -2.2, maxX: 2.2, minY: -1.8, maxY: 1.8, sliderMin: -1.8, sliderMax: 1.8, radius: 1 },
};

const TAN_COEFFS: [number, number][] = [
  [1, 1],
  [3, 1 / 3],
  [5, 2 / 15],
  [7, 17 / 315],
  [9, 62 / 2835],
  [11, 1382 / 155925],
  [13, 21844 / 6081075],
  [15, 929569 / 638512875],
];

export function factorial(n: number) {
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

export function taylorApprox(id: TaylorFunctionId, x: number, order: number, param?: number) {
  let sum = 0;
  if (id === 'exp') {
    for (let k = 0; k <= order; k += 1) sum += x ** k / factorial(k);
    return sum;
  }
  if (id === 'sin' || id === 'cos') {
    const parity = id === 'sin' ? 1 : 0;
    for (let power = parity; power <= order; power += 2) {
      const index = (power - parity) / 2;
      sum += ((-1) ** index) * x ** power / factorial(power);
    }
    return sum;
  }
  if (id === 'ln1p') {
    for (let k = 1; k <= order; k += 1) {
      sum += ((-1) ** (k - 1)) * (x ** k) / k;
    }
    return sum;
  }
  if (id === 'tan') {
    for (const [power, coeff] of TAN_COEFFS) {
      if (power <= order) sum += coeff * x ** power;
    }
    return sum;
  }
  if (id === 'binomial') {
    const alpha = param ?? 0.5;
    let term = 1;
    sum = 1;
    for (let k = 1; k <= order; k += 1) {
      term *= ((alpha - (k - 1)) / k) * x;
      sum += term;
    }
    return sum;
  }
  if (id === 'powerBase') {
    const a = param ?? 1;
    const c = Math.log(1 + a);
    for (let k = 0; k <= order; k += 1) {
      sum += (c * x) ** k / factorial(k);
    }
    return sum;
  }
  for (let power = 1; power <= order; power += 2) {
    const idx = (power - 1) / 2;
    sum += ((-1) ** idx) * (x ** power) / power;
  }
  return sum;
}

export type FourierWave = 'square' | 'sawtooth' | 'triangle';

export function fourierTarget(wave: FourierWave, x: number) {
  if (wave === 'sawtooth') return x;
  if (wave === 'triangle') return Math.abs(x);
  if (x === 0 || Math.abs(Math.abs(x) - Math.PI) < 1e-10) return 0;
  return x > 0 ? 1 : -1;
}

export function fourierPartial(wave: FourierWave, x: number, order: number) {
  let sum = 0;
  if (wave === 'square') {
    for (let n = 1; n <= order; n += 2) sum += Math.sin(n * x) / n;
    return (4 / Math.PI) * sum;
  }
  if (wave === 'triangle') {
    for (let n = 1; n <= order; n += 2) sum += Math.cos(n * x) / (n * n);
    return Math.PI / 2 - (4 / Math.PI) * sum;
  }
  for (let n = 1; n <= order; n += 1) sum += ((-1) ** (n + 1)) * Math.sin(n * x) / n;
  return 2 * sum;
}
