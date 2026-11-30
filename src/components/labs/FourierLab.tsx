import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { NoteRequest } from '../../types';
import { formatNumber, linePath } from '../../lib/math';
import { fourierPartial, fourierTarget, type FourierWave } from '../../lib/experiments';
import { Notice, Segmented, Slider } from '../Controls';
import { MathTex } from '../MathTex';

const W = 680;
const H = 390;
const PAD = 46;

export function FourierLab({ onAddNote }: { onAddNote: (request: NoteRequest) => void }) {
  const [wave, setWave] = useState<FourierWave>('square');
  const [terms, setTerms] = useState(5);
  const [xStep, setXStep] = useState(50);
  const x = (xStep / 100) * Math.PI;
  const order = wave === 'square' ? terms * 2 - 1 : terms;
  const minY = wave === 'square' ? -1.65 : -3.8;
  const maxY = wave === 'square' ? 1.65 : 3.8;
  const mapX = (value: number) => PAD + ((value + Math.PI) / (2 * Math.PI)) * (W - 2 * PAD);
  const mapY = (value: number) => H - PAD - ((value - minY) / (maxY - minY)) * (H - 2 * PAD);
  const sampleX = Array.from({ length: 501 }, (_, index) => -Math.PI + (index / 500) * 2 * Math.PI);
  const partialPath = sampleX.map((value) => [mapX(value), mapY(fourierPartial(wave, value, order))] as [number, number]);
  const approximation = fourierPartial(wave, x, order);
  const target = fourierTarget(wave, x);
  const atEndpoint = Math.abs(Math.abs(x) - Math.PI) < 1e-8;
  const atJump = wave === 'square' ? Math.abs(x) < 1e-8 || atEndpoint : atEndpoint;
  const formula = wave === 'square'
    ? 'S_N(x)=\\frac4\\pi\\sum_{k=0}^{N-1}\\frac{\\sin((2k+1)x)}{2k+1}'
    : 'S_N(x)=2\\sum_{n=1}^{N}\\frac{(-1)^{n+1}\\sin(nx)}{n}';

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>无穷级数 · Fourier 级数</p><h2>越来越接近，为什么仍有过冲？</h2></div>
        <span className="experiment-tag">收敛实验</span>
      </header>
      <div className="experiment-formula"><MathTex tex={formula} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${wave === 'square' ? '方波' : '锯齿波'}与 ${terms} 项 Fourier 部分和`}>
            <g className="plot-grid-lines"><line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} /><line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} /></g>
            {wave === 'square' ? (
              <g className="fourier-target">
                <line x1={mapX(-Math.PI)} y1={mapY(-1)} x2={mapX(0)} y2={mapY(-1)} />
                <line x1={mapX(0)} y1={mapY(1)} x2={mapX(Math.PI)} y2={mapY(1)} />
                <line x1={mapX(0)} y1={mapY(-1)} x2={mapX(0)} y2={mapY(1)} className="jump-guide" />
              </g>
            ) : (
              <g className="fourier-target">
                <line x1={mapX(-Math.PI)} y1={mapY(-Math.PI)} x2={mapX(Math.PI)} y2={mapY(Math.PI)} />
                <line x1={mapX(Math.PI)} y1={mapY(Math.PI)} x2={mapX(Math.PI)} y2={mapY(-Math.PI)} className="jump-guide" />
              </g>
            )}
            <path d={linePath(partialPath)} className="approximation-curve" />
            <line x1={mapX(x)} y1={PAD} x2={mapX(x)} y2={H - PAD} className="evaluation-line" />
            <circle cx={mapX(x)} cy={mapY(approximation)} r={6} className="approximation-point" />
            <g className="plot-ticks">
              <text x={mapX(-Math.PI)} y={H - PAD + 23}>−π</text><text x={mapX(0)} y={H - PAD + 23}>0</text><text x={mapX(Math.PI)} y={H - PAD + 23}>π</text>
              <text x={W - PAD + 8} y={mapY(0) + 4}>x</text><text x={mapX(0) - 4} y={PAD - 12}>y</text>
            </g>
          </svg>
          <div className="plot-legend"><span><i className="legend-target" />目标波形</span><span><i className="legend-approximation" />Fourier 部分和</span><span>竖直虚线仅标示跳跃</span></div>
        </div>
        <aside className="experiment-controls">
          <Segmented label="目标波形" value={wave} onChange={setWave} options={[{ value: 'square', label: '方波' }, { value: 'sawtooth', label: '锯齿波' }]} />
          <Slider label="非零展开项数" value={terms} min={1} max={16} step={1} onChange={setTerms} hint={wave === 'square' ? `方波仅含奇次谐波，当前最高为 ${order} 次` : `当前包含 1 至 ${order} 次谐波`} />
          <Slider label="观察位置 x" value={xStep} min={-100} max={100} step={1} onChange={setXStep} format={(value) => { const position = (value / 100) * Math.PI; return `${position.toFixed(3)}（${(value / 100).toFixed(2)}π）`; }} />
          <div className="metric-grid">
            <div><span>当前部分和 Sₙ(x)</span><strong>{formatNumber(approximation, 8)}</strong></div>
            <div><span>{atJump ? '间断点级数极限' : '目标函数值'}</span><strong>{atJump ? '0' : formatNumber(target, 8)}</strong></div>
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section><span>观察</span><h3>过冲变窄，却不消失</h3><p>增加项数后，间断附近的振荡区域会变窄，但最大过冲比例不会趋于零，这就是 Gibbs 现象。</p></section>
        <section className="strict-conclusion"><span>严格结论</span><h3>跳跃点收敛到左右极限平均值</h3><p>{wave === 'square' ? '方波在 0 与 ±π 的周期延拓处均取左右极限平均 0。' : '锯齿波在 ±π 的周期延拓处，左右极限分别为 π 与 −π，级数收敛到平均值 0；x=0 是连续点。'}</p></section>
      </div>
      <Notice tone="warning">“部分和越来越贴近”不是对所有点、所有误差度量都成立。必须区分逐点收敛、一致收敛与间断点取值。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: 'Fourier 级数的间断点与 Gibbs 现象', chapterId: 'series',
        question: `${wave === 'square' ? '方波' : '锯齿波'}取 ${terms} 个非零项时，在 x=${x.toFixed(3)} 处观察到什么？`,
        error: '把 Fourier 级数在间断点的收敛值直接写成原函数人为定义的值，或认为增加项数会消除 Gibbs 过冲。',
        correction: '满足 Dirichlet 条件时，跳跃间断点处级数收敛到左右极限的平均值；Gibbs 过冲区域会压缩，但过冲高度不消失。',
        reference: '同济大学《高等数学》第十二章“Fourier 级数”“收敛定理”',
      })}><Plus size={16} />记录这次级数观察</button>
    </section>
  );
}
