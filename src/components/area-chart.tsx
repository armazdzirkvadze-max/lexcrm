import { theme } from "antd";
import { useId, useState } from "react";

type Point = { label: string; value: number };

/**
 * Small dependency-free area chart (smooth line + gradient fill).
 * `compact` hides axes and labels, for the sparklines in the count cards.
 */
export function AreaChart({
  data,
  color,
  height = 280,
  compact = false,
  format = (n: number) => String(n),
}: {
  data: Point[];
  color: string;
  height?: number;
  compact?: boolean;
  format?: (n: number) => string;
}) {
  const { token } = theme.useToken();
  const gid = useId();
  const [hover, setHover] = useState<number | null>(null);

  const W = 600;
  const H = height;
  const pad = compact ? { t: 4, r: 2, b: 2, l: 2 } : { t: 16, r: 16, b: 28, l: 56 };
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.1;
  const x = (i: number) =>
    pad.l + (data.length > 1 ? (i / (data.length - 1)) * (W - pad.l - pad.r) : 0);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);

  // Catmull-Rom -> cubic Bezier for a smooth line.
  const pts = data.map((d, i) => [x(i), y(d.value)] as const);
  let line = pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    line += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  const base = H - pad.b;
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${base} L${pts[0][0]},${base} Z` : "";
  const ticks = [0, 0.5, 1].map((f) => Math.round((max / 1.1) * f));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: "100%", height: compact ? "100%" : H, display: "block", overflow: "visible" }}
      onMouseLeave={() => setHover(null)}
      role="img"
    >
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.35} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      {!compact &&
        ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={token.colorBorderSecondary} strokeDasharray="4 4" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill={token.colorTextSecondary}>
              {format(v)}
            </text>
          </g>
        ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={compact ? 2 : 2.5} vectorEffect="non-scaling-stroke" />
      {!compact &&
        data.map((d, i) => (
          <g key={d.label}>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill={token.colorTextSecondary}>
              {d.label}
            </text>
            <rect
              x={x(i) - (W - pad.l - pad.r) / Math.max(1, data.length - 1) / 2}
              y={pad.t}
              width={(W - pad.l - pad.r) / Math.max(1, data.length - 1)}
              height={H - pad.t - pad.b}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
      {!compact && hover !== null && data[hover] && (
        <g pointerEvents="none">
          <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={base} stroke={token.colorBorder} />
          <circle cx={x(hover)} cy={y(data[hover].value)} r={5} fill={token.colorBgContainer} stroke={color} strokeWidth={2} />
          <g transform={`translate(${Math.min(Math.max(x(hover), pad.l + 50), W - pad.r - 50)}, ${Math.max(y(data[hover].value) - 18, 14)})`}>
            <rect x={-50} y={-14} width={100} height={24} rx={6} fill={token.colorBgSpotlight} />
            <text textAnchor="middle" y={3} fontSize={12} fill="#fff">
              {format(data[hover].value)}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}
