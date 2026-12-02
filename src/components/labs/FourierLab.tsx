import { useState, type PointerEvent } from 'react';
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
  const [dragging, setDragging] = useState(false);
  const x = (xStep / 100) * Math.PI;
  const updateXFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * W;
    const ratio = (svgX - PAD) / (W - 2 * PAD);
    const step = Math.round((-1 + 2 * ratio) * 100);
    setXStep(Math.max(-100, Math.min(100, step)));
  };
  const order = wave === 'square' || wave === 'triangle' ? terms * 2 - 1 : terms;
  const minY = wave === 'square' ? -1.65 : wave === 'triangle' ? -0.5 : -3.8;
  const maxY = wave === 'square' ? 1.65 : wave === 'triangle' ? 3.7 : 3.8;
  const mapX = (value: number) => PAD + ((value + Math.PI) / (2 * Math.PI)) * (W - 2 * PAD);
  const mapY = (value: number) => H - PAD - ((value - minY) / (maxY - minY)) * (H - 2 * PAD);
  const sampleX = Array.from({ length: 501 }, (_, index) => -Math.PI + (index / 500) * 2 * Math.PI);
  const partialPath = sampleX.map((value) => [mapX(value), mapY(fourierPartial(wave, value, order))] as [number, number]);
  const approximation = fourierPartial(wave, x, order);
  const target = fourierTarget(wave, x);
  const atEndpoint = Math.abs(Math.abs(x) - Math.PI) < 1e-8;
  const atJump = wave === 'square' ? Math.abs(x) < 1e-8 || atEndpoint : wave === 'sawtooth' ? atEndpoint : false;
  const waveLabel = wave === 'square' ? '方波' : wave === 'sawtooth' ? '锯齿波' : '三角波';
  const formula = wave === 'square'
    ? 'S_N(x)=\\frac4\\pi\\sum_{k=0}^{N-1}\\frac{\\sin((2k+1)x)}{2k+1}'
    : wave === 'triangle'
      ? 'S_N(x)=\\frac{\\pi}{2}-\\frac{4}{\\pi}\\sum_{k=0}^{N-1}\\frac{\\cos((2k+1)x)}{(2k+1)^2}'
      : 'S_N(x)=2\\sum_{n=1}^{N}\\frac{(-1)^{n+1}\\sin(nx)}{n}';

  return (
    <section className="experiment">
      <header className="experiment-header">
        <div><p>无穷级数 · Fourier 级数</p><h2>展开项数越来越多，连续波形与跳跃波形的收敛有何不同？</h2></div>
        <span className="experiment-tag">收敛实验</span>
      </header>
      <div className="experiment-formula"><MathTex tex={formula} display /></div>
      <div className="experiment-grid">
        <div className="plot-panel">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="is-interactive"
            role="img"
            aria-label={`${waveLabel}与 ${terms} 项 Fourier 部分和`}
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
            <g className="plot-grid-lines"><line x1={PAD} y1={mapY(0)} x2={W - PAD} y2={mapY(0)} /><line x1={mapX(0)} y1={PAD} x2={mapX(0)} y2={H - PAD} /></g>
            {wave === 'square' ? (
              <g className="fourier-target">
                <line x1={mapX(-Math.PI)} y1={mapY(-1)} x2={mapX(0)} y2={mapY(-1)} />
                <line x1={mapX(0)} y1={mapY(1)} x2={mapX(Math.PI)} y2={mapY(1)} />
                <line x1={mapX(0)} y1={mapY(-1)} x2={mapX(0)} y2={mapY(1)} className="jump-guide" />
              </g>
            ) : wave === 'triangle' ? (
              <g className="fourier-target">
                <polyline points={`${mapX(-Math.PI)},${mapY(Math.PI)} ${mapX(0)},${mapY(0)} ${mapX(Math.PI)},${mapY(Math.PI)}`} />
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
          <div className="plot-legend"><span><i className="legend-target" />目标波形</span><span><i className="legend-approximation" />Fourier 部分和</span><span>{wave === 'triangle' ? '连续偶周期延拓无跳跃点（拖动图面移动 x）' : '竖直虚线仅标示跳跃（拖动图面移动 x）'}</span></div>
        </div>
        <aside className="experiment-controls">
          <Segmented
            label="目标波形"
            value={wave}
            onChange={setWave}
            options={[
              { value: 'square', label: '方波' },
              { value: 'sawtooth', label: '锯齿波' },
              { value: 'triangle', label: '三角波 |x|' },
            ]}
          />
          <Slider
            label="非零展开项数"
            value={terms}
            min={1}
            max={16}
            step={1}
            onChange={setTerms}
            hint={wave === 'square' || wave === 'triangle' ? `${waveLabel}仅含奇次谐波，当前最高为 ${order} 次` : `当前包含 1 至 ${order} 次谐波`}
          />
          <Slider label="观察位置 x" value={xStep} min={-100} max={100} step={1} onChange={setXStep} format={(value) => { const position = (value / 100) * Math.PI; return `${position.toFixed(3)}（${(value / 100).toFixed(2)}π）`; }} />
          <div className="metric-grid">
            <div><span>当前部分和 Sₙ(x)</span><strong>{formatNumber(approximation, 8)}</strong></div>
            <div><span>{atJump ? '间断点级数极限' : '目标函数值'}</span><strong>{atJump ? '0' : formatNumber(target, 8)}</strong></div>
          </div>
        </aside>
      </div>
      <div className="observation-grid">
        <section>
          <span>观察</span>
          <h3>{wave === 'triangle' ? '两三项就迅速贴合，且没有任何过冲尖峰' : '尖峰会变窄，但过冲高度不会消失'}</h3>
          <p>
            {wave === 'triangle'
              ? '对比方波或锯齿波，三角波 |x| 周期延拓后连续（只是在 0 和 ±π 有尖角），系数按 1/(2k+1)² 迅速衰减，部分和很快就整体贴合目标折线，不出现 Gibbs 过冲。'
              : '把项数拉大后，波浪在平坦处越来越贴合原波形，跳跃点旁边的振荡区域也会变窄；但跳变边缘约 9% 的尖峰过冲始终压不下去，这就是 Gibbs 现象。'}
          </p>
        </section>
        <section className="strict-conclusion">
          <span>严格结论</span>
          <h3>{wave === 'triangle' ? '连续周期波一致收敛，逐点等于原函数' : '跳跃点收敛到左右极限的平均值'}</h3>
          <p>
            {wave === 'square'
              ? '方波在 x=0 与周期端点 ±π 处左右极限分别为 −1 与 1，级数严格收敛到平均值 0。'
              : wave === 'triangle'
                ? '|x| 在 [−π, π] 上连续且分段光滑，同时满足周期端点 f(−π)=f(π)=π，因此余弦级数在整个实轴上一致收敛到原波形，仅从尖角处出现 1/n² 阶余项衰减。'
                : '锯齿波在 x=0 处连续收敛到 0；而在端点 ±π 周期延拓后左右极限分别为 π 与 −π，级数也收敛到平均值 0。'}
          </p>
        </section>
      </div>
      <Notice tone="warning">“项数越多越贴近”并不代表全场一致逼近！存在跳跃间断时，必须区分逐点收敛、一致收敛与间断点的平均取值。</Notice>
      <button type="button" className="button button-outline experiment-note-button" onClick={() => onAddNote({
        title: 'Fourier 级数的间断点与 Gibbs 现象', chapterId: 'series',
        question: `${waveLabel}取 ${terms} 个非零项时，在 x=${x.toFixed(3)} 处观察到什么？`,
        error: '把跳跃间断点的级数收敛值直接写成原函数在该点人为定义的值，或混淆连续波形（一致收敛、系数 1/n²）与跳跃波形（系数 1/n、有 Gibbs 过冲）。',
        correction: '满足 Dirichlet 条件时，连续周期函数（如 |x|）的 Fourier 级数一致收敛且无过冲；存在跳跃间断时收敛于左右极限算术平均，且约 9% Gibbs 过冲高度不随项数增加而消失。',
        reference: '同济大学《高等数学》第十二章“Fourier 级数”“收敛定理”',
      })}><Plus size={16} />记录这次级数观察</button>
    </section>
  );
}
