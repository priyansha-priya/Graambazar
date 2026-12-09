import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type {
  AdminRole,
  ApplicationStatus,
  MasterSellerRecord,
  SellerAccountStatus,
  SellerActivityEvent,
  SellerApplication,
  SellerDocumentStatus,
  SellerKycDocumentRecord,
  SellerKycStatus,
} from '../../../types/admin';
import { ApiError, apiGet, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminApplicationsQuery, adminSellersQuery } from './adminPartnersQuery';
import { optimisticWrite } from './optimisticWrite';

const NO_SELLERS: MasterSellerRecord[] = [];
const NO_APPLICATIONS: SellerApplication[] = [];
const SAVE_FAILED = 'Could not save the change. Please try again.';

function useIsAdmin() {
  const { dbProfile } = useAuth();
  return ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
}

/**
 * Partner stores and the admin's partner actions (status, store settings, KYC documents, KYC
 * change request). Each action shows its change at once and returns its message straight away, as
 * before; the server's record then replaces it, and a refused action is undone with the server's
 * message in the admin error banner. The server writes the audit row for each of them.
 */
export function useAdminSellers() {
  const enabled = useIsAdmin();
  const { reportApiError, currentAdmin } = useAdmin();
  const queryClient = useQueryClient();
  const query = useQuery(adminSellersQuery(enabled));
  const sellers = enabled ? (query.data ?? NO_SELLERS) : NO_SELLERS;

  const write = (sellerId: string, change: (s: MasterSellerRecord) => MasterSellerRecord, path: string, method: 'PATCH' | 'POST', body: unknown) =>
    void optimisticWrite<MasterSellerRecord>({
      queryClient,
      key: queryKeys.adminSellers,
      id: sellerId,
      change: (list) => list.map((s) => (s.id === sellerId ? change(s) : s)),
      send: () =>
        apiSend<{ seller?: MasterSellerRecord }>(
          `/api/admin/sellers/${encodeURIComponent(sellerId)}${path}`,
          method,
          body,
          'Changes save nahi ho paaye. Please try again.'
        ).then((r) => r.seller),
      reportApiError,
    });

  const activity = (event: Omit<SellerActivityEvent, 'id' | 'actor' | 'timestamp'>, idSuffix: string): SellerActivityEvent => ({
    id: `act_${Date.now()}_${idSuffix}`,
    actor: currentAdmin.name,
    timestamp: new Date().toISOString(),
    ...event,
  });

  const updateSellerStatus = (sellerId: string, status: SellerAccountStatus, reason: string) => {
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller) return { success: false, message: 'Partner not found' };

    const prevStatus = seller.status;
    let nextKycStatus: SellerKycStatus | undefined = seller.kycStatus;
    let eventType: SellerActivityEvent['type'] = 'ADMIN_ACTION';
    let eventTitle = `Status changed to ${status.replace(/_/g, ' ')}`;

    if (status === 'APPROVED') {
      nextKycStatus = 'APPROVED';
      eventType = 'KYC_APPROVED';
      eventTitle = 'Partner Approved';
    } else if (status === 'REJECTED') {
      nextKycStatus = 'REJECTED';
      eventType = 'KYC_REJECTED';
      eventTitle = 'Partner Rejected';
    } else if (status === 'ACTIVE') {
      if (prevStatus === 'SUSPENDED') {
        eventType = 'STORE_UNSUSPENDED';
        eventTitle = 'Partner Unsuspended & Activated';
      } else {
        eventType = 'STORE_ACTIVATED';
        eventTitle = 'Store Activated';
      }
      if (!nextKycStatus || nextKycStatus === 'PENDING' || nextKycStatus === 'UNDER_REVIEW') {
        nextKycStatus = 'APPROVED';
      }
    } else if (status === 'INACTIVE' || status === 'PAUSED') {
      eventType = 'STORE_DEACTIVATED';
      eventTitle = 'Store Deactivated';
    } else if (status === 'SUSPENDED') {
      eventType = 'STORE_SUSPENDED';
      eventTitle = 'Store Suspended';
    } else if (status === 'KYC_PENDING') {
      nextKycStatus = 'CHANGES_REQUESTED';
      eventType = 'KYC_CHANGES_REQUESTED';
      eventTitle = 'KYC Changes Requested';
    }

    const event = activity(
      {
        type: eventType,
        title: eventTitle,
        description: `Status updated from ${prevStatus.replace(/_/g, ' ')} to ${status.replace(/_/g, ' ')}.${reason ? ` Note: ${reason}` : ''}`,
        reason: reason || undefined,
      },
      Math.random().toString(36).slice(2, 6)
    );

    write(
      sellerId,
      (s) => ({
        ...s,
        status,
        kycStatus: nextKycStatus,
        suspensionReason: status === 'SUSPENDED' ? reason : status === 'ACTIVE' ? undefined : s.suspensionReason,
        rejectionReason: status === 'REJECTED' ? reason : status === 'APPROVED' || status === 'ACTIVE' ? undefined : s.rejectionReason,
        kycChangeRequestNotes: status === 'KYC_PENDING' ? reason : status === 'APPROVED' ? undefined : s.kycChangeRequestNotes,
        activityHistory: [event, ...(s.activityHistory || [])],
      }),
      '/status',
      'PATCH',
      { status, reason }
    );
    return { success: true, message: `Partner ${seller.name} updated to ${status.replace(/_/g, ' ')}.` };
  };

  const updateSellerConfig = (sellerId: string, patch: Partial<MasterSellerRecord>) => {
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller) return { success: false, message: 'Partner not found' };
    const event = activity(
      {
        type: 'ADMIN_ACTION',
        title: 'Store Configuration Updated',
        description: `Updated store configuration settings (commission, hours, verticals, or serviceability).`,
      },
      'cfg'
    );
    write(sellerId, (s) => ({ ...s, ...patch, activityHistory: [event, ...(s.activityHistory || [])] }), '/config', 'PATCH', { patch });
    return { success: true, message: `Updated ${seller.name} configuration.` };
  };

  const updateSellerKycDocument = (sellerId: string, docId: string, status: SellerDocumentStatus, note?: string) => {
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller) return { success: false, message: 'Partner not found' };
    const doc = (seller.kycDocuments || []).find((d) => d.id === docId);
    if (!doc) return { success: false, message: 'Document not found' };

    const nowIso = new Date().toISOString();
    const finalNote =
      note?.trim() ||
      (status === 'APPROVED'
        ? `${doc.label} verified and approved.`
        : status === 'REJECTED'
        ? `${doc.label} rejected during compliance review.`
        : `Requested re-upload / changes for ${doc.label}.`);

    const updatedDocs: SellerKycDocumentRecord[] = (seller.kycDocuments || []).map((d) =>
      d.id === docId
        ? {
            ...d,
            status,
            rejectionReason: status === 'REJECTED' || status === 'CHANGES_REQUESTED' ? finalNote : undefined,
            history: [...d.history, { status, actor: currentAdmin.name, timestamp: nowIso, note: finalNote }],
          }
        : d
    );
    const hasRejected = updatedDocs.some((d) => d.status === 'REJECTED');
    const hasChangesReq = updatedDocs.some((d) => d.status === 'CHANGES_REQUESTED');
    const allApproved = updatedDocs.length > 0 && updatedDocs.every((d) => d.status === 'APPROVED');
    const derivedKycStatus: SellerKycStatus = allApproved
      ? 'APPROVED'
      : hasRejected
      ? 'REJECTED'
      : hasChangesReq
      ? 'CHANGES_REQUESTED'
      : 'UNDER_REVIEW';
    const fssaiDoc = updatedDocs.find((d) => d.code === 'FSSAI');
    const event = activity(
      {
        type: status === 'APPROVED' ? 'DOC_UPDATED' : status === 'REJECTED' ? 'KYC_REJECTED' : 'KYC_CHANGES_REQUESTED',
        title: `${doc.label}: ${status.replace(/_/g, ' ')}`,
        description: finalNote,
        reason: status !== 'APPROVED' ? finalNote : undefined,
      },
      'doc'
    );

    write(
      sellerId,
      (s) => ({
        ...s,
        kycDocuments: updatedDocs,
        kycStatus: derivedKycStatus,
        fssaiVerified: fssaiDoc ? fssaiDoc.status === 'APPROVED' : s.fssaiVerified,
        activityHistory: [event, ...(s.activityHistory || [])],
      }),
      `/kyc-documents/${encodeURIComponent(docId)}`,
      'PATCH',
      { status, note: finalNote }
    );
    return { success: true, message: `${doc.label} marked as ${status.replace(/_/g, ' ')}.` };
  };

  const requestSellerKycChanges = (sellerId: string, reason: string) => {
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller) return { success: false, message: 'Partner not found' };
    const event = activity({ type: 'KYC_CHANGES_REQUESTED', title: 'KYC Changes Requested', description: reason, reason }, 'kyc_chg');
    write(
      sellerId,
      (s) => ({
        ...s,
        kycStatus: 'CHANGES_REQUESTED',
        status: s.status === 'PENDING_APPROVAL' || s.status === 'KYC_UNDER_REVIEW' ? 'KYC_PENDING' : s.status,
        kycChangeRequestNotes: reason,
        activityHistory: [event, ...(s.activityHistory || [])],
      }),
      '/kyc-changes',
      'POST',
      { reason }
    );
    return { success: true, message: `KYC change request sent to ${seller.name}.` };
  };

  return { sellers, updateSellerStatus, updateSellerConfig, updateSellerKycDocument, requestSellerKycChanges };
}

/** The applications calls keep the server's `error` text and `code` (the review 409s explain themselves). */
function applicationError(error: unknown): { message: string; code?: string; status: number } {
  if (!(error instanceof ApiError)) return { message: 'Could not reach the server. Please try again.', status: 0 };
  const generic = error.message === SAVE_FAILED;
  const message =
    generic && error.status === 401
      ? 'Your session has expired. Please sign in again.'
      : generic && error.status === 403
      ? 'Your admin role does not allow this.'
      : error.message;
  return { message, code: error.code, status: error.status };
}

/**
 * Partner registrations (KYC applications) and the admin's decisions on them. Decisions are
 * server-first: the list changes only from the server's answer, and an error keeps the old state.
 */
export function useAdminApplications() {
  const enabled = useIsAdmin();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const query = useQuery(adminApplicationsQuery(enabled));
  const applications = enabled ? (query.data ?? NO_APPLICATIONS) : NO_APPLICATIONS;

  // A refresh already on its way would put the old record back, so it is cancelled first.
  const replaceApplication = useCallback(
    async (application: SellerApplication) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.adminApplications });
      queryClient.setQueryData<SellerApplication[]>(queryKeys.adminApplications, (list) =>
        (list ?? []).map((a) => (a.id === application.id ? application : a))
      );
    },
    [queryClient]
  );
  const appUrl = (id: string, rest: string) => `/api/admin/applications/${encodeURIComponent(id)}${rest}`;

  /** Reloads the applications; returns the fresh one for `applicationId` (opening a dossier). */
  const refreshApplications = useCallback(
    async (applicationId?: string) => {
      if (!enabled) return null;
      try {
        const fresh = await queryClient.fetchQuery({ ...adminApplicationsQuery(true), staleTime: 0 });
        return applicationId ? (fresh.find((a) => a.id === applicationId) ?? null) : null;
      } catch {
        return null;
      }
    },
    [enabled, queryClient]
  );

  /** Sends a decision; on success puts the returned application in the list, else reloads it. */
  const decide = async <T extends { application?: SellerApplication }>(url: string, body?: unknown) => {
    const data = await apiSend<T>(url, 'PATCH', body, SAVE_FAILED);
    if (data.application) await replaceApplication(data.application);
    else void queryClient.invalidateQueries({ queryKey: queryKeys.adminApplications });
    // An approval opens a store; the dashboard counts change too.
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary });
    return data;
  };

  const reviewApplication = async (applicationId: string, status: ApplicationStatus, notes: string) => {
    try {
      const { createdSeller } = await decide<{ application?: SellerApplication; createdSeller?: MasterSellerRecord }>(
        appUrl(applicationId, '/review'),
        { status, notes }
      );
      if (createdSeller) {
        queryClient.setQueryData<MasterSellerRecord[]>(queryKeys.adminSellers, (list) =>
          list ? [createdSeller, ...list.filter((s) => s.id !== createdSeller.id)] : list
        );
      }
      return { success: true, message: `Application marked as ${status.replace(/_/g, ' ').toLowerCase()}.`, createdSeller };
    } catch (error) {
      return { success: false, message: applicationError(error).message };
    }
  };

  const docDecision = async (applicationId: string, docCode: string, action: 'toggle' | 'reject', body?: unknown) => {
    try {
      await decide(appUrl(applicationId, `/docs/${encodeURIComponent(docCode)}/${action}`), body);
      return { success: true, message: 'Saved.' };
    } catch (error) {
      const e = applicationError(error);
      return { success: false, message: e.status === 404 ? 'This document has not been uploaded.' : e.message };
    }
  };
  const toggleApplicationDocVerified = (applicationId: string, docCode: string) => docDecision(applicationId, docCode, 'toggle');
  const rejectApplicationDoc = (applicationId: string, docCode: string, reason: string) =>
    docDecision(applicationId, docCode, 'reject', { reason });

  // Stable, so the preview fetches a link only when the shown document changes.
  const getApplicationDocumentLink = useCallback(
    async (applicationId: string, docCode: string) => {
      try {
        return await apiGet<{ url: string; expiresAt: string; fileName: string }>(
          appUrl(applicationId, `/documents/${encodeURIComponent(docCode)}/link`),
          SAVE_FAILED
        );
      } catch (error) {
        const e = applicationError(error);
        return { error: e.message, code: e.code };
      }
    },
    []
  );

  /** Saves the team's notes for helping a partner finish registering; true when saved. */
  const saveApplicationAssistNotes = async (applicationId: string, notes: string) => {
    try {
      const data = await apiSend<{ application?: SellerApplication }>(appUrl(applicationId, '/assist-notes'), 'PATCH', { notes }, SAVE_FAILED);
      if (!data.application) return false;
      await replaceApplication(data.application);
      reportApiError(null);
      return true;
    } catch (error) {
      reportApiError(applicationError(error).message);
      return false;
    }
  };

  return {
    applications,
    refreshApplications,
    reviewApplication,
    toggleApplicationDocVerified,
    rejectApplicationDoc,
    getApplicationDocumentLink,
    saveApplicationAssistNotes,
  };
}
