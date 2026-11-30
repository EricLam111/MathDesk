import { useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { Slider } from '../Controls';
import { MathTex } from '../MathTex';
import { formatNumber, linePath } from '../../lib/math';
import { circulation, epsilonThreshold, eulerValue, exactOde, sectorArea, sequenceTerm, vectorProjection } from '../../lib/chapterExperiments';
import type { ChapterLabId, NoteRequest } from '../../types';
interface Parameter { label: string; initial: number; min: number; max: number; step: number; format?: (n: number) => string }
interface Model {
  chapter: string; chapterId: string; title: string; formula: string;
  parameters: [Parameter, Parameter]; observation: string; conclusion: string; pitfall: string;
  graph: (a: number, b: number) => ReactNode;
  readings: (a: number, b: number) => [string, number][];
  legend: string;
}
const T = String.raw;
const rad = (d: number) => d * Math.PI / 180;
const pct = (n: number) => (n / 100).toFixed(2);
const svgPoint = (x: number, y: number): [number, number] => [340 + 92 * x, 200 - 92 * y];
const points = (fn: (i: number) => [number, number], n: number) => linePath(Array.from({ length: n }, (_, i) => fn(i)));
const axes = <g className="plot-axis"><line x1="45" y1="200" x2="635" y2="200"/><line x1="340" y1="27" x2="340" y2="373"/></g>;
const tick = (x: number, y: number, label: string) => <text className="plot-ticks" x={x} y={y}>{label}</text>;
const axesLabels = <>{tick(644, 204, 'x')}{tick(340, 21, 'y')}</>;
const models: Record<ChapterLabId, Model> = {
  epsilon: {
    chapter: '函数、极限与连续', chapterId: 'limits', title: '给定 ε，哪些项一定落入带内？',
    formula: T`a_n=\frac{A}{n},\quad A>0,\quad N=\left\lfloor\frac{A}{\varepsilon}\right\rfloor`,
    parameters: [{ label:'分子 A', initial:2, min:1, max:4, step:1 }, {label:'误差带 ε', initial:25, min:10, max:80, step:5, format:pct}],
    observation: 'ε 变小，满足要求的尾部开始得更晚。等于 ε 的项落在带的边缘，不满足严格小于。',
    conclusion: '对任何 ε>0，取 N=⌊A/ε⌋。n>N 蕴含 n>A/ε，于是 A/n<ε。这个不等式才覆盖全部后续项。',
    pitfall: '只验证图上有限个点，或把边缘 A/n=ε 也算入。', legend:'浅青带：0 到 ε；墨蓝竖线：阈值 N；青点：严格满足条件。',
    readings: (a,b) => { const n=epsilonThreshold(a,b/100); return [['阈值 N', n], ['首个必在带内的项 n', n+1], ['该项 aₙ',sequenceTerm(a,n+1)]]; },
    graph: (a,b) => {
      const x=(n:number)=>50+8.9*n, y=(v:number)=>346-72*v, eps=b/100, threshold=epsilonThreshold(a,eps);
      return <><rect x="50" y={y(eps)} width="570" height={346-y(eps)} fill="#e1efec"/>
        <g className="plot-axis"><line x1="50" y1="346" x2="632" y2="346"/><line x1="50" y1="37" x2="50" y2="346"/></g>
        <line x1="50" y1={y(eps)} x2="620" y2={y(eps)} className="evaluation-line"/>
        <line x1={x(threshold)} y1="42" x2={x(threshold)} y2="346" stroke="#17324d" strokeDasharray="4 4"/>
        {Array.from({length:64}, (_, i) => <circle key={i} cx={x(i+1)} cy={y(sequenceTerm(a,i+1))} r="3" fill={i+1>threshold?'#147d7e':'#b0445b'}/>)}
        {tick(637,350,'n')}{tick(49,30,'aₙ')}{tick(x(20),368,'20')}{tick(x(40),368,'40')}{tick(x(60),368,'60')}{tick(x(threshold),35,'N')}{tick(634,y(eps)+3,'ε')}</>;
    },
  },
  euler: {
    chapter:'常微分方程', chapterId:'ode', title:'Euler 折线与精确解相差多少？',
    formula:T`y'=\lambda y,\quad y(0)=1,\quad y(x)=e^{\lambda x},\quad y_{j+1}=(1+\lambda h)y_j`,
    parameters:[{label:'系数 λ',initial:100,min:-200,max:150,step:10,format:pct}, {label:'等分步数 n',initial:5,min:2,max:40,step:1}],
    observation:'固定 λ=1 时增大 n，折线在终点逐渐靠近指数曲线。改变 λ 可以比较增长与衰减。',
    conclusion:'在 [0,1] 上取 h=1/n，n 步近似为 (1+λ/n)ⁿ；当 n→∞ 时趋于 exp(λ)。有限步数只是近似。',
    pitfall:'把当前折线当作精确解，或者把本例收敛性直接推广到所有方程和步长。', legend:'墨蓝：精确曲线；红线与点：Euler 近似。',
    readings:(a,n)=>[['近似 y(1)',eulerValue(a/100,1,n)],['精确 y(1)',exactOde(a/100,1,1)],['绝对误差',Math.abs(eulerValue(a/100,1,n)-exactOde(a/100,1,1))]],
    graph:(a,n)=>{
      const x=(v:number)=>50+570*v, y=(v:number)=>346-67*v;
      return <><g className="plot-axis"><line x1="50" y1="346" x2="630" y2="346"/><line x1="50" y1="36" x2="50" y2="346"/></g>
        <path className="function-curve" d={points(i=>[x(i/200),y(exactOde(a/100,1,i/200))],201)}/>
        <path className="approximation-curve" d={points(i=>[x(i/n),y(eulerValue(a/100,1,n,i))],n+1)}/>
        {Array.from({length:n+1},(_,i)=><circle key={i} cx={x(i/n)} cy={y(eulerValue(a/100,1,n,i))} r="3" fill="#b0445b"/>)}
        {tick(630,365,'x')}{tick(50,26,'y')}{tick(50,365,'0')}{tick(x(1),365,'1')}</>;
    },
  },
  projection: {
    chapter:'空间解析几何', chapterId:'geometry', title:'为什么投影长度可以为负？',
    formula:T`\mathbf v=(L\cos\theta,L\sin\theta,0),\qquad \mathbf v\cdot(1,0,0)=L\cos\theta`,
    parameters:[{label:'向量长度 L',initial:120,min:50,max:170,step:10,format:pct},{label:'与 x 轴夹角 θ',initial:40,min:0,max:180,step:1,format:d=>`${d}°`}],
    observation:'角度越过 90° 后，垂足从原点移到 x 轴负半轴。投影的符号表示方向。',
    conclusion:'单位正 x 方向上的标量投影为 Lcosθ；投影向量为 (Lcosθ,0,0)，其模为 |Lcosθ|。',
    pitfall:'把有符号标量投影与投影向量的模混为一谈。', legend:'墨蓝：向量；虚线：垂线；红线：有向投影分量。',
    readings:(a,d)=>[['有符号投影',vectorProjection(a/100,d)],['投影向量的模',Math.abs(vectorProjection(a/100,d))]],
    graph:(a,d)=>{ const px=vectorProjection(a/100,d), py=a/100*Math.sin(rad(d));
      const [x,y]=svgPoint(px,py); return <><defs><marker id="projection-head" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#17324d"/></marker></defs>{axes}{axesLabels}
        <line x1={x} y1={y} x2={x} y2="200" className="evaluation-line"/>
        <line x1="340" y1="200" x2={x} y2="200" stroke="#b0445b" strokeWidth="5"/>
        <line x1="340" y1="200" x2={x} y2={y} stroke="#17324d" strokeWidth="3" markerEnd="url(#projection-head)"/>{tick(x,222,'垂足')}</>;
    },
  },
  polar: {
    chapter:'重积分',chapterId:'multiple-integral',title:'为什么极坐标面积元多一个 r？',
    formula:T`A=\int_0^\theta\int_0^R r\,dr\,d\varphi=\frac{\theta R^2}{2}\quad(\theta\text{ in radians})`,
    parameters:[{label:'扇形外半径 R',initial:125,min:25,max:175,step:5,format:pct},{label:'圆心角 θ',initial:60,min:15,max:360,step:15,format:d=>`${d}°`}],
    observation:'图上的角度切片等宽，但外层弧长更长。角度不变时，半径加倍使扇形面积变为四倍。',
    conclusion:'极坐标的 Jacobian 为 r；半径从 0 到 R，方位角从 0 到 θ 时，积分 r 得到 θR²/2。θ 必须先换成弧度。',
    pitfall:'漏掉 Jacobian 或直接将角度的度数乘以 R²/2。', legend:'青色：积分区域；内部同心线：示意相同径向步长。',
    readings:(r,d)=>[['圆心角（弧度）',rad(d)],['精确扇形面积',sectorArea(r/100,rad(d))]],
    graph:(a,d)=>{ const radius=a/100; const arc=(r:number)=>points(i=>svgPoint(r*Math.cos(rad(d)*i/120),r*Math.sin(rad(d)*i/120)),121);
      const graph=arc(radius); return <>{axes}{axesLabels}<path d={`${graph} L340,200 Z`} fill="#e1efec" stroke="#147d7e" strokeWidth="2"/>
        {[.25,.5,.75].map(f=><path key={f} d={arc(f*radius)} stroke="#147d7e" strokeOpacity=".55" fill="none"/>)}
        {tick(341+radius*92,224,'R')}</>;
    },
  },
  circulation: {
    chapter:'曲线积分与曲面积分',chapterId:'field-integral',title:'环量如何随方向和半径变化？',
    formula:T`\mathbf F=(-y,x),\qquad \oint_{C_R^+}\mathbf F\cdot d\mathbf r=2\pi R^2`,
    parameters:[{label:'圆半径 R',initial:100,min:30,max:170,step:5,format:pct},{label:'曲线方向',initial:1,min:-1,max:1,step:2,format:d=>d>0?'逆时针':'顺时针'}],
    observation:'改变方向只改变符号；对这个光滑场，半径加倍使环量绝对值变为四倍。',
    conclusion:'正向圆界上的环量等于区域内旋度积分。此场处处光滑且 Qₓ−Pᵧ=2，乘以圆面积得 2πR²。反向整体变号。',
    pitfall:'不检查路径方向，或把含奇点的场当作在圆盘上处处光滑。', legend:'青线：积分路径；墨蓝箭头：所选路径走向。',
    readings:(a,d)=>[['有向环量',circulation(a/100,d,false)],['区域面积',sectorArea(a/100,2*Math.PI)]],
    graph:(a,d)=>{ const r=a/100, circle=points(i=>svgPoint(r*Math.cos(i*Math.PI/60),r*Math.sin(i*Math.PI/60)),121);
      return <><defs><marker id="circ-head" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#17324d"/></marker></defs>{axes}{axesLabels}
        <path d={`${circle} Z`} fill="#e1efec" fillOpacity=".75" stroke="#147d7e" strokeWidth="2.5"/>
        {[0,1,2,3].map(i=>{const t=i*Math.PI/2;return <path key={i} d={points(j=>svgPoint(r*Math.cos(t+d*(j-8)/40),r*Math.sin(t+d*(j-8)/40)),17)} fill="none" stroke="#17324d" strokeWidth="2.8" markerEnd="url(#circ-head)"/>;})}</>;
    },
  },
};

export function ChapterLab({ id, onAddNote }: { id: ChapterLabId; onAddNote: (request: NoteRequest) => void }) {
  const model = models[id];
  const [a, setA] = useState(model.parameters[0].initial);
  const [b, setB] = useState(model.parameters[1].initial);
  const readings = model.readings(a,b);
  return <section className="experiment">
    <header className="experiment-header"><div><p>{model.chapter}</p><h2>{model.title}</h2></div><span className="experiment-tag">交互验证</span></header>
    <div className="experiment-formula"><MathTex tex={model.formula} display /></div>
    <div className="experiment-grid">
      <div className="plot-panel"><svg viewBox="0 0 680 400" role="img" aria-label={model.title}>{model.graph(a,b)}</svg><div className="plot-legend">{model.legend}</div></div>
      <aside className="experiment-controls">
        {model.parameters.map(({initial:_, ...param},i)=><Slider key={param.label} {...param} value={i===0?a:b} onChange={i===0?setA:setB}/>)}
        <div className={`metric-grid ${readings.length === 3 ? 'metric-grid-three' : ''}`}>
          {readings.map(([label,value])=><div key={label}><span>{label}</span><strong>{formatNumber(value,8)}</strong></div>)}
        </div>
      </aside>
    </div>
    <div className="observation-grid"><section><span>观察</span><h3>试着改变参数</h3><p>{model.observation}</p></section>
    <section className="strict-conclusion"><span>严格结论</span><h3>回到公式与条件</h3><p>{model.conclusion}</p></section></div>
    <button type="button" className="button button-outline experiment-note-button" onClick={()=>onAddNote({
      title:model.title, chapterId:model.chapterId,
      question:`${model.title} 当前参数：${model.parameters.map((p,i)=>`${p.label}=${p.format?.(i===0?a:b) ?? (i===0?a:b)}`).join('，')}`,
      error:model.pitfall, correction:model.conclusion, reference:`高等数学 · ${model.chapter}（按教材版本核对）`,
    })}><Plus size={16}/>记录这次观察</button>
  </section>;
}
