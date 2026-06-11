import {
  AlertTriangle,
  CheckCircle,
  Activity,
  UtensilsCrossed,
  Users,
  Ban,
  Sparkles,
} from "lucide-react";
import type { Cage } from "../types";
import ActivityChart from "./ActivityChart";
import { useMonitorStore } from "../store/useMonitorStore";
import { formatTimestamp } from "../utils/anomalyDetection";

interface CageCardProps {
  cage: Cage;
  startHour: number;
  endHour: number;
}

const RULE_COLORS = {
  lowActivity: { bg: "bg-alert-500", border: "border-alert-500", text: "text-alert-400" },
  noFeeding: { bg: "bg-amber-500", border: "border-amber-500", text: "text-amber-400" },
  lowSocial: { bg: "bg-sky-500", border: "border-sky-500", text: "text-sky-400" },
};

const RULE_LABELS = {
  lowActivity: "活动",
  noFeeding: "进食",
  lowSocial: "社交",
};

export default function CageCard({ cage, startHour, endHour }: CageCardProps) {
  const { markFalsePositive, sidebar, openSidebar, setSidebarTab } = useMonitorStore();

  const isAlertActive = cage.hasAlert && !cage.isFalsePositive;
  const isFalsePositive = cage.isFalsePositive;

  const currentActivity = cage.records[cage.records.length - 1]?.activityIndex ?? 0;
  const abnormalCount = cage.records.filter((r) => r.isAbnormal).length;

  const firstAbnormal = cage.records.find((r) => r.isAbnormal);
  const feedingCount = cage.records.filter((r) => r.feedingMark).length;
  const socialTotal = cage.records.reduce((sum, r) => sum + r.socialInteraction, 0);

  const isSelected = sidebar.isOpen && sidebar.cageId === cage.id;

  const triggeredKeys = (
    ["lowActivity", "noFeeding", "lowSocial"] as const
  ).filter((k) => cage.alertInfo?.triggeredRules[k]?.triggered);

  return (
    <div
      className={`
        relative rounded-xl overflow-hidden transition-all duration-300
        bg-forest-900/70 backdrop-blur-sm border
        ${isAlertActive
          ? "border-alert-500 shadow-[0_0_24px_rgba(239,68,68,0.25)] ring-1 ring-alert-500/30"
          : isSelected
          ? "border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
          : "border-forest-700/50 hover:border-forest-500/50"
        }
      `}
    >
      {isAlertActive && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-alert-600 via-alert-500 to-alert-600 animate-pulse-slow" />
      )}

      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`
                w-12 h-12 rounded-xl flex items-center justify-center text-2xl relative
                ${isAlertActive
                  ? "bg-alert-500/20"
                  : isFalsePositive
                  ? "bg-forest-700/50 opacity-60"
                  : "bg-forest-700/80"
                }
              `}
            >
              {cage.emoji}
              {isAlertActive && triggeredKeys.length > 0 && (
                <div className="absolute -top-1 -right-1 flex gap-0.5">
                  {triggeredKeys.slice(0, 3).map((k) => (
                    <span
                      key={k}
                      className={`w-2 h-2 rounded-full ${RULE_COLORS[k].bg} shadow-sm`}
                      title={RULE_LABELS[k]}
                    />
                  ))}
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-forest-100">
                  {cage.species}
                </h3>
                <span className="px-2 py-0.5 bg-forest-800 rounded text-xs font-mono text-forest-400">
                  笼舍 {cage.name}
                </span>
              </div>
              <p className="text-xs text-forest-500 mt-0.5">
                7日均值活动:{" "}
                <span className="text-forest-300 font-mono">{cage.sevenDayAvgActivity}</span>
                {" · "}社交/h:{" "}
                <span className="text-forest-300 font-mono">{cage.sevenDayAvgSocialPerHour}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {isAlertActive && triggeredKeys.length > 0 && (
              <div className="flex gap-1">
                {triggeredKeys.map((k) => (
                  <span
                    key={k}
                    className={`
                      flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-medium
                      ${RULE_COLORS[k].bg}/15 ${RULE_COLORS[k].border}/40 ${RULE_COLORS[k].text}
                    `}
                  >
                    {k === "lowActivity" && <Activity className="w-3 h-3" />}
                    {k === "noFeeding" && <UtensilsCrossed className="w-3 h-3" />}
                    {k === "lowSocial" && <Users className="w-3 h-3" />}
                    {RULE_LABELS[k]}
                  </span>
                ))}
              </div>
            )}

            {isAlertActive && (
              <div className="flex items-center gap-1 px-2.5 py-1 bg-alert-500/20 border border-alert-500/40 rounded-full">
                <AlertTriangle className="w-3.5 h-3.5 text-alert-500" />
                <span className="text-xs font-medium text-alert-400">告警</span>
              </div>
            )}
            {isFalsePositive && (
              <div className="flex items-center gap-1 px-2.5 py-1 bg-forest-700/50 border border-forest-600/50 rounded-full">
                <Ban className="w-3.5 h-3.5 text-forest-400" />
                <span className="text-xs font-medium text-forest-400">误报</span>
              </div>
            )}
            {!isAlertActive && !isFalsePositive && (
              <div className="flex items-center gap-1 px-2.5 py-1 bg-forest-700/50 border border-forest-600/50 rounded-full">
                <CheckCircle className="w-3.5 h-3.5 text-forest-400" />
                <span className="text-xs font-medium text-forest-400">正常</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-forest-950/60 rounded-lg p-2.5 border border-forest-800/50">
            <div className="flex items-center gap-1 text-forest-500 text-[10px] mb-1">
              <Activity className="w-3 h-3" />
              <span>当前活动</span>
            </div>
            <div
              className={`text-xl font-bold font-mono ${
                currentActivity < cage.sevenDayAvgActivity * 0.4
                  ? "text-alert-400"
                  : "text-forest-300"
              }`}
            >
              {currentActivity.toFixed(0)}
            </div>
          </div>
          <div className="bg-forest-950/60 rounded-lg p-2.5 border border-forest-800/50">
            <div className="flex items-center gap-1 text-forest-500 text-[10px] mb-1">
              <UtensilsCrossed className="w-3 h-3" />
              <span>进食次数</span>
            </div>
            <div
              className={`text-xl font-bold font-mono ${
                cage.alertInfo?.triggeredRules.noFeeding?.triggered
                  ? "text-amber-400"
                  : "text-amber-400"
              }`}
            >
              {feedingCount}
            </div>
          </div>
          <div className="bg-forest-950/60 rounded-lg p-2.5 border border-forest-800/50">
            <div className="flex items-center gap-1 text-forest-500 text-[10px] mb-1">
              <Users className="w-3 h-3" />
              <span>社交互动</span>
            </div>
            <div
              className={`text-xl font-bold font-mono ${
                cage.alertInfo?.triggeredRules.lowSocial?.triggered
                  ? "text-sky-400"
                  : "text-forest-300"
              }`}
            >
              {socialTotal}
            </div>
          </div>
        </div>

        <div className="mb-3">
          <ActivityChart
            records={cage.records}
            cageId={cage.id}
            sevenDayAvg={cage.sevenDayAvgActivity}
            startHour={startHour}
            endHour={endHour}
          />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-forest-800/50">
          <div className="text-xs text-forest-500 flex items-center gap-2">
            {abnormalCount > 0 ? (
              <>
                <span>
                  <span className="text-alert-400 font-medium">{abnormalCount}</span> 个异常点
                </span>
                {firstAbnormal && (
                  <span className="text-forest-600">·</span>
                )}
                {firstAbnormal && (
                  <span>
                    起始{" "}
                    <span className="font-mono text-alert-400">
                      {formatTimestamp(firstAbnormal.timestamp)}
                    </span>
                  </span>
                )}
              </>
            ) : (
              <span className="text-forest-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                时段内无异常检测
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isAlertActive && (
              <button
                onClick={() => markFalsePositive(cage.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-forest-800 hover:bg-forest-700 border border-forest-600/50 hover:border-forest-500 rounded-lg text-xs text-forest-300 hover:text-forest-200 transition-all duration-200"
              >
                <Ban className="w-3 h-3" />
                标记误报
              </button>
            )}

            <button
              onClick={() => {
                const lastIdx = cage.records.length - 1;
                openSidebar(cage.id, Math.max(0, lastIdx - 1));
                setSidebarTab("profile");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-forest-800/60 hover:bg-forest-700/80 border border-forest-700/50 hover:border-forest-600 rounded-lg text-xs text-forest-400 hover:text-forest-300 transition-all duration-200"
            >
              <Sparkles className="w-3 h-3" />
              行为画像
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
