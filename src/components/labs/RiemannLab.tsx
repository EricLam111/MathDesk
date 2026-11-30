import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { NoteRequest } from '../../types';
import { formatNumber, linePath } from '../../lib/math';
import { riemannFunctions, riemannSum, type RiemannFunctionId, type RiemannMethod } from '../../lib/experiments';
import { Notice, Segmented, Slider } from '../Controls';
import { MathTex } from '../MathTex';

const W = 680;
const H = 390;
const PAD = 46;

export function RiemannLab({ onAddNote }: { onAddNote: (request: NoteRequest) => void }) {
  const [functionId, setFunctionId] = useState<RiemannFunctionId>('square');
  const [method, setMethod] = useState<RiemannMethod>('midpoint');
  const [n, setN] = useState(8);
  const config = riemannFunctions[functionId];
  const mapX = (x: number) => PAD + ((x - config.a) / (config.b - config.a)) * (W - 2 * PAD);
  const mapY = (y: number) => H - PAD - (y / (config.maxY * 1.12)) * (H - 2 * PAD);
  const h = (config.b - config.a) / n;
  const approximation = riemannSum(functionId, method, n);
  const error = Math.abs(approximation - config.exact);
  const curve = Array.from({ length: 241 }, (_, index) => {
    const x = config.a + (index / 240) * (config.b - config.a);
    return [mapX(x), mapY(config.fn(x))] as [number, number];
  });
  const partitions = Array.from({ length: n }, (_, i) => {
    const x0 = config.a + i * h;
    const x1 = x0 + h;
    const base = mapY(0);
    if (method === 'trapezoid') {
      return <polygon key={i} points={`${mapX(x0)},${base} ${mapX(x0)},${mapY(config.fn(x0))} ${mapX(x1)},${mapY(config.fn(x1))} ${mapX(x1)},${base}`} className="riemann-partition" />;
    }
    const sampleX = method === 'left' ? x0 : method === 'right' ? x1 : x0 + h / 2;
    const y = mapY(config.fn(sampleX));
    return <rect key={i} x={mapX(x0)} y={y} width={Math.max(0.5, mapX(x1) - mapX(x0))} height={base - y} className="riemann-partition" />;
  });
  const integralFormula = functionId === 'square'
    ? '\\int_0^1 x^2\\,dx=\\frac13'
    : functionId === 'sine' ? '\\int_0^\\pi \\sin x\\,dx=2' : '\\int_0^1 e^x\\,dx=e-1';

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>一元函数积分学 · 数值逼近</p><h2>分割变细时，面积如何靠近？</h2></div>
        <span className="experiment-tag">数值实验</span>
      </header>
      <div className="experiment-formula"><MathTex tex={integralFormula} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${config.label} 的曲线与 ${n} 个积分分割`}>
            <g className="plot-grid-lines">
              {[0.25, 0.5, 0.75, 1].map((ratio) => <line key={ratio} x1={PAD} y1={mapY(config.maxY * ratio)} x2={W - PAD} y2={mapY(config.maxY * ratio)} />)}
            </g>
            <g>{partitions}</g>
            <path d={linePath(curve)} className="function-curve" />
            <g className="plot-axis"><line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} /><line x1={mapX(config.a)} y1={PAD} x2={mapX(config.a)} y2={H - PAD} /></g>
            <g className="plot-ticks">
              <text x={mapX(config.a)} y={H - PAD + 23}>{functionId === 'sine' ? '0' : config.a}</text>
              <text x={mapX(config.b)} y={H - PAD + 23}>{functionId === 'sine' ? 'π' : config.b}</text>
              <text x={W - PAD + 8} y={mapY(0) + 4}>x</text><text x={mapX(config.a) - 4} y={PAD - 12}>y</text>
            </g>
          </svg>
          <div className="plot-legend"><span><i className="legend-partition" />分割近似</span><span><i className="legend-curve" />被积函数曲线</span></div>
        </div>
        <aside className="experiment-controls">
          <Segmented label="被积函数" value={functionId} onChange={setFunctionId} options={[{ value: 'square', label: 'x²' }, { value: 'sine', label: 'sin x' }, { value: 'exp', label: 'eˣ' }]} />
          <Segmented label="近似方法" value={method} onChange={setMethod} options={[{ value: 'left', label: '左端点' }, { value: 'right', label: '右端点' }, { value: 'midpoint', label: '中点' }, { value: 'trapezoid', label: '梯形' }]} />
          <Slider label="等分数 n" value={n} min={2} max={80} step={1} onChange={setN} />
          <div className="metric-grid metric-grid-three">
            <div><span>数值近似</span><strong>{formatNumber(approximation, 8)}</strong></div>
            <div><span>精确积分</span><strong>{formatNumber(config.exact, 8)}</strong></div>
            <div><span>绝对误差</span><strong>{formatNumber(error, 8)}</strong></div>
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section><span>观察</span><h3>方法与分割数共同影响误差</h3><p>比较同一 n 下的四种方法，再固定方法增加 n。对光滑函数，中点法与梯形法通常表现出更快的误差下降。</p></section>
        <section className="strict-conclusion"><span>严格结论</span><h3>有限分割通常不是精确积分</h3><p>Riemann 积分由分割细化后的极限定义。连续函数在该闭区间上可积，但屏幕上的有限误差不能替代可积性证明。</p></section>
      </div>
      <Notice>误差是相对于本页给出的精确原函数计算的；改变被积函数后，精确值与图像坐标会同步更新。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: 'Riemann 和逼近不等于严格积分', chapterId: 'integral',
        question: `用${method}法将 ${config.label} 的积分区间 ${n} 等分，近似值与误差如何变化？`,
        error: '把有限分割的近似值直接当作积分定义，或只凭几个 n 的数值就宣称收敛。',
        correction: `本例精确值为 ${config.exact}。应通过 Riemann 可积理论与分割极限说明收敛，数值表仅用于观察误差。`,
        reference: '同济大学《高等数学》第五章“定积分的概念与性质”',
      })}><Plus size={16} />记录本次数值观察</button>
    </section>
  );
}
