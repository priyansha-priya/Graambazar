/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { queryOptions, useQueries, useQuery, useQueryClient, type QueryKey, type UseQueryResult } from '@tanstack/react-query';
import { getTrainingModulesForTrack } from '../constants/safetyData';
import { apiGet, apiSend } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import {
  AdminInspectionAudit,
  CertificationBadgeLevel,
  ComputedSellerSafetyMetrics,
  DailyChecklistSubmission,
  InspectionOutcome,
  SafetyExamAttempt,
  SellerSafetyProfile,
  SellerSafetyTrack,
} from '../types/safety';
import { useAuth } from './AuthContext';
import { useSeller } from './SellerContext';
import type { Seller } from '../types/merchant';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type PublicExamQuestion = Omit<import('../types/safety').SafetyExamQuestion, 'correctIndex' | 'explanation'>;
type SafetyAssessment = {
  track: SellerSafetyTrack;
  passingScorePercent: number;
  checklistItems: import('../types/safety').DailyChecklistItem[];
  examQuestions: PublicExamQuestion[];
};
type ExamReview = { id: string; pickedIndex: number; correctIndex: number; correctAnswer: string; explanation: string; isCorrect: boolean }[];

/**
 * Track for a store without a server safety profile yet (callers use the profile's own track
 * when there is one): the followed real store's section (`allSellers`), else grocery.
 */
function resolveSellerTrack(sellerId: string, sellers: Seller[]): SellerSafetyTrack {
  const found = sellers.find((s) => s.id === sellerId);
  return found?.primaryVertical === 'FOOD' ? 'FOOD' : 'GROCERY';
}

export function computeSellerSafetyMetrics(profile: SellerSafetyProfile): ComputedSellerSafetyMetrics {
  const modules = getTrainingModulesForTrack(profile.track);
  const totalModulesCount = modules.length;
  const completedModulesCount = profile.completedModuleIds.filter((id) =>
    modules.some((m) => m.id === id)
  ).length;
  const trainingProgressPercent =
    totalModulesCount > 0 ? Math.round((completedModulesCount / totalModulesCount) * 100) : 0;

  const todayKey = getTodayDateKey();
  const sortedChecklists = [...profile.checklistSubmissions].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
  const latestChecklist = sortedChecklists[0] ?? null;
  const latestChecklistScore = latestChecklist ? latestChecklist.scorePercent : null;
  const completedTodayChecklist = profile.checklistSubmissions.some((c) => c.dateKey === todayKey);

  const bestExamScore =
    profile.examAttempts.length > 0
      ? Math.max(...profile.examAttempts.map((a) => a.scorePercent))
      : null;
  const hasPassedExam = profile.examAttempts.some((a) => a.passed);

  const sortedInspections = [...profile.inspections].sort(
    (a, b) => new Date(b.inspectedAt).getTime() - new Date(a.inspectedAt).getTime()
  );
  const latestInspectionScore = sortedInspections[0]?.scorePercent ?? null;

  // Weighted compliance score: 30% training + 30% checklist + 40% exam (or inspection fallback)
  const checklistComponent = latestChecklistScore ?? 0;
  const examComponent = bestExamScore ?? 0;
  const rawScore = Math.round(
    trainingProgressPercent * 0.3 + checklistComponent * 0.3 + examComponent * 0.4
  );
  const overallComplianceScore =
    latestInspectionScore !== null
      ? Math.round(rawScore * 0.8 + latestInspectionScore * 0.2)
      : rawScore;

  let badgeLevel: CertificationBadgeLevel = 'IN_PROGRESS';
  let badgeLabel = 'Training In Progress';

  if (profile.suspendedForSafety || profile.retrainingRequired) {
    badgeLevel = 'ACTION_REQUIRED';
    badgeLabel = profile.suspendedForSafety ? 'Paused for Safety' : 'Retraining Required';
  } else if (
    hasPassedExam &&
    trainingProgressPercent === 100 &&
    (latestChecklistScore ?? 0) >= 85 &&
    overallComplianceScore >= 90
  ) {
    badgeLevel = 'GOLD_CERTIFIED';
    badgeLabel = profile.track === 'FOOD' ? 'Gold Hygiene Certified' : 'Gold Quality Certified';
  } else if (hasPassedExam && overallComplianceScore >= 75) {
    badgeLevel = 'VERIFIED_SAFE';
    badgeLabel = profile.track === 'FOOD' ? 'Hygiene Verified' : 'Quality Verified';
  }

  const isCertified = badgeLevel === 'GOLD_CERTIFIED' || badgeLevel === 'VERIFIED_SAFE';

  return {
    track: profile.track,
    completedModulesCount,
    totalModulesCount,
    trainingProgressPercent,
    latestChecklistScore,
    completedTodayChecklist,
    bestExamScore,
    hasPassedExam,
    latestInspectionScore,
    overallComplianceScore,
    badgeLevel,
    badgeLabel,
    isCertified,
  };
}

interface SafetyContextValue {
  profiles: Record<string, SellerSafetyProfile>;
  assessments: Record<string, SafetyAssessment>;
  loadAssessment: (sellerId: string) => Promise<SafetyAssessment | null>;
  getSellerProfile: (sellerId: string) => SellerSafetyProfile;
  getSellerMetrics: (sellerId: string) => ComputedSellerSafetyMetrics;
  toggleModuleCompletion: (sellerId: string, moduleId: string) => void;
  markModuleCompleted: (sellerId: string, moduleId: string) => void;
  submitDailyChecklist: (
    sellerId: string,
    checkedItemIds: string[],
    notes?: string
  ) => Promise<DailyChecklistSubmission | null>;
  submitExamAttempt: (
    sellerId: string,
    answers: Record<string, number>,
    timeTakenSeconds: number
  ) => Promise<{ attempt: SafetyExamAttempt; review: ExamReview } | null>;
  recordAdminInspection: (
    sellerId: string,
    inspectorName: string,
    scorePercent: number,
    outcome: InspectionOutcome,
    remarks: string,
    findings: string[]
  ) => Promise<AdminInspectionAudit | null>;
  assignRetraining: (sellerId: string, reason: string) => Promise<boolean>;
  clearRetraining: (sellerId: string) => Promise<boolean>;
  toggleSafetySuspension: (sellerId: string, suspend: boolean, reason?: string) => Promise<boolean>;
}

type Profiles = Record<string, SellerSafetyProfile>;
const NO_PROFILES: Profiles = {};

/**
 * Safety profiles: the public list (`GET /api/catalog/safety-profiles`, every store, no inspection
 * remarks) and, when signed in, the full profiles the account may see (`GET /api/safety/profiles`:
 * an admin gets every store, a partner its own, a customer none) on top of it.
 */
const safetyProfilesQuery = (uid: string | null) =>
  queryOptions({
    queryKey: (uid ? queryKeys.safetyProfiles(uid) : queryKeys.publicSafetyProfiles) as QueryKey,
    queryFn: async (): Promise<Profiles> => {
      const load = (url: string) => apiGet<{ profiles?: Profiles }>(url, 'Unable to load safety profiles.').then((d) => d.profiles ?? {});
      if (!uid) return load('/api/catalog/safety-profiles');
      const [publicProfiles, fullProfiles] = await Promise.all([
        load('/api/catalog/safety-profiles'),
        load('/api/safety/profiles').catch((): Profiles => ({})), // e.g. 403 until the phone is verified
      ]);
      return { ...publicProfiles, ...fullProfiles };
    },
  });

/** A store's checklist and exam questions (`GET /api/safety/sellers/:sellerCode/assessment`). */
const safetyAssessmentQuery = (uid: string, sellerId: string) =>
  queryOptions({
    queryKey: queryKeys.safetyAssessment(uid, sellerId),
    queryFn: () =>
      apiGet<{ assessment?: SafetyAssessment }>(`/api/safety/sellers/${encodeURIComponent(sellerId)}/assessment`).then((d) => {
        if (!d.assessment) throw new Error('No assessment');
        return d.assessment;
      }),
    // Questions and checklist items change only with a deploy.
    staleTime: Infinity,
  });

const assessmentData = (results: UseQueryResult<SafetyAssessment>[]) => results.map((r) => r.data);

const SafetyContext = createContext<SafetyContextValue | undefined>(undefined);

export const SafetyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authUser } = useAuth();
  const { allSellers } = useSeller();
  const queryClient = useQueryClient();
  const uid = authUser?.uid ?? null;
  const profiles = useQuery(safetyProfilesQuery(uid)).data ?? NO_PROFILES;
  const profilesKey = useMemo(() => safetyProfilesQuery(uid).queryKey, [uid]);

  /** Puts a profile for one store into the cached list. */
  const putProfile = useCallback(
    (sellerId: string, profile: SellerSafetyProfile) =>
      queryClient.setQueryData<Profiles>(profilesKey, (prev) => ({ ...(prev ?? {}), [sellerId]: profile })),
    [queryClient, profilesKey]
  );

  // Stores whose assessment this account asked for (client state); the assessments themselves are
  // cached queries. A different account starts with none.
  const [asked, setAsked] = useState<{ uid: string | null; ids: string[] }>({ uid: null, ids: [] });
  const assessmentIds = useMemo(() => (asked.uid === uid ? asked.ids : []), [asked, uid]);
  const assessmentList = useQueries({
    queries: uid ? assessmentIds.map((id) => safetyAssessmentQuery(uid, id)) : [],
    combine: assessmentData,
  });
  const assessments = useMemo(() => {
    const map: Record<string, SafetyAssessment> = {};
    assessmentList.forEach((a, i) => {
      if (a) map[assessmentIds[i]] = a;
    });
    return map;
  }, [assessmentList, assessmentIds]);

  const loadAssessment = useCallback(
    async (sellerId: string) => {
      if (!uid) return null;
      setAsked((prev) => {
        const ids = prev.uid === uid ? prev.ids : [];
        return ids.includes(sellerId) ? { uid, ids } : { uid, ids: [...ids, sellerId] };
      });
      // A retry after a failure fetches again; a loaded assessment comes from the cache.
      return queryClient.fetchQuery(safetyAssessmentQuery(uid, sellerId)).catch(() => null);
    },
    [queryClient, uid]
  );

  /** A safety write: the server's `profile` replaces the store's cached one. Null when refused. */
  const safetyWrite = useCallback(
    async <T extends { profile?: SellerSafetyProfile }>(sellerId: string, url: string, method: 'POST' | 'PATCH', body: unknown): Promise<T | null> => {
      try {
        const result = await apiSend<T>(url, method, body);
        if (!result.profile) return null;
        // With no list loaded yet, a write must not become the whole list: load it instead.
        if (queryClient.getQueryData(profilesKey) === undefined) void queryClient.invalidateQueries({ queryKey: profilesKey });
        else {
          await queryClient.cancelQueries({ queryKey: profilesKey });
          putProfile(sellerId, result.profile);
        }
        return result;
      } catch {
        return null;
      }
    },
    [queryClient, putProfile, profilesKey]
  );

  const getSellerProfile = useCallback(
    (sellerId: string): SellerSafetyProfile => {
      if (profiles[sellerId]) return profiles[sellerId];
      return {
        sellerId,
        track: resolveSellerTrack(sellerId, allSellers),
        completedModuleIds: [],
        checklistSubmissions: [],
        examAttempts: [],
        inspections: [],
        retrainingRequired: false,
        suspendedForSafety: false,
      };
    },
    [profiles, allSellers]
  );

  const getSellerMetrics = useCallback(
    (sellerId: string): ComputedSellerSafetyMetrics => {
      return computeSellerSafetyMetrics(getSellerProfile(sellerId));
    },
    [getSellerProfile]
  );

  /** Shows the module change at once; the server's profile replaces it, or the list reloads. */
  const sendModule = useCallback(
    (sellerId: string, moduleId: string, action: 'toggle' | 'complete') => {
      void (async () => {
        // Before the list has loaded, just send it (safetyWrite then loads the list).
        if (queryClient.getQueryData(profilesKey) !== undefined) {
          // A refresh on its way must not overwrite the change shown below.
          await queryClient.cancelQueries({ queryKey: profilesKey });
          const current = queryClient.getQueryData<Profiles>(profilesKey)?.[sellerId] ?? getSellerProfile(sellerId);
          const done = current.completedModuleIds.includes(moduleId);
          if (action === 'complete' && done) return;
          putProfile(sellerId, {
            ...current,
            completedModuleIds: done ? current.completedModuleIds.filter((id) => id !== moduleId) : [...current.completedModuleIds, moduleId],
          });
        }
        const saved = await safetyWrite(sellerId, `/api/safety/sellers/${encodeURIComponent(sellerId)}/modules`, 'PATCH', { moduleId, action });
        if (!saved) void queryClient.invalidateQueries({ queryKey: profilesKey });
      })();
    },
    [getSellerProfile, putProfile, safetyWrite, queryClient, profilesKey]
  );
  const toggleModuleCompletion = useCallback((sellerId: string, moduleId: string) => sendModule(sellerId, moduleId, 'toggle'), [sendModule]);
  const markModuleCompleted = useCallback((sellerId: string, moduleId: string) => sendModule(sellerId, moduleId, 'complete'), [sendModule]);

  const submitDailyChecklist = useCallback(
    async (
      sellerId: string,
      checkedItemIds: string[],
      notes?: string
    ): Promise<DailyChecklistSubmission | null> => {
      const result = await safetyWrite<{ profile?: SellerSafetyProfile; submission?: DailyChecklistSubmission }>(
        sellerId,
        `/api/safety/sellers/${encodeURIComponent(sellerId)}/checklists`,
        'POST',
        { checkedItemIds, notes: notes?.trim() || undefined }
      );
      return result?.submission ?? null;
    },
    [safetyWrite]
  );

  const submitExamAttempt = useCallback(
    async (
      sellerId: string,
      answers: Record<string, number>,
      timeTakenSeconds: number
    ): Promise<{ attempt: SafetyExamAttempt; review: ExamReview } | null> => {
      const result = await safetyWrite<{ profile?: SellerSafetyProfile; attempt?: SafetyExamAttempt; review?: ExamReview }>(
        sellerId,
        `/api/safety/sellers/${encodeURIComponent(sellerId)}/exams`,
        'POST',
        { answers, timeTakenSeconds }
      );
      if (!result?.attempt || !result.review) return null;
      return { attempt: result.attempt, review: result.review };
    },
    [safetyWrite]
  );

  const recordAdminInspection = useCallback(
    async (
      sellerId: string,
      inspectorName: string,
      scorePercent: number,
      outcome: InspectionOutcome,
      remarks: string,
      findings: string[]
    ): Promise<AdminInspectionAudit | null> => {
      const result = await safetyWrite<{ profile?: SellerSafetyProfile; audit?: AdminInspectionAudit }>(
        sellerId,
        `/api/admin/safety/sellers/${encodeURIComponent(sellerId)}/inspections`,
        'POST',
        { inspectorName, scorePercent, outcome, remarks, findings }
      );
      return result?.audit ?? null;
    },
    [safetyWrite]
  );

  const assignRetraining = useCallback(
    async (sellerId: string, reason: string) => {
      const url = `/api/admin/safety/sellers/${encodeURIComponent(sellerId)}/retraining`;
      return (await safetyWrite(sellerId, url, 'PATCH', { required: true, reason })) !== null;
    },
    [safetyWrite]
  );

  const clearRetraining = useCallback(
    async (sellerId: string) => {
      const url = `/api/admin/safety/sellers/${encodeURIComponent(sellerId)}/retraining`;
      return (await safetyWrite(sellerId, url, 'PATCH', { required: false })) !== null;
    },
    [safetyWrite]
  );

  const toggleSafetySuspension = useCallback(
    async (sellerId: string, suspend: boolean, reason?: string) => {
      const url = `/api/admin/safety/sellers/${encodeURIComponent(sellerId)}/suspension`;
      return (await safetyWrite(sellerId, url, 'PATCH', { suspended: suspend, reason })) !== null;
    },
    [safetyWrite]
  );

  const value = useMemo<SafetyContextValue>(
    () => ({
      profiles,
      assessments,
      loadAssessment,
      getSellerProfile,
      getSellerMetrics,
      toggleModuleCompletion,
      markModuleCompleted,
      submitDailyChecklist,
      submitExamAttempt,
      recordAdminInspection,
      assignRetraining,
      clearRetraining,
      toggleSafetySuspension,
    }),
    [
      profiles,
      assessments,
      loadAssessment,
      getSellerProfile,
      getSellerMetrics,
      toggleModuleCompletion,
      markModuleCompleted,
      submitDailyChecklist,
      submitExamAttempt,
      recordAdminInspection,
      assignRetraining,
      clearRetraining,
      toggleSafetySuspension,
    ]
  );

  return <SafetyContext.Provider value={value}>{children}</SafetyContext.Provider>;
};

export const useSafety = (): SafetyContextValue => {
  const ctx = useContext(SafetyContext);
  if (!ctx) {
    throw new Error('useSafety must be used within a SafetyProvider');
  }
  return ctx;
};
