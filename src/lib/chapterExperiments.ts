export const sequenceTerm = (a: number, n: number) => a / n;
export const epsilonThreshold = (a: number, epsilon: number) => Math.floor(a / epsilon);
export const eulerValue = (lambda: number, y0: number, steps: number, i = steps) => y0 * (1 + lambda / steps) ** i;
export const exactOde = (lambda: number, y0: number, t: number) => y0 * Math.exp(lambda * t);
export const vectorProjection = (length: number, degrees: number) => length * Math.cos(degrees * Math.PI / 180);
export const sectorArea = (r: number, angle: number) => angle * r * r / 2;
export const circulation = (r: number, direction: number, singular: boolean) => direction * 2 * Math.PI * (singular ? 1 : r * r);

export type EpsilonModel = 'harmonic' | 'alternating' | 'sqrt';

export function sequenceTermByModel(model: EpsilonModel, a: number, n: number) {
  if (model === 'alternating') return ((-1) ** n) * (a / n);
  if (model === 'sqrt') return a / Math.sqrt(n);
  return a / n;
}

export function epsilonThresholdByModel(model: EpsilonModel, a: number, epsilon: number) {
  if (model === 'sqrt') return Math.floor((a / epsilon) ** 2);
  return Math.floor(a / epsilon);
}

export type EulerModel = 'exp' | 'logistic' | 'gaussian';

export function eulerStepSeries(model: EulerModel, lambda: number, steps: number): number[] {
  const h = 1 / steps;
  const series = [model === 'logistic' ? 0.2 : 1];
  for (let j = 0; j < steps; j += 1) {
    const y = series[j];
    const x = j * h;
    const slope = model === 'exp'
      ? lambda * y
      : model === 'logistic'
        ? lambda * y * (1 - y)
        : -2 * lambda * x * y;
    series.push(y + h * slope);
  }
  return series;
}

export function exactOdeByModel(model: EulerModel, lambda: number, x: number) {
  if (model === 'logistic') return 1 / (1 + 4 * Math.exp(-lambda * x));
  if (model === 'gaussian') return Math.exp(-lambda * x * x);
  return Math.exp(lambda * x);
}

export type ProjectionModel = 'xaxis' | 'diagonal';

export function projectionTargetAngle(model: ProjectionModel) {
  return model === 'diagonal' ? Math.atan2(4, 3) : 0;
}

export function vectorProjectionByModel(model: ProjectionModel, length: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return length * Math.cos(angle - projectionTargetAngle(model));
}

export type PolarModel = 'sector' | 'annulus';

export function polarRegionArea(model: PolarModel, r: number, angle: number) {
  if (model === 'annulus') {
    const inner = r * 0.5;
    return (angle * (r * r - inner * inner)) / 2;
  }
  return (angle * r * r) / 2;
}
