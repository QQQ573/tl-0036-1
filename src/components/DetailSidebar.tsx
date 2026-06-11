import {
  X,
  Activity,
  UtensilsCrossed,
  Users,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Table2,
  Sparkles,
  ScrollText,
} from "lucide-react";
import { useMonitorStore } from "../store/useMonitorStore";
import { formatDateTime } from "../utils/anomalyDetection";
import RadarChart, { DIMENSION_INFO } from "./RadarChart";
import MiniLineChart from "./MiniLineChart";
import WeightSliders from "./WeightSliders";
import type { RuleKey } from "../utils/compositeAlertEngine";

const RULE_ICONS: Record<RuleKey, React.ElementType> = {
  lowActivity: Activity,
  noFeeding: UtensilsCrossed,
  lowSocial: Users,
};

const RULE_LABELS: Record<RuleKey, string> = {
  lowActivity: "活动异常",
  noFeeding: "进食缺失",
  lowSocial: "社交低落",
};

const RULE_COLORS: Record<RuleKey, string> = {
  lowActivity: "#ef4444",
  noFeeding: "#f59e0b",
  lowSocial: "#38bdf8",
};

export default function DetailSidebar() {
  const {
    sidebar,
    closeSidebar,
    cages,
    openSidebar,
    setSidebarTab,
    toggleDimension,
    getBehaviorProfile,
  } = useMonitorStore();

  if (!sidebar.isOpen || !sidebar.cageId || sidebar.recordIndex === null) return null;

  const cage = cages.find((c) => c.id === sidebar.cageId);
  if (!cage) return null;

  const currentIdx = sidebar.recordIndex;
  const startIdx = Math.max(0, currentIdx - 1);
  const endIdx = Math.min(cage.records.length - 1, currentIdx + 1);

  const displayRecords: { record: typeof cage.records[number]; index: number }[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    displayRecords.push({ record: cage.records[i], index: i });
  }

  const canGoPrev = currentIdx > 0;
  const canGoNext = currentIdx < cage.records.length - 1;

  const triggeredRuleKeys = (["lowActivity", "noFeeding", "lowSocial"] as RuleKey[]).filter(
    (k) => cage.alertInfo?.triggeredRules[k]?.triggered
  );

  const profile = sidebar.cageId ? getBehaviorProfile(sidebar.cageId) : null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={closeSidebar}
      />

      <div className="fixed right-0 top-0 bottom-0 w-[460px] bg-forest-900 border-l border-forest-700 z-50 flex flex-col animate-slide-in shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-forest-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-forest-700 flex items-center justify-center text-2xl">
              {cage.emoji}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-forest-100">{cage.species}</h2>
              <p className="text-xs text-forest-500">
                笼舍 {cage.name} ·{" "}
                {sidebar.activeTab === "records" ? "原始记录复核" : "行为画像分析"}
              </p>
            </div>
          </div>
          <button
            onClick={closeSidebar}
            className="w-9 h-9 rounded-lg bg-forest-800 hover:bg-forest-700 flex items-center justify-center text-forest-400 hover:text-forest-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-forest-800 px-2">
          <button
            onClick={() => setSidebarTab("records")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm border-b-2 transition-colors ${
              sidebar.activeTab === "records"
                ? "border-amber-500 text-amber-400 bg-amber-500/5"
                : "border-transparent text-forest-500 hover:text-forest-300"
            }`}
          >
            <ScrollText className="w-4 h-4" />
            原始记录
          </button>
          <button
            onClick={() => setSidebarTab("profile")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm border-b-2 transition-colors ${
              sidebar.activeTab === "profile"
                ? "border-forest-400 text-forest-300 bg-forest-500/5"
                : "border-transparent text-forest-500 hover:text-forest-300"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            行为画像
          </button>
        </div>

        {sidebar.activeTab === "records" && (
          <>
            <div className="p-5 border-b border-forest-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-forest-300">当前时间点</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => canGoPrev && openSidebar(cage.id, currentIdx - 1)}
                    disabled={!canGoPrev}
                    className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                      canGoPrev
                        ? "bg-forest-800 hover:bg-forest-700 text-forest-300"
                        : "bg-forest-900 text-forest-700 cursor-not-allowed"
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-amber-400 text-sm px-2">
                    {formatDateTime(cage.records[currentIdx].timestamp)}
                  </span>
                  <button
                    onClick={() => canGoNext && openSidebar(cage.id, currentIdx + 1)}
                    disabled={!canGoNext}
                    className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                      canGoNext
                        ? "bg-forest-800 hover:bg-forest-700 text-forest-300"
                        : "bg-forest-900 text-forest-700 cursor-not-allowed"
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {cage.records[currentIdx].isAbnormal && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {cage.records[currentIdx].abnormalRules.map((rk) => {
                    const IconComp = RULE_ICONS[rk];
                    return (
                      <div
                        key={rk}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border"
                        style={{
                          backgroundColor: `${RULE_COLORS[rk]}12`,
                          borderColor: `${RULE_COLORS[rk]}30`,
                        }}
                      >
                        <AlertCircle
                          className="w-3.5 h-3.5"
                          style={{ color: RULE_COLORS[rk] }}
                        />
                        <IconComp
                          className="w-3.5 h-3.5"
                          style={{ color: RULE_COLORS[rk] }}
                        />
                        <span
                          className="text-xs font-medium"
                          style={{ color: RULE_COLORS[rk] }}
                        >
                          {RULE_LABELS[rk]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {triggeredRuleKeys.length > 0 && cage.hasAlert && !cage.isFalsePositive && (
                <div className="mt-3 p-3 bg-alert-500/8 border border-alert-500/25 rounded-lg">
                  <p className="text-xs text-alert-400 font-medium mb-1.5">
                    ⚠️ 笼舍告警 · 触因 {triggeredRuleKeys.length} 条规则
                  </p>
                  <ul className="space-y-0.5">
                    {triggeredRuleKeys.map((rk) => (
                      <li
                        key={rk}
                        className="text-[11px] text-alert-500/80 flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: RULE_COLORS[rk] }} />
                        {RULE_LABELS[rk]} · 严重度 {(cage.alertInfo.triggeredRules[rk].severity * 10).toFixed(0)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <p className="text-xs text-forest-500 mb-2">
                展示当前时间点 <span className="text-amber-400">前后各1条</span> 共3条原始传感记录
              </p>

              {displayRecords.map(({ record, index }) => {
                const isCurrent = index === currentIdx;
                return (
                  <div
                    key={record.id}
                    className={`
                      rounded-xl p-4 border transition-all duration-200
                      ${isCurrent
                        ? "bg-amber-500/10 border-amber-500/40 shadow-[0_0_16px_rgba(245,158,11,0.1)]"
                        : record.isAbnormal
                        ? "bg-alert-500/5 border-alert-500/20"
                        : "bg-forest-950/60 border-forest-800/50"
                      }
                    `}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`
                            px-2 py-0.5 rounded text-[10px] font-mono font-medium
                            ${isCurrent
                              ? "bg-amber-500/20 text-amber-400"
                              : "bg-forest-800 text-forest-500"
                            }
                          `}
                        >
                          {isCurrent ? "● 当前" : index < currentIdx ? "← 前一条" : "后一条 →"}
                        </span>
                        <span className="text-sm font-mono text-forest-300">
                          {formatDateTime(record.timestamp)}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {record.abnormalRules.map((rk) => (
                          <span
                            key={rk}
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: RULE_COLORS[rk] }}
                            title={RULE_LABELS[rk]}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-forest-500 text-[10px]">
                          <Activity className="w-3 h-3" />
                          活动指数
                        </div>
                        <div
                          className={`text-2xl font-bold font-mono ${
                            record.isAbnormal && record.abnormalRules.includes("lowActivity")
                              ? "text-alert-400"
                              : "text-forest-300"
                          }`}
                        >
                          {record.activityIndex.toFixed(1)}
                        </div>
                        <div className="h-1.5 bg-forest-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              record.isAbnormal && record.abnormalRules.includes("lowActivity")
                                ? "bg-alert-500"
                                : "bg-forest-500"
                            }`}
                            style={{ width: `${Math.min(100, record.activityIndex)}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-forest-500 text-[10px]">
                          <UtensilsCrossed className="w-3 h-3" />
                          进食标记
                        </div>
                        <div className="text-2xl">
                          {record.feedingMark ? (
                            <span className="text-amber-400">✓</span>
                          ) : (
                            <span
                              className={
                                record.isAbnormal && record.abnormalRules.includes("noFeeding")
                                  ? "text-amber-400"
                                  : "text-forest-700"
                              }
                            >
                              —
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-forest-600">
                          {record.feedingMark
                            ? "检测到进食"
                            : record.isAbnormal && record.abnormalRules.includes("noFeeding")
                            ? "进食缺失"
                            : "未检测到"}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-forest-500 text-[10px]">
                          <Users className="w-3 h-3" />
                          社交互动
                        </div>
                        <div
                          className={`text-2xl font-bold font-mono ${
                            record.isAbnormal && record.abnormalRules.includes("lowSocial")
                              ? "text-sky-400"
                              : "text-forest-300"
                          }`}
                        >
                          {record.socialInteraction}
                        </div>
                        <div className="text-[10px] text-forest-600">
                          {record.socialInteraction > 0
                            ? `${record.socialInteraction} 次互动`
                            : record.isAbnormal && record.abnormalRules.includes("lowSocial")
                            ? "社交低落"
                            : "无互动"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {sidebar.activeTab === "profile" && profile && (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-forest-200 flex items-center gap-2 mb-1">
                  <span className="w-1 h-4 bg-forest-400 rounded-full" />
                  五维行为画像
                </h4>
                <p className="text-[11px] text-forest-500 mb-3">
                  外圈实线: {cage.species}当日实测 · 内圈虚线: 同类笼舍7日均值
                </p>
                <div className="bg-forest-950/60 rounded-xl p-2 border border-forest-800/50">
                  <RadarChart
                    current={profile.current}
                    baseline={profile.baseline}
                    onDimensionClick={(k) => toggleDimension(k)}
                    expanded={sidebar.expandedDimension}
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {DIMENSION_INFO.map((d) => {
                  const v = profile.current[d.key];
                  const b = profile.baseline[d.key];
                  const diff = v - b;
                  const expanded = sidebar.expandedDimension === d.key;
                  return (
                    <button
                      key={d.key}
                      onClick={() => toggleDimension(d.key)}
                      className={`text-center p-2 rounded-lg border transition-all ${
                        expanded
                          ? "bg-forest-800/80 border-forest-500/50 shadow"
                          : "bg-forest-950/50 border-forest-800/40 hover:border-forest-700/60"
                      }`}
                    >
                      <div className="text-lg mb-0.5">{d.icon}</div>
                      <div
                        className={`text-base font-bold font-mono ${
                          diff >= 0 ? "text-forest-300" : "text-amber-400"
                        }`}
                        style={{ color: v >= b ? d.color : undefined }}
                      >
                        {v.toFixed(0)}
                      </div>
                      <div
                        className={`text-[9px] ${
                          diff >= 0 ? "text-forest-500" : "text-amber-500/80"
                        }`}
                      >
                        {diff >= 0 ? "▲" : "▼"}
                        {Math.abs(diff).toFixed(0)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {sidebar.expandedDimension && (
                <div className="mt-1">
                  <MiniLineChart
                    records={cage.records}
                    dimension={sidebar.expandedDimension}
                    dimensionLabel={
                      DIMENSION_INFO.find((d) => d.key === sidebar.expandedDimension!)
                        ?.label ?? ""
                    }
                    color={
                      DIMENSION_INFO.find((d) => d.key === sidebar.expandedDimension!)
                        ?.color ?? "#2d8659"
                    }
                    onClose={() => toggleDimension(null)}
                  />
                </div>
              )}

              <div className="pt-3 border-t border-forest-800">
                <WeightSliders />
              </div>
            </div>
          </>
        )}

        <div className="p-4 border-t border-forest-800 bg-forest-950/50">
          <div className="flex items-center justify-between text-[10px] text-forest-600">
            <div className="flex items-center gap-1">
              <Table2 className="w-3 h-3" />
              <span>采样间隔 5min · 笼舍 {cage.name}</span>
            </div>
            <span>
              评分:{" "}
              <span className="font-mono text-forest-400">
                {cage.alertInfo?.score?.toFixed(2) ?? "0.00"}
              </span>
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
