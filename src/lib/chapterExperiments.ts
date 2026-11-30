export const sequenceTerm = (a: number, n: number) => a / n;
export const epsilonThreshold = (a: number, epsilon: number) => Math.floor(a / epsilon);
export const eulerValue = (lambda: number, y0: number, steps: number, i = steps) => y0 * (1 + lambda / steps) ** i;
export const exactOde = (lambda: number, y0: number, t: number) => y0 * Math.exp(lambda * t);
export const vectorProjection = (length: number, degrees: number) => length * Math.cos(degrees * Math.PI / 180);
export const sectorArea = (r: number, angle: number) => angle * r * r / 2;
export const circulation = (r: number, direction: number, singular: boolean) => direction * 2 * Math.PI * (singular ? 1 : r * r);
