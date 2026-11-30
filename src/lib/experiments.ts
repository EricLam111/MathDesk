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

export type RiemannFunctionId = 'square' | 'sine' | 'exp';
export type RiemannMethod = 'left' | 'right' | 'midpoint' | 'trapezoid';

export const riemannFunctions = {
  square: { label: 'x²', fn: (x: number) => x * x, a: 0, b: 1, exact: 1 / 3, maxY: 1 },
  sine: { label: 'sin x', fn: Math.sin, a: 0, b: Math.PI, exact: 2, maxY: 1 },
  exp: { label: 'eˣ', fn: Math.exp, a: 0, b: 1, exact: Math.E - 1, maxY: Math.E },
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

export type TaylorFunctionId = 'sin' | 'cos' | 'exp';

export const taylorFunctions = {
  sin: { label: 'sin x', fn: Math.sin, minX: -6, maxX: 6, minY: -2, maxY: 2 },
  cos: { label: 'cos x', fn: Math.cos, minX: -6, maxX: 6, minY: -2, maxY: 2 },
  exp: { label: 'eˣ', fn: Math.exp, minX: -3, maxX: 3, minY: -2, maxY: 8 },
};

export function factorial(n: number) {
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

export function taylorApprox(id: TaylorFunctionId, x: number, order: number) {
  let sum = 0;
  if (id === 'exp') {
    for (let k = 0; k <= order; k += 1) sum += x ** k / factorial(k);
    return sum;
  }
  const parity = id === 'sin' ? 1 : 0;
  for (let power = parity; power <= order; power += 2) {
    const index = (power - parity) / 2;
    sum += ((-1) ** index) * x ** power / factorial(power);
  }
  return sum;
}

export type FourierWave = 'square' | 'sawtooth';

export function fourierTarget(wave: FourierWave, x: number) {
  if (wave === 'sawtooth') return x;
  if (x === 0 || Math.abs(Math.abs(x) - Math.PI) < 1e-10) return 0;
  return x > 0 ? 1 : -1;
}

export function fourierPartial(wave: FourierWave, x: number, order: number) {
  let sum = 0;
  if (wave === 'square') {
    for (let n = 1; n <= order; n += 2) sum += Math.sin(n * x) / n;
    return (4 / Math.PI) * sum;
  }
  for (let n = 1; n <= order; n += 1) sum += ((-1) ** (n + 1)) * Math.sin(n * x) / n;
  return 2 * sum;
}
