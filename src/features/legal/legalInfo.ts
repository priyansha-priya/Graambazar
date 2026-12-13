import { createContext, useContext } from 'react';
import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';

/**
 * Business and grievance details on the Privacy Policy and Terms & Conditions. They come from
 * `GET /api/legal/info` and are edited in Admin → Settings → Legal & grievance details. An empty
 * value (or the API being unavailable) shows the matching placeholder, marked on the page.
 */
export interface LegalDetails {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  legalEntityName: string;
  registeredAddress: string;
  corporateId: string;
  grievanceOfficerName: string;
  grievanceOfficerDesignation: string;
  grievanceOfficerEmail: string;
  grievanceOfficerPhone: string;
  jurisdictionCity: string;
  /** When an admin last changed one of these details (ISO), null if never. */
  legalUpdatedAt: string | null;
}

export type LegalInfoKey = Exclude<keyof LegalDetails, 'platformName' | 'legalUpdatedAt'>;

/** Shown (marked) while a detail is not filled in. */
export const LEGAL_PLACEHOLDERS: Record<LegalInfoKey, string> = {
  supportEmail: '[Support email address]',
  supportPhone: '[Support phone number]',
  legalEntityName: '[Legal entity name]',
  registeredAddress: '[Registered office address]',
  corporateId: '[CIN / GSTIN]',
  grievanceOfficerName: '[Grievance Officer name]',
  grievanceOfficerDesignation: '[Designation]',
  grievanceOfficerEmail: '[Grievance Officer email address]',
  grievanceOfficerPhone: '[Grievance Officer phone number]',
  jurisdictionCity: '[City]',
};

/**
 * When the policy text itself (in `privacyPolicy.tsx` / `termsAndConditions.tsx`) last changed.
 * Update it with every change to the text. The pages show this date or the date an admin last
 * changed the details, whichever is later.
 */
export const LEGAL_TEXT_UPDATED = '2026-12-13';

export const legalInfoQuery = queryOptions({
  queryKey: queryKeys.legalInfo,
  queryFn: async () => (await apiGet<{ legalInfo: LegalDetails }>('/api/legal/info')).legalInfo,
  staleTime: 5 * 60_000,
  retry: 1,
});

/** "13 December 2026": the later of the text date and the details date. */
export function lastUpdatedOf(details: LegalDetails | undefined): { iso: string; label: string } {
  const text = new Date(`${LEGAL_TEXT_UPDATED}T00:00:00+05:30`);
  const saved = details?.legalUpdatedAt ? new Date(details.legalUpdatedAt) : null;
  const date = saved && !Number.isNaN(saved.getTime()) && saved > text ? saved : text;
  const label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const iso = date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return { iso, label };
}

/** The details for the open legal page: `loading` until the first answer (or failure). */
export const LegalDetailsContext = createContext<{ details: LegalDetails | undefined; loading: boolean }>({
  details: undefined,
  loading: false,
});

export const useLegalDetails = () => useContext(LegalDetailsContext);

export { PRIVACY_POLICY_PATH, TERMS_PATH } from '../../routing/routes';
