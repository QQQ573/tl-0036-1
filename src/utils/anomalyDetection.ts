import type { Cage, SensorRecord } from "../types";

export function detectAnomalies(records: SensorRecord[], sevenDayAvg: number): {
  hasAlert: boolean;
  alertStartIndex?: number;
  abnormalIndices: Set<number>;
} {
  const threshold = sevenDayAvg * 0.4;
  const abnormalIndices = new Set<number>();
  let consecutiveLow = 0;
  let startIdx = -1;
  let hasAlert = false;
  let alertStartIndex: number | undefined;

  for (let i = 0; i < records.length; i++) {
    if (records[i].activityIndex < threshold) {
      if (consecutiveLow === 0) startIdx = i;
      consecutiveLow++;
      abnormalIndices.add(i);

      if (consecutiveLow >= 3 && !hasAlert) {
        hasAlert = true;
        alertStartIndex = startIdx;
      }
    } else {
      if (consecutiveLow >= 3) {
        for (let j = startIdx; j < i; j++) {
          abnormalIndices.add(j);
        }
      }
      consecutiveLow = 0;
      startIdx = -1;
    }
  }

  if (consecutiveLow >= 3) {
    for (let j = startIdx; j < records.length; j++) {
      abnormalIndices.add(j);
    }
  }

  return { hasAlert, alertStartIndex, abnormalIndices };
}

export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const mo = (date.getMonth() + 1).toString().padStart(2, "0");
  const d = date.getDate().toString().padStart(2, "0");
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${mo}-${d} ${h}:${m}`;
}

export function getRecordsInRange(
  records: SensorRecord[],
  startHour: number,
  endHour: number
): SensorRecord[] {
  return records.filter((r) => {
    const hour = new Date(r.timestamp).getHours() + new Date(r.timestamp).getMinutes() / 60;
    return hour >= startHour && hour <= endHour;
  });
}
