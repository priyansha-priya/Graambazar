/**
 * Partner (seller) self-registration. Phase 1: start a DRAFT application with three fields and
 * read it back with its progress checklist. The backend takes the phone (and the name, unless the
 * account has none) from the login, never from this form. Phase 2: fill the steps (shop address,
 * licences, documents, bank) and send it for review; every save returns the whole application.
 * Phase 3: once approved it carries `sellerSlug` (the store opens paused).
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
  /** Readable unique code to quote to our team, e.g. TZPA-261239104. */
  referenceCode?: string;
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
  /** The store's id once the application is approved. */
  sellerSlug?: string;
  /** True only for DRAFT and CHANGES_REQUESTED: show the forms only then. */
  editable: boolean;
  shop: PartnerShop;
  licences: PartnerLicences;
  /** Never the full account number. */
  bank?: { accountHolder: string; accountLast4: string; ifscCode: string };
  documents: PartnerDocument[];
  /** The documents this partner must upload, in order. */
  requiredDocuments: { docCode: PartnerDocCode; label: string }[];
  progress: PartnerSignupProgress;
}

export type PartnerDocCode = 'FSSAI' | 'AADHAAR' | 'PAN' | 'STORE_PHOTO' | 'GST_TRADE' | 'AGRI_LICENSE';

export interface PartnerShop {
  addressLine?: string;
  locality?: string;
  city?: string;
  district?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
}

/** PAN comes back masked (XXXXX1234F) and Aadhaar only as XXXX XXXX 1234. */
export interface PartnerLicences {
  fssaiNumber?: string;
  gstOrTradeNumber?: string;
  agriLicenseNumber?: string;
  panMasked?: string;
  aadhaarMasked?: string;
}

export interface PartnerDocument {
  docCode: PartnerDocCode;
  label: string;
  fileName: string;
  uploadedAt: string;
  /** PENDING until our team checks it, then APPROVED / REJECTED / CHANGES_REQUESTED. */
  status: string;
  rejectionReason?: string;
}

/** False = that service is not set up on the server yet: show "not available yet". */
export interface PartnerSignupFeatures {
  documentUpload: boolean;
  bankDetails: boolean;
}

export interface SignupSection {
  id: string;
  name: string;
}

export interface ShopInput {
  addressLine: string;
  locality?: string;
  city: string;
  district?: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
}

/** A field left out stays unchanged. Aadhaar: only the last 4 digits. */
export interface LicencesInput {
  fssaiNumber?: string;
  gstOrTradeNumber?: string;
  agriLicenseNumber?: string;
  panNumber?: string;
  aadhaarLast4?: string;
}

export interface BankInput {
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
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
    readonly field?: string,
    /** `INCOMPLETE` on submit: the steps still to finish. */
    readonly missing?: PartnerStepKey[]
  ) {
    super(message);
    this.name = 'PartnerSignupError';
  }
}

async function readError(response: Response, fallback: string): Promise<PartnerSignupError> {
  try {
    const data = (await response.json()) as { error?: string; code?: string; field?: string; missing?: PartnerStepKey[] };
    return new PartnerSignupError(
      data.error || fallback,
      response.status,
      data.code,
      data.field,
      Array.isArray(data.missing) ? data.missing : undefined
    );
  } catch {
    return new PartnerSignupError(fallback, response.status);
  }
}

export async function fetchMyPartnerApplication(): Promise<{
  application: MyPartnerApplication | null;
  verticals: SignupSection[];
  features: PartnerSignupFeatures;
}> {
  const response = await fetch('/api/seller-applications/mine', { credentials: 'same-origin' });
  if (!response.ok) throw await readError(response, 'Unable to load your partner registration right now.');
  const data = (await response.json()) as {
    application?: MyPartnerApplication | null;
    verticals?: SignupSection[];
    features?: Partial<PartnerSignupFeatures>;
  };
  return {
    application: data.application ?? null,
    verticals: Array.isArray(data.verticals) ? data.verticals : [],
    features: { documentUpload: Boolean(data.features?.documentUpload), bankDetails: Boolean(data.features?.bankDetails) },
  };
}

/** Sends one step and returns the whole updated application. */
async function saveStep(path: string, method: string, fallback: string, init: RequestInit = {}): Promise<MyPartnerApplication> {
  const response = await fetch(`/api/seller-applications/mine${path}`, { method, credentials: 'same-origin', ...init });
  if (!response.ok) throw await readError(response, fallback);
  const data = (await response.json()) as { application: MyPartnerApplication };
  return data.application;
}

const json = (body: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const saveShop = (input: ShopInput) =>
  saveStep('/shop', 'PATCH', 'Unable to save your shop address right now.', json(input));

export const saveLicences = (input: LicencesInput) =>
  saveStep('/licences', 'PATCH', 'Unable to save your licences right now.', json(input));

export const saveBank = (input: BankInput) =>
  saveStep('/bank', 'PATCH', 'Unable to save your bank details right now.', json(input));

export const DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

/** Checked in the browser before uploading (the server checks the bytes again). */
export function checkDocumentFile(file: File): string | null {
  if (!DOCUMENT_TYPES.includes(file.type)) return 'Upload a photo (JPEG, PNG or WebP) or a PDF.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > DOCUMENT_MAX_BYTES) return 'The file must be 5 MB or smaller.';
  return null;
}

/** The raw file is the body (not JSON or FormData); uploading again replaces it. */
export const uploadDocument = (docCode: PartnerDocCode, file: File) =>
  saveStep(`/documents/${encodeURIComponent(docCode)}`, 'PUT', 'Could not save your document. Please try again.', {
    headers: { 'Content-Type': file.type },
    body: file,
  });

export const removeDocument = (docCode: PartnerDocCode) =>
  saveStep(`/documents/${encodeURIComponent(docCode)}`, 'DELETE', 'Unable to remove the document right now.');

export const submitApplication = () =>
  saveStep('/submit', 'POST', 'Unable to send your registration right now.');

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
