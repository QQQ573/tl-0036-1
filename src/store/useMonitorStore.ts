import { create } from "zustand";
import type { Cage, TimeRange, SidebarState, BehaviorProfile, RuleWeights } from "../types";
import { generateMockCages } from "../data/mockData";
import {
  runCompositeAlert,
  computeBehaviorProfile,
  type CompositeAlertResult,
  type BehaviorProfileWithBaseline,
} from "../utils/compositeAlertEngine";

interface MonitorStore {
  cages: Cage[];
  timeRange: TimeRange;
  sidebar: SidebarState;
  ruleWeights: RuleWeights;
  setTimeRange: (range: TimeRange) => void;
  openSidebar: (cageId: string, recordIndex: number) => void;
  closeSidebar: () => void;
  markFalsePositive: (cageId: string) => void;
  setSidebarTab: (tab: "records" | "profile") => void;
  toggleDimension: (dimension: keyof BehaviorProfile | null) => void;
  setRuleWeight: (rule: keyof RuleWeights, value: number) => void;
  recalculateAlerts: () => void;
  getBehaviorProfile: (cageId: string) => BehaviorProfileWithBaseline | null;
  getAlertResult: (cageId: string) => CompositeAlertResult | null;
}

export const useMonitorStore = create<MonitorStore>((set, get) => ({
  cages: generateMockCages(),
  timeRange: { startHour: 20, endHour: 8 },
  sidebar: {
    isOpen: false,
    cageId: null,
    recordIndex: null,
    activeTab: "records",
    expandedDimension: null,
  },
  ruleWeights: { lowActivity: 33, noFeeding: 33, lowSocial: 33 },

  setTimeRange: (range) => set({ timeRange: range }),

  openSidebar: (cageId, recordIndex) =>
    set({
      sidebar: {
        isOpen: true,
        cageId,
        recordIndex,
        activeTab: "records",
        expandedDimension: null,
      },
    }),

  closeSidebar: () =>
    set({
      sidebar: {
        isOpen: false,
        cageId: null,
        recordIndex: null,
        activeTab: "records",
        expandedDimension: null,
      },
    }),

  markFalsePositive: (cageId) =>
    set((state) => ({
      cages: state.cages.map((c) =>
        c.id === cageId
          ? {
              ...c,
              isFalsePositive: true,
              hasAlert: false,
              alertInfo: { ...c.alertInfo, isFalsePositive: true },
            }
          : c
      ),
    })),

  setSidebarTab: (tab) =>
    set((state) => ({
      sidebar: { ...state.sidebar, activeTab: tab },
    })),

  toggleDimension: (dimension) =>
    set((state) => ({
      sidebar: {
        ...state.sidebar,
        expandedDimension:
          state.sidebar.expandedDimension === dimension ? null : dimension,
      },
    })),

  setRuleWeight: (rule, value) =>
    set((state) => {
      const newWeights = { ...state.ruleWeights, [rule]: value };
      const { cages } = state;

      const recalculatedCages = cages.map((cage) => {
        if (cage.isFalsePositive) return cage;

        const alertResult = runCompositeAlert(
          cage.records,
          cage.species,
          cage.sevenDayAvgActivity,
          newWeights,
          false
        );

        const updatedRecords = cage.records.map((r, idx) => {
          const rules: typeof r.abnormalRules = [];
          if (alertResult.triggeredRules.lowActivity.abnormalIndices.has(idx)) {
            rules.push("lowActivity");
          }
          if (alertResult.triggeredRules.noFeeding.abnormalIndices.has(idx)) {
            rules.push("noFeeding");
          }
          if (alertResult.triggeredRules.lowSocial.abnormalIndices.has(idx)) {
            rules.push("lowSocial");
          }
          return {
            ...r,
            abnormalRules: rules,
            isAbnormal: rules.length > 0,
          };
        });

        return {
          ...cage,
          records: updatedRecords,
          hasAlert: alertResult.hasAlert,
          alertStartIndex: alertResult.alertStartIndex,
          alertInfo: alertResult,
        };
      });

      return {
        ruleWeights: newWeights,
        cages: recalculatedCages,
      };
    }),

  recalculateAlerts: () => {
    const { cages, ruleWeights } = get();
    set({
      cages: cages.map((cage) => {
        if (cage.isFalsePositive) return cage;
        const alertResult = runCompositeAlert(
          cage.records,
          cage.species,
          cage.sevenDayAvgActivity,
          ruleWeights,
          false
        );
        return {
          ...cage,
          hasAlert: alertResult.hasAlert,
          alertStartIndex: alertResult.alertStartIndex,
          alertInfo: alertResult,
        };
      }),
    });
  },

  getBehaviorProfile: (cageId) => {
    const { cages } = get();
    const cage = cages.find((c) => c.id === cageId);
    if (!cage) return null;
    return computeBehaviorProfile(cage.records, cage.species, cage.alertInfo);
  },

  getAlertResult: (cageId) => {
    const { cages } = get();
    const cage = cages.find((c) => c.id === cageId);
    if (!cage) return null;
    return cage.alertInfo;
  },
}));

export function getSortedCages(cages: Cage[]): Cage[] {
  return [...cages].sort((a, b) => {
    const aActive = a.hasAlert && !a.isFalsePositive ? 0 : 1;
    const bActive = b.hasAlert && !b.isFalsePositive ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;
    const scoreDiff = (b.alertInfo?.score ?? 0) - (a.alertInfo?.score ?? 0);
    if (Math.abs(scoreDiff) > 0.001) return scoreDiff;
    return a.name.localeCompare(b.name);
  });
}
