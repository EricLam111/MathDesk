import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { NoteRequest } from '../../types';
import { formatNumber, linePath, polarFieldValue } from '../../lib/math';
import { pathFunctionValue, pathLimit, pathPoint, type PathKind } from '../../lib/experiments';
import { Notice, Segmented, Slider } from '../Controls';
import { MathTex } from '../MathTex';

const W = 680;
const H = 430;
const PAD = 42;
const DOMAIN = 1.5;
const GRID = 34;
const mapX = (x: number) => PAD + ((x + DOMAIN) / (2 * DOMAIN)) * (W - 2 * PAD);
const mapY = (y: number) => H - PAD - ((y + DOMAIN) / (2 * DOMAIN)) * (H - 2 * PAD);

function cellColor(value: number) {
  const alpha = Math.min(0.88, 0.08 + Math.abs(value) * 1.6);
  return value > 0 ? `rgba(20,125,126,${alpha})` : value < 0 ? `rgba(176,68,91,${alpha})` : '#edf1f2';
}

export function PathLab({ onAddNote }: { onAddNote: (request: NoteRequest) => void }) {
  const [kind, setKind] = useState<PathKind>('linear');
  const [k, setK] = useState(1);
  const [x, setX] = useState(0.35);
  const [currentX, currentY] = pathPoint(kind, k, x);
  const currentValue = pathFunctionValue(kind, k, x);
  const limit = pathLimit(kind, k);
  const path = Array.from({ length: 181 }, (_, index) => {
    const px = -1.25 + (index / 180) * 2.5;
    const [, py] = pathPoint(kind, k, px);
    return [mapX(px), mapY(py)] as [number, number];
  });
  const cells = [];
  for (let i = 0; i < GRID; i += 1) {
    for (let j = 0; j < GRID; j += 1) {
      const x0 = -DOMAIN + (i / GRID) * 2 * DOMAIN;
      const y0 = -DOMAIN + (j / GRID) * 2 * DOMAIN;
      const value = polarFieldValue(x0 + DOMAIN / GRID, y0 + DOMAIN / GRID);
      cells.push(
        <rect
          key={`${i}-${j}`}
          x={mapX(x0)} y={mapY(y0 + (2 * DOMAIN) / GRID)}
          width={(W - 2 * PAD) / GRID + 0.5} height={(H - 2 * PAD) / GRID + 0.5}
          fill={cellColor(value)}
        />,
      );
    }
  }

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>多元函数微分学 · 重极限</p><h2>换一条路径，结论还成立吗？</h2></div>
        <span className="experiment-tag">反例实验</span>
      </header>
      <div className="experiment-formula">
        <MathTex tex={'f(x,y)=\\dfrac{xy}{x^2+y^2},\\quad (x,y)\\ne(0,0),\\qquad f(0,0)=0'} display />
      </div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="函数在原点附近的取值热图与当前趋近路径">
            <defs><clipPath id="path-plot-clip"><rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} /></clipPath></defs>
            <rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} fill="#f2f5f5" />
            <g clipPath="url(#path-plot-clip)">{cells}</g>
            <g className="plot-axis">
              <line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} />
              <line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} />
            </g>
            <g className="plot-ticks">
              <text x={mapX(-1)} y={mapY(0) + 19}>−1</text><text x={mapX(1)} y={mapY(0) + 19}>1</text>
              <text x={mapX(0) + 9} y={mapY(1) + 5}>1</text><text x={mapX(0) + 9} y={mapY(-1) + 5}>−1</text>
              <text x={W - PAD + 8} y={mapY(0) + 4}>x</text><text x={mapX(0) - 4} y={PAD - 12}>y</text>
            </g>
            <path d={linePath(path)} className="current-path" clipPath="url(#path-plot-clip)" />
            <circle cx={mapX(0)} cy={mapY(0)} r={7} className="origin-point" />
            <circle cx={mapX(currentX)} cy={mapY(currentY)} r={7} className="current-point" />
          </svg>
          <div className="plot-legend"><span><i className="legend-path" />当前路径</span><span><i className="legend-positive" />f &gt; 0</span><span><i className="legend-negative" />f &lt; 0</span></div>
        </div>
        <aside className="experiment-controls">
          <Segmented
            label="趋近路径族" value={kind} onChange={setKind}
            options={[{ value: 'linear', label: '直线 y = kx' }, { value: 'parabola', label: '抛物线 y = kx²' }]}
          />
          <Slider label="路径参数 k" value={k} min={-1.5} max={1.5} step={0.05} onChange={setK} format={(value) => value.toFixed(2)} />
          <Slider label="当前横坐标 x" value={x} min={0.05} max={0.8} step={0.01} onChange={setX} format={(value) => value.toFixed(2)} hint="向右拖动远离原点，向左拖动靠近原点" />
          <div className="metric-grid">
            <div><span>当前 f(x,y)</span><strong>{formatNumber(currentValue)}</strong></div>
            <div><span>本路径理论极限</span><strong>{formatNumber(limit)}</strong></div>
          </div>
          <div className="current-coordinate">当前点：({currentX.toFixed(2)}, {currentY.toFixed(3)})</div>
        </aside>
      </div>
      <div className="observation-grid">
        <section><span>观察</span><h3>直线上的极限由 k 决定</h3><p>沿 y=kx，f(x,kx)=k/(1+k²)，它不随 x 改变。沿抛物线 y=kx²，极限却始终是 0。</p></section>
        <section className="strict-conclusion"><span>严格结论</span><h3>原点的重极限不存在</h3><p>例如 k=0 时直线极限为 0，k=1 时为 1/2。两条路径已足以证伪；但检查再多条路径，也不能单独证明极限存在。</p></section>
      </div>
      <Notice tone="warning">原点两个偏导数都为 0，也不能挽救连续性：可微必连续，不连续必不可微。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: '路径检验为何不能证明重极限？', chapterId: 'multivariable',
        question: '函数 xy/(x²+y²) 在原点的重极限是否存在？偏导存在能否推出可微？',
        error: '只检查坐标轴或有限条路径，就断言原点重极限为 0。',
        correction: '沿 y=kx 的极限为 k/(1+k²)，结果依赖 k，所以重极限不存在；函数不连续，因而不可微。',
        reference: '同济大学《高等数学》第九章“多元函数的基本概念”“全微分”',
      })}><Plus size={16} />把这个反例记入纠错本</button>
    </section>
  );
}
