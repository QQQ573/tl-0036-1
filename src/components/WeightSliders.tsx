import type { RuleWeights } from "../types";
import { Activity, UtensilsCrossed, Users } from "lucide-react";
import { useMonitorStore } from "../store/useMonitorStore";

const RULE_CONFIG = [
  {
    key: "lowActivity" as const,
    label: "活动异常",
    icon: Activity,
    color: "#ef4444",
    desc: "低活动指数规则权重",
  },
  {
    key: "noFeeding" as const,
    label: "进食缺失",
    icon: UtensilsCrossed,
    color: "#f59e0b",
    desc: "日间未进食规则权重",
  },
  {
    key: "lowSocial" as const,
    label: "社交低落",
    icon: Users,
    color: "#38bdf8",
    desc: "低社交互动规则权重",
  },
];

export default function WeightSliders() {
  const { ruleWeights, setRuleWeight } = useMonitorStore();

  const total = ruleWeights.lowActivity + ruleWeights.noFeeding + ruleWeights.lowSocial;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-forest-200 flex items-center gap-2">
          <span className="w-1 h-4 bg-amber-500 rounded-full" />
          规则权重调节
        </h4>
        <div className="text-[10px] text-forest-500">
          合计:{" "}
          <span
            className={`font-mono font-semibold ${
              total === 100 ? "text-forest-300" : "text-amber-400"
            }`}
          >
            {total}
          </span>
          /100
        </div>
      </div>

      {RULE_CONFIG.map(({ key, label, icon: Icon, color, desc }) => {
        const v = ruleWeights[key];
        const pct = (v / 100) * 100;
        return (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${color}20` }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color }} />
                </div>
                <div>
                  <div className="text-xs font-medium text-forest-300">{label}</div>
                  <div className="text-[10px] text-forest-600">{desc}</div>
                </div>
              </div>
              <div
                className="font-mono font-bold text-lg px-2 py-0.5 rounded"
                style={{
                  color,
                  backgroundColor: `${color}15`,
                }}
              >
                {v}
              </div>
            </div>

            <div className="relative h-2 bg-forest-800 rounded-full overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-200"
                style={{
                  width: `${pct}%`,
                  backgroundColor: color,
                  opacity: 0.9,
                }}
              />
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={v}
              onChange={(e) => setRuleWeight(key, parseInt(e.target.value))}
              className="w-full h-4 cursor-pointer appearance-none bg-transparent relative z-10"
              style={{
                ["--range-progress" as string]: `${pct}%`,
              }}
            />
          </div>
        );
      })}

      <p className="text-[10px] text-forest-600 pt-1 border-t border-forest-800 mt-2">
        💡 仅对当前会话生效，不持久化。调节后将实时重算所有笼舍告警状态
      </p>
    </div>
  );
}
