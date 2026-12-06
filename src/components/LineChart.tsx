import React, { useEffect, useMemo, useRef, useState } from 'react';
import styles from './LineChart.module.css';

export interface Series {
  id: string;
  label: string;
  color: string;
  points: { x: number; y: number }[];
  /** Reference curves are drawn dashed and recessive. */
  reference?: boolean;
}

interface Props {
  series: Series[];
  xValues: number[];
  yLabel: string;
  xLabel: string;
  log?: boolean;
  format: (v: number) => string;
}

const H = 340;
const M = { top: 16, right: 110, bottom: 44, left: 72 };

const niceTicks = (max: number, count = 5) => {
  if (max <= 0) return [0];
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
};

/** Small dependency-free SVG line chart with a crosshair tooltip. */
const LineChart: React.FC<Props> = ({ series, xValues, yLabel, xLabel, log = false, format }) => {
  const [hoverX, setHoverX] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(760);

  // Draw at the real pixel width so text and strokes never scale.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(360, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const xMax = Math.max(...xValues, 1);
  const allY = series.flatMap((s) => s.points.map((p) => p.y)).filter((y) => y > 0);
  const yMaxRaw = Math.max(...allY, 1);
  const yMinRaw = Math.min(...allY, 1);

  const { yScale, ticks } = useMemo(() => {
    const ih = H - M.top - M.bottom;
    if (log) {
      const lo = Math.floor(Math.log10(Math.max(yMinRaw, 1e-3)));
      const hi = Math.ceil(Math.log10(yMaxRaw));
      const span = Math.max(hi - lo, 1);
      return {
        yScale: (y: number) => M.top + ih - ((Math.log10(Math.max(y, 10 ** lo)) - lo) / span) * ih,
        ticks: Array.from({ length: span + 1 }, (_, i) => 10 ** (lo + i)),
      };
    }
    const t = niceTicks(yMaxRaw);
    const top = t[t.length - 1];
    return { yScale: (y: number) => M.top + ih - (y / top) * ih, ticks: t };
  }, [log, yMaxRaw, yMinRaw]);

  const xScale = (x: number) => M.left + (x / xMax) * (W - M.left - M.right);

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * (W - M.left - M.right) + M.left;
    let best = xValues[0];
    for (const x of xValues) if (Math.abs(xScale(x) - px) < Math.abs(xScale(best) - px)) best = x;
    setHoverX(best);
  };

  const hoverRows =
    hoverX === null
      ? []
      : series
          .map((s) => ({ s, p: s.points.find((p) => p.x === hoverX) }))
          .filter((r): r is { s: Series; p: { x: number; y: number } } => !!r.p)
          .sort((a, b) => b.p.y - a.p.y);

  const tipLeft = hoverX !== null ? (xScale(hoverX) / W) * 100 : 0;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className={styles.svg} role="img" aria-label={`${yLabel} by ${xLabel}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={W - M.right} y1={yScale(t)} y2={yScale(t)} className={styles.grid} />
            <text x={M.left - 8} y={yScale(t)} className={styles.tickY}>
              {format(t)}
            </text>
          </g>
        ))}
        {xValues.map((x) => (
          <text key={x} x={xScale(x)} y={H - M.bottom + 18} className={styles.tickX}>
            {x.toLocaleString()}
          </text>
        ))}
        <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} className={styles.axis} />
        <text x={(M.left + W - M.right) / 2} y={H - 6} className={styles.axisLabel}>
          {xLabel}
        </text>
        <text x={14} y={(M.top + H - M.bottom) / 2} className={styles.axisLabel} transform={`rotate(-90 14 ${(M.top + H - M.bottom) / 2})`}>
          {yLabel}
        </text>

        {series.map((s) => {
          const pts = s.points.filter((p) => !log || p.y > 0).sort((a, b) => a.x - b.x);
          if (pts.length === 0) return null;
          const d = pts.map((p, i) => `${i ? 'L' : 'M'}${xScale(p.x)},${yScale(p.y)}`).join(' ');
          const last = pts[pts.length - 1];
          return (
            <g key={s.id}>
              <path d={d} fill="none" style={{ stroke: s.color }} strokeWidth={s.reference ? 1.5 : 2} strokeDasharray={s.reference ? '5 4' : undefined} />
              {!s.reference &&
                pts.map((p) => (
                  <circle key={p.x} cx={xScale(p.x)} cy={yScale(p.y)} r={hoverX === p.x ? 5 : 3.5} style={{ fill: s.color }} className={styles.dot} />
                ))}
              {s.reference && (
                <text x={xScale(last.x) + 6} y={yScale(last.y)} className={styles.refLabel}>
                  {s.label}
                </text>
              )}
            </g>
          );
        })}

        {hoverX !== null && <line x1={xScale(hoverX)} x2={xScale(hoverX)} y1={M.top} y2={H - M.bottom} className={styles.crosshair} />}
        <rect
          x={M.left}
          y={M.top}
          width={W - M.left - M.right}
          height={H - M.top - M.bottom}
          fill="transparent"
          onMouseMove={onMove}
          onMouseLeave={() => setHoverX(null)}
        />
      </svg>

      {hoverX !== null && hoverRows.length > 0 && (
        <div className={styles.tooltip} style={{ left: `${tipLeft}%`, transform: tipLeft > 60 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)' }}>
          <div className={styles.tipTitle}>n = {hoverX.toLocaleString()}</div>
          {hoverRows.map(({ s, p }) => (
            <div key={s.id} className={styles.tipRow}>
              <i style={{ background: s.color }} className={s.reference ? styles.tipRef : ''} />
              <span>{s.label}</span>
              <strong>{format(p.y)}</strong>
            </div>
          ))}
        </div>
      )}

      <div className={styles.legend}>
        {series
          .filter((s) => !s.reference)
          .map((s) => (
            <span key={s.id}>
              <i style={{ background: s.color }} /> {s.label}
            </span>
          ))}
      </div>
    </div>
  );
};

export default LineChart;
