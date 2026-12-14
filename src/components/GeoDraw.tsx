import { useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import {
  Box,
  Download,
  Eye,
  EyeOff,
  NotebookPen,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { NoteRequest } from '../types';
import { drawAxes3D, drawPolygonQuads3D, elevationColor, type Camera3D, type Quad3D } from '../lib/concept3d';
import {
  compileExpression,
  evaluateExpression,
  findExtremaInRange,
  findRootsInRange,
  numericalDerivative,
  simpsonIntegral,
  type CompiledExpr,
} from '../lib/exprEngine';
import { MathTex } from './MathTex';

interface GeoDrawProps {
  onAddNote: (request: NoteRequest) => void;
  defaultChapterId?: string;
}

type DrawMode = '2d' | '3d';
type ObjectKind = 'explicit' | 'parametric' | 'polar';

interface DrawObject {
  id: string;
  kind: ObjectKind;
  exprA: string; // f(x) or x(t) or r(theta)
  exprB?: string; // y(t) for parametric
  tMin?: number;
  tMax?: number;
  color: string;
  visible: boolean;
}

interface ParamSlider {
  name: 'a' | 'b' | 'k';
  value: number;
  min: number;
  max: number;
  step: number;
  animating: boolean;
}

const PALETTE = ['#147d7e', '#2d6094', '#c0362b', '#c88224', '#6c5b9e', '#307567'];

const PRESETS_2D: { label: string; desc: string; objects: Omit<DrawObject, 'id'>[]; a?: number; k?: number }[] = [
  {
    label: '重要极限 sin(kx)/x',
    desc: '观察可去间断点 x=0 与参数 k 拉伸',
    objects: [
      { kind: 'explicit', exprA: 'sin(k*x)/x', color: '#147d7e', visible: true },
      { kind: 'explicit', exprA: 'a*cos(x)', color: '#2d6094', visible: true },
    ],
    a: 1,
    k: 1,
  },
  {
    label: '导函数震荡 x²sin(1/x)',
    desc: '经典反例：原点可导但导函数不连续',
    objects: [
      { kind: 'explicit', exprA: 'x^2*sin(1/x)', color: '#147d7e', visible: true },
      { kind: 'explicit', exprA: 'x^2', color: '#c88224', visible: true },
      { kind: 'explicit', exprA: '-x^2', color: '#c88224', visible: true },
    ],
  },
  {
    label: '连续不可导 |x|',
    desc: '尖点处左右导数分别为 -1 与 +1',
    objects: [{ kind: 'explicit', exprA: 'abs(x) + a*0.5', color: '#c0362b', visible: true }],
    a: 0,
  },
  {
    label: '摆线参数方程',
    desc: '最速降线：(t - sin t, 1 - cos t)',
    objects: [
      { kind: 'parametric', exprA: 'a*(t - sin(t))', exprB: 'a*(1 - cos(t))', tMin: -6.28, tMax: 6.28, color: '#6c5b9e', visible: true },
    ],
    a: 1,
  },
  {
    label: '心形线极坐标 r(θ)',
    desc: '极坐标 r = a(1 + cos θ)',
    objects: [
      { kind: 'polar', exprA: 'a*(1 + cos(theta))', tMin: 0, tMax: 6.2832, color: '#b0445b', visible: true },
    ],
    a: 1.5,
  },
  {
    label: '正态钟形 e^(-kx²)',
    desc: '存在原函数但初等不可积的经典函数',
    objects: [{ kind: 'explicit', exprA: 'a*exp(-k*x^2)', color: '#147d7e', visible: true }],
    a: 2,
    k: 0.5,
  },
];

const PRESETS_3D: { label: string; expr: string; range: number; note: string }[] = [
  { label: '多元极限病态曲面', expr: 'x*y/(x^2 + y^2 + 0.03)', range: 2, note: '沿 y=0 为 0，沿 y=x 为 0.5' },
  { label: '双曲抛物面（马鞍面）', expr: '0.35*(x^2 - y^2)', range: 2.2, note: '原点处驻点为典型鞍点' },
  { label: '水波干涉曲面', expr: 'a*sin(k*sqrt(x^2 + y^2))/(sqrt(x^2 + y^2) + 0.4)', range: 3, note: '支持参数 a, k 实时驱动波动' },
  { label: '旋转抛物面', expr: '0.28*(x^2 + y^2) - 0.8', range: 2.2, note: '正定二次型 z > 0 等高线为圆' },
];

export function GeoDraw({ onAddNote, defaultChapterId }: GeoDrawProps) {
  const [mode, setMode] = useState<DrawMode>('2d');
  const [objects, setObjects] = useState<DrawObject[]>([
    { id: 'obj-1', kind: 'explicit', exprA: 'sin(k*x)/x', color: '#147d7e', visible: true },
    { id: 'obj-2', kind: 'explicit', exprA: 'a*cos(x)', color: '#2d6094', visible: true },
  ]);
  const [activeObjId, setActiveObjId] = useState('obj-1');
  const [sliders, setSliders] = useState<ParamSlider[]>([
    { name: 'a', value: 1, min: -4, max: 4, step: 0.1, animating: false },
    { name: 'b', value: 0, min: -4, max: 4, step: 0.1, animating: false },
    { name: 'k', value: 1, min: 0.2, max: 5, step: 0.1, animating: false },
  ]);

  // Calculus overlays for active explicit function
  const [showDerivative, setShowDerivative] = useState(true);
  const [showTangent, setShowTangent] = useState(true);
  const [tangentX, setTangentX] = useState(1.0);
  const [showIntegral, setShowIntegral] = useState(false);
  const [intA, setIntA] = useState(0);
  const [intB, setIntB] = useState(3);
  const [showFeatures, setShowFeatures] = useState(true);

  // 2D Viewport
  const [view, setView] = useState({ cx: 0, cy: 0, scale: 52 });
  const [cursorMath, setCursorMath] = useState<{ x: number; y: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  // 3D Surface state
  const [expr3D, setExpr3D] = useState(PRESETS_3D[0].expr);
  const [range3D, setRange3D] = useState(PRESETS_3D[0].range);
  const [grid3D, setGrid3D] = useState(22);
  const [cam3D, setCam3D] = useState({ yaw: 0.72, pitch: 0.45 });
  const [darkTheme, setDarkTheme] = useState(() => document.documentElement.dataset.theme === 'dark');
  const drag3DRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDarkTheme(document.documentElement.dataset.theme === 'dark');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  // Animate any playing sliders
  const anyAnimating = sliders.some((s) => s.animating);
  useEffect(() => {
    if (!anyAnimating) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSliders((prev) =>
        prev.map((s) => {
          if (!s.animating) return s;
          const span = s.max - s.min;
          let next = s.value + dt * span * 0.28;
          if (next > s.max) next = s.min + (next - s.max);
          return { ...s, value: Number(next.toFixed(2)) };
        }),
      );
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [anyAnimating]);

  const vars = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const s of sliders) map[s.name] = s.value;
    return map;
  }, [sliders]);

  const compiled2D = useMemo(() => {
    return objects.map((obj) => {
      const resA = compileExpression(obj.exprA);
      const resB = obj.kind === 'parametric' ? compileExpression(obj.exprB ?? '0') : null;
      return {
        obj,
        compiledA: resA.ok ? resA.expr : null,
        errorA: resA.ok ? null : resA.error,
        compiledB: resB ? (resB.ok ? resB.expr : null) : null,
        errorB: resB && !resB.ok ? resB.error : null,
      };
    });
  }, [objects]);

  const compiled3D = useMemo(() => compileExpression(expr3D), [expr3D]);

  const activeEntry = compiled2D.find((item) => item.obj.id === activeObjId && item.obj.kind === 'explicit')
    ?? compiled2D.find((item) => item.obj.kind === 'explicit')
    ?? null;

  const activeCalculus = useMemo(() => {
    if (!activeEntry?.compiledA) return null;
    const expr = activeEntry.compiledA;
    const y0 = evaluateExpression(expr, { ...vars, x: tangentX });
    const slope = numericalDerivative(expr, tangentX, vars);
    const integralVal = showIntegral ? simpsonIntegral(expr, intA, intB, vars, 160) : Number.NaN;
    const halfSpan = 8;
    const roots = showFeatures ? findRootsInRange(expr, view.cx - halfSpan, view.cx + halfSpan, vars, 180) : [];
    const extrema = showFeatures ? findExtremaInRange(expr, view.cx - halfSpan, view.cx + halfSpan, vars, 160) : [];
    return { expr, y0, slope, integralVal, roots, extrema };
  }, [activeEntry, vars, tangentX, showIntegral, intA, intB, showFeatures, view.cx]);

  // Canvas Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = Math.max(320, canvas.clientWidth);
    const h = Math.max(320, canvas.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dark = darkTheme;
    const bg = dark ? '#0e1822' : '#fcfdfd';
    const gridColor = dark ? 'rgba(135, 170, 200, 0.12)' : 'rgba(23, 50, 77, 0.08)';
    const axisColor = dark ? 'rgba(215, 230, 245, 0.65)' : 'rgba(23, 50, 77, 0.58)';
    const inkColor = dark ? '#e5eef6' : '#17324d';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (mode === '3d') {
      const camera: Camera3D = {
        yaw: cam3D.yaw,
        pitch: cam3D.pitch,
        scale: Math.min(w, h) / (range3D * 2.15),
        cx: w * 0.5,
        cy: h * 0.56,
      };
      drawAxes3D(ctx, camera, range3D * 0.95, { axis: axisColor, label: inkColor });
      if (compiled3D.ok) {
        const expr = compiled3D.expr;
        const n = grid3D;
        const step = (range3D * 2) / n;
        const quads: Quad3D[] = [];
        let zMin = Infinity;
        let zMax = -Infinity;
        const zGrid: number[][] = [];
        for (let i = 0; i <= n; i += 1) {
          const row: number[] = [];
          const x = -range3D + i * step;
          for (let j = 0; j <= n; j += 1) {
            const y = -range3D + j * step;
            const z = evaluateExpression(expr, { ...vars, x, y });
            const clamped = Number.isFinite(z) ? Math.max(-range3D * 1.4, Math.min(range3D * 1.4, z)) : Number.NaN;
            row.push(clamped);
            if (Number.isFinite(clamped)) {
              zMin = Math.min(zMin, clamped);
              zMax = Math.max(zMax, clamped);
            }
          }
          zGrid.push(row);
        }
        const zSpan = Math.max(0.1, zMax - zMin);
        for (let i = 0; i < n; i += 1) {
          const x0 = -range3D + i * step;
          const x1 = x0 + step;
          for (let j = 0; j < n; j += 1) {
            const y0 = -range3D + j * step;
            const y1 = y0 + step;
            const z00 = zGrid[i][j];
            const z10 = zGrid[i + 1][j];
            const z11 = zGrid[i + 1][j + 1];
            const z01 = zGrid[i][j + 1];
            if (!Number.isFinite(z00) || !Number.isFinite(z10) || !Number.isFinite(z11) || !Number.isFinite(z01)) continue;
            const zAvg = (z00 + z10 + z11 + z01) * 0.25;
            quads.push({
              points: [
                [x0, y0, z00],
                [x1, y0, z10],
                [x1, y1, z11],
                [x0, y1, z01],
              ],
              fill: elevationColor((zAvg - zMin) / zSpan, dark, 0.78),
              stroke: dark ? 'rgba(255,255,255,0.13)' : 'rgba(23,50,77,0.16)',
            });
          }
        }
        drawPolygonQuads3D(ctx, camera, quads);
      }
      return;
    }

    // 2D GeoGebra-style coordinate system
    const toPxX = (x: number) => w * 0.5 + (x - view.cx) * view.scale;
    const toPxY = (y: number) => h * 0.5 - (y - view.cy) * view.scale;
    const xMin = view.cx - (w * 0.5) / view.scale;
    const xMax = view.cx + (w * 0.5) / view.scale;
    const yMin = view.cy - (h * 0.5) / view.scale;
    const yMax = view.cy + (h * 0.5) / view.scale;

    // Adaptive nice step
    const rawStep = 70 / view.scale;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / pow10;
    const niceStep = norm < 1.5 ? pow10 : norm < 3.5 ? 2 * pow10 : norm < 7.5 ? 5 * pow10 : 10 * pow10;

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillStyle = inkColor;

    for (let gx = Math.ceil(xMin / niceStep) * niceStep; gx <= xMax; gx += niceStep) {
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
      if (Math.abs(gx) > 1e-9) {
        const label = Number(gx.toFixed(3)).toString();
        const labelY = Math.min(h - 14, Math.max(14, toPxY(0) + 14));
        ctx.fillText(label, px + 3, labelY);
      }
    }
    for (let gy = Math.ceil(yMin / niceStep) * niceStep; gy <= yMax; gy += niceStep) {
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
      if (Math.abs(gy) > 1e-9) {
        const label = Number(gy.toFixed(3)).toString();
        const labelX = Math.min(w - 32, Math.max(6, toPxX(0) + 6));
        ctx.fillText(label, labelX, py - 4);
      }
    }

    // Axes
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.6;
    if (yMin <= 0 && yMax >= 0) {
      const y0 = toPxY(0);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(w, y0);
      ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      const x0 = toPxX(0);
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, h);
      ctx.stroke();
    }

    // Definite integral shading for active explicit curve
    if (showIntegral && activeEntry?.compiledA) {
      const lo = Math.min(intA, intB);
      const hi = Math.max(intA, intB);
      const expr = activeEntry.compiledA;
      ctx.save();
      ctx.beginPath();
      const segs = 120;
      ctx.moveTo(toPxX(lo), toPxY(0));
      for (let i = 0; i <= segs; i += 1) {
        const x = lo + (i / segs) * (hi - lo);
        const y = evaluateExpression(expr, { ...vars, x });
        if (Number.isFinite(y)) ctx.lineTo(toPxX(x), toPxY(y));
      }
      ctx.lineTo(toPxX(hi), toPxY(0));
      ctx.closePath();
      ctx.fillStyle = dark ? 'rgba(87, 196, 184, 0.25)' : 'rgba(20, 125, 126, 0.18)';
      ctx.fill();
      ctx.restore();
    }

    // Plot all visible objects
    for (const item of compiled2D) {
      if (!item.obj.visible || !item.compiledA) continue;
      ctx.save();
      ctx.strokeStyle = item.obj.color;
      ctx.lineWidth = item.obj.id === activeObjId ? 2.6 : 2;
      ctx.beginPath();
      let started = false;
      let prevPy = 0;

      if (item.obj.kind === 'explicit') {
        const expr = item.compiledA;
        const samples = Math.min(900, Math.max(360, Math.round(w * 1.4)));
        for (let i = 0; i <= samples; i += 1) {
          const x = xMin + (i / samples) * (xMax - xMin);
          const y = evaluateExpression(expr, { ...vars, x });
          if (!Number.isFinite(y)) {
            started = false;
            continue;
          }
          const py = toPxY(y);
          if (!started || Math.abs(py - prevPy) > h * 0.65) {
            ctx.moveTo(toPxX(x), py);
            started = true;
          } else {
            ctx.lineTo(toPxX(x), py);
          }
          prevPy = py;
        }
      } else if (item.obj.kind === 'parametric' && item.compiledB) {
        const exprX = item.compiledA;
        const exprY = item.compiledB;
        const t0 = item.obj.tMin ?? -6.28;
        const t1 = item.obj.tMax ?? 6.28;
        const samples = 420;
        for (let i = 0; i <= samples; i += 1) {
          const tv = t0 + (i / samples) * (t1 - t0);
          const vx = evaluateExpression(exprX, { ...vars, t: tv });
          const vy = evaluateExpression(exprY, { ...vars, t: tv });
          if (!Number.isFinite(vx) || !Number.isFinite(vy)) {
            started = false;
            continue;
          }
          const px = toPxX(vx);
          const py = toPxY(vy);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
      } else if (item.obj.kind === 'polar') {
        const exprR = item.compiledA;
        const t0 = item.obj.tMin ?? 0;
        const t1 = item.obj.tMax ?? Math.PI * 2;
        const samples = 420;
        for (let i = 0; i <= samples; i += 1) {
          const th = t0 + (i / samples) * (t1 - t0);
          const r = evaluateExpression(exprR, { ...vars, theta: th });
          if (!Number.isFinite(r)) {
            started = false;
            continue;
          }
          const px = toPxX(r * Math.cos(th));
          const py = toPxY(r * Math.sin(th));
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Derivative curve & Tangent & Features for active explicit object
    if (activeEntry?.compiledA && activeCalculus) {
      const expr: CompiledExpr = activeEntry.compiledA;
      if (showDerivative) {
        ctx.save();
        ctx.strokeStyle = '#c88224';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        let started = false;
        let prevPy = 0;
        const samples = 360;
        for (let i = 0; i <= samples; i += 1) {
          const x = xMin + (i / samples) * (xMax - xMin);
          const dy = numericalDerivative(expr, x, vars);
          if (!Number.isFinite(dy)) {
            started = false;
            continue;
          }
          const py = toPxY(dy);
          if (!started || Math.abs(py - prevPy) > h * 0.65) {
            ctx.moveTo(toPxX(x), py);
            started = true;
          } else {
            ctx.lineTo(toPxX(x), py);
          }
          prevPy = py;
        }
        ctx.stroke();
        ctx.restore();
      }

      if (showTangent && Number.isFinite(activeCalculus.y0) && Number.isFinite(activeCalculus.slope)) {
        const { y0, slope } = activeCalculus;
        ctx.save();
        ctx.strokeStyle = '#c0362b';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(toPxX(xMin), toPxY(y0 + slope * (xMin - tangentX)));
        ctx.lineTo(toPxX(xMax), toPxY(y0 + slope * (xMax - tangentX)));
        ctx.stroke();

        ctx.fillStyle = '#c0362b';
        ctx.beginPath();
        ctx.arc(toPxX(tangentX), toPxY(y0), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (showFeatures) {
        for (const r of activeCalculus.roots) {
          ctx.fillStyle = '#307567';
          ctx.beginPath();
          ctx.arc(toPxX(r), toPxY(0), 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const ex of activeCalculus.extrema) {
          ctx.fillStyle = ex.kind === 'max' ? '#c0362b' : '#2d6094';
          ctx.beginPath();
          ctx.arc(toPxX(ex.x), toPxY(ex.y), 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [mode, compiled2D, compiled3D, vars, view, cam3D, range3D, grid3D, activeObjId, activeEntry, activeCalculus, showDerivative, showTangent, tangentX, showIntegral, intA, intB, showFeatures, darkTheme]);

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    if (mode !== '2d') return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setView((v) => ({
      ...v,
      scale: Math.max(12, Math.min(260, v.scale * factor)),
    }));
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === '3d') {
      drag3DRef.current = { x: e.clientX, y: e.clientY, yaw: cam3D.yaw, pitch: cam3D.pitch };
    } else {
      panRef.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy };
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (mode === '2d') {
      const mx = view.cx + (e.clientX - rect.left - rect.width * 0.5) / view.scale;
      const my = view.cy - (e.clientY - rect.top - rect.height * 0.5) / view.scale;
      setCursorMath({ x: mx, y: my });
    }
    if (mode === '3d' && drag3DRef.current) {
      const dx = e.clientX - drag3DRef.current.x;
      const dy = e.clientY - drag3DRef.current.y;
      setCam3D({
        yaw: drag3DRef.current.yaw + dx * 0.01,
        pitch: Math.max(-1.2, Math.min(1.2, drag3DRef.current.pitch + dy * 0.01)),
      });
    } else if (mode === '2d' && panRef.current) {
      const dx = (e.clientX - panRef.current.x) / view.scale;
      const dy = (e.clientY - panRef.current.y) / view.scale;
      setView((v) => ({ ...v, cx: panRef.current!.cx - dx, cy: panRef.current!.cy + dy }));
    }
  };

  const addObject = (kind: ObjectKind) => {
    const id = `obj-${Date.now()}`;
    const color = PALETTE[objects.length % PALETTE.length];
    const next: DrawObject =
      kind === 'explicit'
        ? { id, kind, exprA: 'x^3 - 3*x', color, visible: true }
        : kind === 'parametric'
          ? { id, kind, exprA: '2*cos(t)', exprB: '2*sin(t)', tMin: 0, tMax: 6.2832, color, visible: true }
          : { id, kind, exprA: '1.5*sin(3*theta)', tMin: 0, tMax: 6.2832, color, visible: true };
    setObjects((prev) => [...prev, next]);
    if (kind === 'explicit') setActiveObjId(id);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `MathDesk-GeoDraw-${mode}-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  };

  const sendToNotebook = () => {
    const summary = mode === '3d'
      ? `3D 曲面 z = ${expr3D}（参数 a=${vars.a}, b=${vars.b}, k=${vars.k}）`
      : objects.map((o) => (o.kind === 'parametric' ? `(${o.exprA}, ${o.exprB})` : o.kind === 'polar' ? `r=${o.exprA}` : `y=${o.exprA}`)).join('；');
    onAddNote({
      title: `GeoDraw 绘图观察：${mode === '3d' ? expr3D : activeEntry?.obj.exprA ?? '自定义曲线'}`,
      chapterId: defaultChapterId ?? (mode === '3d' ? 'multivariable' : 'mvt'),
      question: `在 GeoDraw 中绘制并分析：${summary}`,
      error: '',
      correction: activeCalculus && Number.isFinite(activeCalculus.slope)
        ? `在 x₀ = ${tangentX.toFixed(2)} 处数值切线斜率约为 ${activeCalculus.slope.toFixed(4)}。`
        : '通过自由绘图与参数滑块验证函数图像形态与极限/连续性边界。',
      reference: 'MathDesk GeoDraw 自由绘图沙盒',
    });
  };

  return (
    <div className="geodraw-view view-enter">
      <header className="page-intro geodraw-intro">
        <div>
          <p className="section-kicker"><PenTool size={16} />GeoDraw · 类 GeoGebra 自由绘图与微积分沙盒</p>
          <h1>输入任意函数，<br />2D/3D 实时验算与旋转。</h1>
        </div>
        <div className="geodraw-mode-switch">
          <div className="pill-group" role="group" aria-label="绘图维度模式">
            <button type="button" className={mode === '2d' ? 'is-active' : ''} onClick={() => setMode('2d')}>
              2D 自由绘图（显函数/参数/极坐标）
            </button>
            <button type="button" className={mode === '3d' ? 'is-active' : ''} onClick={() => setMode('3d')}>
              <Box size={14} /> 3D 曲面绘图 z = f(x, y)
            </button>
          </div>
        </div>
      </header>

      <div className="geodraw-shell">
        <aside className="geodraw-sidebar" aria-label="代数输入与参数面板">
          {mode === '2d' ? (
            <>
              <div className="geodraw-section">
                <div className="geodraw-section-head">
                  <strong>代数对象（点击选中分析）</strong>
                  <div className="geodraw-add-btns">
                    <button type="button" onClick={() => addObject('explicit')}><Plus size={13} />y=f(x)</button>
                    <button type="button" onClick={() => addObject('parametric')}><Plus size={13} />参数</button>
                    <button type="button" onClick={() => addObject('polar')}><Plus size={13} />极坐标</button>
                  </div>
                </div>
                <div className="geodraw-objects">
                  {compiled2D.map(({ obj, errorA, errorB }) => (
                    <div
                      key={obj.id}
                      className={`geodraw-obj-card${obj.id === activeObjId ? ' is-active' : ''}`}
                      onClick={() => { if (obj.kind === 'explicit') setActiveObjId(obj.id); }}
                    >
                      <div className="geodraw-obj-top">
                        <span className="geodraw-color-dot" style={{ background: obj.color }} />
                        <span className="geodraw-obj-kind">
                          {obj.kind === 'explicit' ? 'y =' : obj.kind === 'parametric' ? '参数' : 'r(θ) ='}
                        </span>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={obj.visible ? '隐藏曲线' : '显示曲线'}
                          onClick={(e) => {
                            e.stopPropagation();
                            setObjects((prev) => prev.map((o) => o.id === obj.id ? { ...o, visible: !o.visible } : o));
                          }}
                        >
                          {obj.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                        {objects.length > 1 && (
                          <button
                            type="button"
                            className="icon-button danger"
                            aria-label="删除对象"
                            onClick={(e) => {
                              e.stopPropagation();
                              setObjects((prev) => prev.filter((o) => o.id !== obj.id));
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={obj.exprA}
                        aria-label="主数学表达式"
                        onChange={(e) => setObjects((prev) => prev.map((o) => o.id === obj.id ? { ...o, exprA: e.target.value } : o))}
                      />
                      {obj.kind === 'parametric' && (
                        <input
                          type="text"
                          value={obj.exprB ?? ''}
                          aria-label="参数方程 y(t)"
                          placeholder="y(t)"
                          onChange={(e) => setObjects((prev) => prev.map((o) => o.id === obj.id ? { ...o, exprB: e.target.value } : o))}
                        />
                      )}
                      {(errorA || errorB) && <p className="geodraw-err">{errorA || errorB}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="geodraw-section">
                <strong><SlidersHorizontal size={14} /> 动态参数滑块（a, b, k）</strong>
                <div className="geodraw-sliders">
                  {sliders.map((s) => (
                    <div key={s.name} className="geodraw-slider-row">
                      <span>{s.name} = {s.value.toFixed(1)}</span>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        step={s.step}
                        value={s.value}
                        aria-label={`参数 ${s.name}`}
                        onChange={(e) => setSliders((prev) => prev.map((it) => it.name === s.name ? { ...it, value: Number(e.target.value) } : it))}
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={s.animating ? `暂停参数 ${s.name}` : `动画播放参数 ${s.name}`}
                        onClick={() => setSliders((prev) => prev.map((it) => it.name === s.name ? { ...it, animating: !it.animating } : it))}
                      >
                        {s.animating ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="geodraw-section">
                <strong>微积分分析（针对选中显函数）</strong>
                <div className="geodraw-toggles">
                  <label><input type="checkbox" checked={showDerivative} onChange={(e) => setShowDerivative(e.target.checked)} /> 数值导函数 f&apos;(x)</label>
                  <label><input type="checkbox" checked={showTangent} onChange={(e) => setShowTangent(e.target.checked)} /> 切点 x₀ 切线</label>
                  <label><input type="checkbox" checked={showIntegral} onChange={(e) => setShowIntegral(e.target.checked)} /> 定积分阴影 [a, b]</label>
                  <label><input type="checkbox" checked={showFeatures} onChange={(e) => setShowFeatures(e.target.checked)} /> 标注零点与极值点</label>
                </div>
                {showTangent && (
                  <div className="geodraw-subcontrol">
                    <span>切点 x₀ = {tangentX.toFixed(2)}</span>
                    <input type="range" min={-5} max={5} step={0.05} value={tangentX} onChange={(e) => setTangentX(Number(e.target.value))} />
                    {activeCalculus && Number.isFinite(activeCalculus.y0) && Number.isFinite(activeCalculus.slope) && (
                      <div className="geodraw-readout">
                        <MathTex tex={`f(${tangentX.toFixed(2)})=${activeCalculus.y0.toFixed(3)},\\quad f'(${tangentX.toFixed(2)})=${activeCalculus.slope.toFixed(3)}`} />
                      </div>
                    )}
                  </div>
                )}
                {showIntegral && (
                  <div className="geodraw-subcontrol">
                    <div className="geodraw-range-inputs">
                      <label>a = <input type="number" step={0.2} value={intA} onChange={(e) => setIntA(Number(e.target.value))} /></label>
                      <label>b = <input type="number" step={0.2} value={intB} onChange={(e) => setIntB(Number(e.target.value))} /></label>
                    </div>
                    {activeCalculus && Number.isFinite(activeCalculus.integralVal) && (
                      <div className="geodraw-readout">
                        <MathTex tex={`\\int_{${intA}}^{${intB}} f(x)\\,dx \\approx ${activeCalculus.integralVal.toFixed(5)}`} />
                      </div>
                    )}
                  </div>
                )}
                {showFeatures && activeCalculus && (activeCalculus.roots.length > 0 || activeCalculus.extrema.length > 0) && (
                  <div className="geodraw-chips">
                    {activeCalculus.roots.slice(0, 4).map((r) => (
                      <span key={`r-${r.toFixed(3)}`} className="geo-chip root">零点 ({r.toFixed(2)}, 0)</span>
                    ))}
                    {activeCalculus.extrema.slice(0, 4).map((ex) => (
                      <span key={`e-${ex.x.toFixed(3)}`} className="geo-chip ext">
                        {ex.kind === 'max' ? '极大' : '极小'} ({ex.x.toFixed(2)}, {ex.y.toFixed(2)})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="geodraw-section">
                <strong>经典高数预设</strong>
                <div className="geodraw-presets">
                  {PRESETS_2D.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      title={p.desc}
                      onClick={() => {
                        const created = p.objects.map((o, idx) => ({ ...o, id: `preset-${Date.now()}-${idx}` }));
                        setObjects(created);
                        setActiveObjId(created[0].id);
                        setSliders((prev) =>
                          prev.map((s) => ({
                            ...s,
                            animating: false,
                            value: s.name === 'a' && p.a !== undefined ? p.a : s.name === 'k' && p.k !== undefined ? p.k : s.value,
                          })),
                        );
                        setView({ cx: 0, cy: 0, scale: 52 });
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="geodraw-section">
                <strong>二元曲面表达式 z = f(x, y)</strong>
                <input
                  type="text"
                  className="geodraw-3d-input"
                  value={expr3D}
                  aria-label="二元函数 z = f(x, y)"
                  onChange={(e) => setExpr3D(e.target.value)}
                />
                {!compiled3D.ok && <p className="geodraw-err">{compiled3D.error}</p>}
                <div className="geodraw-subcontrol">
                  <span>坐标范围 ±{range3D.toFixed(1)}</span>
                  <input type="range" min={1} max={5} step={0.2} value={range3D} onChange={(e) => setRange3D(Number(e.target.value))} />
                  <span>网格密度 {grid3D} × {grid3D}</span>
                  <input type="range" min={12} max={32} step={2} value={grid3D} onChange={(e) => setGrid3D(Number(e.target.value))} />
                </div>
              </div>

              <div className="geodraw-section">
                <strong><SlidersHorizontal size={14} /> 动态参数滑块（a, b, k）</strong>
                <div className="geodraw-sliders">
                  {sliders.map((s) => (
                    <div key={s.name} className="geodraw-slider-row">
                      <span>{s.name} = {s.value.toFixed(1)}</span>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        step={s.step}
                        value={s.value}
                        onChange={(e) => setSliders((prev) => prev.map((it) => it.name === s.name ? { ...it, value: Number(e.target.value) } : it))}
                      />
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setSliders((prev) => prev.map((it) => it.name === s.name ? { ...it, animating: !it.animating } : it))}
                      >
                        {s.animating ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="geodraw-section">
                <strong>经典 3D 曲面预设</strong>
                <div className="geodraw-presets">
                  {PRESETS_3D.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      title={p.note}
                      onClick={() => {
                        setExpr3D(p.expr);
                        setRange3D(p.range);
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>

        <div className="geodraw-stage">
          <div className="geodraw-toolbar">
            <div className="geodraw-coord-pill">
              {mode === '3d'
                ? '拖拽画布自由旋转 3D 曲面视角'
                : cursorMath
                  ? `(${cursorMath.x.toFixed(2)}, ${cursorMath.y.toFixed(2)})`
                  : '拖拽平移 · 滚轮缩放'}
            </div>
            <div className="geodraw-toolbar-actions">
              {mode === '2d' && (
                <>
                  <button type="button" className="icon-button" aria-label="放大" onClick={() => setView((v) => ({ ...v, scale: Math.min(260, v.scale * 1.2) }))}>
                    <ZoomIn size={16} />
                  </button>
                  <button type="button" className="icon-button" aria-label="缩小" onClick={() => setView((v) => ({ ...v, scale: Math.max(12, v.scale / 1.2) }))}>
                    <ZoomOut size={16} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="button button-quiet"
                onClick={() => {
                  if (mode === '3d') setCam3D({ yaw: 0.72, pitch: 0.45 });
                  else setView({ cx: 0, cy: 0, scale: 52 });
                }}
              >
                <RotateCcw size={14} />重置视野
              </button>
              <button type="button" className="button button-quiet" onClick={exportPng}>
                <Download size={14} />导出 PNG
              </button>
              <button type="button" className="button button-outline" onClick={sendToNotebook}>
                <NotebookPen size={14} />记入纠错本
              </button>
            </div>
          </div>
          <canvas
            ref={canvasRef}
            className="geodraw-canvas"
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => { panRef.current = null; drag3DRef.current = null; }}
            onPointerCancel={() => { panRef.current = null; drag3DRef.current = null; }}
            onPointerLeave={() => {
              panRef.current = null;
              drag3DRef.current = null;
              setCursorMath(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}
