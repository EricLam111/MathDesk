export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const formatNumber = (value: number, digits = 6) => {
  if (!Number.isFinite(value)) return '未定义';
  if (Math.abs(value) < 1e-12) return '0';
  return value.toFixed(digits).replace(/\.?0+$/, '');
};

export function linePath(points: Array<[number, number]>) {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

export function polarFieldValue(x: number, y: number) {
  const denominator = x * x + y * y;
  return denominator === 0 ? Number.NaN : (x * y) / denominator;
}
