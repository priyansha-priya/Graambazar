import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type {
  AdminRole,
  BroadcastMessageRecord,
  CmsBannerRecord,
  CmsPolicyPageRecord,
  CustomerReviewRecord,
  PlatformSettingsRecord,
  SupportCaseRecord,
} from '../../../types/admin';
import { ApiError, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { DEFAULT_PLATFORM_SETTINGS, engagementQuery, type Engagement } from './engagementQuery';
import { adminWrite, prependTo, removeFrom, replaceIn } from './adminWrite';
import { adminErrorMessage } from './adminOrdersQuery';

const EMPTY: Engagement = {
  platformSettings: DEFAULT_PLATFORM_SETTINGS,
  cmsBanners: [],
  featuredSellerIds: [],
  cmsPolicies: [],
  reviews: [],
  supportCases: [],
  broadcasts: [],
};
const enc = encodeURIComponent;
type ListName = 'cmsBanners' | 'cmsPolicies' | 'reviews' | 'supportCases' | 'broadcasts';
type Row = { id: string };

/**
 * Storefront content and the admin engagement tools: platform settings, banners, featured stores,
 * policies, reviews, support cases and broadcasts. Non-admins get the public content (the customer
 * drawer reads the settings). The admin writes are server-first and resolve true when saved, except
 * platform settings, which show at once and are undone if the server refuses. The server audits
 * every write; a refusal shows its message in the admin error banner.
 */
export function useEngagement() {
  const { dbProfile } = useAuth();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const isAdmin = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const loaded = useQuery(engagementQuery(isAdmin)).data;
  const data = loaded ?? EMPTY;
  const key = queryKeys.adminEngagement;

  const write = <R,>(url: string, method: 'POST' | 'PATCH' | 'DELETE', field: string, body: unknown, apply: (d: Engagement, record: R) => Engagement) =>
    adminWrite<Engagement, R>({ queryClient, key, reportApiError, url, method, body, field, apply });
  const onList = <R extends Row>(list: ListName, fn: (rows: R[], record: R) => R[]) => (d: Engagement, record: R) => ({
    ...d,
    [list]: fn(d[list] as unknown as R[], record),
  });
  const create = <R extends Row>(list: ListName, url: string, field: string, body: unknown) => write<R>(url, 'POST', field, body, onList<R>(list, prependTo));
  const change = <R extends Row>(list: ListName, url: string, field: string, body?: unknown) => write<R>(url, 'PATCH', field, body, onList<R>(list, replaceIn));
  const remove = (list: ListName, url: string, id: string) =>
    write<boolean>(url, 'DELETE', 'deleted', undefined, (d) => ({ ...d, [list]: removeFrom(d[list] as unknown as Row[], id) }));

  const updateSupportCaseStatus = (caseId: string, status: SupportCaseRecord['status'], resolutionNotes: string, approvedRefundPaise?: number) =>
    change<SupportCaseRecord>('supportCases', `/api/admin/support-cases/${enc(caseId)}`, 'supportCase', { status, resolutionNotes, approvedRefundPaise });

  /** Shows the change at once; the server's settings replace it, or the old ones come back on a refusal. */
  const updatePlatformSettings = async (patch: Partial<PlatformSettingsRecord>) => {
    await queryClient.cancelQueries({ queryKey: key });
    const before = queryClient.getQueryData<Engagement>(key)?.platformSettings;
    const setSettings = (platformSettings: PlatformSettingsRecord | ((p: PlatformSettingsRecord) => PlatformSettingsRecord)) =>
      queryClient.setQueryData<Engagement>(key, (d) =>
        d ? { ...d, platformSettings: typeof platformSettings === 'function' ? platformSettings(d.platformSettings) : platformSettings } : d
      );
    setSettings((p) => ({ ...p, ...patch }));
    try {
      const reply = await apiSend<{ platformSettings?: PlatformSettingsRecord }>('/api/admin/platform-settings', 'PATCH', patch, 'Changes save nahi ho paaye. Please try again.');
      if (!reply.platformSettings) throw new ApiError('Changes save nahi ho paaye. Please try again.', 500);
      if (queryClient.getQueryData(key) === undefined) void queryClient.invalidateQueries({ queryKey: key });
      else setSettings(reply.platformSettings);
      void queryClient.invalidateQueries({ queryKey: queryKeys.legalInfo });
      reportApiError(null);
    } catch (error) {
      reportApiError(adminErrorMessage(error));
      if (before) setSettings(before);
      void queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const addCmsBanner = (banner: Omit<CmsBannerRecord, 'id'>) => create<CmsBannerRecord>('cmsBanners', '/api/admin/cms/banners', 'banner', banner);
  const updateCmsBanner = (bannerId: string, patch: Partial<CmsBannerRecord>) =>
    change<CmsBannerRecord>('cmsBanners', `/api/admin/cms/banners/${enc(bannerId)}`, 'banner', patch);
  const toggleCmsBannerStatus = (bannerId: string) => change<CmsBannerRecord>('cmsBanners', `/api/admin/cms/banners/${enc(bannerId)}/toggle`, 'banner');
  const deleteCmsBanner = (bannerId: string) => remove('cmsBanners', `/api/admin/cms/banners/${enc(bannerId)}`, bannerId);
  const toggleFeaturedSeller = (sellerId: string) =>
    write<string[]>(`/api/admin/cms/featured-sellers/${enc(sellerId)}/toggle`, 'POST', 'featuredSellerIds', undefined, (d, featuredSellerIds) => ({
      ...d,
      featuredSellerIds,
    }));
  const updateCmsPolicy = (policyId: string, patch: Pick<CmsPolicyPageRecord, 'version' | 'summary' | 'content'>) =>
    change<CmsPolicyPageRecord>('cmsPolicies', `/api/admin/cms/policies/${enc(policyId)}`, 'policy', patch);
  const moderateReview = (reviewId: string, status: CustomerReviewRecord['status'], notes?: string) =>
    change<CustomerReviewRecord>('reviews', `/api/admin/reviews/${enc(reviewId)}/moderate`, 'review', { status, notes });
  const deleteReview = (reviewId: string) => remove('reviews', `/api/admin/reviews/${enc(reviewId)}`, reviewId);
  const sendBroadcast = (broadcast: Omit<BroadcastMessageRecord, 'id' | 'sentAt' | 'createdBy' | 'deliveredCount'>) =>
    create<BroadcastMessageRecord>('broadcasts', '/api/admin/broadcasts', 'broadcast', broadcast);
  const deleteBroadcast = (broadcastId: string) => remove('broadcasts', `/api/admin/broadcasts/${enc(broadcastId)}`, broadcastId);

  return {
    ...data,
    /** False until the engagement data has loaded: a settings form must not save the defaults. */
    isLoaded: loaded !== undefined,
    updateSupportCaseStatus,
    updatePlatformSettings,
    addCmsBanner,
    updateCmsBanner,
    toggleCmsBannerStatus,
    deleteCmsBanner,
    toggleFeaturedSeller,
    updateCmsPolicy,
    moderateReview,
    deleteReview,
    sendBroadcast,
    deleteBroadcast,
  };
}
