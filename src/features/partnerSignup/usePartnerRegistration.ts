import { useEffect, useState } from 'react';
import { fetchMyPartnerApplication, type PartnerApplicationStatus } from './partnerSignupApi';

export interface PartnerRegistrationSummary {
  status: PartnerApplicationStatus;
  percent: number;
}

/** The sidebar's partner entry: its title, the small line under it, and whether it needs the partner. */
export interface PartnerMenuEntry {
  title: string;
  subtitle: string;
  attention: boolean;
}

/** Label for each registration state; no registration yet = the invitation to sign up. */
export function partnerMenuEntry(summary: PartnerRegistrationSummary | null): PartnerMenuEntry {
  if (!summary) return { title: 'Become a partner', subtitle: "Sell your shop's products on Tazgo", attention: false };
  switch (summary.status) {
    case 'DRAFT':
      return { title: 'Finish partner registration', subtitle: `${summary.percent}% done`, attention: false };
    case 'PENDING_REVIEW':
      return { title: 'Partner registration', subtitle: 'In review', attention: false };
    case 'CHANGES_REQUESTED':
      return { title: 'Partner registration', subtitle: 'Action needed', attention: true };
    case 'REJECTED':
      return { title: 'Partner registration', subtitle: 'Not approved – apply again', attention: false };
    default:
      return { title: 'Partner registration', subtitle: 'Approved', attention: false };
  }
}

/**
 * The signed-in customer's partner registration, for the sidebar label. Loaded when `enabled`
 * turns on and again each time `reloadKey` changes (e.g. on leaving the registration page).
 * Errors leave it as it was: the entry still opens the registration page.
 */
export function usePartnerRegistration(enabled: boolean, reloadKey: unknown): PartnerRegistrationSummary | null {
  const [summary, setSummary] = useState<PartnerRegistrationSummary | null>(null);
  useEffect(() => {
    if (!enabled) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    fetchMyPartnerApplication()
      .then(({ application }) => {
        if (!cancelled) setSummary(application ? { status: application.status, percent: application.progress.percent } : null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, reloadKey]);
  return summary;
}
