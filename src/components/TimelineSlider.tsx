import { useMemo } from "react";
import { Clock, Sun, Moon } from "lucide-react";
import { useMonitorStore } from "../store/useMonitorStore";

export default function TimelineSlider() {
  const { timeRange, setTimeRange } = useMonitorStore();

  const startProgress = (timeRange.startHour / 24) * 100;

  const hourMarks = useMemo(() => {
    return Array.from({ length: 13 }, (_, i) => i * 2);
  }, []);

  const currentTime = useMemo(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  }, []);

  const formatHourLabel = (hour: number) => {
    if (hour === 24) return "24:00";
    const h = Math.floor(hour);
    return `${h.toString().padStart(2, "0")}:00`;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setTimeRange({ startHour: value, endHour: timeRange.endHour });
  };

  return (
    <div className="w-full bg-forest-900/80 backdrop-blur-sm rounded-xl p-6 border border-forest-700/50">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-amber-500" />
          <span className="text-forest-300 font-medium text-sm">时间轴选择</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Moon className="w-4 h-4 text-indigo-400" />
            <span className="text-forest-300">夜间</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-amber-400" />
            <span className="text-forest-300">白天</span>
          </div>
          <div className="px-3 py-1 bg-forest-800 rounded-full border border-forest-600">
            <span className="text-forest-300">查看时段：</span>
            <span className="text-amber-400 font-mono font-semibold">
              {formatHourLabel(timeRange.startHour)}
            </span>
            <span className="text-forest-500 mx-1">→</span>
            <span className="text-amber-400 font-mono font-semibold">
              {formatHourLabel(timeRange.endHour)}
            </span>
          </div>
        </div>
      </div>

      <div className="relative pt-2 pb-8">
        <div
          className="relative h-6"
          style={{ ["--range-progress" as string]: `${startProgress}%` }}
        >
          <div className="absolute inset-y-0 left-0 right-0 flex items-center">
            <div className="w-full h-6 rounded-full bg-gradient-to-r from-indigo-900/40 via-forest-700/60 to-amber-900/30 relative overflow-hidden">
              <div
                className="absolute inset-y-0 bg-gradient-to-r from-amber-500/80 to-amber-400/60 rounded-full shadow-lg"
                style={{ left: 0, width: `${startProgress}%` }}
              />
              {currentTime >= 0 && currentTime <= 24 && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-alert-500 z-10 shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                  style={{ left: `${(currentTime / 24) * 100}%` }}
                >
                  <div className="absolute -top-1 -left-1.5 w-3 h-3 bg-alert-500 rounded-full animate-pulse" />
                </div>
              )}
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={24}
            step={0.5}
            value={timeRange.startHour}
            onChange={handleChange}
            className="absolute inset-0 w-full h-full opacity-100 z-20"
          />
        </div>

        <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2 mt-1">
          {hourMarks.map((hour) => (
            <div key={hour} className="flex flex-col items-center">
              <div className="w-px h-2 bg-forest-600" />
              <span className="text-[10px] text-forest-500 mt-0.5 font-mono">
                {formatHourLabel(hour)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
