import type { BehaviorProfile } from "../types";

export interface DimensionInfo {
  key: keyof BehaviorProfile;
  label: string;
  color: string;
  icon: string;
}

export const DIMENSION_INFO: DimensionInfo[] = [
  { key: "activityLevel", label: "活动水平", color: "#2d8659", icon: "🏃" },
  { key: "feedingFrequency", label: "进食频次", color: "#f59e0b", icon: "🍽️" },
  { key: "socialIntensity", label: "社交强度", color: "#38bdf8", icon: "👥" },
  { key: "circadianRhythm", label: "节律吻合", color: "#a78bfa", icon: "🌙" },
  { key: "abnormalDuration", label: "异常持续", color: "#f87171", icon: "⚠️" },
];

interface RadarChartProps {
  current: BehaviorProfile;
  baseline: BehaviorProfile;
  onDimensionClick?: (key: keyof BehaviorProfile) => void;
  expanded?: keyof BehaviorProfile | null;
}

export default function RadarChart({
  current,
  baseline,
  onDimensionClick,
  expanded,
}: RadarChartProps) {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 105;

  const dims = DIMENSION_INFO;
  const n = dims.length;

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;

  const pointFor = (value: number, i: number, radius: number) => {
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    const a = angleFor(i);
    return {
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a),
    };
  };

  const labelFor = (i: number, r: number) => {
    const a = angleFor(i);
    return {
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a),
    };
  };

  const rings = [20, 40, 60, 80, 100];

  const buildPath = (profile: BehaviorProfile, radius: number) =>
    dims
      .map((d, i) => {
        const p = pointFor(profile[d.key], i, radius);
        return `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`;
      })
      .join(" ") + " Z";

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto">
        <defs>
          <radialGradient id="radar-bg-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2d8659" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#2d8659" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="current-fill-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#49a67a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2d8659" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        <circle cx={cx} cy={cy} r={maxRadius + 20} fill="url(#radar-bg-grad)" />

        {rings.map((rv) => {
          const r = (rv / 100) * maxRadius;
          const pts = dims
            .map((_, i) => {
              const a = angleFor(i);
              return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
            })
            .join(" ");
          return (
            <polygon
              key={rv}
              points={pts}
              fill="none"
              stroke="#1e523d"
              strokeOpacity={0.4}
              strokeWidth={1}
              strokeDasharray={rv === 100 ? "0" : "2,4"}
            />
          );
        })}

        {dims.map((_, i) => {
          const a = angleFor(i);
          return (
            <line
              key={`axis-${i}`}
              x1={cx}
              y1={cy}
              x2={cx + maxRadius * Math.cos(a)}
              y2={cy + maxRadius * Math.sin(a)}
              stroke="#1e523d"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
          );
        })}

        <path
          d={buildPath(baseline, maxRadius)}
          fill="none"
          stroke="#a78bfa"
          strokeWidth={1.5}
          strokeDasharray="4,4"
          strokeOpacity={0.6}
        />

        <path
          d={buildPath(current, maxRadius)}
          fill="url(#current-fill-grad)"
          stroke="#2d8659"
          strokeWidth={2.5}
          style={{ filter: "drop-shadow(0 0 4px rgba(45,134,89,0.4))" }}
        />

        {dims.map((d, i) => {
          const p = pointFor(current[d.key], i, maxRadius);
          const isExpanded = expanded === d.key;
          const cp = pointFor(baseline[d.key], i, maxRadius);
          return (
            <g key={`pts-${d.key}`}>
              <circle
                cx={cp.x}
                cy={cp.y}
                r={2.5}
                fill="#a78bfa"
                fillOpacity={0.6}
              />
              <g
                className="cursor-pointer"
                onClick={() => onDimensionClick?.(d.key)}
              >
                {isExpanded && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={10}
                    fill={d.color}
                    fillOpacity={0.15}
                    className="animate-pulse"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isExpanded ? 6 : 4.5}
                  fill={d.color}
                  stroke="#0a1a14"
                  strokeWidth={2}
                  style={{ transition: "all 0.2s ease" }}
                />
              </g>
            </g>
          );
        })}

        {dims.map((d, i) => {
          const lp = labelFor(i, maxRadius + 18);
          const isExpanded = expanded === d.key;
          const anchor = Math.abs(lp.x - cx) < 2
            ? "middle"
            : lp.x < cx
            ? "end"
            : "start";
          return (
            <g
              key={`lbl-${d.key}`}
              className="cursor-pointer"
              onClick={() => onDimensionClick?.(d.key)}
            >
              <text
                x={lp.x}
                y={lp.y}
                textAnchor={anchor}
                dominantBaseline="middle"
                fontSize={isExpanded ? 12 : 11}
                fontWeight={isExpanded ? 600 : 500}
                fill={isExpanded ? d.color : "#7bc99e"}
                style={{ transition: "all 0.2s ease", userSelect: "none" }}
              >
                <tspan>{d.icon} {d.label}</tspan>
              </text>
            </g>
          );
        })}

        <g transform="translate(12, 20)" opacity="0.6">
          <rect width="12" height="2" fill="#2d8659" />
          <rect y="6" width="12" height="2" fill="#a78bfa" strokeDasharray="2,2" />
        </g>
        <text x="28" y="22" fontSize="9" fill="#49a67a">实测</text>
        <text x="28" y="30" fontSize="9" fill="#a78bfa">均值(虚线)</text>
      </svg>
    </div>
  );
}
