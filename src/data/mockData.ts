import type { Cage, SensorRecord } from "../types";
import {
  runCompositeAlert,
  type RuleKey,
} from "../utils/compositeAlertEngine";

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

interface AnomalyConfig {
  activityHours: number[];
  noFeedingHours: Array<[number, number]>;
  lowSocialHours: Array<[number, number]>;
}

function generateRecords(
  cageId: string,
  baseActivity: number,
  baselineFeeding: number,
  baselineSocial: number,
  anomalyConfig: AnomalyConfig,
  seed: number
): SensorRecord[] {
  const rand = seededRandom(seed);
  const records: SensorRecord[] = [];
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startTs = startOfDay.getTime();

  const feedingProb = baselineFeeding / 288;

  for (let i = 0; i < 288; i++) {
    const timestamp = startTs + i * 5 * 60 * 1000;
    const hour = i / 12;
    let activity = baseActivity;

    const dayPattern = Math.sin((hour - 6) * Math.PI / 12) * 15 + 10;
    activity += dayPattern;

    activity += (rand() - 0.5) * 20;

    if (anomalyConfig.activityHours.some((ah) => Math.abs(hour - ah) < 1.5)) {
      activity = baseActivity * (0.15 + rand() * 0.15);
    }

    activity = Math.max(0, Math.min(100, activity));

    let feedingMark = rand() < feedingProb && hour > 6 && hour < 20;
    for (const [nfStart, nfEnd] of anomalyConfig.noFeedingHours) {
      if (hour >= nfStart && hour < nfEnd) {
        feedingMark = false;
      }
    }

    let socialInteraction = hour > 8 && hour < 18
      ? Math.max(0, Math.floor(baselineSocial + (rand() - 0.3) * baselineSocial * 2))
      : Math.max(0, Math.floor(baselineSocial * 0.1 + (rand() - 0.5) * baselineSocial));

    for (const [lsStart, lsEnd] of anomalyConfig.lowSocialHours) {
      if (hour >= lsStart && hour < lsEnd) {
        socialInteraction = Math.max(0, Math.floor(baselineSocial * 0.05 * rand()));
      }
    }

    records.push({
      id: `${cageId}-${i}`,
      timestamp,
      activityIndex: Math.round(activity * 10) / 10,
      feedingMark,
      socialInteraction,
      isAbnormal: false,
      abnormalRules: [],
    });
  }

  return records;
}

const DEFAULT_WEIGHTS = { lowActivity: 33, noFeeding: 33, lowSocial: 33 };

interface CageConfigTemplate {
  id: string;
  name: string;
  species: string;
  emoji: string;
  sevenDayAvgActivity: number;
  sevenDayAvgSocialPerHour: number;
  baselineFeeding: number;
  baselineSocial: number;
  seed: number;
  anomalies: AnomalyConfig;
}

export function generateMockCages(): Cage[] {
  const cageConfigs: CageConfigTemplate[] = [
    {
      id: "cage-a1",
      name: "A1",
      species: "川金丝猴",
      emoji: "🐒",
      sevenDayAvgActivity: 58,
      sevenDayAvgSocialPerHour: 3.5,
      baselineFeeding: 12,
      baselineSocial: 3.5,
      seed: 1001,
      anomalies: {
        activityHours: [3.5],
        noFeedingHours: [[11, 14]],
        lowSocialHours: [],
      },
    },
    {
      id: "cage-a2",
      name: "A2",
      species: "东北虎",
      emoji: "🐅",
      sevenDayAvgActivity: 42,
      sevenDayAvgSocialPerHour: 0.5,
      baselineFeeding: 2,
      baselineSocial: 0.5,
      seed: 1002,
      anomalies: {
        activityHours: [],
        noFeedingHours: [[9, 12]],
        lowSocialHours: [[15, 18]],
      },
    },
    {
      id: "cage-b1",
      name: "B1",
      species: "大熊猫",
      emoji: "🐼",
      sevenDayAvgActivity: 35,
      sevenDayAvgSocialPerHour: 1.2,
      baselineFeeding: 8,
      baselineSocial: 1.2,
      seed: 1003,
      anomalies: {
        activityHours: [],
        noFeedingHours: [],
        lowSocialHours: [],
      },
    },
    {
      id: "cage-b2",
      name: "B2",
      species: "小熊猫",
      emoji: "🦝",
      sevenDayAvgActivity: 52,
      sevenDayAvgSocialPerHour: 2.8,
      baselineFeeding: 10,
      baselineSocial: 2.8,
      seed: 1004,
      anomalies: {
        activityHours: [],
        noFeedingHours: [[10, 15]],
        lowSocialHours: [],
      },
    },
    {
      id: "cage-c1",
      name: "C1",
      species: "雪豹",
      emoji: "🐆",
      sevenDayAvgActivity: 48,
      sevenDayAvgSocialPerHour: 0.3,
      baselineFeeding: 1,
      baselineSocial: 0.3,
      seed: 1005,
      anomalies: {
        activityHours: [5, 5.5, 6],
        noFeedingHours: [],
        lowSocialHours: [[10, 16]],
      },
    },
    {
      id: "cage-c2",
      name: "C2",
      species: "羚牛",
      emoji: "🐐",
      sevenDayAvgActivity: 62,
      sevenDayAvgSocialPerHour: 4.5,
      baselineFeeding: 15,
      baselineSocial: 4.5,
      seed: 1006,
      anomalies: {
        activityHours: [],
        noFeedingHours: [],
        lowSocialHours: [[9, 14]],
      },
    },
  ];

  return cageConfigs.map((config) => {
    const records = generateRecords(
      config.id,
      config.sevenDayAvgActivity,
      config.baselineFeeding,
      config.baselineSocial,
      config.anomalies,
      config.seed
    );

    const alertResult = runCompositeAlert(
      records,
      config.species,
      config.sevenDayAvgActivity,
      DEFAULT_WEIGHTS,
      false
    );

    records.forEach((r, idx) => {
      const rules: RuleKey[] = [];
      if (alertResult.triggeredRules.lowActivity.abnormalIndices.has(idx)) {
        rules.push("lowActivity");
      }
      if (alertResult.triggeredRules.noFeeding.abnormalIndices.has(idx)) {
        rules.push("noFeeding");
      }
      if (alertResult.triggeredRules.lowSocial.abnormalIndices.has(idx)) {
        rules.push("lowSocial");
      }
      r.abnormalRules = rules;
      r.isAbnormal = rules.length > 0;
    });

    return {
      id: config.id,
      name: config.name,
      species: config.species,
      emoji: config.emoji,
      sevenDayAvgActivity: config.sevenDayAvgActivity,
      sevenDayAvgSocialPerHour: config.sevenDayAvgSocialPerHour,
      records,
      hasAlert: alertResult.hasAlert,
      isFalsePositive: false,
      alertStartIndex: alertResult.alertStartIndex,
      alertInfo: alertResult,
    };
  });
}
