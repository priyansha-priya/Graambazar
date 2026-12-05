/**
 * Partner (seller) self-registration, phase 1: start a DRAFT application with three fields and
 * read it back with its progress checklist. The backend takes the phone (and the name, unless the
 * account has none) from the login, never from this form.
 */

export type PartnerStepKey = 'ACCOUNT' | 'SHOP_DETAILS' | 'LICENCES' | 'DOCUMENTS' | 'BANK' | 'SUBMITTED';

export interface PartnerSignupStep {
  key: PartnerStepKey;
  label: string;
  done: boolean;
}

export interface PartnerSignupProgress {
  steps: PartnerSignupStep[];
  nextStep: PartnerStepKey | null;
  percent: number;
}

export type PartnerApplicationStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED';

/** `GET /api/seller-applications/mine` → application (the seller's own view; no admin notes). */
export interface MyPartnerApplication {
  id: string;
  status: PartnerApplicationStatus;
  applicantName: string;
  phone: string;
  businessName: string;
  verticalId: string;
  pincode: string;
  appliedAt: string;
  updatedAt: string;
  submittedAt?: string;
  reviewNotes?: string;
  progress: PartnerSignupProgress;
}

export interface SignupSection {
  id: string;
  name: string;
}

export interface StartPartnerInput {
  businessName: string;
  verticalId: string;
  pincode: string;
  /** Only when the account has no real name. */
  ownerName?: string;
}

/** An API refusal: `code` and `field` come from the backend when it sends them. */
export class PartnerSignupError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly field?: string
  ) {
    super(message);
    this.name = 'PartnerSignupError';
  }
}

async function readError(response: Response, fallback: string): Promise<PartnerSignupError> {
  try {
    const data = (await response.json()) as { error?: string; code?: string; field?: string };
    return new PartnerSignupError(data.error || fallback, response.status, data.code, data.field);
  } catch {
    return new PartnerSignupError(fallback, response.status);
  }
}

export async function fetchMyPartnerApplication(): Promise<{
  application: MyPartnerApplication | null;
  verticals: SignupSection[];
}> {
  const response = await fetch('/api/seller-applications/mine', { credentials: 'same-origin' });
  if (!response.ok) throw await readError(response, 'Unable to load your partner registration right now.');
  const data = (await response.json()) as { application?: MyPartnerApplication | null; verticals?: SignupSection[] };
  return { application: data.application ?? null, verticals: Array.isArray(data.verticals) ? data.verticals : [] };
}

export async function startPartnerApplication(input: StartPartnerInput): Promise<MyPartnerApplication> {
  const response = await fetch('/api/seller-applications', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await readError(response, 'Unable to start your partner registration right now.');
  const data = (await response.json()) as { application: MyPartnerApplication };
  return data.application;
}

/** Same rule as the backend: phone sign-ups keep the number as their name until they set one. */
export const isPlaceholderName = (name: string | null | undefined): boolean =>
  !name || /^\+?\d[\d\s-]{9,15}$/.test(name.trim());
