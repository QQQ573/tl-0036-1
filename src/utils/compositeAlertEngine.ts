import type { SensorRecord } from "../types";
import { detectAnomalies as detectActivityAnomalies } from "./anomalyDetection";
import speciesProfilesData from "../data/speciesProfiles.json";

export type RuleKey = "lowActivity" | "noFeeding" | "lowSocial";

export interface RuleResult {
  triggered: boolean;
  abnormalIndices: Set<number>;
  severity: number;
  startIndex?: number;
}

export interface CompositeAlertResult {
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

export interface RuleWeights {
  lowActivity: number;
  noFeeding: number;
  lowSocial: number;
}

export type SpeciesProfile = typeof speciesProfilesData[keyof typeof speciesProfilesData];

export function getSpeciesProfile(species: string): SpeciesProfile | undefined {
  return (speciesProfilesData as Record<string, SpeciesProfile>)[species];
}

function checkLowActivity(
  records: SensorRecord[],
  sevenDayAvg: number,
  ruleConfig: SpeciesProfile["rules"]["lowActivity"],
  weight: number
): RuleResult {
  if (!ruleConfig.enabled) {
    return { triggered: false, abnormalIndices: new Set(), severity: 0 };
  }

  const { hasAlert, abnormalIndices, alertStartIndex } = detectActivityAnomalies(
    records,
    sevenDayAvg
  );

  const severity = hasAlert ? (weight / 100) * abnormalIndices.size / records.length * 10 : 0;

  return {
    triggered: hasAlert,
    abnormalIndices,
    severity,
    startIndex: alertStartIndex,
  };
}

function checkNoFeeding(
  records: SensorRecord[],
  _sevenDayAvg: number,
  ruleConfig: SpeciesProfile["rules"]["noFeeding"],
  weight: number
): RuleResult {
  const abnormalIndices = new Set<number>();
  if (!ruleConfig.enabled) {
    return { triggered: false, abnormalIndices, severity: 0 };
  }

  const { dayStartHour, dayEndHour, consecutivePoints } = ruleConfig;
  let consecutiveNoFeed = 0;
  let startIdx = -1;
  let hasTriggered = false;
  let alertStartIndex: number | undefined;

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const hour = new Date(record.timestamp).getHours() +
      new Date(record.timestamp).getMinutes() / 60;

    const isDaytime = hour >= dayStartHour && hour < dayEndHour;

    if (isDaytime && !record.feedingMark) {
      if (consecutiveNoFeed === 0) startIdx = i;
      consecutiveNoFeed++;

      if (consecutiveNoFeed >= consecutivePoints) {
        hasTriggered = true;
        if (alertStartIndex === undefined) alertStartIndex = startIdx;
        for (let j = startIdx; j <= i; j++) {
          abnormalIndices.add(j);
        }
      }
    } else if (record.feedingMark || !isDaytime) {
      consecutiveNoFeed = 0;
      startIdx = -1;
    }
  }

  const severity = hasTriggered
    ? (weight / 100) * (abnormalIndices.size / records.length) * 10
    : 0;

  return {
    triggered: hasTriggered,
    abnormalIndices,
    severity,
    startIndex: alertStartIndex,
  };
}

function checkLowSocial(
  records: SensorRecord[],
  sevenDayAvgActivity: number,
  ruleConfig: SpeciesProfile["rules"]["lowSocial"],
  profile: SpeciesProfile,
  weight: number
): RuleResult {
  const abnormalIndices = new Set<number>();
  if (!ruleConfig.enabled) {
    return { triggered: false, abnormalIndices, severity: 0 };
  }

  const baselineSocial = profile.baselineSocialPerHour;
  const threshold = baselineSocial * ruleConfig.thresholdRatio;
  const windowPoints = ruleConfig.windowHours * 12;
  let hasTriggered = false;
  let alertStartIndex: number | undefined;

  for (let i = 0; i < records.length; i++) {
    const startWindow = Math.max(0, i - windowPoints + 1);
    let socialSum = 0;
    for (let j = startWindow; j <= i; j++) {
      socialSum += records[j].socialInteraction;
    }
    const windowHours = (i - startWindow + 1) / 12;
    const avgPerHour = windowHours > 0 ? socialSum / windowHours : baselineSocial;

    if (avgPerHour < threshold && windowHours >= ruleConfig.windowHours * 0.5) {
      hasTriggered = true;
      if (alertStartIndex === undefined) alertStartIndex = startWindow;
      for (let j = startWindow; j <= i; j++) {
        abnormalIndices.add(j);
      }
    }
  }

  const dummyUse = sevenDayAvgActivity;

  const severity = hasTriggered
    ? (weight / 100) * (abnormalIndices.size / records.length) * 10
    : 0;

  return {
    triggered: hasTriggered,
    abnormalIndices,
    severity,
    startIndex: alertStartIndex,
  };
}

export function runCompositeAlert(
  records: SensorRecord[],
  species: string,
  sevenDayAvgActivity: number,
  weights: RuleWeights,
  isFalsePositive: boolean = false
): CompositeAlertResult {
  const profile = getSpeciesProfile(species);
  if (!profile) {
    return {
      hasAlert: false,
      isFalsePositive,
      triggeredRules: {
        lowActivity: { triggered: false, abnormalIndices: new Set(), severity: 0 },
        noFeeding: { triggered: false, abnormalIndices: new Set(), severity: 0 },
        lowSocial: { triggered: false, abnormalIndices: new Set(), severity: 0 },
      },
      abnormalRecordIndices: new Set(),
      score: 0,
    };
  }

  const lowActivityResult = checkLowActivity(
    records,
    sevenDayAvgActivity,
    profile.rules.lowActivity,
    weights.lowActivity
  );

  const noFeedingResult = checkNoFeeding(
    records,
    sevenDayAvgActivity,
    profile.rules.noFeeding,
    weights.noFeeding
  );

  const lowSocialResult = checkLowSocial(
    records,
    sevenDayAvgActivity,
    profile.rules.lowSocial,
    profile,
    weights.lowSocial
  );

  const abnormalRecordIndices = new Set<number>([
    ...lowActivityResult.abnormalIndices,
    ...noFeedingResult.abnormalIndices,
    ...lowSocialResult.abnormalIndices,
  ]);

  const hasAlert =
    lowActivityResult.triggered || noFeedingResult.triggered || lowSocialResult.triggered;

  const startIndices = [
    lowActivityResult.startIndex,
    noFeedingResult.startIndex,
    lowSocialResult.startIndex,
  ].filter((v): v is number => v !== undefined);

  const alertStartIndex = startIndices.length > 0 ? Math.min(...startIndices) : undefined;

  const score = lowActivityResult.severity + noFeedingResult.severity + lowSocialResult.severity;

  return {
    hasAlert,
    isFalsePositive,
    triggeredRules: {
      lowActivity: lowActivityResult,
      noFeeding: noFeedingResult,
      lowSocial: lowSocialResult,
    },
    abnormalRecordIndices,
    alertStartIndex,
    score,
  };
}

export interface BehaviorProfile {
  activityLevel: number;
  feedingFrequency: number;
  socialIntensity: number;
  circadianRhythm: number;
  abnormalDuration: number;
}

export interface BehaviorProfileWithBaseline {
  current: BehaviorProfile;
  baseline: BehaviorProfile;
}

export function computeBehaviorProfile(
  records: SensorRecord[],
  species: string,
  alertResult: CompositeAlertResult
): BehaviorProfileWithBaseline {
  const profile = getSpeciesProfile(species);

  const activityAvg =
    records.reduce((s, r) => s + r.activityIndex, 0) / Math.max(records.length, 1);
  const activityLevel = Math.min(100, (activityAvg / 70) * 100);

  const feedingCount = records.filter((r) => r.feedingMark).length;
  const feedingPerDay = (feedingCount / Math.max(records.length, 1)) * 288;
  const baselineFeeding = profile?.baselineFeedingPerDay ?? 8;
  const feedingFrequency = Math.min(100, (feedingPerDay / baselineFeeding) * 100);

  const socialSum = records.reduce((s, r) => s + r.socialInteraction, 0);
  const avgPerHour = (socialSum / Math.max(records.length, 1)) * 12;
  const baselineSocial = profile?.baselineSocialPerHour ?? 2;
  const socialIntensity = Math.min(100, (avgPerHour / baselineSocial) * 100);

  let activeHoursScore = 0;
  if (profile) {
    const [ahStart, ahEnd] = profile.activeHours;
    let activeCount = 0;
    let total = 0;
    for (const r of records) {
      const hour = new Date(r.timestamp).getHours();
      let isActiveRange: boolean;
      if (ahStart < ahEnd) {
        isActiveRange = hour >= ahStart && hour < ahEnd;
      } else {
        isActiveRange = hour >= ahStart || hour < ahEnd;
      }
      total++;
      if (isActiveRange && r.activityIndex > 20) activeCount++;
      if (!isActiveRange && r.activityIndex < 30) activeCount++;
    }
    activeHoursScore = total > 0 ? (activeCount / total) * 100 : 80;
  } else {
    activeHoursScore = 75;
  }
  const circadianRhythm = Math.min(100, activeHoursScore);

  const abnormalRatio = alertResult.abnormalRecordIndices.size / Math.max(records.length, 1);
  const abnormalDuration = Math.min(100, abnormalRatio * 100 * 3);

  return {
    current: {
      activityLevel,
      feedingFrequency,
      socialIntensity,
      circadianRhythm,
      abnormalDuration: 100 - abnormalDuration,
    },
    baseline: {
      activityLevel: 85,
      feedingFrequency: 85,
      socialIntensity: 85,
      circadianRhythm: 85,
      abnormalDuration: 92,
    },
  };
}
