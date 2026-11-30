import { useState } from 'react';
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
  sin: '\\sin x=x-\\frac{x^3}{3!}+\\frac{x^5}{5!}-\\cdots',
  cos: '\\cos x=1-\\frac{x^2}{2!}+\\frac{x^4}{4!}-\\cdots',
  exp: 'e^x=1+x+\\frac{x^2}{2!}+\\frac{x^3}{3!}+\\cdots',
};

export function TaylorLab({ onAddNote }: { onAddNote: (request: NoteRequest) => void }) {
  const [functionId, setFunctionId] = useState<TaylorFunctionId>('sin');
  const [order, setOrder] = useState(5);
  const [x, setX] = useState(1.2);
  const config = taylorFunctions[functionId];
  const mapX = (value: number) => PAD + ((value - config.minX) / (config.maxX - config.minX)) * (W - 2 * PAD);
  const mapY = (value: number) => H - PAD - ((value - config.minY) / (config.maxY - config.minY)) * (H - 2 * PAD);
  const actual = config.fn(x);
  const approximation = taylorApprox(functionId, x, order);
  const error = Math.abs(actual - approximation);
  const sampleX = Array.from({ length: 321 }, (_, index) => config.minX + (index / 320) * (config.maxX - config.minX));
  const actualPath = sampleX.map((value) => [mapX(value), mapY(config.fn(value))] as [number, number]);
  const taylorPath = sampleX.map((value) => [mapX(value), mapY(taylorApprox(functionId, value, order))] as [number, number]);

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>一元函数微分学 · 局部逼近</p><h2>多保留一阶，会发生什么？</h2></div>
        <span className="experiment-tag">逼近实验</span>
      </header>
      <div className="experiment-formula"><MathTex tex={formulas[functionId]} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${config.label} 与不超过 ${order} 阶的 Taylor 多项式`}>
            <defs><clipPath id="taylor-plot-clip"><rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} /></clipPath></defs>
            <g className="plot-grid-lines">
              <line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} />
              <line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} />
            </g>
            <g clipPath="url(#taylor-plot-clip)">
              <path d={linePath(actualPath)} className="function-curve" />
              <path d={linePath(taylorPath)} className="approximation-curve" />
              <line x1={mapX(x)} y1={PAD} x2={mapX(x)} y2={H - PAD} className="evaluation-line" />
              <circle cx={mapX(x)} cy={mapY(actual)} r={6} className="actual-point" />
              <circle cx={mapX(x)} cy={mapY(approximation)} r={6} className="approximation-point" />
            </g>
            <g className="plot-axis"><line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} /></g>
            <g className="plot-ticks"><text x={mapX(0) + 8} y={mapY(0) + 20}>0</text><text x={W - PAD + 8} y={mapY(0) + 4}>x</text><text x={mapX(0) - 4} y={PAD - 12}>y</text></g>
          </svg>
          <div className="plot-legend"><span><i className="legend-curve" />原函数</span><span><i className="legend-approximation" />Taylor 多项式</span><span>虚线：当前 x</span></div>
        </div>
        <aside className="experiment-controls">
          <Segmented label="展开函数" value={functionId} onChange={setFunctionId} options={[{ value: 'sin', label: 'sin x' }, { value: 'cos', label: 'cos x' }, { value: 'exp', label: 'eˣ' }]} />
          <Slider label="最高保留阶数 n" value={order} min={1} max={15} step={1} onChange={setOrder} hint="sin、cos 中不出现的偶数或奇数阶系数自然为 0" />
          <Slider label="观察位置 x" value={x} min={-3} max={3} step={0.05} onChange={setX} format={(value) => value.toFixed(2)} />
          <div className="metric-grid metric-grid-three">
            <div><span>函数值 f(x)</span><strong>{formatNumber(actual, 8)}</strong></div>
            <div><span>多项式 Pₙ(x)</span><strong>{formatNumber(approximation, 8)}</strong></div>
            <div><span>绝对误差</span><strong>{formatNumber(error, 8)}</strong></div>
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section><span>观察</span><h3>原点附近通常先变好</h3><p>低阶多项式在展开点附近可能已经很准确；远离展开点时，误差可能迅速增大。增加阶数不等于在每个有限区间都同样有效。</p></section>
        <section className="strict-conclusion"><span>严格结论</span><h3>有限 Taylor 公式必须带余项</h3><p>本图画的是不超过 n 阶的 Taylor 多项式。Taylor 公式给出局部近似与余项；无限 Taylor 级数还另需讨论收敛及是否收敛到原函数。</p></section>
      </div>
      <Notice tone="warning">等价无穷小只保留主项。像 tan x−sin x 这样主项抵消的和差，必须保留到第一个非零高阶项。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: 'Taylor 多项式、Taylor 公式与 Taylor 级数', chapterId: 'derivative',
        question: `在 x=${x.toFixed(2)} 处比较 ${config.label} 与不超过 ${order} 阶的 Taylor 多项式。`,
        error: '把 Taylor 多项式当成精确函数，或认为形式上的 Taylor 级数必然等于原函数。',
        correction: '有限 Taylor 公式需要说明余项；无穷级数还需验证收敛性以及和函数是否就是原函数。',
        reference: '同济大学《高等数学》第三章“Taylor 公式”与第十二章“函数展开成幂级数”',
      })}><Plus size={16} />记录这次逼近观察</button>
    </section>
  );
}
