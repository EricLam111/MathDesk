import { GRATICULE, RINGS, type Vec3 } from './globe';

export interface GlobePalette {
  paper: string;
  ink: string;
  rule: string;
  accent: string;
  pinFill: string;
  labelBg: string;
}

export const LIGHT_PALETTE: GlobePalette = {
  paper: '#f7faf9',
  ink: '#17324d',
  rule: '#b2c5ce',
  accent: '#c0362b',
  pinFill: '#fbfdfc',
  labelBg: 'rgba(251, 253, 252, 0.94)',
};

export const DARK_PALETTE: GlobePalette = {
  paper: '#102130',
  ink: '#9fd0df',
  rule: '#264257',
  accent: '#e37c91',
  pinFill: '#0d1b28',
  labelBg: 'rgba(13, 27, 40, 0.94)',
};

export const LABEL_FONT = '600 12.5px "Aptos", "PingFang SC", "Microsoft YaHei", sans-serif';

export interface View {
  cx: number;
  cy: number;
  radius: number;
  sinL: number;
  cosL: number;
  sinP: number;
  cosP: number;
}

export function makeView(cx: number, cy: number, radius: number, lonDeg: number, latDeg: number): View {
  const lon = (lonDeg * Math.PI) / 180;
  const lat = (latDeg * Math.PI) / 180;
  return { cx, cy, radius, sinL: Math.sin(lon), cosL: Math.cos(lon), sinP: Math.sin(lat), cosP: Math.cos(lat) };
}

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export function project(view: View, p: Vec3): ScreenPoint {
  const xs = p[0] * view.cosL - p[2] * view.sinL;
  const zs = p[0] * view.sinL + p[2] * view.cosL;
  const Y = view.cosP * p[1] - view.sinP * zs;
  const Z = view.sinP * p[1] + view.cosP * zs;
  return { x: view.cx + view.radius * xs, y: view.cy - view.radius * Y, visible: Z >= 0 };
}

export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  view: View,
  hatch: CanvasPattern | null,
  palette: GlobePalette,
): void {
  const r = view.radius;
  ctx.beginPath();
  ctx.arc(view.cx, view.cy, r, 0, Math.PI * 2);
  ctx.fillStyle = palette.paper;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Graticule lines
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = Math.max(0.6, Math.min(1.2, r * 0.004));
  ctx.globalAlpha = 0.78;
  for (const line of GRATICULE) {
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i < line.length; i += 3) {
      const xs = line[i] * view.cosL - line[i + 2] * view.sinL;
      const zs = line[i] * view.sinL + line[i + 2] * view.cosL;
      const Y = view.cosP * line[i + 1] - view.sinP * zs;
      const Z = view.sinP * line[i + 1] + view.cosP * zs;
      if (Z < 0) {
        pen = false;
        continue;
      }
      const sx = view.cx + r * xs;
      const sy = view.cy - r * Y;
      if (pen) ctx.lineTo(sx, sy);
      else ctx.moveTo(sx, sy);
      pen = true;
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Continents with diagonal ledger hatch
  ctx.beginPath();
  for (const ring of RINGS) {
    let any = false;
    for (let i = 0; i < ring.length; i += 3) {
      const zs = ring[i] * view.sinL + ring[i + 2] * view.cosL;
      if (view.sinP * ring[i + 1] + view.cosP * zs >= 0) {
        any = true;
        break;
      }
    }
    if (!any) continue;
    for (let i = 0; i < ring.length; i += 3) {
      let X = ring[i] * view.cosL - ring[i + 2] * view.sinL;
      const zs = ring[i] * view.sinL + ring[i + 2] * view.cosL;
      let Y = view.cosP * ring[i + 1] - view.sinP * zs;
      const Z = view.sinP * ring[i + 1] + view.cosP * zs;
      if (Z < 0) {
        const n = Math.hypot(X, Y) || 1;
        X /= n;
        Y /= n;
      }
      const sx = view.cx + r * X;
      const sy = view.cy - r * Y;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
  }
  ctx.fillStyle = hatch ?? 'rgba(23, 50, 77, 0.1)';
  ctx.fill();
  ctx.lineWidth = Math.max(0.7, Math.min(1.5, r * 0.0055));
  ctx.strokeStyle = palette.ink;
  ctx.stroke();
  ctx.restore();

  // Outer sphere border
  ctx.beginPath();
  ctx.arc(view.cx, view.cy, r, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.2, Math.min(2.2, r * 0.007));
  ctx.strokeStyle = palette.ink;
  ctx.stroke();
}

export function drawPinLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  borderColor: string,
  textColor: string,
  bgColor: string,
  maxW: number,
  maxH: number,
  alpha = 1,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = LABEL_FONT;
  const padX = 9;
  const boxH = 24;
  const boxW = ctx.measureText(text).width + padX * 2;
  // Center below the pin (or flip above if close to bottom edge)
  const preferredTop = y + 18;
  const top = preferredTop + boxH + 8 <= maxH ? preferredTop : Math.max(8, y - 18 - boxH);
  const left = Math.max(8, Math.min(maxW - boxW - 8, x - boxW / 2));

  ctx.fillStyle = bgColor;
  ctx.fillRect(left, top, boxW, boxH);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(left, top, boxW, boxH);

  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + padX, top + boxH / 2 + 0.5);
  ctx.restore();
}

function projectElevated(view: View, p: Vec3): { x: number; y: number; visible: boolean } {
  const xs = p[0] * view.cosL - p[2] * view.sinL;
  const zs = p[0] * view.sinL + p[2] * view.cosL;
  const Y = view.cosP * p[1] - view.sinP * zs;
  const Z = view.sinP * p[1] + view.cosP * zs;
  // Visible if on front hemisphere OR elevated outside the unit sphere silhouette
  const visible = Z >= 0 || xs * xs + Y * Y >= 0.995;
  return { x: view.cx + view.radius * xs, y: view.cy - view.radius * Y, visible };
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size * 1.15, -size * 0.55);
  ctx.lineTo(-size * 0.78, 0);
  ctx.lineTo(-size * 1.15, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a 3D ballistic projectile arc lifting off the globe from `fromVec` to `toVec`,
 * complete with a landing arrowhead and an animated gliding projectile pulse.
 */
export function drawProjectileArc(
  ctx: CanvasRenderingContext2D,
  view: View,
  fromVec: Vec3,
  toVec: Vec3,
  color: string,
  progress: number,
  clock: number,
  phaseOffset: number,
  reducedMotion: boolean,
): void {
  if (progress <= 0.02) return;

  const dot = Math.max(-1, Math.min(1, fromVec[0] * toVec[0] + fromVec[1] * toVec[1] + fromVec[2] * toVec[2]));
  const omega = Math.acos(dot);
  if (omega < 0.005) return;
  const sinOmega = Math.sin(omega);
  const peakHeight = Math.min(0.42, Math.max(0.08, omega * 0.34));

  const STEPS = 40;
  const rawPts: Array<{ x: number; y: number; visible: boolean }> = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const w0 = Math.sin((1 - t) * omega) / sinOmega;
    const w1 = Math.sin(t * omega) / sinOmega;
    const lift = 1 + peakHeight * 4 * t * (1 - t);
    const vx = (fromVec[0] * w0 + toVec[0] * w1) * lift;
    const vy = (fromVec[1] * w0 + toVec[1] * w1) * lift;
    const vz = (fromVec[2] * w0 + toVec[2] * w1) * lift;
    rawPts.push(projectElevated(view, [vx, vy, vz]));
  }

  // Add a graceful perpendicular parabolic bow in screen space so even overhead short arcs curve clearly
  const pStart = rawPts[0];
  const pEnd = rawPts[STEPS];
  const spanX = pEnd.x - pStart.x;
  const spanY = pEnd.y - pStart.y;
  const spanLen = Math.hypot(spanX, spanY) || 1;
  // Normal vector pointing generally upward (negative Y) for natural ballistic feel
  let nx = -spanY / spanLen;
  let ny = spanX / spanLen;
  if (ny > 0.25) {
    nx = -nx;
    ny = -ny;
  }
  const bowAmp = Math.min(95, Math.max(26, spanLen * 0.24));
  const pts = rawPts.map((pt, i) => {
    const t = i / STEPS;
    const arch = 4 * t * (1 - t) * bowAmp;
    return { x: pt.x + nx * arch, y: pt.y + ny * arch, visible: pt.visible };
  });

  // Draw curved dashed trajectory path
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.globalAlpha = progress * 0.72;
  ctx.setLineDash([5, 4]);
  if (!reducedMotion) {
    ctx.lineDashOffset = -clock * 24;
  }
  ctx.beginPath();
  let drawing = false;
  for (let i = 0; i <= STEPS; i += 1) {
    const pt = pts[i];
    if (!pt.visible) {
      drawing = false;
      continue;
    }
    if (!drawing) {
      ctx.moveTo(pt.x, pt.y);
      drawing = true;
    } else {
      ctx.lineTo(pt.x, pt.y);
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Static landing arrowhead right before the target pin
  const endIdx = STEPS - 1;
  const prevIdx = Math.max(0, STEPS - 4);
  if (pts[endIdx].visible && pts[prevIdx].visible) {
    const dx = pts[endIdx].x - pts[prevIdx].x;
    const dy = pts[endIdx].y - pts[prevIdx].y;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      const ang = Math.atan2(dy, dx);
      // Offset slightly back from pin center so arrowhead kisses the ring edge
      const tipX = pts[STEPS].x - (dx / len) * 10;
      const tipY = pts[STEPS].y - (dy / len) * 10;
      drawArrowHead(ctx, tipX, tipY, ang, 8.5, color, progress * 0.92);
    }
  }

  // Animated projectile arrow gliding along the curved arc
  if (!reducedMotion) {
    const u = (clock * 0.62 + phaseOffset) % 1;
    const fIdx = u * STEPS;
    const i0 = Math.min(STEPS - 1, Math.floor(fIdx));
    const i1 = Math.min(STEPS, i0 + 1);
    const frac = fIdx - i0;
    const p0 = pts[i0];
    const p1 = pts[i1];
    if (p0.visible && p1.visible) {
      const px = p0.x + (p1.x - p0.x) * frac;
      const py = p0.y + (p1.y - p0.y) * frac;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      if (Math.hypot(dx, dy) > 0.2) {
        const edgeFade = Math.sin(u * Math.PI);
        drawArrowHead(ctx, px, py, Math.atan2(dy, dx), 9.5, color, progress * Math.min(1, edgeFade * 1.4));
      }
    }
  }
  ctx.restore();
}
