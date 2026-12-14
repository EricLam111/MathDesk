import { useMemo } from 'react';
import type { GraphSpec } from '../types';

function compileFn(expr: string): ((x: number) => number) | null {
  try {
    // Only first-party curated math expressions from questionSteps.ts
    const fn = new Function('x', `return (${expr});`) as (x: number) => number;
    fn(0.5);
    return fn;
  } catch {
    return null;
  }
}

export function MathGraph({ spec }: { spec: GraphSpec }) {
  const width = 340;
  const height = 164;
  const pad = { top: 14, right: 16, bottom: 24, left: 30 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { xMin, xMax, yMin, yMax } = spec;
  const toSvgX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const toSvgY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

  const renderedCurves = useMemo(() => {
    const samples = 180;
    const ySpan = yMax - yMin;
    return spec.curves.map((curve, idx) => {
      const fn = compileFn(curve.fn);
      if (!fn) return { key: idx, paths: [] as string[], curve };
      const paths: string[] = [];
      let current = '';
      let prevY: number | null = null;

      for (let i = 0; i <= samples; i += 1) {
        const x = xMin + (i / samples) * (xMax - xMin);
        let y: number;
        try {
          y = fn(x);
        } catch {
          y = Number.NaN;
        }
        const valid = Number.isFinite(y) && y >= yMin - ySpan * 0.6 && y <= yMax + ySpan * 0.6;
        const jumped = prevY !== null && Math.abs(y - prevY) > ySpan * 0.85;
        if (!valid || jumped) {
          if (current) {
            paths.push(current);
            current = '';
          }
          prevY = null;
          continue;
        }
        const sx = toSvgX(x).toFixed(1);
        const sy = toSvgY(Math.max(yMin, Math.min(yMax, y))).toFixed(1);
        current += current ? ` L ${sx} ${sy}` : `M ${sx} ${sy}`;
        prevY = y;
      }
      if (current) paths.push(current);
      return { key: idx, paths, curve };
    });
  }, [spec, xMin, xMax, yMin, yMax]);

  const shadePath = useMemo(() => {
    if (!spec.shade) return '';
    const fn = compileFn(spec.shade.fn);
    if (!fn) return '';
    const { from, to } = spec.shade;
    const steps = 80;
    const baseY = toSvgY(Math.max(yMin, Math.min(yMax, 0)));
    let d = `M ${toSvgX(from).toFixed(1)} ${baseY.toFixed(1)}`;
    for (let i = 0; i <= steps; i += 1) {
      const x = from + (i / steps) * (to - from);
      const y = fn(x);
      if (!Number.isFinite(y)) continue;
      const clamped = Math.max(yMin, Math.min(yMax, y));
      d += ` L ${toSvgX(x).toFixed(1)} ${toSvgY(clamped).toFixed(1)}`;
    }
    d += ` L ${toSvgX(to).toFixed(1)} ${baseY.toFixed(1)} Z`;
    return d;
  }, [spec.shade, xMin, xMax, yMin, yMax]);

  const axisX = yMin <= 0 && yMax >= 0 ? toSvgY(0) : null;
  const axisY = xMin <= 0 && xMax >= 0 ? toSvgX(0) : null;

  return (
    <figure className="quest-graph">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={spec.caption || '函数示意图'}>
        <defs>
          <clipPath id="quest-graph-clip">
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>
        <rect x={pad.left} y={pad.top} width={plotW} height={plotH} className="quest-graph-bg" rx={4} />
        {axisX !== null && <line x1={pad.left} y1={axisX} x2={pad.left + plotW} y2={axisX} className="quest-graph-axis" />}
        {axisY !== null && <line x1={axisY} y1={pad.top} x2={axisY} y2={pad.top + plotH} className="quest-graph-axis" />}

        <g clipPath="url(#quest-graph-clip)">
          {shadePath && (
            <path d={shadePath} fill={spec.shade?.color || 'rgba(20, 125, 126, 0.22)'} />
          )}
          {spec.asymptotes?.map((asym, idx) => (
            <g key={idx}>
              {typeof asym.x === 'number' && (
                <line
                  x1={toSvgX(asym.x)}
                  y1={pad.top}
                  x2={toSvgX(asym.x)}
                  y2={pad.top + plotH}
                  className="quest-graph-asym"
                />
              )}
              {typeof asym.y === 'number' && (
                <line
                  x1={pad.left}
                  y1={toSvgY(asym.y)}
                  x2={pad.left + plotW}
                  y2={toSvgY(asym.y)}
                  className="quest-graph-asym"
                />
              )}
            </g>
          ))}
          {renderedCurves.map(({ key, paths, curve }) =>
            paths.map((d, pIdx) => (
              <path
                key={`${key}-${pIdx}`}
                d={d}
                fill="none"
                stroke={curve.color || 'var(--teal)'}
                strokeWidth={2.1}
                strokeDasharray={curve.dashed ? '5 4' : undefined}
                strokeLinecap="round"
              />
            )),
          )}
          {spec.points?.map((pt, idx) => {
            const cx = toSvgX(pt.x);
            const cy = toSvgY(pt.y);
            const col = pt.color || '#d89228';
            return (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={4.2}
                  fill={pt.hollow ? 'var(--surface)' : col}
                  stroke={col}
                  strokeWidth={2}
                />
                {pt.label && (
                  <text x={cx + 7} y={cy - 6} className="quest-graph-point-label">
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        <text x={pad.left + 2} y={height - 6} className="quest-graph-tick">{xMin}</text>
        <text x={pad.left + plotW - 14} y={height - 6} className="quest-graph-tick">{xMax}</text>
        <text x={4} y={pad.top + 9} className="quest-graph-tick">{yMax}</text>
        <text x={4} y={pad.top + plotH} className="quest-graph-tick">{yMin}</text>
      </svg>
      {spec.caption && <figcaption>{spec.caption}</figcaption>}
    </figure>
  );
}
