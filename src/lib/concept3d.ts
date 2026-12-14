export type Vec3 = [number, number, number];

export interface Camera3D {
  yaw: number;
  pitch: number;
  scale: number;
  cx: number;
  cy: number;
  perspective?: number;
}

export interface Quad3D {
  points: [Vec3, Vec3, Vec3, Vec3];
  fill: string;
  stroke?: string;
}

export function rotate3D(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  // Rotate around Z (azimuth) so Z points up, then tilt by pitch.
  const x1 = p[0] * cy - p[1] * sy;
  const y1 = p[0] * sy + p[1] * cy;
  const z1 = p[2];

  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;
  return [x1, y2, z2];
}

export function project3D(p: Vec3, cam: Camera3D): { x: number; y: number; depth: number } {
  const [rx, ry, rz] = rotate3D(p, cam.yaw, cam.pitch);
  const persp = cam.perspective ?? 7.5;
  const factor = persp / Math.max(1.2, persp - ry);
  return {
    x: cam.cx + rx * cam.scale * factor,
    y: cam.cy - rz * cam.scale * factor,
    depth: ry,
  };
}

export function drawLine3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  from: Vec3,
  to: Vec3,
  color: string,
  width = 1.5,
  dashed = false,
): void {
  const a = project3D(from, cam);
  const b = project3D(to, cam);
  ctx.save();
  ctx.beginPath();
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

export function drawArrow3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  from: Vec3,
  to: Vec3,
  color: string,
  width = 2.2,
  headSize = 8,
): void {
  const a = project3D(from, cam);
  const b = project3D(to, cam);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  const ux = dx / len;
  const uy = dy / len;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - ux * headSize - uy * (headSize * 0.48), b.y - uy * headSize + ux * (headSize * 0.48));
  ctx.lineTo(b.x - ux * headSize + uy * (headSize * 0.48), b.y - uy * headSize - ux * (headSize * 0.48));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawAxes3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  range: number,
  colors: { axis: string; label: string },
): void {
  drawLine3D(ctx, cam, [-range, 0, 0], [range, 0, 0], colors.axis, 1.1, true);
  drawLine3D(ctx, cam, [0, -range, 0], [0, range, 0], colors.axis, 1.1, true);
  drawLine3D(ctx, cam, [0, 0, -range * 0.6], [0, 0, range], colors.axis, 1.1, true);

  drawArrow3D(ctx, cam, [0, 0, 0], [range, 0, 0], colors.axis, 1.4, 6);
  drawArrow3D(ctx, cam, [0, 0, 0], [0, range, 0], colors.axis, 1.4, 6);
  drawArrow3D(ctx, cam, [0, 0, 0], [0, 0, range], colors.axis, 1.4, 6);

  const px = project3D([range + 0.22, 0, 0], cam);
  const py = project3D([0, range + 0.22, 0], cam);
  const pz = project3D([0, 0, range + 0.22], cam);
  ctx.save();
  ctx.fillStyle = colors.label;
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('x', px.x, px.y);
  ctx.fillText('y', py.x, py.y);
  ctx.fillText('z', pz.x, pz.y);
  ctx.restore();
}

export function drawPolygonQuads3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  quads: Quad3D[],
): void {
  const projected = quads.map((q) => {
    const pts = q.points.map((pt) => project3D(pt, cam));
    const depth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) * 0.25;
    return { pts, depth, fill: q.fill, stroke: q.stroke };
  });

  projected.sort((a, b) => a.depth - b.depth);

  for (const item of projected) {
    ctx.beginPath();
    ctx.moveTo(item.pts[0].x, item.pts[0].y);
    ctx.lineTo(item.pts[1].x, item.pts[1].y);
    ctx.lineTo(item.pts[2].x, item.pts[2].y);
    ctx.lineTo(item.pts[3].x, item.pts[3].y);
    ctx.closePath();
    ctx.fillStyle = item.fill;
    ctx.fill();
    if (item.stroke) {
      ctx.strokeStyle = item.stroke;
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }
  }
}

export function elevationColor(zNorm: number, dark: boolean, alpha = 0.82): string {
  const t = Math.max(0, Math.min(1, zNorm));
  if (dark) {
    const r = Math.round(32 + t * 188);
    const g = Math.round(130 + (1 - Math.abs(t - 0.5) * 1.4) * 90);
    const b = Math.round(210 - t * 135);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const r = Math.round(20 + t * 185);
  const g = Math.round(115 + (1 - Math.abs(t - 0.5) * 1.3) * 80);
  const b = Math.round(175 - t * 115);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
