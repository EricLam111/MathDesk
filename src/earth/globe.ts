import { LAND_RINGS } from './land';

/**
 * Orthographic globe maths adapted from BizSim World's LineEarth.
 * Everything is precomputed as unit vectors for fast 60fps 2D Canvas rendering.
 */
export const DEG = Math.PI / 180;

export type Vec3 = [number, number, number];

export function unit(lon: number, lat: number): Vec3 {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  return [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)];
}

function polyline(points: Array<[number, number]>): Float32Array {
  const out = new Float32Array(points.length * 3);
  points.forEach(([lon, lat], i) => {
    const [x, y, z] = unit(lon, lat);
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  });
  return out;
}

export const RINGS: Float32Array[] = LAND_RINGS.map((flat) => {
  const out = new Float32Array((flat.length / 2) * 3);
  for (let i = 0, j = 0; i < flat.length; i += 2, j += 3) {
    const [x, y, z] = unit(flat[i], flat[i + 1]);
    out[j] = x;
    out[j + 1] = y;
    out[j + 2] = z;
  }
  return out;
});

export const GRATICULE: Float32Array[] = [];
for (let lon = -180; lon < 180; lon += 30) {
  const points: Array<[number, number]> = [];
  for (let lat = -84; lat <= 84; lat += 3) points.push([lon, lat]);
  GRATICULE.push(polyline(points));
}
for (const lat of [-60, -30, 0, 30, 60]) {
  const points: Array<[number, number]> = [];
  for (let lon = -180; lon <= 180; lon += 3) points.push([lon, lat]);
  GRATICULE.push(polyline(points));
}

export function shortestDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export function makeHatch(ctx: CanvasRenderingContext2D, dark: boolean): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 6;
  tile.height = 6;
  const t = tile.getContext('2d');
  if (!t) return null;
  t.strokeStyle = dark ? 'rgba(106, 211, 202, 0.28)' : 'rgba(23, 50, 77, 0.28)';
  t.lineWidth = 1;
  t.beginPath();
  for (const offset of [-6, 0, 6]) {
    t.moveTo(offset - 1, 7);
    t.lineTo(offset + 7, -1);
  }
  t.stroke();
  return ctx.createPattern(tile, 'repeat');
}
