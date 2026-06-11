import { Leaf, AlertTriangle, Clock, PawPrint, BarChart3 } from "lucide-react";
import TimelineSlider from "../components/TimelineSlider";
import CageCard from "../components/CageCard";
import DetailSidebar from "../components/DetailSidebar";
import { useMonitorStore, getSortedCages } from "../store/useMonitorStore";

export default function Home() {
  const { cages, timeRange } = useMonitorStore();
  const sortedCages = getSortedCages(cages);

  const alertCount = cages.filter((c) => c.hasAlert && !c.isFalsePositive).length;
  const falsePositiveCount = cages.filter((c) => c.isFalsePositive).length;

  const currentTime = new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const currentDate = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
  });

  return (
    <div className="min-h-screen bg-forest-950 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-forest-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1680px] mx-auto px-8 py-6">
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center shadow-lg shadow-forest-500/20">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-forest-100 tracking-tight">
                野生动物行为智能监控大屏
              </h1>
              <p className="text-sm text-forest-500">
                成都某野生动物园 · 兽医师团队笼舍巡检系统
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-6 px-5 py-3 bg-forest-900/80 rounded-xl border border-forest-700/50 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-forest-500" />
                <div className="text-right">
                  <div className="text-lg font-mono text-amber-400 font-semibold leading-tight">
                    {currentTime}
                  </div>
                  <div className="text-[10px] text-forest-500 leading-tight">
                    {currentDate}
                  </div>
                </div>
              </div>

              <div className="w-px h-10 bg-forest-700/50" />

              <div className="flex items-center gap-2">
                <PawPrint className="w-4 h-4 text-forest-500" />
                <div>
                  <div className="text-sm text-forest-300 font-semibold">{cages.length}</div>
                  <div className="text-[10px] text-forest-500">笼舍总数</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-forest-500" />
                <div>
                  <div className="text-sm text-forest-300 font-semibold">
                    {cages.length * 288}
                  </div>
                  <div className="text-[10px] text-forest-500">今日采样点</div>
                </div>
              </div>
            </div>

            {alertCount > 0 && (
              <div className="flex items-center gap-2 px-4 py-3 bg-alert-500/15 border border-alert-500/40 rounded-xl animate-pulse-slow">
                <AlertTriangle className="w-5 h-5 text-alert-500" />
                <div>
                  <div className="text-lg font-bold text-alert-400 leading-tight">
                    {alertCount}
                  </div>
                  <div className="text-[10px] text-alert-500/70 leading-tight">
                    活动告警
                  </div>
                </div>
              </div>
            )}

            {falsePositiveCount > 0 && (
              <div className="flex items-center gap-2 px-4 py-3 bg-forest-800/60 border border-forest-700/50 rounded-xl">
                <div className="text-sm text-forest-400">
                  {falsePositiveCount} 条误报标记
                </div>
              </div>
            )}
          </div>
        </header>

        <div className="mb-6">
          <TimelineSlider />
        </div>

        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-forest-400 flex items-center gap-2">
            <span className="w-1 h-4 bg-amber-500 rounded-full" />
            笼舍实时监控
            {alertCount > 0 && (
              <span className="text-[11px] text-alert-400 ml-1">
                （异常笼舍已置顶）
              </span>
            )}
          </h2>
          <div className="flex items-center gap-4 text-[11px] text-forest-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-forest-500 rounded" />
              活动曲线
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-alert-500" />
              异常采样点
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-8 h-0.5 border-t-2 border-dashed border-amber-500/60" />
              告警阈值线
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {sortedCages.map((cage) => (
            <CageCard
              key={cage.id}
              cage={cage}
              startHour={timeRange.startHour}
              endHour={timeRange.endHour}
            />
          ))}
        </div>

        <footer className="mt-8 pt-4 border-t border-forest-800/50 flex items-center justify-between text-[11px] text-forest-600">
          <span>每5分钟自动采样 · 数据保留近30天</span>
          <span>© 成都野生动物园 · 兽医师团队内部系统 v1.0</span>
        </footer>
      </div>

      <DetailSidebar />
    </div>
  );
}
