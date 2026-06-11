import { useMemo } from "react";
import type { SensorRecord, BehaviorProfile } from "../types";
import { formatTimestamp } from "../utils/anomalyDetection";

type DimensionKey = keyof BehaviorProfile;

interface MiniLineChartProps {
  records: SensorRecord[];
  dimension: DimensionKey;
  dimensionLabel: string;
  color: string;
  onClose: () => void;
}

export default function MiniLineChart({
  records,
  dimension,
  dimensionLabel,
  color,
  onClose,
}: MiniLineChartProps) {
  const { dataPoints } = useMemo(() => {
    const values: { t: number; v: number }[] = [];
    let maxV = 0;

    for (let i = 0; i < 24; i++) {
      const hrRecs = records.filter((r) => {
        const h = new Date(r.timestamp).getHours();
        return h === i;
      });

      let v = 0;

      switch (dimension) {
        case "activityLevel":
          v = hrRecs.length > 0
            ? hrRecs.reduce((s, r) => s + r.activityIndex, 0) / hrRecs.length
            : 0;
          break;
        case "feedingFrequency":
          v = hrRecs.filter((r) => r.feedingMark).length * 10;
          break;
        case "socialIntensity":
          v = hrRecs.reduce((s, r) => s + r.socialInteraction, 0) * 2;
          break;
        case "circadianRhythm": {
          const avgAct = hrRecs.length > 0
            ? hrRecs.reduce((s, r) => s + r.activityIndex, 0) / hrRecs.length
            : 0;
          const isActive = i >= 8 && i < 18;
          v = isActive
            ? avgAct > 30
              ? 100
              : (avgAct / 70) * 100
            : avgAct < 40
            ? 100
            : (1 - avgAct / 100) * 100;
          break;
        }
        case "abnormalDuration": {
          const abnCount = hrRecs.filter((r) => r.isAbnormal).length;
          v = 100 - (abnCount / Math.max(hrRecs.length, 1)) * 100;
          break;
        }
      }

      v = Math.max(0, Math.min(100, v));
      maxV = Math.max(maxV, v);
      values.push({ t: i, v });
    }

    return { dataPoints: values, maxV };
  }, [records, dimension]);

  const width = 380;
  const height = 140;
  const padding = { top: 14, right: 10, bottom: 22, left: 30 };
  const cw = width - padding.left - padding.right;
  const ch = height - padding.top - padding.bottom;

  const points = dataPoints.map((dp, i) => ({
    x: padding.left + (i / Math.max(dataPoints.length - 1, 1)) * cw,
    y: padding.top + ch - (dp.v / 100) * ch,
    v: dp.v,
    t: dp.t,
  }));

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  const areaPath =
    path +
    ` L ${points[points.length - 1].x} ${padding.top + ch} L ${points[0].x} ${padding.top + ch} Z`;

  const gradId = `mini-area-${dimension}`;

  return (
    <div className="bg-forest-950/80 border border-forest-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-sm font-medium text-forest-200">
            {dimensionLabel} · 24小时趋势
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-[10px] text-forest-500 hover:text-forest-300 px-2 py-0.5 rounded hover:bg-forest-800 transition-colors"
        >
          收起 ✕
        </button>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              y1={padding.top + ch - (tick / 100) * ch}
              x2={width - padding.right}
              y2={padding.top + ch - (tick / 100) * ch}
              stroke="#163d2d"
              strokeDasharray="2,4"
              strokeWidth="1"
            />
            <text
              x={padding.left - 4}
              y={padding.top + ch - (tick / 100) * ch + 3}
              fill="#286a4d"
              fontSize="8"
              textAnchor="end"
              fontFamily="monospace"
            >
              {tick}
            </text>
          </g>
        ))}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={2.5}
              fill={color}
              stroke="#0a1a14"
              strokeWidth="1.5"
            />
            <title>{`${p.t}:00 - ${p.v.toFixed(0)}`}</title>
          </g>
        ))}

        {[0, 6, 12, 18, 23].map((hr) => {
          const idx = dataPoints.findIndex((dp) => dp.t === hr);
          if (idx < 0) return null;
          const x = padding.left + (idx / (dataPoints.length - 1)) * cw;
          return (
            <text
              key={hr}
              x={x}
              y={height - 6}
              textAnchor="middle"
              fontSize="9"
              fill="#286a4d"
              fontFamily="monospace"
            >
              {formatTimestamp(new Date().setHours(hr, 0, 0, 0))}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
