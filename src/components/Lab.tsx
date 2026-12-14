import { Activity, ChartNoAxesCombined, Compass, Crosshair, FlaskConical, Orbit, ScanLine, Sigma, Waves } from 'lucide-react';
import type { LabId, NoteRequest } from '../types';
import { PathLab } from './labs/PathLab';
import { RiemannLab } from './labs/RiemannLab';
import { TaylorLab } from './labs/TaylorLab';
import { FourierLab } from './labs/FourierLab';
import { ChapterLab } from './labs/ChapterLabs';

interface LabProps {
  activeLab: LabId;
  onLabChange: (lab: LabId) => void;
  onAddNote: (request: NoteRequest) => void;
  allowedLabIds?: LabId[];
}

const labs = [
  { id: 'epsilon' as const, title: 'ε–N 误差带', subtitle: '数列极限', icon: ScanLine },
  { id: 'taylor' as const, title: 'Taylor 逼近', subtitle: '一元微分', icon: Sigma },
  { id: 'riemann' as const, title: 'Riemann 和', subtitle: '定积分', icon: ChartNoAxesCombined },
  { id: 'euler' as const, title: 'Euler 折线', subtitle: '微分方程', icon: Activity },
  { id: 'projection' as const, title: '向量投影', subtitle: '空间几何', icon: Compass },
  { id: 'paths' as const, title: '路径实验', subtitle: '多元极限', icon: Crosshair },
  { id: 'polar' as const, title: '极坐标扇形', subtitle: '重积分', icon: Compass },
  { id: 'circulation' as const, title: '圆周环量', subtitle: '曲线积分', icon: Orbit },
  { id: 'fourier' as const, title: 'Fourier 部分和', subtitle: '级数收敛', icon: Waves },
];

export function Lab({ activeLab, onLabChange, onAddNote, allowedLabIds }: LabProps) {
  const visibleLabs = allowedLabIds && allowedLabIds.length > 0
    ? labs.filter((lab) => allowedLabIds.includes(lab.id))
    : labs;
  const effectiveLab = visibleLabs.some((lab) => lab.id === activeLab)
    ? activeLab
    : (visibleLabs[0]?.id ?? activeLab);

  return (
    <div className="lab-view view-enter">
      <header className="page-intro lab-intro">
        <div>
          <p className="section-kicker"><FlaskConical size={16} />交互数学实验</p>
          <h1>让图像帮你猜想，<br />让证明给出定论。</h1>
        </div>
        <p>拖动滑块或切换模型，实时观察图形与数值怎样变化。每个实验都把“屏幕上的直观现象”和“数学上严格成立的结论”分开对照，避免把有限验证当成证明。</p>
      </header>
      {visibleLabs.length > 1 && (
        <nav className="lab-tabs" aria-label="数学实验">
          {visibleLabs.map((lab) => {
            const Icon = lab.icon;
            return (
              <button
                type="button"
                key={lab.id}
                className={effectiveLab === lab.id ? 'is-active' : ''}
                aria-current={effectiveLab === lab.id ? 'page' : undefined}
                onClick={() => onLabChange(lab.id)}
              >
                <Icon size={19} />
                <span><strong>{lab.title}</strong><small>{lab.subtitle}</small></span>
              </button>
            );
          })}
        </nav>
      )}
      <div className="lab-stage" key={effectiveLab}>
        {effectiveLab === 'paths' && <PathLab onAddNote={onAddNote} />}
        {effectiveLab === 'riemann' && <RiemannLab onAddNote={onAddNote} />}
        {effectiveLab === 'taylor' && <TaylorLab onAddNote={onAddNote} />}
        {effectiveLab === 'fourier' && <FourierLab onAddNote={onAddNote} />}
        {(effectiveLab === 'epsilon' || effectiveLab === 'euler' || effectiveLab === 'projection' || effectiveLab === 'polar' || effectiveLab === 'circulation') && <ChapterLab id={effectiveLab} onAddNote={onAddNote} />}
      </div>
    </div>
  );
}
