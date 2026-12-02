import { useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { Segmented, Slider } from '../Controls';
import { MathTex } from '../MathTex';
import { formatNumber, linePath } from '../../lib/math';
import {
  circulation,
  epsilonThresholdByModel,
  eulerStepSeries,
  exactOdeByModel,
  polarRegionArea,
  projectionTargetAngle,
  sectorArea,
  sequenceTermByModel,
  vectorProjectionByModel,
  type EpsilonModel,
  type EulerModel,
  type PolarModel,
  type ProjectionModel,
} from '../../lib/chapterExperiments';
import type { ChapterLabId, NoteRequest } from '../../types';

interface Parameter {
  label: string;
  initial: number;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
}

interface VariantOption {
  id: string;
  label: string;
}

interface Model {
  chapter: string;
  chapterId: string;
  title: string;
  variantLabel: string;
  variants: VariantOption[];
  formula: (variant: string) => string;
  parameters: [Parameter, Parameter];
  observation: (variant: string) => string;
  conclusion: (variant: string) => string;
  pitfall: string;
  graph: (a: number, b: number, variant: string) => ReactNode;
  readings: (a: number, b: number, variant: string) => [string, number][];
  legend: (variant: string) => string;
}

const T = String.raw;
const rad = (d: number) => (d * Math.PI) / 180;
const pct = (n: number) => (n / 100).toFixed(2);
const svgPoint = (x: number, y: number): [number, number] => [340 + 92 * x, 200 - 92 * y];
const points = (fn: (i: number) => [number, number], n: number) => linePath(Array.from({ length: n }, (_, i) => fn(i)));
const clampSvgY = (py: number) => Math.max(20, Math.min(370, py));
const axes = (
  <g className="plot-axis">
    <line x1="45" y1="200" x2="635" y2="200" />
    <line x1="340" y1="27" x2="340" y2="373" />
  </g>
);
const tick = (x: number, y: number, label: string) => <text className="plot-ticks" x={x} y={y}>{label}</text>;
const axesLabels = <>{tick(644, 204, 'x')}{tick(340, 21, 'y')}</>;

const models: Record<ChapterLabId, Model> = {
  epsilon: {
    chapter: '函数、极限与连续',
    chapterId: 'limits',
    title: '给定误差带 ε，从第几项起全部落入带内？',
    variantLabel: '数列模型',
    variants: [
      { id: 'harmonic', label: '单调 A/n' },
      { id: 'alternating', label: '交错 (−1)ⁿA/n' },
      { id: 'sqrt', label: '慢速 A/√n' },
    ],
    formula: (variant) => variant === 'alternating'
      ? T`a_n=\frac{(-1)^n A}{n},\quad N=\left\lfloor\frac{A}{\varepsilon}\right\rfloor,\quad |a_n-0|<\varepsilon`
      : variant === 'sqrt'
        ? T`a_n=\frac{A}{\sqrt{n}},\quad N=\left\lfloor\left(\frac{A}{\varepsilon}\right)^2\right\rfloor,\quad n>N\implies a_n<\varepsilon`
        : T`a_n=\frac{A}{n},\quad A>0,\quad N=\left\lfloor\frac{A}{\varepsilon}\right\rfloor`,
    parameters: [
      { label: '分子 A', initial: 2, min: 1, max: 4, step: 1 },
      { label: '误差带 ε', initial: 25, min: 10, max: 80, step: 5, format: pct },
    ],
    observation: (variant) => variant === 'alternating'
      ? '交错数列会一正一负地穿过极限 0 来回摆动，并不单调！但只要同时落进上下对称的 (−ε, ε) 误差带内，一样算严格收敛。'
      : variant === 'sqrt'
        ? '1/√n 收敛比 1/n 慢得多：把误差 ε 缩半时，门槛 N 不是翻倍而是变成 4 倍（按平方增长），因此更常跑到右侧画面之外。'
        : '把 ε 调得越小，蓝色的“门槛项数 N”就越往右推。特别注意：正好踩在虚线 ε 上的点不算达标，定义要求的是严格小于 ε。',
    conclusion: (variant) => variant === 'alternating'
      ? '对任意 ε>0，只要取 N=⌊A/ε⌋，就有 |aₙ−0|=A/n<ε 恒成立；极限概念不需要数列“单调靠近”，只需要距离 |aₙ−A| 最终任意小。'
      : variant === 'sqrt'
        ? '对任意 ε>0，需要 A/√n<ε ⇔ n>(A/ε)²，取 N=⌊(A/ε)²⌋ 即可保证从第 N+1 项起全部进入带内，不同数列门槛增长速度截然不同。'
        : '对任何给定的 ε>0，只要取 N=⌊A/ε⌋，那么之后每一项 n>N 都满足 n>A/ε，从而 |aₙ−0|=A/n<ε。这样就一次性管住了后面无穷多项。',
    pitfall: '只数图上最前面几十个点符合条件，以为“一定要单调减小才叫收敛”，或把刚好等于 ε 的边缘点也算作落入误差带内。',
    legend: (variant) => variant === 'alternating'
      ? '浅青带：−ε 到 +ε 双侧误差带；墨蓝竖线：门槛 N；青点：严格达标的后续项。'
      : '浅青带：0 到 ε 误差范围；墨蓝竖线：门槛 N；青点：严格达标的后续项。',
    readings: (a, b, variant) => {
      const model = variant as EpsilonModel;
      const eps = b / 100;
      const threshold = epsilonThresholdByModel(model, a, eps);
      return [
        ['阈值 N', threshold],
        ['首个必在带内的项 n', threshold + 1],
        ['该项 aₙ', sequenceTermByModel(model, a, threshold + 1)],
      ];
    },
    graph: (a, b, variant) => {
      const model = variant as EpsilonModel;
      const eps = b / 100;
      const threshold = epsilonThresholdByModel(model, a, eps);
      const x = (n: number) => 50 + 8.9 * n;
      const isAlt = model === 'alternating';
      const baseline = isAlt ? 200 : 346;
      const scaleY = isAlt ? 70 : 72;
      const y = (v: number) => baseline - scaleY * v;
      const bandTop = y(eps);
      const bandHeight = isAlt ? y(-eps) - y(eps) : baseline - bandTop;

      return (
        <>
          <rect x="50" y={bandTop} width="570" height={bandHeight} fill="#e1efec" />
          <g className="plot-axis">
            <line x1="50" y1={baseline} x2="632" y2={baseline} />
            <line x1="50" y1="37" x2="50" y2="352" />
          </g>
          <line x1="50" y1={y(eps)} x2="620" y2={y(eps)} className="evaluation-line" />
          {isAlt && <line x1="50" y1={y(-eps)} x2="620" y2={y(-eps)} className="evaluation-line" />}
          {threshold <= 64 && (
            <line x1={x(threshold)} y1="42" x2={x(threshold)} y2="346" stroke="#17324d" strokeDasharray="4 4" />
          )}
          {Array.from({ length: 64 }, (_, i) => {
            const n = i + 1;
            return (
              <circle
                key={n}
                cx={x(n)}
                cy={clampSvgY(y(sequenceTermByModel(model, a, n)))}
                r="3"
                fill={n > threshold ? '#147d7e' : '#b0445b'}
              />
            );
          })}
          {tick(637, baseline + 4, 'n')}
          {tick(49, 28, 'aₙ')}
          {tick(x(20), 368, '20')}
          {tick(x(40), 368, '40')}
          {tick(x(60), 368, '60')}
          {threshold <= 64 ? tick(x(threshold), 35, 'N') : tick(545, 35, `N=${threshold}→`)}
          {tick(634, y(eps) + 3, '+ε')}
          {isAlt && tick(634, y(-eps) + 3, '−ε')}
        </>
      );
    },
  },
  euler: {
    chapter: '常微分方程',
    chapterId: 'ode',
    title: '沿切线走小步：Euler 折线与精确解差多少？',
    variantLabel: '微分方程模型',
    variants: [
      { id: 'exp', label: "指数 y'=λy" },
      { id: 'logistic', label: 'Logistic 增长' },
      { id: 'gaussian', label: "高斯 y'=−2λxy" },
    ],
    formula: (variant) => variant === 'logistic'
      ? T`y'=\lambda y(1-y),\quad y(0)=0.2,\quad y(x)=\frac{1}{1+4e^{-\lambda x}}`
      : variant === 'gaussian'
        ? T`y'=-2\lambda x y,\quad y(0)=1,\quad y(x)=e^{-\lambda x^2}`
        : T`y'=\lambda y,\quad y(0)=1,\quad y(x)=e^{\lambda x},\quad y_{j+1}=(1+\lambda h)y_j`,
    parameters: [
      { label: '系数 λ', initial: 100, min: -200, max: 150, step: 10, format: pct },
      { label: '等分步数 n', initial: 5, min: 2, max: 40, step: 1 },
    ],
    observation: (variant) => variant === 'logistic'
      ? 'Logistic 曲线先加速增长再趋近环境容量 1（出现 S 形拐点）；当步数 n 太小时，凹区间和凸区间的切线折线分别在精确曲线上下两侧穿行。'
      : variant === 'gaussian'
        ? '系数为正时，钟形高斯曲线在 x=0 平顶、随后拐头向下衰减；步长过大时，负斜率可能把折线直接拉过 x 轴甚至振荡发散。'
        : '固定 λ=1 把步数 n 调大，红色折线在终点会越来越贴近精确的指数曲线；把 λ 调成正数或负数，还能对比指数爆炸与指数衰减。',
    conclusion: (variant) => variant === 'logistic'
      ? '非线性方程 y\'=λy(1−y) 经分离变量可求得精确 S 形解；Euler 折线每步产生 O(h²) 局部误差、总累积 O(h)=O(1/n) 截断误差，步数不够大时会错过稳态值。'
      : variant === 'gaussian'
        ? '当 λ 较大（即方程刚性较强）时，Euler 显式格式步长过大不仅失去精度，还会违背非负保正性；加密步长或改用隐式格式才能保持稳定。'
        : '在 [0,1] 上取步长 h=1/n，走 n 步得到的近似值是 (1+λ/n)ⁿ；只有当 n→∞ 时它才趋于精确解 e^λ。任何有限步数都带有截断误差。',
    pitfall: '把数值算出来的折线直接当成微分方程的精确解，或者以为任何步长下显式 Euler 法都能稳定收敛且保持真实解的凹凸性与符号。',
    legend: () => '墨蓝曲线：精确解曲线；红线与红点：Euler 折线近似。',
    readings: (a, n, variant) => {
      const model = variant as EulerModel;
      const lambda = a / 100;
      const series = eulerStepSeries(model, lambda, n);
      const approx = series[series.length - 1];
      const exact = exactOdeByModel(model, lambda, 1);
      return [
        ['近似 y(1)', approx],
        ['精确 y(1)', exact],
        ['绝对误差', Math.abs(approx - exact)],
      ];
    },
    graph: (a, n, variant) => {
      const model = variant as EulerModel;
      const lambda = a / 100;
      const series = eulerStepSeries(model, lambda, n);
      const x = (v: number) => 50 + 570 * v;
      const yScale = model === 'exp' ? 67 : 135;
      const yBase = model === 'logistic' ? 320 : 346;
      const y = (v: number) => clampSvgY(yBase - yScale * v);
      return (
        <>
          <g className="plot-axis">
            <line x1="50" y1={yBase} x2="630" y2={yBase} />
            <line x1="50" y1="36" x2="50" y2="356" />
          </g>
          <path className="function-curve" d={points((i) => [x(i / 200), y(exactOdeByModel(model, lambda, i / 200))], 201)} />
          <path className="approximation-curve" d={points((i) => [x(i / n), y(series[i])], n + 1)} />
          {series.map((val, i) => <circle key={i} cx={x(i / n)} cy={y(val)} r="3" fill="#b0445b" />)}
          {tick(630, yBase + 19, 'x')}
          {tick(50, 26, 'y')}
          {tick(50, yBase + 19, '0')}
          {tick(x(1), yBase + 19, '1')}
        </>
      );
    },
  },
  projection: {
    chapter: '空间解析几何',
    chapterId: 'geometry',
    title: '为什么向量的“投影”长度可以是负数？',
    variantLabel: '投影目标方向',
    variants: [
      { id: 'xaxis', label: '向 x 轴投影' },
      { id: 'diagonal', label: '向斜向量 (3/5,4/5) 投影' },
    ],
    formula: (variant) => variant === 'diagonal'
      ? T`\mathbf{u}=\left(\frac{3}{5},\frac{4}{5},0\right),\qquad \operatorname{Prj}_{\mathbf{u}}\mathbf{v}=\frac{\mathbf{v}\cdot\mathbf{u}}{|\mathbf{u}|}=L\cos(\theta-\alpha)`
      : T`\mathbf v=(L\cos\theta,L\sin\theta,0),\qquad \mathbf v\cdot(1,0,0)=L\cos\theta`,
    parameters: [
      { label: '向量长度 L', initial: 120, min: 50, max: 170, step: 10, format: pct },
      { label: '与 x 轴夹角 θ', initial: 40, min: 0, max: 180, step: 1, format: (d) => `${d}°` },
    ],
    observation: (variant) => variant === 'diagonal'
      ? '目标轴指向第一象限 53.1° 方向。当夹角 θ 越过 53.1°+90°≈143°（两向量成钝角）后，垂足同样会掉到目标方向的反延长线上，有向投影变成负数！'
      : '拖动夹角 θ 越过 90° 后，垂足会从 x 轴正半轴跑去负半轴。负号并不是“长度出错了”，而是告诉你影子倒向了反方向。',
    conclusion: (variant) => variant === 'diagonal'
      ? '向量 a 在任意非零向量 b 上的有向投影等于 (a·b)/|b|（务必除以单位化分母 |b|！）；夹角大于 90° 时投影为负，等于 90° 时投影恰好为 0。'
      : '向量在正 x 方向上的有向（标量）投影为 Lcosθ，可正可负可为零；而投影向量是 (Lcosθ,0,0)，它的几何长度（模）是 |Lcosθ|。',
    pitfall: '把可正可负的“有向标量投影”与永远非负的“投影向量的模”混为一谈，或求一般方向投影时忘了除以目标方向向量的模。',
    legend: (variant) => variant === 'diagonal'
      ? '墨蓝箭头：原向量；青虚线：投影目标方向轴；红粗线：有向投影分量。'
      : '墨蓝箭头：原向量；虚线：垂线；红粗线：有向投影分量。',
    readings: (a, d, variant) => {
      const model = variant as ProjectionModel;
      const proj = vectorProjectionByModel(model, a / 100, d);
      return [
        ['有符号投影', proj],
        ['投影向量的模', Math.abs(proj)],
      ];
    },
    graph: (a, d, variant) => {
      const model = variant as ProjectionModel;
      const len = a / 100;
      const alpha = projectionTargetAngle(model);
      const proj = vectorProjectionByModel(model, len, d);
      const vx = len * Math.cos(rad(d));
      const vy = len * Math.sin(rad(d));
      const fx = proj * Math.cos(alpha);
      const fy = proj * Math.sin(alpha);
      const [x, y] = svgPoint(vx, vy);
      const [px, py] = svgPoint(fx, fy);
      const [uNegX, uNegY] = svgPoint(-2.2 * Math.cos(alpha), -2.2 * Math.sin(alpha));
      const [uPosX, uPosY] = svgPoint(2.2 * Math.cos(alpha), 2.2 * Math.sin(alpha));

      return (
        <>
          <defs>
            <marker id="projection-head" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0 0L8 4L0 8Z" fill="#17324d" />
            </marker>
          </defs>
          {axes}
          {axesLabels}
          {model === 'diagonal' && (
            <line x1={uNegX} y1={uNegY} x2={uPosX} y2={uPosY} stroke="#147d7e" strokeWidth="1.4" strokeDasharray="5 4" />
          )}
          <line x1={x} y1={y} x2={px} y2={py} className="evaluation-line" />
          <line x1="340" y1="200" x2={px} y2={py} stroke="#b0445b" strokeWidth="5" />
          <line x1="340" y1="200" x2={x} y2={y} stroke="#17324d" strokeWidth="3" markerEnd="url(#projection-head)" />
          {tick(px, py + 20, '垂足')}
        </>
      );
    },
  },
  polar: {
    chapter: '重积分',
    chapterId: 'multiple-integral',
    title: '为什么极坐标面积元必须多乘一个 r？',
    variantLabel: '积分区域类型',
    variants: [
      { id: 'sector', label: '实心扇形' },
      { id: 'annulus', label: '外半环 [R/2, R]' },
    ],
    formula: (variant) => variant === 'annulus'
      ? T`A=\int_0^\theta\int_{R/2}^R r\,dr\,d\varphi=\frac{3\theta R^2}{8}=0.75\cdot A_{\text{全扇}}`
      : T`A=\int_0^\theta\int_0^R r\,dr\,d\varphi=\frac{\theta R^2}{2}\quad(\theta\text{ in radians})`,
    parameters: [
      { label: '扇形外半径 R', initial: 125, min: 25, max: 175, step: 5, format: pct },
      { label: '圆心角 θ', initial: 60, min: 15, max: 360, step: 15, format: (d) => `${d}°` },
    ],
    observation: (variant) => variant === 'annulus'
      ? '尽管内半段 [0, R/2] 与外半环 [R/2, R] 的径向厚度都是 R/2，但外半环居然独占了整个扇形 75%（3/4）的面积！越靠近外圈 r 越大，单位 dr 撑开的弧带面积越宽。'
      : '虽然径向步长 dr 都一样宽，但越往外圈走，同样角度撑开的弧长 r dφ 就越长！所以半径翻倍时，扇形面积会变成原来的四倍。',
    conclusion: (variant) => variant === 'annulus'
      ? '极坐标面积元 dA=r dr dφ 中线性放大的因子 r 直接决定了外圈权重更大：∫_{R/2}^R r dr = (3/8)R²，恰好印证了外半环占总面积 3/4。'
      : '极坐标变换的 Jacobian 伸缩倍率就是 r，因此面积元 dA = r dr dφ；积分后得到 θR²/2，且公式里的圆心角 θ 必须先换成弧度。',
    pitfall: '极坐标换元时漏乘 r（直接写成 dr dφ），或者忘记把角度制（度）换算成弧度制就代入面积公式。',
    legend: (variant) => variant === 'annulus'
      ? '青色扇环：外半环 [R/2, R]；虚线内部为等厚却只占 25% 面积的内半扇形。'
      : '青色扇形：积分区域；内部同心弧：等距径向步长示意。',
    readings: (r, d, variant) => {
      const model = variant as PolarModel;
      const angle = rad(d);
      return [
        ['圆心角（弧度）', angle],
        [model === 'annulus' ? '外半环面积' : '精确扇形面积', polarRegionArea(model, r / 100, angle)],
      ];
    },
    graph: (a, d, variant) => {
      const model = variant as PolarModel;
      const radius = a / 100;
      const steps = 120;
      const arc = (r: number) => points((i) => svgPoint(r * Math.cos((rad(d) * i) / steps), r * Math.sin((rad(d) * i) / steps)), steps + 1);
      const outer = arc(radius);
      const innerR = radius * 0.5;
      const innerRev = points(
        (i) => svgPoint(innerR * Math.cos((rad(d) * (steps - i)) / steps), innerR * Math.sin((rad(d) * (steps - i)) / steps)),
        steps + 1,
      );
      return (
        <>
          {axes}
          {axesLabels}
          {model === 'annulus' ? (
            <>
              <path d={`${outer} ${innerRev.replace(/^M/, 'L')} Z`} fill="#e1efec" stroke="#147d7e" strokeWidth="2" />
              <path d={`${arc(innerR)} L340,200 Z`} fill="none" stroke="#147d7e" strokeOpacity=".45" strokeDasharray="4 4" />
              <path d={arc(radius * 0.75)} stroke="#147d7e" strokeOpacity=".5" fill="none" />
              {tick(341 + innerR * 92, 224, 'R/2')}
              {tick(341 + radius * 92, 224, 'R')}
            </>
          ) : (
            <>
              <path d={`${outer} L340,200 Z`} fill="#e1efec" stroke="#147d7e" strokeWidth="2" />
              {[.25, .5, .75].map((f) => <path key={f} d={arc(f * radius)} stroke="#147d7e" strokeOpacity=".55" fill="none" />)}
              {tick(341 + radius * 92, 224, 'R')}
            </>
          )}
        </>
      );
    },
  },
  circulation: {
    chapter: '曲线积分与曲面积分',
    chapterId: 'field-integral',
    title: '闭曲线上的环量怎样随方向、半径与奇点变化？',
    variantLabel: '向量场类型',
    variants: [
      { id: 'smooth', label: '光滑旋转场 (−y, x)' },
      { id: 'singular', label: '奇点场 (−y, x)/(x²+y²)' },
    ],
    formula: (variant) => variant === 'singular'
      ? T`\mathbf{F}=\left(\frac{-y}{x^2+y^2},\frac{x}{x^2+y^2}\right),\quad Q_x-P_y\equiv 0\ ((x,y)\neq 0),\quad \oint_{C_R^+}\mathbf{F}\cdot d\mathbf{r}=2\pi`
      : T`\mathbf F=(-y,x),\qquad \oint_{C_R^+}\mathbf F\cdot d\mathbf r=2\pi R^2`,
    parameters: [
      { label: '圆半径 R', initial: 100, min: 30, max: 170, step: 5, format: pct },
      { label: '曲线方向', initial: 1, min: -1, max: 1, step: 2, format: (d) => d > 0 ? '逆时针' : '顺时针' },
    ],
    observation: (variant) => variant === 'singular'
      ? '惊奇发现：把半径 R 从 0.3 拉大到 1.7，旋度密度明明处处为 0，环量数值却纹丝不动保持 ±2π（只随方向反转正负，跟 R 无关！）——因为原点奇点在圈内。'
      : '切换逆时针和顺时针方向，环量的绝对值不变，但正负号立刻反转；对这个处处光滑的旋转场，半径翻倍会让环量绝对值变成四倍（与圆面积成正比）。',
    conclusion: (variant) => variant === 'singular'
      ? '原点 (0,0) 是分母为零的奇点，圆盘内部不满足 Green 公式所需的光滑前提，所以即使圈外 Qₓ−Pᵧ=0 也不能直接断定闭路积分为 0；反向则同样变号。'
      : '由 Green 公式，正向闭曲线上的环量等于内部旋度密度 Qₓ−Pᵧ 的二重积分。此场在全平面光滑且 Qₓ−Pᵧ 恒等于 2，乘以圆面积 πR² 得 2πR²；反向则变号。',
    pitfall: '计算第二型曲线积分时忘了看清路径是逆时针还是顺时针，或者没检查圆盘内部是否藏着分母为零的奇点就乱套 Green 公式。',
    legend: (variant) => variant === 'singular'
      ? '青线：封闭积分路径；红圈：原点奇点 (0,0)（无定义）；墨蓝箭头：行走方向。'
      : '青线：封闭积分路径；墨蓝箭头：所选行走方向。',
    readings: (a, d, variant) => {
      const singular = variant === 'singular';
      return [
        ['有向环量', circulation(a / 100, d, singular)],
        ['区域面积', sectorArea(a / 100, 2 * Math.PI)],
      ];
    },
    graph: (a, d, variant) => {
      const r = a / 100;
      const circle = points((i) => svgPoint(r * Math.cos((i * Math.PI) / 60), r * Math.sin((i * Math.PI) / 60)), 121);
      return (
        <>
          <defs>
            <marker id="circ-head" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0 0L7 3.5L0 7Z" fill="#17324d" />
            </marker>
          </defs>
          {axes}
          {axesLabels}
          <path d={`${circle} Z`} fill="#e1efec" fillOpacity=".75" stroke="#147d7e" strokeWidth="2.5" />
          {[0, 1, 2, 3].map((i) => {
            const t = (i * Math.PI) / 2;
            return (
              <path
                key={i}
                d={points((j) => svgPoint(r * Math.cos(t + (d * (j - 8)) / 40), r * Math.sin(t + (d * (j - 8)) / 40)), 17)}
                fill="none"
                stroke="#17324d"
                strokeWidth="2.8"
                markerEnd="url(#circ-head)"
              />
            );
          })}
          {variant === 'singular' && (
            <>
              <circle cx="340" cy="200" r="6" className="origin-point" />
              {tick(364, 190, '奇点')}
            </>
          )}
        </>
      );
    },
  },
};

export function ChapterLab({ id, onAddNote }: { id: ChapterLabId; onAddNote: (request: NoteRequest) => void }) {
  const model = models[id];
  const [variant, setVariant] = useState(model.variants[0].id);
  const [a, setA] = useState(model.parameters[0].initial);
  const [b, setB] = useState(model.parameters[1].initial);
  const readings = model.readings(a, b, variant);
  const activeVariantLabel = model.variants.find((item) => item.id === variant)?.label ?? variant;

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>{model.chapter}</p><h2>{model.title}</h2></div>
        <span className="experiment-tag">交互验证</span>
      </header>
      <div className="experiment-formula"><MathTex tex={model.formula(variant)} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg viewBox="0 0 680 400" role="img" aria-label={model.title}>{model.graph(a, b, variant)}</svg>
          <div className="plot-legend">{model.legend(variant)}</div>
        </div>
        <aside className="experiment-controls">
          <Segmented
            label={model.variantLabel}
            value={variant}
            onChange={setVariant}
            options={model.variants.map((item) => ({ value: item.id, label: item.label }))}
          />
          {model.parameters.map(({ initial: _, ...param }, i) => (
            <Slider key={param.label} {...param} value={i === 0 ? a : b} onChange={i === 0 ? setA : setB} />
          ))}
          <div className={`metric-grid ${readings.length === 3 ? 'metric-grid-three' : ''}`}>
            {readings.map(([label, value]) => <div key={label}><span>{label}</span><strong>{formatNumber(value, 8)}</strong></div>)}
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section><span>观察</span><h3>试着切换模型并改变参数</h3><p>{model.observation(variant)}</p></section>
        <section className="strict-conclusion"><span>严格结论</span><h3>回到公式与条件</h3><p>{model.conclusion(variant)}</p></section>
      </div>
      <button
        type="button"
        className="button button-outline experiment-note-button"
        onClick={() => onAddNote({
          title: `${model.title}（${activeVariantLabel}）`,
          chapterId: model.chapterId,
          question: `${model.title}｜当前模型：${activeVariantLabel}，参数：${model.parameters.map((p, i) => `${p.label}=${p.format?.(i === 0 ? a : b) ?? (i === 0 ? a : b)}`).join('，')}`,
          error: model.pitfall,
          correction: model.conclusion(variant),
          reference: `高等数学 · ${model.chapter}（按教材版本核对）`,
        })}
      >
        <Plus size={16} />记录这次观察
      </button>
    </section>
  );
}
