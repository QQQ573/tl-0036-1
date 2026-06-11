import type { RuleKey, RuleResult, RuleWeights } from "../utils/compositeAlertEngine";

export interface SensorRecord {
  id: string;
  timestamp: number;
  activityIndex: number;
  feedingMark: boolean;
  socialInteraction: number;
  isAbnormal: boolean;
  abnormalRules: RuleKey[];
}

export interface CageAlert {
  hasAlert: boolean;
  isFalsePositive: boolean;
  triggeredRules: {
    lowActivity: RuleResult;
    noFeeding: RuleResult;
    lowSocial: RuleResult;
  };
  abnormalRecordIndices: Set<number>;
  alertStartIndex?: number;
  score: number;
}

export interface Cage {
  id: string;
  name: string;
  species: string;
  emoji: string;
  sevenDayAvgActivity: number;
  sevenDayAvgSocialPerHour: number;
  records: SensorRecord[];
  hasAlert: boolean;
  isFalsePositive: boolean;
  alertStartIndex?: number;
  alertInfo: CageAlert;
}

export interface TimeRange {
  startHour: number;
  endHour: number;
}

export interface SidebarState {
  isOpen: boolean;
  cageId: string | null;
  recordIndex: number | null;
  activeTab: "records" | "profile";
  expandedDimension: keyof BehaviorProfile | null;
}

export interface BehaviorProfile {
  activityLevel: number;
  feedingFrequency: number;
  socialIntensity: number;
  circadianRhythm: number;
  abnormalDuration: number;
}

export { type RuleWeights };
