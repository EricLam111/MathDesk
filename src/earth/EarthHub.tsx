import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bot, Compass, Flame, Moon, PenTool, Sigma, Sun } from 'lucide-react';
import { UNIVERSITY_NODES } from '../data/universities';
import type { ViewId } from '../types';
import { LineEarth, type UniversityPin } from './LineEarth';

export type EarthDestination =
  | { kind: 'chapter'; chapterId: string; universityId: string }
  | { kind: 'daily' }
  | { kind: 'view'; view: Exclude<ViewId, 'daily'>; universityId: string };

export interface EarthHubProps {
  dark: boolean;
  onToggleTheme: () => void;
  dailySummary: { completed: number; total: number; streak: number };
  onEnter: (destination: EarthDestination) => void;
  initialItemId?: string;
}

interface GearItem {
  id: string;
  isDaily: boolean;
  code?: string;
  title: string;
  subline: string;
  courseLine: string;
  city: string;
  accent: string;
  lon: number;
  lat: number;
  chapterId?: string;
}

const DAILY_NODE = {
  id: 'daily',
  title: '每日挑战 · Daily Quest',
  university: '北极观测站',
  city: 'North Pole',
  subtitle: '每日精选高等数学打卡 · 连续天数统计',
  lon: 0,
  lat: 85,
  accent: '#c0362b',
};

const GEAR_ITEMS: GearItem[] = [
  ...UNIVERSITY_NODES.map((node) => ({
    id: node.id,
    isDaily: false,
    code: node.code,
    title: node.university,
    subline: node.chapterLabel,
    courseLine: node.flagshipCourse,
    city: node.city,
    accent: node.accent,
    lon: node.lon,
    lat: node.lat,
    chapterId: node.primaryChapterId,
  })),
  {
    id: DAILY_NODE.id,
    isDaily: true,
    title: DAILY_NODE.title,
    subline: `${DAILY_NODE.university} · ${DAILY_NODE.city}`,
    courseLine: DAILY_NODE.subtitle,
    city: DAILY_NODE.city,
    accent: DAILY_NODE.accent,
    lon: DAILY_NODE.lon,
    lat: DAILY_NODE.lat,
  },
];

const ALL_PINS: UniversityPin[] = [
  ...UNIVERSITY_NODES.map((node) => ({
    id: node.id,
    lon: node.lon,
    lat: node.lat,
    label: `${node.shortName} · ${node.chapterLabel}`,
    accent: node.accent,
  })),
  {
    id: DAILY_NODE.id,
    lon: DAILY_NODE.lon,
    lat: DAILY_NODE.lat,
    label: `${DAILY_NODE.university} · 每日高数挑战`,
    accent: DAILY_NODE.accent,
  },
];

const VISIBLE_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

function buildGearToothPath(cx: number, cy: number, rOuter: number, rInner: number, teeth: number): string {
  const step = (Math.PI * 2) / teeth;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.72;
    const p0x = cx + rInner * Math.cos(a0);
    const p0y = cy + rInner * Math.sin(a0);
    const p1x = cx + rOuter * Math.cos(a1);
    const p1y = cy + rOuter * Math.sin(a1);
    const p2x = cx + rOuter * Math.cos(a2);
    const p2y = cy + rOuter * Math.sin(a2);
    const p3x = cx + rInner * Math.cos(a3);
    const p3y = cy + rInner * Math.sin(a3);
    parts.push(`${i === 0 ? 'M' : 'L'}${p0x.toFixed(1)},${p0y.toFixed(1)}`);
    parts.push(`L${p1x.toFixed(1)},${p1y.toFixed(1)}`);
    parts.push(`L${p2x.toFixed(1)},${p2y.toFixed(1)}`);
    parts.push(`L${p3x.toFixed(1)},${p3y.toFixed(1)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

const GEAR_RIM_PATH = buildGearToothPath(220, 220, 210, 198, 36);

export function EarthHub({ dark, onToggleTheme, dailySummary, onEnter, initialItemId }: EarthHubProps) {
  const [selectedStep, setSelectedStep] = useState(() => {
    if (!initialItemId) return 0;
    const idx = GEAR_ITEMS.findIndex((it) => it.id === initialItemId);
    return idx >= 0 ? idx : 0;
  });
  const [divingId, setDivingId] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);

  const hubRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef(0);
  const lastWheelTsRef = useRef(0);
  const lastStepTsRef = useRef(0);

  const count = GEAR_ITEMS.length;
  const activeIndex = ((selectedStep % count) + count) % count;
  const activeItem = GEAR_ITEMS[activeIndex];

  useEffect(() => () => {
    if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const triggerDive = useCallback((pinId: string) => {
    if (divingId) return;
    setDivingId(pinId);
    const dest: EarthDestination = pinId === 'daily'
      ? { kind: 'daily' }
      : {
          kind: 'chapter',
          universityId: pinId,
          chapterId: UNIVERSITY_NODES.find((n) => n.id === pinId)?.primaryChapterId ?? 'limits',
        };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setExiting(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        onEnter(dest);
      }, 150);
      return;
    }
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setExiting(true);
    }, 880);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onEnter(dest);
    }, 1140);
  }, [divingId, onEnter]);

  // Full-screen wheel listener to roll the mechanical Gear Dial smoothly
  useEffect(() => {
    const el = hubRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      if (divingId) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheelTsRef.current > 180) {
        wheelAccumRef.current = 0;
      }
      lastWheelTsRef.current = now;
      wheelAccumRef.current += event.deltaY;

      if (Math.abs(wheelAccumRef.current) >= 48 && now - lastStepTsRef.current >= 80) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastStepTsRef.current = now;
        setSelectedStep((s) => s + dir);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [divingId]);

  // Keyboard navigation (ArrowUp/ArrowDown/Enter)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (divingId) return;
      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        event.preventDefault();
        setSelectedStep((s) => s + 1);
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault();
        setSelectedStep((s) => s - 1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' && !(event.target as HTMLElement).classList.contains('earth-gear-slot')) {
          return;
        }
        event.preventDefault();
        triggerDive(activeItem.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [divingId, activeItem.id, triggerDive]);

  const handleSelectPinFromGlobe = (pinId: string) => {
    const targetIdx = GEAR_ITEMS.findIndex((it) => it.id === pinId);
    if (targetIdx >= 0) {
      let delta = targetIdx - activeIndex;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      setSelectedStep((s) => s + delta);
    }
    triggerDive(pinId);
  };

  const divingUniversity = divingId && divingId !== 'daily'
    ? UNIVERSITY_NODES.find((n) => n.id === divingId) ?? null
    : null;
  const isDivingDaily = divingId === 'daily';

  const gearAngle = -selectedStep * (360 / count);
  const gearTicks = useMemo(
    () => Array.from({ length: 24 }, (_, idx) => (idx * 360) / 24),
    [],
  );

  return (
    <div ref={hubRef} className={`earth-hub${divingId ? ' is-diving' : ''}${exiting ? ' is-exiting' : ''}`}>
      <LineEarth
        pins={ALL_PINS}
        focusedId={activeItem.id}
        divingId={divingId}
        dark={dark}
        onSelectPin={handleSelectPinFromGlobe}
      />

      <header className="earth-topbar">
        <div className="earth-brand">
          <span className="earth-brand-mark" aria-hidden="true" />
          <div>
            <strong>MathDesk · 高等数学学习工作台</strong>
            <small>全球名校直觉导航 × 国内同济高数体系 · 96 个知识点逐点解码</small>
          </div>
        </div>
        <div className="earth-topbar-actions">
          <button
            type="button"
            className="earth-quick-btn"
            onClick={() => onEnter({
              kind: 'view',
              view: 'geodraw',
              universityId: activeItem.isDaily ? UNIVERSITY_NODES[0].id : activeItem.id,
            })}
            disabled={Boolean(divingId)}
          >
            <PenTool size={14} />
            <span>自由绘图 GeoDraw</span>
          </button>
          <button
            type="button"
            className="earth-quick-btn"
            onClick={() => onEnter({
              kind: 'view',
              view: 'tutor',
              universityId: activeItem.isDaily ? UNIVERSITY_NODES[0].id : activeItem.id,
            })}
            disabled={Boolean(divingId)}
          >
            <Bot size={14} />
            <span>AI 助教</span>
          </button>
          <button
            type="button"
            className="theme-toggle"
            aria-label={dark ? '切换浅色模式' : '切换夜间模式'}
            aria-pressed={dark}
            onClick={onToggleTheme}
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
            <span>{dark ? '浅色' : '夜间'}</span>
          </button>
        </div>
      </header>

      <nav className="earth-gear-menu" aria-label="全球名校高数齿轮导航">
        <div className="earth-gear-wheel-wrap" aria-hidden="true">
          <svg
            className="earth-gear-svg"
            viewBox="0 0 440 440"
            style={{ transform: `translateY(-50%) rotate(${gearAngle}deg)` }}
          >
            <path d={GEAR_RIM_PATH} className="earth-gear-rim" />
            <circle cx="220" cy="220" r="184" className="earth-gear-inner-ring" />
            <circle cx="220" cy="220" r="152" className="earth-gear-dashed-ring" />
            {gearTicks.map((deg) => (
              <line
                key={deg}
                x1="220"
                y1="26"
                x2="220"
                y2="38"
                transform={`rotate(${deg} 220 220)`}
                className="earth-gear-tick"
              />
            ))}
          </svg>
          <span
            className="earth-gear-pointer"
            style={{ '--pin-accent': activeItem.accent } as React.CSSProperties}
          />
        </div>

        <div className="earth-gear-track">
          {VISIBLE_OFFSETS.map((offset) => {
            const virtualStep = selectedStep + offset;
            const itemIndex = ((virtualStep % count) + count) % count;
            const item = GEAR_ITEMS[itemIndex];
            const abs = Math.abs(offset);
            const yPx = offset === 0 ? 0 : Math.sign(offset) * (abs === 1 ? 94 : abs === 2 ? 170 : 232);
            const xPx = Math.round((Math.cos(offset * 0.44) - 0.65) * 72);
            const scale = abs === 0 ? 1 : abs === 1 ? 0.84 : abs === 2 ? 0.68 : 0.54;
            const opacity = abs === 0 ? 1 : abs === 1 ? 0.6 : abs === 2 ? 0.24 : 0;
            const isCenter = offset === 0;

            return (
              <button
                key={virtualStep}
                type="button"
                className={`earth-gear-slot${isCenter ? ' is-center' : ''}${item.isDaily ? ' is-daily' : ''}`}
                style={{
                  '--pin-accent': item.accent,
                  transform: `translate3d(${xPx}px, calc(-50% + ${yPx}px), 0) scale(${scale})`,
                  opacity,
                  zIndex: 10 - abs,
                  pointerEvents: abs <= 2 && !divingId ? 'auto' : 'none',
                } as React.CSSProperties}
                tabIndex={isCenter ? 0 : -1}
                aria-current={isCenter ? 'true' : undefined}
                onClick={() => {
                  if (divingId) return;
                  if (isCenter) {
                    triggerDive(item.id);
                  } else {
                    setSelectedStep((s) => s + offset);
                  }
                }}
              >
                <span className="earth-btn-icon earth-code-badge">
                  {item.isDaily ? <Compass size={18} /> : item.code}
                </span>
                <span className="earth-btn-body">
                  <span className="earth-btn-head">
                    <strong>{item.title}</strong>
                    {item.isDaily && (
                      <em className="earth-streak-badge">
                        <Flame size={11} />
                        {dailySummary.streak} 天 · {dailySummary.completed}/{dailySummary.total}
                      </em>
                    )}
                  </span>
                  <span className="earth-btn-campus">{item.subline}</span>
                  <small>{item.courseLine}</small>
                </span>
                {isCenter && (
                  <span className="earth-gear-enter-pill">
                    进入
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="earth-gear-hint">
          <span>{String(activeIndex + 1).padStart(2, '0')} / {count}</span>
          <i>·</i>
          <span>滚轮 / ↑↓ 转动齿轮，点击中心或按 Enter 进入</span>
        </p>
      </nav>

      {(divingUniversity || isDivingDaily) && (
        <div
          className="earth-loading-overlay"
          role="status"
          aria-live="polite"
          style={{ '--pin-accent': divingUniversity ? divingUniversity.accent : DAILY_NODE.accent } as React.CSSProperties}
        >
          <div className="earth-loading-card">
            <div className="earth-loading-head">
              <span className="earth-btn-icon">
                {divingUniversity ? <Sigma size={19} /> : <Compass size={19} />}
              </span>
              <div>
                <span className="earth-loading-kicker">
                  {divingUniversity ? `${divingUniversity.city} · ${divingUniversity.shortName}` : `${DAILY_NODE.city} · ${DAILY_NODE.university}`}
                </span>
                <strong>
                  正在进入 {divingUniversity ? `${divingUniversity.university} · ${divingUniversity.chapterLabel}` : DAILY_NODE.title}
                </strong>
              </div>
            </div>
            <div className="earth-loading-track" aria-hidden="true">
              <span className="earth-loading-fill" />
            </div>
            <p className="earth-loading-sub">
              {divingUniversity ? `${divingUniversity.flagshipCourse} — ${divingUniversity.focusTag}` : DAILY_NODE.subtitle}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
