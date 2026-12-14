import { useEffect, useRef, type MouseEvent } from 'react';
import { makeHatch, shortestDelta, unit } from './globe';
import { DARK_PALETTE, drawGlobe, drawPinLabel, drawProjectileArc, LIGHT_PALETTE, makeView, project } from './globeDraw';

export interface UniversityPin {
  id: string;
  lon: number;
  lat: number;
  label: string;
  accent?: string;
}

export type CampusPin = UniversityPin;

export interface LineEarthProps {
  pins: UniversityPin[];
  focusedId: string | null;
  divingId: string | null;
  dark: boolean;
  onSelectPin?: (id: string) => void;
}

const SPIN_DEG_PER_SEC = 5.5;
const HIT_RADIUS = 28;

export function LineEarth({ pins, focusedId, divingId, dark, onSelectPin }: LineEarthProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef({ pins, focusedId, divingId, dark, onSelectPin });
  latest.current = { pins, focusedId, divingId, dark, onSelectPin };
  const projectedPins = useRef<Array<{ id: string; x: number; y: number }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hatchDark = latest.current.dark;
    let hatch = makeHatch(ctx, hatchDark);

    let width = 1;
    let height = 1;
    let dpr = 1;
    const resize = () => {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let spin = 110;
    let spinVel = SPIN_DEG_PER_SEC;
    let focused = false;
    let focusLon = spin;
    let lon = spin;
    let lat = 34;
    let zoom = 1;
    let cxN = width >= 900 ? 0.62 : 0.5;
    let cyN = 0.5;
    let focusMix = 0;
    let diveElapsed = 0;
    let clock = 0;
    let frameId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;

      const { pins: currentPins, focusedId: fId, divingId: dId, dark: isDark } = latest.current;
      if (isDark !== hatchDark) {
        hatchDark = isDark;
        hatch = makeHatch(ctx, hatchDark);
      }
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      const wide = width >= 900;
      const base = Math.min(width, height) * (wide ? 0.43 : 0.38);

      const activeId = dId ?? fId;
      const targetPin = activeId ? currentPins.find((p) => p.id === activeId) ?? null : null;
      const diving = Boolean(dId && targetPin);

      let tLon: number;
      let tLat = 34;
      let tZoom = 1;
      let tCx = wide ? 0.62 : 0.5;
      let tCy = wide ? 0.5 : 0.48;

      if (diving && targetPin) {
        diveElapsed += dt;
        const targetVel = reduced ? 0 : 280;
        spinVel += (targetVel - spinVel) * (1 - Math.exp(-dt * 4.5));
        spin = lon;
        focused = false;
        spin += spinVel * dt;
        tLon = spin;
        tLat = 24 + Math.sin(diveElapsed * 2.4) * 8;
        tZoom = diveElapsed > 0.85 ? 2.6 : 1.18;
        tCx = 0.5;
        tCy = 0.48;
      } else if (targetPin) {
        diveElapsed = 0;
        spinVel = SPIN_DEG_PER_SEC;
        const from = focused ? focusLon : spin;
        focusLon = from + shortestDelta(from, targetPin.lon);
        focused = true;
        tLon = focusLon;
        tLat = targetPin.lat;
        tZoom = targetPin.lat > 70 ? 2.15 : 2.3;
        tCx = wide ? 0.63 : 0.5;
        tCy = wide ? 0.5 : 0.44;
      } else {
        diveElapsed = 0;
        spinVel += (SPIN_DEG_PER_SEC - spinVel) * (1 - Math.exp(-dt * 5));
        if (focused) {
          focused = false;
          spin = lon;
        }
        if (!reduced) spin += spinVel * dt;
        tLon = spin;
      }

      const ease = reduced ? 1 : 1 - Math.exp(-dt * (diving ? 5.0 : 3.4));
      const zoomEase = reduced ? 1 : 1 - Math.exp(-dt * (diving ? 3.8 : 2.8));
      lon = diving ? tLon : lon + (tLon - lon) * ease;
      lat += (tLat - lat) * ease;
      zoom += (tZoom - zoom) * zoomEase;
      cxN += (tCx - cxN) * ease;
      cyN += (tCy - cyN) * ease;
      const targetFocusMix = targetPin && !diving ? 1 : 0;
      focusMix += (targetFocusMix - focusMix) * (reduced ? 1 : 1 - Math.exp(-dt * 5.2));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const view = makeView(width * cxN, height * cyN, base * zoom, lon, lat);
      drawGlobe(ctx, view, hatch, palette);

      if (targetPin && focusMix > 0.02) {
        const toVec = unit(targetPin.lon, targetPin.lat);
        const targetColor = targetPin.accent ?? palette.accent;
        currentPins.forEach((pin, idx) => {
          if (pin.id === targetPin.id) return;
          const fromVec = unit(pin.lon, pin.lat);
          drawProjectileArc(ctx, view, fromVec, toVec, targetColor, focusMix, clock, idx * 0.23, reduced);
        });
      }

      const spots: Array<{ id: string; x: number; y: number }> = [];
      let activeSpot: { pin: UniversityPin; x: number; y: number; color: string } | null = null;

      for (let idx = 0; idx < currentPins.length; idx += 1) {
        const pin = currentPins[idx];
        const pt = project(view, unit(pin.lon, pin.lat));
        if (!pt.visible) continue;
        spots.push({ id: pin.id, x: pt.x, y: pt.y });

        const isActive = activeId === pin.id;
        const pinColor = pin.accent ?? palette.accent;

        const shouldPulse = !reduced && (activeId === null || isActive);
        if (shouldPulse) {
          const ringPhase = (clock * 1.15 + (activeId === null ? idx * 0.19 : 0)) % 1;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (isActive ? 9 : 6.5) + ringPhase * (isActive ? 22 : 14), 0, Math.PI * 2);
          ctx.strokeStyle = pinColor;
          ctx.globalAlpha = (1 - ringPhase) * (isActive ? 0.78 : 0.56);
          ctx.lineWidth = isActive ? 2 : 1.5;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isActive ? 8.5 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.pinFill;
        ctx.fill();
        ctx.strokeStyle = pinColor;
        ctx.lineWidth = isActive ? 2.5 : 1.7;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isActive ? 3 : 2, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? pinColor : palette.ink;
        ctx.fill();

        if (isActive) {
          activeSpot = { pin, x: pt.x, y: pt.y, color: pinColor };
        }
      }

      if (activeSpot && !diving && focusMix > 0.05) {
        const { pin, x, y, color } = activeSpot;
        drawPinLabel(ctx, pin.label, x, y, color, color, palette.labelBg, width, height, focusMix);
      }
      projectedPins.current = spots;

      frameId = window.requestAnimationFrame(frame);
    };

    frameId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  const findPinAt = (event: MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best: string | null = null;
    let bestDist = HIT_RADIUS;
    for (const spot of projectedPins.current) {
      const d = Math.hypot(spot.x - x, spot.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = spot.id;
      }
    }
    return best;
  };

  return (
    <canvas
      ref={canvasRef}
      className="earth-canvas"
      aria-label="全球高等数学名校地球导航"
      onMouseMove={(event) => {
        const hit = findPinAt(event);
        event.currentTarget.style.cursor = hit ? 'pointer' : 'default';
      }}
      onMouseLeave={() => {
        // Keep globe locked to Gear Dial's focusedId.
      }}
      onClick={(event) => {
        const hit = findPinAt(event);
        if (hit && onSelectPin) onSelectPin(hit);
      }}
    />
  );
}
