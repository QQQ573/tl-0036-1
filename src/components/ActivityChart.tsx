import { useMemo } from "react";
import type { SensorRecord } from "../types";
import { formatTimestamp } from "../utils/anomalyDetection";
import { useMonitorStore } from "../store/useMonitorStore";

interface ActivityChartProps {
  records: SensorRecord[];
  cageId: string;
  sevenDayAvg: number;
  startHour: number;
  endHour: number;
}

export default function ActivityChart({
  records,
  cageId,
  sevenDayAvg,
  startHour,
  endHour,
}: ActivityChartProps) {
  const { openSidebar, sidebar } = useMonitorStore();

  const width = 480;
  const height = 140;
  const padding = { top: 10, right: 10, bottom: 20, left: 30 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const filteredRecords = useMemo(() => {
    if (startHour <= endHour) {
      return records.filter((r) => {
        const h = new Date(r.timestamp).getHours() + new Date(r.timestamp).getMinutes() / 60;
        return h >= startHour && h <= endHour;
      });
    } else {
      return records.filter((r) => {
        const h = new Date(r.timestamp).getHours() + new Date(r.timestamp).getMinutes() / 60;
        return h >= startHour || h <= endHour;
      });
    }
  }, [records, startHour, endHour]);

  const { pathD, points, areaPathD } = useMemo(() => {
    if (filteredRecords.length === 0) {
      return { pathD: "", points: [], areaPathD: "" };
    }

    const threshold = sevenDayAvg * 0.4;

    const pts = filteredRecords.map((r, i) => {
      const x = padding.left + (i / Math.max(filteredRecords.length - 1, 1)) * chartWidth;
      const y = padding.top + chartHeight - (r.activityIndex / 100) * chartHeight;
      return { x, y, record: r, originalIndex: records.indexOf(r) };
    });

    let path = "";
    pts.forEach((p, i) => {
      path += i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`;
    });

    let areaPath = path;
    if (pts.length > 0) {
      areaPath += ` L ${pts[pts.length - 1].x} ${padding.top + chartHeight} L ${pts[0].x} ${padding.top + chartHeight} Z`;
    }

    return { pathD: path, points: pts, areaPathD: areaPath, threshold };
  }, [filteredRecords, chartWidth, chartHeight, padding, records, sevenDayAvg]);

  const yTicks = [0, 25, 50, 75, 100];
  const threshold = sevenDayAvg * 0.4;
  const thresholdY = padding.top + chartHeight - (threshold / 100) * chartHeight;

  const isPointSelected = (originalIndex: number) => {
    return sidebar.isOpen && sidebar.cageId === cageId && sidebar.recordIndex === originalIndex;
  };

  return (
    <div className="w-full relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={`areaGrad-${cageId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#49a67a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#49a67a" stopOpacity="0" />
          </linearGradient>
          <filter id={`glow-${cageId}`}>
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              y1={padding.top + chartHeight - (tick / 100) * chartHeight}
              x2={width - padding.right}
              y2={padding.top + chartHeight - (tick / 100) * chartHeight}
              stroke="#163d2d"
              strokeDasharray="2,4"
              strokeWidth="1"
            />
            <text
              x={padding.left - 6}
              y={padding.top + chartHeight - (tick / 100) * chartHeight + 3}
              fill="#49a67a"
              fontSize="9"
              textAnchor="end"
              fontFamily="monospace"
            >
              {tick}
            </text>
          </g>
        ))}

        <line
          x1={padding.left}
          y1={thresholdY}
          x2={width - padding.right}
          y2={thresholdY}
          stroke="#f59e0b"
          strokeDasharray="4,4"
          strokeWidth="1.5"
          opacity="0.6"
        />
        <text
          x={width - padding.right - 4}
          y={thresholdY - 4}
          fill="#f59e0b"
          fontSize="9"
          textAnchor="end"
          fontFamily="monospace"
          opacity="0.8"
        >
          阈值 {threshold.toFixed(0)}
        </text>

        <path
          d={areaPathD}
          fill={`url(#areaGrad-${cageId})`}
        />

        <path
          d={pathD}
          stroke="#2d8659"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#glow-${cageId})`}
        />

        {points.map((p, i) => {
          if (!p.record.isAbnormal && !isPointSelected(p.originalIndex)) return null;
          const isSelected = isPointSelected(p.originalIndex);
          const r = p.record.isAbnormal ? (isSelected ? 7 : 5) : 6;
          const color = p.record.isAbnormal ? "#ef4444" : "#fbbf24";

          return (
            <g
              key={i}
              className="cursor-pointer"
              onClick={() => openSidebar(cageId, p.originalIndex)}
            >
              {p.record.isAbnormal && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r + 4}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  opacity="0.5"
                  className="animate-pulse-slow"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={r}
                fill={color}
                stroke="#0a1a14"
                strokeWidth="2"
                className="transition-all duration-150 hover:r-7"
              />
              <title>{`${formatTimestamp(p.record.timestamp)} - 活动指数: ${p.record.activityIndex}`}</title>
            </g>
          );
        })}

        {points.length > 0 && (
          <>
            <text
              x={padding.left}
              y={height - 4}
              fill="#286a4d"
              fontSize="9"
              fontFamily="monospace"
            >
              {formatTimestamp(points[0].record.timestamp)}
            </text>
            <text
              x={width - padding.right}
              y={height - 4}
              fill="#286a4d"
              fontSize="9"
              textAnchor="end"
              fontFamily="monospace"
            >
              {formatTimestamp(points[points.length - 1].record.timestamp)}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
