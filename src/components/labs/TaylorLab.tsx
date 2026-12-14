import { useState, type PointerEvent } from 'react';
import { Plus } from 'lucide-react';
import type { NoteRequest } from '../../types';
import { formatNumber, linePath } from '../../lib/math';
import { taylorApprox, taylorFunctions, type TaylorFunctionId } from '../../lib/experiments';
import { Notice, Segmented, Slider } from '../Controls';
import { MathTex } from '../MathTex';

const W = 680;
const H = 390;
const PAD = 46;

const formulas: Record<TaylorFunctionId, string> = {
  sin: '\\sin x=x-\\frac{x^3}{3!}+\\frac{x^5}{5!}-\\cdots\\quad(x\\in\\mathbb{R})',
  cos: '\\cos x=1-\\frac{x^2}{2!}+\\frac{x^4}{4!}-\\cdots\\quad(x\\in\\mathbb{R})',
  exp: 'e^x=1+x+\\frac{x^2}{2!}+\\frac{x^3}{3!}+\\cdots\\quad(x\\in\\mathbb{R})',
  ln1p: '\\ln(1+x)=x-\\frac{x^2}{2}+\\frac{x^3}{3}-\\frac{x^4}{4}+\\cdots\\quad(-1<x\\le 1)',
  tan: '\\tan x=x+\\frac{x^3}{3}+\\frac{2x^5}{15}+\\frac{17x^7}{315}+\\cdots\\quad\\left(|x|<\\frac{\\pi}{2}\\right)',
  binomial: '(1+x)^\\alpha=1+\\alpha x+\\frac{\\alpha(\\alpha-1)}{2!}x^2+\\cdots\\quad(|x|<1)',
  powerBase: '(1+a)^x=e^{x\\ln(1+a)}=1+x\\ln(1+a)+\\frac{x^2\\ln^2(1+a)}{2!}+\\cdots\\quad(x\\in\\mathbb{R})',
  arctan: '\\arctan x=x-\\frac{x^3}{3}+\\frac{x^5}{5}-\\frac{x^7}{7}+\\cdots\\quad(|x|\\le 1)',
};

function clampPlotY(py: number) {
  return Math.max(PAD - 60, Math.min(H - PAD + 60, py));
}

export function TaylorLab({ onAddNote }: { onAddNote: (request: NoteRequest) => void }) {
  const [functionId, setFunctionId] = useState<TaylorFunctionId>('sin');
  const [order, setOrder] = useState(5);
  const [x, setX] = useState(1.2);
  const [alpha, setAlpha] = useState(0.5);
  const [baseA, setBaseA] = useState(1.0);
  const [dragging, setDragging] = useState(false);
  const config = taylorFunctions[functionId];
  const updateXFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * W;
    const ratio = (svgX - PAD) / (W - 2 * PAD);
    const rawX = config.minX + ratio * (config.maxX - config.minX);
    const clamped = Math.max(config.sliderMin, Math.min(config.sliderMax, rawX));
    setX(Number((Math.round(clamped / 0.05) * 0.05).toFixed(2)));
  };
  const param = functionId === 'binomial' ? alpha : functionId === 'powerBase' ? baseA : undefined;
  const handleSelectFunction = (nextId: TaylorFunctionId) => {
    const nextConfig = taylorFunctions[nextId];
    setFunctionId(nextId);
    setX((prev) => Number(Math.max(nextConfig.sliderMin, Math.min(nextConfig.sliderMax, prev)).toFixed(2)));
  };
  const mapX = (value: number) => PAD + ((value - config.minX) / (config.maxX - config.minX)) * (W - 2 * PAD);
  const mapY = (value: number) => H - PAD - ((value - config.minY) / (config.maxY - config.minY)) * (H - 2 * PAD);
  const actual = config.fn(x, param);
  const approximation = taylorApprox(functionId, x, order, param);
  const error = Math.abs(actual - approximation);
  const sampleX = Array.from({ length: 321 }, (_, index) => config.minX + (index / 320) * (config.maxX - config.minX));
  const actualPath = sampleX.map((value) => [mapX(value), clampPlotY(mapY(config.fn(value, param)))] as [number, number]);
  const taylorPath = sampleX.map((value) => [mapX(value), clampPlotY(mapY(taylorApprox(functionId, value, order, param)))] as [number, number]);
  const radiusGuides = config.radius === null
    ? []
    : [-config.radius, config.radius].filter((boundary) => boundary > config.minX && boundary < config.maxX);
  const radiusLabel = functionId === 'tan' ? 'π/2' : '1';
  const orderHint = functionId === 'sin' || functionId === 'cos' || functionId === 'tan' || functionId === 'arctan'
    ? '奇函数或偶函数展开中，缺项系数自然为 0'
    : '展开点 x=0 附近阶数越高贴合越好，超出收敛半径则会发散';
  const parameterNote = functionId === 'binomial'
    ? `（α=${alpha.toFixed(2)}）`
    : functionId === 'powerBase'
      ? `（a=${baseA.toFixed(1)}，底数=${(1 + baseA).toFixed(1)}）`
      : '';

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>一元函数微分学 · 局部逼近</p><h2>Taylor 多项式多保留一阶，图像会怎么贴合？</h2></div>
        <span className="experiment-tag">逼近实验</span>
      </header>
      <div className="experiment-formula"><MathTex tex={formulas[functionId]} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="is-interactive"
            role="img"
            aria-label={`${config.label} 与不超过 ${order} 阶的 Taylor 多项式`}
            onPointerDown={(event) => {
              setDragging(true);
              event.currentTarget.setPointerCapture?.(event.pointerId);
              updateXFromPointer(event);
            }}
            onPointerMove={(event) => {
              if (dragging) updateXFromPointer(event);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            <defs><clipPath id="taylor-plot-clip"><rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} /></clipPath></defs>
            <g className="plot-grid-lines">
              <line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} />
              <line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} />
            </g>
            <g clipPath="url(#taylor-plot-clip)">
              {radiusGuides.map((boundary) => (
                <line
                  key={boundary}
                  x1={mapX(boundary)}
                  y1={PAD}
                  x2={mapX(boundary)}
                  y2={H - PAD}
                  stroke="#147d7e"
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                />
              ))}
              <path d={linePath(actualPath)} className="function-curve" />
              <path d={linePath(taylorPath)} className="approximation-curve" />
              <line x1={mapX(x)} y1={PAD} x2={mapX(x)} y2={H - PAD} className="evaluation-line" />
              <circle cx={mapX(x)} cy={clampPlotY(mapY(actual))} r={6} className="actual-point" />
              <circle cx={mapX(x)} cy={clampPlotY(mapY(approximation))} r={6} className="approximation-point" />
            </g>
            <g className="plot-axis"><line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} /></g>
            <g className="plot-ticks"><text x={mapX(0) + 8} y={mapY(0) + 20}>0</text><text x={W - PAD + 8} y={mapY(0) + 4}>x</text><text x={mapX(0) - 4} y={PAD - 12}>y</text></g>
          </svg>
          <div className="plot-legend">
            <span><i className="legend-curve" />原函数</span>
            <span><i className="legend-approximation" />Taylor 多项式</span>
            <span>虚线：当前 x（可拖动图面）</span>
            {config.radius !== null && <span><i className="legend-positive" />青色虚线：收敛边界 |x|={radiusLabel}</span>}
          </div>
        </div>
        <aside className="experiment-controls">
          <Segmented
            label="展开函数"
            value={functionId}
            onChange={handleSelectFunction}
            options={[
              { value: 'sin', label: 'sin x' },
              { value: 'cos', label: 'cos x' },
              { value: 'exp', label: 'eˣ' },
              { value: 'ln1p', label: 'ln(1+x)' },
              { value: 'tan', label: 'tan x' },
              { value: 'binomial', label: '(1+x)^α' },
              { value: 'powerBase', label: '(1+a)ˣ' },
              { value: 'arctan', label: 'arctan x' },
            ]}
          />
          {functionId === 'binomial' && (
            <Slider label="指数 α" value={alpha} min={-2} max={3} step={0.25} onChange={setAlpha} format={(value) => value.toFixed(2)} hint="例如 α=0.5 对应 √(1+x)，α=−1 对应 1/(1+x)" />
          )}
          {functionId === 'powerBase' && (
            <Slider label="参数 a（底数 1+a）" value={baseA} min={-0.6} max={2} step={0.1} onChange={setBaseA} format={(value) => `${value.toFixed(1)}（1+a=${(1 + value).toFixed(1)}）`} hint="先改写成 e^{x·ln(1+a)}，再套用指数展开" />
          )}
          <Slider label="最高保留阶数 n" value={order} min={1} max={15} step={1} onChange={setOrder} hint={orderHint} />
          <Slider label="观察位置 x" value={x} min={config.sliderMin} max={config.sliderMax} step={0.05} onChange={setX} format={(value) => value.toFixed(2)} />
          <div className="metric-grid metric-grid-three">
            <div><span>函数值 f(x)</span><strong>{formatNumber(actual, 8)}</strong></div>
            <div><span>多项式 Pₙ(x)</span><strong>{formatNumber(approximation, 8)}</strong></div>
            <div><span>绝对误差</span><strong>{formatNumber(error, 8)}</strong></div>
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section>
          <span>观察</span>
          <h3>{config.radius !== null ? '一旦越过收敛边界，加再多阶也会猛甩开' : '展开点附近总是最先贴合'}</h3>
          <p>
            {config.radius !== null
              ? `对比 x 在青色收敛边界（|x|=${radiusLabel}）内外两侧的曲线：在收敛区间内部，增加阶数能让多项式越来越贴近；但跨到区间外部（例如 ln(1+x) 在 x>1），阶数越高反而震荡偏离越剧烈。`
              : '低阶 Taylor 多项式在展开点 x=0 附近很快就能贴紧原曲线；离开展开点越远，多项式偏离得越快，增加阶数会稳步扩大“贴合半径”。'}
          </p>
        </section>
        <section className="strict-conclusion">
          <span>严格结论</span>
          <h3>{config.radius !== null ? '收敛域由最近奇点或复平面极点决定' : '有限 Taylor 公式必须带有余项'}</h3>
          <p>
            {functionId === 'ln1p'
              ? 'ln(1+x) 在 x=−1 有对数奇点，幂级数收敛半径 R=1，收敛域为 (−1, 1]（x=1 处交错调和级数条件收敛到 ln 2）。'
              : functionId === 'tan'
                ? 'tan x 在 x=±π/2 处有铅直渐近线，Maclaurin 级数仅在 (−π/2, π/2) 内收敛；做等价无穷小抵消（如 tan x−sin x）时至少需展开到 x³ 项。'
                : functionId === 'binomial'
                  ? '(1+x)^α 当 α 为非负整数时是有限多项式（处处相等）；一般实数 α 时收敛半径 R=1，在 (−1, 1) 内绝对收敛。'
                  : functionId === 'arctan'
                    ? '尽管 arctan x 在整条实轴上光滑定义，但 1/(1+z²) 在复平面 z=±i 存在极点，限制了 Maclaurin 级数收敛半径仅为 R=1（收敛域 [−1, 1]）。'
                    : functionId === 'powerBase'
                      ? '对任意底数 1+a>0，(1+a)ˣ = e^{x ln(1+a)} 的 Maclaurin 级数在整条实轴 (−∞, +∞) 上处处绝对收敛，余项在任意有界区间一致趋于 0。'
                      : '图上画的是截断到 n 阶的 Taylor 多项式。有限展开只能给出“多项式 + 余项”的局部逼近；要变成无穷级数且等于原函数，还必须证明余项趋于零。'}
          </p>
        </section>
      </div>
      <Notice tone="warning">等价无穷小只保留最低阶主项；一旦遇到像 tan x − sin x、x − ln(1+x) 或 (1+x)^α − 1 − αx 这样低阶项抵消的式子，必须展开到第一个不抵消的高阶项。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: 'Taylor 多项式、Taylor 公式与收敛半径', chapterId: 'derivative',
        question: `在 x=${x.toFixed(2)} 处比较 ${config.label}${parameterNote} 与不超过 ${order} 阶的 Taylor 多项式。`,
        error: '把有限阶 Taylor 多项式直接当成原函数本身，或忽略幂级数的收敛半径就在收敛域外代入求值。',
        correction: '有限阶公式必须带余项；无穷展开还需先确认收敛区间（例如 ln(1+x)、(1+x)^α 与 arctan x 的 R=1，tan x 的 R=π/2）。',
        reference: '同济大学《高等数学》第三章“Taylor 公式”与第十二章“函数展开成幂级数”',
      })}><Plus size={16} />记录这次逼近观察</button>
    </section>
  );
}
