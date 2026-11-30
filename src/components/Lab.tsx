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

export function Lab({ activeLab, onLabChange, onAddNote }: LabProps) {
  return (
    <div className="lab-view view-enter">
      <header className="page-intro lab-intro">
        <div>
          <p className="section-kicker"><FlaskConical size={16} />交互数学实验</p>
          <h1>让图像帮你猜想，<br />让证明给出定论。</h1>
        </div>
        <p>拖动滑块或切换模型，实时观察图形与数值怎样变化。每个实验都把“屏幕上的直观现象”和“数学上严格成立的结论”分开对照，避免把有限验证当成证明。</p>
      </header>
      <nav className="lab-tabs" aria-label="数学实验">
        {labs.map((lab) => {
          const Icon = lab.icon;
          return (
            <button
              type="button"
              key={lab.id}
              className={activeLab === lab.id ? 'is-active' : ''}
              aria-current={activeLab === lab.id ? 'page' : undefined}
              onClick={() => onLabChange(lab.id)}
            >
              <Icon size={19} />
              <span><strong>{lab.title}</strong><small>{lab.subtitle}</small></span>
            </button>
          );
        })}
      </nav>
      <div className="lab-stage" key={activeLab}>
        {activeLab === 'paths' && <PathLab onAddNote={onAddNote} />}
        {activeLab === 'riemann' && <RiemannLab onAddNote={onAddNote} />}
        {activeLab === 'taylor' && <TaylorLab onAddNote={onAddNote} />}
        {activeLab === 'fourier' && <FourierLab onAddNote={onAddNote} />}
        {(activeLab === 'epsilon' || activeLab === 'euler' || activeLab === 'projection' || activeLab === 'polar' || activeLab === 'circulation') && <ChapterLab id={activeLab} onAddNote={onAddNote} />}
      </div>
    </div>
  );
}
