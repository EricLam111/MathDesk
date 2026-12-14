import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Box, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { drawArrow3D, drawAxes3D, drawLine3D, drawPolygonQuads3D, elevationColor, project3D, type Camera3D, type Quad3D, type Vec3 } from '../lib/concept3d';

interface ConceptStageProps {
  chapterId: string;
}

interface StageSpec {
  title: string;
  is3D: boolean;
  steps: string[];
}

const STAGE_SPECS: Record<string, StageSpec> = {
  limits: {
    title: 'ε–N 误差带捕捉动画（文字 → 极限博弈）',
    is3D: false,
    steps: [
      '先给定目标极限值 L = 1 与容差半宽 ε（青色误差带）',
      '随着 ε 不断收窄，门槛线 N(ε) 被迫向右推移',
      '只要存在门槛 N，使右侧所有点（绿色）落入带内，极限就成立',
    ],
  },
  derivative: {
    title: '割线滑向切线动画（文字 → 瞬时变化率）',
    is3D: false,
    steps: [
      '固定基准点 P(x₀, f(x₀))，右侧动点 Q(x₀ + Δx) 沿曲线靠近',
      '连接 PQ 的割线斜率 Δy/Δx 随 Δx → 0 连续旋转',
      '极限位置重合为切线，斜率 f\'(x₀) 就是局部最佳线性近似',
    ],
  },
  mvt: {
    title: 'Lagrange 中值点扫描（文字 → 弦线平移找切点）',
    is3D: false,
    steps: [
      '连接区间端点 A、B 得到平均斜率弦线',
      '保持斜率不变，将平行线从左向右扫描整段光滑曲线',
      '当直线恰好与曲线相切于 ξ 时，切线斜率等于平均斜率',
    ],
  },
  antiderivative: {
    title: '斜率场与原函数族平移（文字 → 为什么必须加 +C）',
    is3D: false,
    steps: [
      '蓝色短斜线段画出每一点的指定导数 f\'(x) = cos x',
      '一条原函数曲线 y = sin x + C 沿纵轴上下平移',
      '无论 C 如何变化，同一 x 处的斜率完全一致，故解是一个函数族',
    ],
  },
  integral: {
    title: 'Riemann 和矩形加密逼近（文字 → 分割求和取极限）',
    is3D: false,
    steps: [
      '将 [0, 3] 区间粗分割为少量矩形，面积误差肉眼可见',
      '矩形数 n 逐步加密，台阶锯齿迅速贴合曲线边界',
      '当最大步长 → 0，矩形和极限精确收敛到曲边梯形面积',
    ],
  },
  'integral-app': {
    title: '3D 旋转体扫掠与圆盘微元（可拖拽旋转视角）',
    is3D: true,
    steps: [
      '先在 xOy 平面画出母线 y = f(x) 的轮廓曲线',
      '母线绕 x 轴从 0° 旋转扫掠至 360° 生成三维旋转体',
      '突出显示厚度 dx 的圆盘微元：体积 dV = πy² dx',
    ],
  },
  ode: {
    title: '斜率场与 Logistic 流线生长（文字 → 初值决定轨迹）',
    is3D: false,
    steps: [
      '方程 y\' = y(1 − y/2) 在平面上刻画出固定斜率方向场',
      '两条水平平衡态 y = 0 与 y = 2 处斜率恒为零',
      '不同初值 y₀ 的解曲线顺着斜率箭头生长并渐近趋向稳态',
    ],
  },
  geometry: {
    title: '3D 向量叉积与平行四边形面积（可拖拽旋转视角）',
    is3D: true,
    steps: [
      '两向量 a、b 在底面张成夹角为 θ 的平行四边形',
      '向量积 a × b 始终垂直于二者所在的平面（指向 +z）',
      '叉积向量的长度 |a×b| = |a||b|sinθ 恰等于底面平行四边形面积',
    ],
  },
  multivariable: {
    title: '3D 病态曲面与多路径逼近反例（可拖拽旋转视角）',
    is3D: true,
    steps: [
      '三维曲面 z = xy/(x²+y²) 在原点附近呈现旋转十字脊',
      '绿点沿坐标轴 y = 0 逼近原点，高度恒保持在 z = 0',
      '红点沿直线 y = x 逼近原点，高度恒为 z = 0.5 → 重极限不存在',
    ],
  },
  'multiple-integral': {
    title: '3D 曲顶柱体微元网格细分（可拖拽旋转视角）',
    is3D: true,
    steps: [
      '底面区域 D 被划分为越来越细的矩形小网格 Δx·Δy',
      '每个网格上方立起高度为 f(xᵢ, yⱼ) 的长方体微元柱',
      '随着网格加密，柱体体积之和逼近曲顶柱体精确体积',
    ],
  },
  'field-integral': {
    title: '3D 旋涡向量场、环量粒子与通量（可拖拽旋转视角）',
    is3D: true,
    steps: [
      '青色粒子沿闭合边界曲线 C 逆时针循环演示场力做功（环量）',
      '内部曲面 Σ 上的垂直箭头表示向量场的旋度/通量穿透',
      'Green / Stokes 定理把边界环量与内部旋涡总和统一起来',
    ],
  },
  series: {
    title: 'Fourier 级数谐波逐项叠加（文字 → 间断点与 Gibbs 过冲）',
    is3D: false,
    steps: [
      '灰色虚线为目标方波，在 x = 0, ±π 处存在跳跃间断',
      '从基波 N = 1 开始逐项叠加奇次正弦波，波形迅速逼近方波',
      '跳跃点处收敛于左右极限均值 0，两侧保留约 9% Gibbs 过冲',
    ],
  },
};

function getThemeColors(dark: boolean) {
  return dark
    ? {
        bg: '#101b27',
        grid: 'rgba(130, 165, 195, 0.14)',
        axis: 'rgba(200, 220, 238, 0.55)',
        ink: '#e5eef6',
        muted: '#9ab0c4',
        primary: '#57c4b8',
        secondary: '#e0a94c',
        danger: '#e56b6f',
        fill: 'rgba(87, 196, 184, 0.22)',
      }
    : {
        bg: '#fbfcfc',
        grid: 'rgba(23, 50, 77, 0.08)',
        axis: 'rgba(23, 50, 77, 0.45)',
        ink: '#17324d',
        muted: '#5a6e82',
        primary: '#147d7e',
        secondary: '#c88224',
        danger: '#c0362b',
        fill: 'rgba(20, 125, 126, 0.16)',
      };
}

function draw2DAxes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  c: ReturnType<typeof getThemeColors>,
) {
  const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
  const toY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  const xStep = Math.max(1, Math.round((xMax - xMin) / 6));
  for (let gx = Math.ceil(xMin); gx <= xMax; gx += xStep) {
    const px = toX(gx);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
  const yStep = (yMax - yMin) > 6 ? 1 : 0.5;
  for (let gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax; gy += yStep) {
    const py = toY(gy);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }
  ctx.strokeStyle = c.axis;
  ctx.lineWidth = 1.4;
  if (yMin <= 0 && yMax >= 0) {
    const y0 = toY(0);
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(w, y0);
    ctx.stroke();
  }
  if (xMin <= 0 && xMax >= 0) {
    const x0 = toX(0);
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0, h);
    ctx.stroke();
  }
  return { toX, toY };
}

function drawBadge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, c: ReturnType<typeof getThemeColors>) {
  ctx.save();
  ctx.font = '600 12px "Segoe UI", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 8;
  ctx.fillStyle = c.bg === '#101b27' ? 'rgba(16, 27, 39, 0.88)' : 'rgba(255, 255, 255, 0.9)';
  ctx.strokeStyle = c.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, metrics.width + padX * 2, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + 12);
  ctx.restore();
}

export function ConceptStage({ chapterId }: ConceptStageProps) {
  const spec = STAGE_SPECS[chapterId] ?? STAGE_SPECS.limits;
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [t, setT] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.65 : 0.15));
  const [speed, setSpeed] = useState(1);
  const [cam, setCam] = useState({ yaw: 0.72, pitch: 0.42 });
  const [darkTheme, setDarkTheme] = useState(() => document.documentElement.dataset.theme === 'dark');
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDarkTheme(document.documentElement.dataset.theme === 'dark');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setT(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.65 : 0.08);
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setCam({ yaw: 0.72, pitch: 0.42 });
  }, [chapterId]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((prev) => (prev + dt * 0.16 * speed) % 1);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing, speed]);

  const activeStepIdx = useMemo(() => Math.min(spec.steps.length - 1, Math.floor(t * spec.steps.length)), [t, spec.steps.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = Math.max(280, canvas.clientWidth);
    const h = Math.max(220, canvas.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dark = darkTheme;
    const c = getThemeColors(dark);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);

    if (chapterId === 'limits') {
      const eps = 0.65 - 0.53 * t;
      const thresholdN = Math.ceil(1.6 / eps);
      const { toX, toY } = draw2DAxes(ctx, w, h, 0, 26, -0.8, 2.8, c);
      ctx.fillStyle = c.fill;
      ctx.fillRect(0, toY(1 + eps), w, toY(1 - eps) - toY(1 + eps));
      ctx.strokeStyle = c.primary;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, toY(1));
      ctx.lineTo(w, toY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      const nx = toX(thresholdN);
      ctx.strokeStyle = c.secondary;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(nx, 0);
      ctx.lineTo(nx, h);
      ctx.stroke();

      for (let n = 1; n <= 25; n += 1) {
        const val = 1 + (((n % 2 === 0 ? 1 : -1) * 1.6) / n);
        const inside = n > thresholdN;
        ctx.beginPath();
        ctx.arc(toX(n), toY(val), inside ? 4.2 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = inside ? c.primary : c.danger;
        ctx.fill();
      }
      drawBadge(ctx, `ε = ${eps.toFixed(2)}   N(ε) = ${thresholdN}   n > N 全落入误差带`, 12, 10, c);
    } else if (chapterId === 'derivative') {
      const f = (x: number) => 0.35 * x * x + 0.4;
      const x0 = 1.0;
      const dx = 1.8 * (1 - t) + 0.04;
      const { toX, toY } = draw2DAxes(ctx, w, h, -0.5, 3.6, -0.2, 4.2, c);
      ctx.beginPath();
      for (let i = 0; i <= 140; i += 1) {
        const x = -0.4 + (i / 140) * 3.8;
        if (i === 0) ctx.moveTo(toX(x), toY(f(x)));
        else ctx.lineTo(toX(x), toY(f(x)));
      }
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      const y0 = f(x0);
      const x1 = x0 + dx;
      const y1 = f(x1);
      const secSlope = (y1 - y0) / dx;
      const tanSlope = 0.7 * x0;

      // Tangent
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(toX(-0.3), toY(y0 + tanSlope * (-0.3 - x0)));
      ctx.lineTo(toX(3.3), toY(y0 + tanSlope * (3.3 - x0)));
      ctx.stroke();
      ctx.setLineDash([]);

      // Secant
      ctx.strokeStyle = c.secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toX(-0.3), toY(y0 + secSlope * (-0.3 - x0)));
      ctx.lineTo(toX(3.3), toY(y0 + secSlope * (3.3 - x0)));
      ctx.stroke();

      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(toX(x0), toY(y0), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.secondary;
      ctx.beginPath();
      ctx.arc(toX(x1), toY(y1), 5, 0, Math.PI * 2);
      ctx.fill();
      drawBadge(ctx, `Δx = ${dx.toFixed(2)}   割线斜率 = ${secSlope.toFixed(3)}   f'(1) = 0.700`, 12, 10, c);
    } else if (chapterId === 'mvt') {
      const f = (x: number) => 0.4 + 1.5 * Math.sin(0.85 * x) + 0.15 * x;
      const fp = (x: number) => 1.5 * 0.85 * Math.cos(0.85 * x) + 0.15;
      const a = 0.4;
      const b = 3.2;
      const chordSlope = (f(b) - f(a)) / (b - a);
      const xi = 1.483;
      const scanX = a + (b - a) * Math.min(1, t * 1.15);
      const { toX, toY } = draw2DAxes(ctx, w, h, -0.2, 3.8, -0.2, 2.8, c);

      ctx.beginPath();
      for (let i = 0; i <= 140; i += 1) {
        const x = 0 + (i / 140) * 3.6;
        if (i === 0) ctx.moveTo(toX(x), toY(f(x)));
        else ctx.lineTo(toX(x), toY(f(x)));
      }
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = c.muted;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(a), toY(f(a)));
      ctx.lineTo(toX(b), toY(f(b)));
      ctx.stroke();
      ctx.setLineDash([]);

      const activeX = Math.abs(scanX - xi) < 0.18 || t > 0.8 ? xi : scanX;
      const hit = Math.abs(activeX - xi) < 0.05;
      ctx.strokeStyle = hit ? c.danger : c.secondary;
      ctx.lineWidth = hit ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(toX(activeX - 0.9), toY(f(activeX) - chordSlope * 0.9));
      ctx.lineTo(toX(activeX + 0.9), toY(f(activeX) + chordSlope * 0.9));
      ctx.stroke();

      ctx.fillStyle = hit ? c.danger : c.secondary;
      ctx.beginPath();
      ctx.arc(toX(activeX), toY(f(activeX)), 5, 0, Math.PI * 2);
      ctx.fill();
      drawBadge(ctx, `弦斜率 = ${chordSlope.toFixed(3)}   当前点切线斜率 = ${fp(activeX).toFixed(3)}`, 12, 10, c);
    } else if (chapterId === 'antiderivative') {
      const { toX, toY } = draw2DAxes(ctx, w, h, -3.4, 3.4, -2.8, 2.8, c);
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1.3;
      for (let x = -3; x <= 3; x += 0.6) {
        const slope = Math.cos(x);
        const dx = 0.18 / Math.hypot(1, slope);
        const dy = slope * dx;
        for (let y = -2.2; y <= 2.2; y += 0.55) {
          ctx.beginPath();
          ctx.moveTo(toX(x - dx), toY(y - dy));
          ctx.lineTo(toX(x + dx), toY(y + dy));
          ctx.stroke();
        }
      }
      const cOffset = Math.sin(t * Math.PI * 2) * 1.4;
      for (const baseC of [-1.2, 0, 1.2]) {
        ctx.beginPath();
        for (let i = 0; i <= 120; i += 1) {
          const x = -3.2 + (i / 120) * 6.4;
          const y = Math.sin(x) + baseC;
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.strokeStyle = c.muted;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let i = 0; i <= 140; i += 1) {
        const x = -3.2 + (i / 140) * 6.4;
        const y = Math.sin(x) + cOffset;
        if (i === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      }
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      drawBadge(ctx, `y = sin(x) + C   当前常数 C = ${cOffset.toFixed(2)}`, 12, 10, c);
    } else if (chapterId === 'integral') {
      const f = (x: number) => 0.25 * x * x + 0.5;
      const n = Math.max(2, Math.round(2 + t * 44));
      const { toX, toY } = draw2DAxes(ctx, w, h, -0.3, 3.4, -0.3, 3.2, c);
      const dx = 3 / n;
      let sum = 0;
      for (let i = 0; i < n; i += 1) {
        const xm = (i + 0.5) * dx;
        const ym = f(xm);
        sum += ym * dx;
        const xLeft = toX(i * dx);
        const xRight = toX((i + 1) * dx);
        const yTop = toY(ym);
        const yBase = toY(0);
        ctx.fillStyle = c.fill;
        ctx.fillRect(xLeft, yTop, xRight - xLeft, yBase - yTop);
        ctx.strokeStyle = c.primary;
        ctx.lineWidth = n > 24 ? 0.6 : 1.1;
        ctx.strokeRect(xLeft, yTop, xRight - xLeft, yBase - yTop);
      }
      ctx.beginPath();
      for (let i = 0; i <= 120; i += 1) {
        const x = (i / 120) * 3.1;
        if (i === 0) ctx.moveTo(toX(x), toY(f(x)));
        else ctx.lineTo(toX(x), toY(f(x)));
      }
      ctx.strokeStyle = c.secondary;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawBadge(ctx, `分点数 n = ${n}   Riemann 和 = ${sum.toFixed(4)}   精确值 = 3.7500`, 12, 10, c);
    } else if (chapterId === 'ode') {
      const { toX, toY } = draw2DAxes(ctx, w, h, 0, 5, -0.3, 2.8, c);
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1.2;
      for (let x = 0.25; x <= 4.8; x += 0.4) {
        for (let y = 0.2; y <= 2.5; y += 0.32) {
          const s = y * (1 - y / 2);
          const dx = 0.14 / Math.hypot(1, s);
          const dy = s * dx;
          ctx.beginPath();
          ctx.moveTo(toX(x - dx), toY(y - dy));
          ctx.lineTo(toX(x + dx), toY(y + dy));
          ctx.stroke();
        }
      }
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.secondary;
      ctx.beginPath();
      ctx.moveTo(0, toY(2));
      ctx.lineTo(w, toY(2));
      ctx.stroke();
      ctx.setLineDash([]);

      const maxX = 0.2 + t * 4.7;
      for (const y0 of [0.25, 0.7, 1.4, 2.55]) {
        ctx.beginPath();
        let y = y0;
        const steps = 90;
        const stepX = maxX / steps;
        for (let i = 0; i <= steps; i += 1) {
          const x = i * stepX;
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
          y += stepX * y * (1 - y / 2);
        }
        ctx.strokeStyle = y0 > 2 ? c.danger : c.primary;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }
      drawBadge(ctx, `Logistic 方程 y' = y(1 − y/2)   平衡态 y = 0, y = 2`, 12, 10, c);
    } else if (chapterId === 'series') {
      const maxK = Math.max(0, Math.floor(t * 12));
      const { toX, toY } = draw2DAxes(ctx, w, h, -Math.PI - 0.3, Math.PI + 0.3, -1.5, 1.5, c);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(toX(-Math.PI), toY(-1));
      ctx.lineTo(toX(0), toY(-1));
      ctx.lineTo(toX(0), toY(1));
      ctx.lineTo(toX(Math.PI), toY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      for (let i = 0; i <= 220; i += 1) {
        const x = -Math.PI + (i / 220) * (Math.PI * 2);
        let y = 0;
        for (let k = 0; k <= maxK; k += 1) {
          const m = 2 * k + 1;
          y += (4 / Math.PI) * (Math.sin(m * x) / m);
        }
        if (i === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      }
      ctx.strokeStyle = c.primary;
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.fillStyle = c.danger;
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawBadge(ctx, `Fourier 谐波叠加项数：${maxK + 1} 项（最高 ${(2 * maxK + 1)} 次谐波）`, 12, 10, c);
    } else if (chapterId === 'integral-app') {
      const camera: Camera3D = { yaw: cam.yaw, pitch: cam.pitch, scale: Math.min(w, h) * 0.22, cx: w * 0.5, cy: h * 0.55 };
      drawAxes3D(ctx, camera, 2.2, { axis: c.axis, label: c.ink });
      const radiusFn = (x: number) => 0.55 + 0.28 * Math.sin(x * 1.4) + 0.14 * x;
      const maxPhi = Math.max(0.25, t * Math.PI * 2);
      const nx = 14;
      const nPhi = 18;
      const quads: Quad3D[] = [];
      for (let i = 0; i < nx; i += 1) {
        const x0 = -1.2 + (i / nx) * 2.6;
        const x1 = -1.2 + ((i + 1) / nx) * 2.6;
        const r0 = radiusFn(x0);
        const r1 = radiusFn(x1);
        for (let j = 0; j < nPhi; j += 1) {
          const p0 = (j / nPhi) * maxPhi;
          const p1 = ((j + 1) / nPhi) * maxPhi;
          quads.push({
            points: [
              [x0, r0 * Math.cos(p0), r0 * Math.sin(p0)],
              [x1, r1 * Math.cos(p0), r1 * Math.sin(p0)],
              [x1, r1 * Math.cos(p1), r1 * Math.sin(p1)],
              [x0, r0 * Math.cos(p1), r0 * Math.sin(p1)],
            ],
            fill: i === Math.floor(t * nx) ? (dark ? 'rgba(224,169,76,0.75)' : 'rgba(200,130,36,0.72)') : elevationColor((r0 - 0.3) / 1.1, dark, 0.58),
            stroke: dark ? 'rgba(255,255,255,0.12)' : 'rgba(23,50,77,0.18)',
          });
        }
      }
      drawPolygonQuads3D(ctx, camera, quads);
      drawBadge(ctx, `旋转扫掠角 φ = ${Math.round((maxPhi * 180) / Math.PI)}°   圆盘微元 dV = πy² dx`, 12, 10, c);
    } else if (chapterId === 'geometry') {
      const camera: Camera3D = { yaw: cam.yaw, pitch: cam.pitch, scale: Math.min(w, h) * 0.23, cx: w * 0.5, cy: h * 0.62 };
      drawAxes3D(ctx, camera, 2.2, { axis: c.axis, label: c.ink });
      const angle = 0.35 + t * 2.2;
      const aVec: Vec3 = [1.5, 0.2, 0];
      const bVec: Vec3 = [1.35 * Math.cos(angle), 1.35 * Math.sin(angle), 0];
      const crossZ = aVec[0] * bVec[1] - aVec[1] * bVec[0];
      const crossVec: Vec3 = [0, 0, crossZ];

      drawPolygonQuads3D(ctx, camera, [
        {
          points: [[0, 0, 0], aVec, [aVec[0] + bVec[0], aVec[1] + bVec[1], 0], bVec],
          fill: c.fill,
          stroke: c.primary,
        },
      ]);
      drawArrow3D(ctx, camera, [0, 0, 0], aVec, c.primary, 2.8);
      drawArrow3D(ctx, camera, [0, 0, 0], bVec, c.secondary, 2.8);
      drawArrow3D(ctx, camera, [0, 0, 0], crossVec, c.danger, 3);
      drawBadge(ctx, `|a×b| = ${Math.abs(crossZ).toFixed(2)}（面积 = 法向量高度）`, 12, 10, c);
    } else if (chapterId === 'multivariable') {
      const camera: Camera3D = { yaw: cam.yaw, pitch: cam.pitch, scale: Math.min(w, h) * 0.24, cx: w * 0.5, cy: h * 0.56 };
      drawAxes3D(ctx, camera, 1.8, { axis: c.axis, label: c.ink });
      const f = (x: number, y: number) => (x * y) / (x * x + y * y + 0.02);
      const grid = 14;
      const quads: Quad3D[] = [];
      for (let i = 0; i < grid; i += 1) {
        const x0 = -1.3 + (i / grid) * 2.6;
        const x1 = -1.3 + ((i + 1) / grid) * 2.6;
        for (let j = 0; j < grid; j += 1) {
          const y0 = -1.3 + (j / grid) * 2.6;
          const y1 = -1.3 + ((j + 1) / grid) * 2.6;
          const zAvg = (f(x0, y0) + f(x1, y1)) * 0.5;
          quads.push({
            points: [
              [x0, y0, f(x0, y0)],
              [x1, y0, f(x1, y0)],
              [x1, y1, f(x1, y1)],
              [x0, y1, f(x0, y1)],
            ],
            fill: elevationColor(zAvg + 0.5, dark, 0.72),
            stroke: dark ? 'rgba(255,255,255,0.1)' : 'rgba(23,50,77,0.14)',
          });
        }
      }
      drawPolygonQuads3D(ctx, camera, quads);
      const dist = 1.2 * (1 - t * 0.92);
      const pAxis = project3D([dist, 0, f(dist, 0)], camera);
      const pDiag = project3D([dist * 0.72, dist * 0.72, f(dist * 0.72, dist * 0.72)], camera);
      ctx.fillStyle = c.primary;
      ctx.beginPath();
      ctx.arc(pAxis.x, pAxis.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.danger;
      ctx.beginPath();
      ctx.arc(pDiag.x, pDiag.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      drawBadge(ctx, `沿 y=0 → z=0.00   沿 y=x → z=${f(dist * 0.72, dist * 0.72).toFixed(2)}`, 12, 10, c);
    } else if (chapterId === 'multiple-integral') {
      const camera: Camera3D = { yaw: cam.yaw, pitch: cam.pitch, scale: Math.min(w, h) * 0.22, cx: w * 0.5, cy: h * 0.62 };
      drawAxes3D(ctx, camera, 2.0, { axis: c.axis, label: c.ink });
      const f = (x: number, y: number) => 1.5 - 0.18 * (x * x + y * y);
      const n = Math.max(3, Math.round(3 + t * 7));
      const quads: Quad3D[] = [];
      const size = 2.2 / n;
      for (let i = 0; i < n; i += 1) {
        const x0 = -1.1 + i * size;
        const x1 = x0 + size * 0.92;
        for (let j = 0; j < n; j += 1) {
          const y0 = -1.1 + j * size;
          const y1 = y0 + size * 0.92;
          const hVal = f((x0 + x1) * 0.5, (y0 + y1) * 0.5);
          const col = elevationColor((hVal - 0.6) / 1.0, dark, 0.78);
          const stroke = dark ? 'rgba(255,255,255,0.16)' : 'rgba(23,50,77,0.22)';
          quads.push(
            { points: [[x0, y0, hVal], [x1, y0, hVal], [x1, y1, hVal], [x0, y1, hVal]], fill: col, stroke },
            { points: [[x0, y0, 0], [x1, y0, 0], [x1, y0, hVal], [x0, y0, hVal]], fill: col, stroke },
            { points: [[x1, y0, 0], [x1, y1, 0], [x1, y1, hVal], [x1, y0, hVal]], fill: col, stroke },
          );
        }
      }
      drawPolygonQuads3D(ctx, camera, quads);
      drawBadge(ctx, `微元柱分割：${n} × ${n} = ${n * n} 根曲顶棱柱`, 12, 10, c);
    } else if (chapterId === 'field-integral') {
      const camera: Camera3D = { yaw: cam.yaw, pitch: cam.pitch, scale: Math.min(w, h) * 0.23, cx: w * 0.5, cy: h * 0.58 };
      drawAxes3D(ctx, camera, 2.0, { axis: c.axis, label: c.ink });
      const radius = 1.25;
      for (let i = 0; i < 36; i += 1) {
        const a0 = (i / 36) * Math.PI * 2;
        const a1 = ((i + 1) / 36) * Math.PI * 2;
        drawLine3D(ctx, camera, [radius * Math.cos(a0), radius * Math.sin(a0), 0.2], [radius * Math.cos(a1), radius * Math.sin(a1), 0.2], c.primary, 2.4);
      }
      for (const gx of [-0.7, 0, 0.7]) {
        for (const gy of [-0.7, 0, 0.7]) {
          drawArrow3D(ctx, camera, [gx, gy, 0.2], [gx - gy * 0.28, gy + gx * 0.28, 0.85], c.secondary, 1.8, 6);
        }
      }
      for (let k = 0; k < 6; k += 1) {
        const angle = (t + k / 6) * Math.PI * 2;
        const pt = project3D([radius * Math.cos(angle), radius * Math.sin(angle), 0.2], camera);
        ctx.fillStyle = c.danger;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBadge(ctx, `边界环量 ∮ F·dr = ∬ (rot F)·dS   (Stokes / Green)`, 12, 10, c);
    }
  }, [chapterId, t, cam, darkTheme]);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!spec.is3D) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch };
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setCam({
      yaw: dragRef.current.yaw + dx * 0.01,
      pitch: Math.max(-1.2, Math.min(1.2, dragRef.current.pitch + dy * 0.01)),
    });
  };

  return (
    <section className="concept-stage" aria-label="概念动画剧场">
      <header className="concept-stage-head">
        <div>
          <span className="concept-stage-kicker">
            <Sparkles size={14} aria-hidden="true" />
            概念动画剧场 · 文字转动态几何
          </span>
          <h3>{spec.title}</h3>
        </div>
        {spec.is3D && (
          <span className="concept-3d-badge">
            <Box size={14} aria-hidden="true" />
            可鼠标拖拽旋转 3D 视角
          </span>
        )}
      </header>

      <div className="concept-stage-canvas-wrap">
        <canvas
          ref={canvasRef}
          className={`concept-stage-canvas${spec.is3D ? ' is-3d' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerCancel={() => { dragRef.current = null; }}
        />
      </div>

      <div className="concept-stage-controls">
        <button
          type="button"
          className="button button-quiet"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? '暂停动画' : '播放动画'}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          <span>{playing ? '暂停' : '播放'}</span>
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={t}
          aria-label="动画时间进度"
          onChange={(e) => {
            setPlaying(false);
            setT(Number(e.target.value));
          }}
        />
        <div className="pill-group">
          {[0.5, 1, 1.5].map((s) => (
            <button
              key={s}
              type="button"
              className={speed === s ? 'is-active' : ''}
              onClick={() => setSpeed(s)}
            >
              {s}×
            </button>
          ))}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="重置动画"
          onClick={() => {
            setT(0.05);
            setCam({ yaw: 0.72, pitch: 0.42 });
          }}
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <ol className="concept-stage-steps">
        {spec.steps.map((step, idx) => (
          <li key={step} className={idx === activeStepIdx ? 'is-active' : ''}>
            <span>{idx + 1}</span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
