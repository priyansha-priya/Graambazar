import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type {
  BroadcastMessageRecord,
  CmsBannerRecord,
  CmsPolicyPageRecord,
  CustomerReviewRecord,
  PlatformSettingsRecord,
  SupportCaseRecord,
} from '../../../types/admin';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsRecord = {
  platformName: 'Tazgo',
  tagline: 'Fresh food. Fast essentials.',
  supportPhone: '',
  whatsappSupport: '',
  supportEmail: '',
  defaultDeliveryEnabled: true,
  defaultPickupEnabled: true,
  allowMultiVerticalSellers: true,
  autoCancelUnacceptedMins: 15,
  foodPrepSlaMins: 35,
  maintenanceMode: false,
  maintenanceMessage: '',
  legalEntityName: '',
  registeredAddress: '',
  corporateId: '',
  grievanceOfficerName: '',
  grievanceOfficerDesignation: '',
  grievanceOfficerEmail: '',
  grievanceOfficerPhone: '',
  jurisdictionCity: '',
  legalUpdatedAt: null,
};

export type Engagement = {
  platformSettings: PlatformSettingsRecord;
  cmsBanners: CmsBannerRecord[];
  featuredSellerIds: string[];
  cmsPolicies: CmsPolicyPageRecord[];
  reviews: CustomerReviewRecord[];
  supportCases: SupportCaseRecord[];
  broadcasts: BroadcastMessageRecord[];
};

const toEngagement = (d: Partial<Engagement>): Engagement => ({
  platformSettings: d.platformSettings ?? DEFAULT_PLATFORM_SETTINGS,
  cmsBanners: d.cmsBanners ?? [],
  featuredSellerIds: d.featuredSellerIds ?? [],
  cmsPolicies: d.cmsPolicies ?? [],
  reviews: d.reviews ?? [],
  supportCases: d.supportCases ?? [],
  broadcasts: d.broadcasts ?? [],
});

/**
 * Banners, featured stores, policies, settings, reviews, support cases and broadcasts. An active
 * admin loads everything (`GET /api/admin/engagement/summary`, inactive banners and every review
 * included); anyone else loads the public storefront content (`GET /api/catalog/storefront-content`:
 * settings, live banners, featured stores, policies, published reviews).
 */
export const engagementQuery = (isAdmin: boolean) =>
  queryOptions({
    queryKey: (isAdmin ? queryKeys.adminEngagement : queryKeys.storefrontContent) as readonly string[],
    queryFn: () =>
      (isAdmin
        ? apiGet<Partial<Engagement>>('/api/admin/engagement/summary', 'Unable to load admin engagement data.')
        : apiGet<Partial<Engagement>>('/api/catalog/storefront-content', 'Unable to load storefront content.')
      ).then(toEngagement),
  });
