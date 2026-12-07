/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileWarning,
  PauseCircle,
  Phone,
  Play,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useAdminCoverage } from './queries/useAdminOps';
import { useCatalogMasters } from './queries/useCatalogMasters';
import { useAdminFinance } from './queries/useAdminFinance';
import { useAdminSellers } from './queries/useAdminPartners';
import { useAdminOrders } from './queries/useAdminOrders';
import { MasterSellerRecord } from '../../types/admin';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Pagination } from '../../components/data-display/Pagination';
import { PageHeader } from '../../components/layout/PageHeader';
import { VerticalBadge } from './components/VerticalBadge';
import { formatINR } from '../../utils/currency';
import { exportToCsv } from '../../utils/exportCsv';
import {
  KYC_STATUS_META,
  SELLER_STATUS_META,
  SellerDatePreset,
  computeSellerFinancialSummary,
  computeSellerOrderMetrics,
  getResolvedKycStatus,
  getSellerOrders,
  getSellerPayouts,
  getSellerRefunds,
  matchesSellerDateRange,
  sellerHasPendingDocuments,
} from './components/sellers/seller360Helpers';
import { Seller360Drawer } from './components/sellers/Seller360Drawer';
import {
  SellerGovernanceActionType,
  SellerGovernanceModal,
} from './components/sellers/SellerActionModals';

type StoreStatusFilterValue =
  | 'ALL'
  | 'ACTIVE'
  | 'INACTIVE_SUSPENDED'
  | 'PENDING_APPROVAL'
  | 'KYC_PENDING'
  | 'KYC_UNDER_REVIEW'
  | 'APPROVED'
  | 'INACTIVE'
  | 'SUSPENDED'
  | 'REJECTED';

type KycFilterValue =
  | 'ALL'
  | 'PENDING_ALL'
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'REJECTED';

type PerformanceFilterValue = 'ALL' | 'TOP_RATED' | 'HIGH_GMV' | 'NEEDS_ATTENTION';

const PAGE_SIZE = 25;

const formatShortDate = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const AdminSellerDirectoryView: React.FC = () => {
  const {
    hasPermission,
  } = useAdmin();
  const { serviceAreas } = useAdminCoverage();
  const { verticalConfigs } = useCatalogMasters();
  const { payouts, refundLedger } = useAdminFinance();
  const { sellers, updateSellerStatus, requestSellerKycChanges } = useAdminSellers();
  const { adminOrders: orders } = useAdminOrders();

  const canManage = hasPermission('SELLERS', 'manage');

  // Filter & pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [pincodeFilter, setPincodeFilter] = useState<string>('ALL');
  const [verticalFilter, setVerticalFilter] = useState<string>('ALL');
  const [kycFilter, setKycFilter] = useState<KycFilterValue>('ALL');
  const [statusFilter, setStatusFilter] = useState<StoreStatusFilterValue>('ALL');
  const [datePreset, setDatePreset] = useState<SellerDatePreset>('ALL');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [performanceFilter, setPerformanceFilter] = useState<PerformanceFilterValue>('ALL');
  const [pendingDocsOnly, setPendingDocsOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Active drawer, governance modal, and toast feedback
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [governanceTarget, setGovernanceTarget] = useState<{
    seller: MasterSellerRecord;
    action: SellerGovernanceActionType;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const selectedSeller = useMemo(
    () => (selectedSellerId ? sellers.find((s) => s.id === selectedSellerId) || null : null),
    [sellers, selectedSellerId]
  );

  // Precompute financial & order summary per seller from live state
  const sellerMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        displayOrders: number;
        totalSalesPaise: number;
        pendingSettlementPaise: number;
        kycStatus: ReturnType<typeof getResolvedKycStatus>;
        hasPendingDocs: boolean;
        pendingDocsCount: number;
      }
    >();

    for (const seller of sellers) {
      const sOrders = getSellerOrders(seller, orders);
      const sOrderIds = new Set(sOrders.map((o) => o.id));
      const sPayouts = getSellerPayouts(seller, payouts);
      const sRefunds = getSellerRefunds(seller, refundLedger, sOrderIds);
      const fin = computeSellerFinancialSummary(seller, sPayouts, sRefunds);
      const ordMetrics = computeSellerOrderMetrics(seller, sOrders);
      const pendingDocsCount = (seller.kycDocuments || []).filter(
        (d) => d.status === 'PENDING' || d.status === 'CHANGES_REQUESTED'
      ).length;

      map.set(seller.id, {
        displayOrders: ordMetrics.displayTotalOrders,
        totalSalesPaise: fin.totalSalesGmvPaise,
        pendingSettlementPaise: fin.pendingSettlementPaise + fin.processingSettlementPaise,
        kycStatus: getResolvedKycStatus(seller),
        hasPendingDocs: sellerHasPendingDocuments(seller),
        pendingDocsCount,
      });
    }

    return map;
  }, [sellers, orders, payouts, refundLedger]);

  // Dashboard KPI counts
  const kpiStats = useMemo(() => {
    let active = 0;
    let inactiveOrSuspended = 0;
    let pendingKyc = 0;
    let approved = 0;
    let rejected = 0;
    let withPendingDocs = 0;
    let pendingApproval = 0;
    let kycPendingStatus = 0;
    let kycUnderReviewStatus = 0;
    let inactiveOnly = 0;
    let suspendedOnly = 0;

    for (const s of sellers) {
      const kyc = getResolvedKycStatus(s);
      if (s.status === 'ACTIVE') active += 1;
      if (s.status === 'INACTIVE' || s.status === 'PAUSED') {
        inactiveOnly += 1;
        inactiveOrSuspended += 1;
      }
      if (s.status === 'SUSPENDED') {
        suspendedOnly += 1;
        inactiveOrSuspended += 1;
      }
      if (s.status === 'PENDING_APPROVAL') pendingApproval += 1;
      if (s.status === 'KYC_PENDING') kycPendingStatus += 1;
      if (s.status === 'KYC_UNDER_REVIEW') kycUnderReviewStatus += 1;
      if (s.status === 'REJECTED') rejected += 1;

      if (kyc === 'PENDING' || kyc === 'UNDER_REVIEW' || kyc === 'CHANGES_REQUESTED') {
        pendingKyc += 1;
      }
      if (kyc === 'APPROVED' || s.status === 'APPROVED' || s.status === 'ACTIVE') {
        approved += 1;
      }
      if (sellerHasPendingDocuments(s)) {
        withPendingDocs += 1;
      }
    }

    return {
      total: sellers.length,
      active,
      inactiveOrSuspended,
      pendingKyc,
      approved,
      rejected,
      withPendingDocs,
      pendingApproval,
      kycPendingStatus,
      kycUnderReviewStatus,
      inactiveOnly,
      suspendedOnly,
    };
  }, [sellers]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setPincodeFilter('ALL');
    setVerticalFilter('ALL');
    setKycFilter('ALL');
    setStatusFilter('ALL');
    setDatePreset('ALL');
    setCustomFrom('');
    setCustomTo('');
    setPerformanceFilter('ALL');
    setPendingDocsOnly(false);
    setCurrentPage(1);
  };

  const applyKpiFilter = (
    target:
      | 'TOTAL'
      | 'ACTIVE'
      | 'INACTIVE_SUSPENDED'
      | 'PENDING_KYC'
      | 'APPROVED'
      | 'REJECTED'
      | 'PENDING_DOCS'
  ) => {
    // Reset status/KYC/doc filters before applying the selected dashboard segment
    setStatusFilter('ALL');
    setKycFilter('ALL');
    setPendingDocsOnly(false);
    setCurrentPage(1);

    if (target === 'ACTIVE') setStatusFilter('ACTIVE');
    if (target === 'INACTIVE_SUSPENDED') setStatusFilter('INACTIVE_SUSPENDED');
    if (target === 'PENDING_KYC') setKycFilter('PENDING_ALL');
    if (target === 'APPROVED') setKycFilter('APPROVED');
    if (target === 'REJECTED') setStatusFilter('REJECTED');
    if (target === 'PENDING_DOCS') setPendingDocsOnly(true);
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      pincodeFilter !== 'ALL' ||
      verticalFilter !== 'ALL' ||
      kycFilter !== 'ALL' ||
      statusFilter !== 'ALL' ||
      datePreset !== 'ALL' ||
      performanceFilter !== 'ALL' ||
      pendingDocsOnly
  );

  // Filtered sellers list
  const filteredSellers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sellers.filter((s) => {
      const m = sellerMetricsMap.get(s.id);
      const kyc = m?.kycStatus || getResolvedKycStatus(s);
      const hasPendingDocs = m?.hasPendingDocs ?? sellerHasPendingDocuments(s);
      const totalSalesPaise = m?.totalSalesPaise ?? s.gmvPaise;
      const displayOrders = m?.displayOrders ?? s.totalOrders;

      if (q) {
        const matched =
          s.name.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.villageName.toLowerCase().includes(q);
        if (!matched) return false;
      }

      if (pincodeFilter !== 'ALL' && s.villageId !== pincodeFilter) return false;

      if (
        verticalFilter !== 'ALL' &&
        s.vertical !== verticalFilter &&
        !s.supportedVerticals?.includes(verticalFilter)
      ) {
        return false;
      }

      if (kycFilter !== 'ALL') {
        if (kycFilter === 'PENDING_ALL') {
          if (kyc !== 'PENDING' && kyc !== 'UNDER_REVIEW' && kyc !== 'CHANGES_REQUESTED') {
            return false;
          }
        } else if (kyc !== kycFilter) {
          return false;
        }
      }

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'INACTIVE_SUSPENDED') {
          if (s.status !== 'INACTIVE' && s.status !== 'PAUSED' && s.status !== 'SUSPENDED') {
            return false;
          }
        } else if (statusFilter === 'INACTIVE') {
          if (s.status !== 'INACTIVE' && s.status !== 'PAUSED') return false;
        } else if (s.status !== statusFilter) {
          return false;
        }
      }

      if (pendingDocsOnly && !hasPendingDocs) return false;

      if (!matchesSellerDateRange(s.joinedAt, datePreset, customFrom, customTo)) {
        return false;
      }

      if (performanceFilter === 'TOP_RATED' && s.rating < 4.7) return false;
      if (performanceFilter === 'HIGH_GMV' && totalSalesPaise < 2_500_000) return false; // >= ₹25,000
      if (
        performanceFilter === 'NEEDS_ATTENTION' &&
        !(
          (s.rating > 0 && s.rating < 4.5) ||
          displayOrders < 15 ||
          s.status === 'SUSPENDED' ||
          hasPendingDocs
        )
      ) {
        return false;
      }

      return true;
    });
  }, [
    sellers,
    sellerMetricsMap,
    searchQuery,
    pincodeFilter,
    verticalFilter,
    kycFilter,
    statusFilter,
    pendingDocsOnly,
    datePreset,
    customFrom,
    customTo,
    performanceFilter,
  ]);

  // Reset pagination whenever filtered count shrinks or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    pincodeFilter,
    verticalFilter,
    kycFilter,
    statusFilter,
    pendingDocsOnly,
    datePreset,
    customFrom,
    customTo,
    performanceFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredSellers.length / PAGE_SIZE));
  // An action or reload can shorten the list; never show a page past the end.
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSellers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSellers.slice(start, start + PAGE_SIZE);
  }, [filteredSellers, safePage]);

  // Governance modal submission
  const handleConfirmGovernance = (
    sellerId: string,
    action: SellerGovernanceActionType,
    reason: string
  ) => {
    let res: { success: boolean; message: string };
    switch (action) {
      case 'APPROVE':
        res = updateSellerStatus(sellerId, 'APPROVED', reason || 'Approved by Admin');
        break;
      case 'REJECT':
        res = updateSellerStatus(sellerId, 'REJECTED', reason);
        break;
      case 'REQUEST_KYC_CHANGES':
        res = requestSellerKycChanges(sellerId, reason);
        break;
      case 'ACTIVATE':
        res = updateSellerStatus(sellerId, 'ACTIVE', reason || 'Activated by Admin');
        break;
      case 'DEACTIVATE':
        res = updateSellerStatus(sellerId, 'INACTIVE', reason);
        break;
      case 'SUSPEND':
        res = updateSellerStatus(sellerId, 'SUSPENDED', reason);
        break;
      case 'UNSUSPEND':
        res = updateSellerStatus(sellerId, 'ACTIVE', reason);
        break;
    }
    if (res.success) {
      showFeedback(res.message);
      setGovernanceTarget(null);
    }
  };

  const openGovernanceModal = (
    seller: MasterSellerRecord,
    action: SellerGovernanceActionType
  ) => {
    setGovernanceTarget({ seller, action });
  };

  const handleExportSellersCsv = () => {
    exportToCsv(
      `grambazaar_sellers_360_${new Date().toISOString().split('T')[0]}`,
      [
        { header: 'Partner ID', accessor: (s) => s.id },
        { header: 'Shop / Partner Name', accessor: (s) => s.name },
        { header: 'Owner Name', accessor: (s) => s.ownerName },
        { header: 'Phone Number', accessor: (s) => s.phone },
        { header: 'City / Locality', accessor: (s) => s.villageName },
        { header: 'Pincode', accessor: (s) => s.pinCode ?? s.villageId },
        {
          header: 'Business Category / Vertical',
          accessor: (s) => (s.supportedVerticals || [s.vertical]).join(' | '),
        },
        { header: 'Registration Date', accessor: (s) => formatShortDate(s.joinedAt) },
        {
          header: 'KYC Status',
          accessor: (s) => KYC_STATUS_META[getResolvedKycStatus(s)].label,
        },
        {
          header: 'Store Status',
          accessor: (s) => SELLER_STATUS_META[s.status]?.label || s.status,
        },
        {
          header: 'Total Orders',
          accessor: (s) => sellerMetricsMap.get(s.id)?.displayOrders ?? s.totalOrders,
        },
        {
          header: 'Total Sales (INR)',
          accessor: (s) =>
            ((sellerMetricsMap.get(s.id)?.totalSalesPaise ?? s.gmvPaise) / 100).toFixed(2),
        },
        {
          header: 'Pending Settlement (INR)',
          accessor: (s) =>
            ((sellerMetricsMap.get(s.id)?.pendingSettlementPaise ?? 0) / 100).toFixed(2),
        },
        { header: 'Rating', accessor: (s) => (s.rating > 0 ? s.rating.toFixed(1) : 'New') },
      ],
      filteredSellers
    );
  };

  // Determine the most relevant primary governance button for a row based on current status
  const renderPrimaryRowAction = (seller: MasterSellerRecord, size: 'sm' | 'md' = 'sm') => {
    if (!canManage) return null;

    if (
      seller.status === 'PENDING_APPROVAL' ||
      seller.status === 'KYC_PENDING' ||
      seller.status === 'KYC_UNDER_REVIEW'
    ) {
      return (
        <Button
          variant="primary"
          size={size}
          onClick={() => openGovernanceModal(seller, 'APPROVE')}
          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
        >
          Approve
        </Button>
      );
    }

    if (seller.status === 'APPROVED' || seller.status === 'INACTIVE' || seller.status === 'PAUSED') {
      return (
        <Button
          variant="secondary"
          size={size}
          onClick={() => openGovernanceModal(seller, 'ACTIVATE')}
          leftIcon={<Play className="w-3.5 h-3.5" />}
        >
          Activate
        </Button>
      );
    }

    if (seller.status === 'SUSPENDED') {
      return (
        <Button
          variant="secondary"
          size={size}
          onClick={() => openGovernanceModal(seller, 'UNSUSPEND')}
          leftIcon={<RefreshCcw className="w-3.5 h-3.5" />}
        >
          Unsuspend
        </Button>
      );
    }

    if (seller.status === 'ACTIVE') {
      return (
        <Button
          variant="destructive"
          size={size}
          onClick={() => openGovernanceModal(seller, 'SUSPEND')}
          leftIcon={<Ban className="w-3.5 h-3.5" />}
        >
          Suspend
        </Button>
      );
    }

    // REJECTED -> allow re-approval if re-evaluated
    return (
      <Button
        variant="secondary"
        size={size}
        onClick={() => openGovernanceModal(seller, 'APPROVE')}
        leftIcon={<UserCheck className="w-3.5 h-3.5" />}
      >
        Re-Approve
      </Button>
    );
  };

  const kpiCards = [
    {
      key: 'TOTAL' as const,
      label: 'Total Partners',
      value: kpiStats.total,
      sub: 'All registered merchants',
      icon: Store,
      iconBg: 'bg-brand-soft text-brand-ink',
      active:
        statusFilter === 'ALL' && kycFilter === 'ALL' && !pendingDocsOnly,
    },
    {
      key: 'ACTIVE' as const,
      label: 'Active Partners',
      value: kpiStats.active,
      sub: 'Live & taking orders',
      icon: CheckCircle2,
      iconBg: 'bg-success-soft text-success',
      active: statusFilter === 'ACTIVE' && kycFilter === 'ALL' && !pendingDocsOnly,
    },
    {
      key: 'INACTIVE_SUSPENDED' as const,
      label: 'Inactive / Suspended',
      value: kpiStats.inactiveOrSuspended,
      sub: `${kpiStats.inactiveOnly} inactive • ${kpiStats.suspendedOnly} suspended`,
      icon: PauseCircle,
      iconBg: 'bg-surface-muted text-ink-muted',
      active: statusFilter === 'INACTIVE_SUSPENDED',
    },
    {
      key: 'PENDING_KYC' as const,
      label: 'Pending KYC',
      value: kpiStats.pendingKyc,
      sub: 'Awaiting verification',
      icon: Clock,
      iconBg: 'bg-warning-soft text-warning',
      active: kycFilter === 'PENDING_ALL',
    },
    {
      key: 'APPROVED' as const,
      label: 'Approved Partners',
      value: kpiStats.approved,
      sub: 'KYC verified stores',
      icon: ShieldCheck,
      iconBg: 'bg-info-soft text-info',
      active: kycFilter === 'APPROVED' && statusFilter === 'ALL',
    },
    {
      key: 'REJECTED' as const,
      label: 'Rejected Partners',
      value: kpiStats.rejected,
      sub: 'Failed compliance review',
      icon: XCircle,
      iconBg: 'bg-error-soft text-error',
      active: statusFilter === 'REJECTED',
    },
    {
      key: 'PENDING_DOCS' as const,
      label: 'Pending Documents',
      value: kpiStats.withPendingDocs,
      sub: 'Docs needing review',
      icon: FileWarning,
      iconBg: 'bg-warning-soft text-warning',
      active: pendingDocsOnly,
    },
  ];

  const advancedFilterCount =
    [pincodeFilter, verticalFilter, kycFilter, statusFilter, datePreset, performanceFilter].filter(
      (v) => v !== 'ALL'
    ).length + (pendingDocsOnly ? 1 : 0);

  const selectClass =
    'w-full h-10 px-3 bg-page border border-line rounded-xl text-xs font-semibold text-ink outline-none focus:border-brand cursor-pointer';

  const initialsOf = (seller: MasterSellerRecord) =>
    seller.logoInitials ||
    seller.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="space-y-5 animate-fade-in text-left">
      <PageHeader
        title="Partners"
        description="Every partner store. Open one for its Partner 360° profile, or act on it from the row."
        badge={
          kpiStats.withPendingDocs > 0 ? (
            <Badge variant="warning" size="sm" dot>
              {kpiStats.withPendingDocs} with documents to check
            </Badge>
          ) : undefined
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportSellersCsv}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>
        }
      />

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className="px-4 py-3 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-success shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-10 px-2 text-success-ink text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Figure tiles double as the status filters (laptop; phones search first) */}
      <div className="hidden md:grid grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7 gap-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              aria-pressed={card.active}
              onClick={() => applyKpiFilter(card.key)}
              className={`text-left bg-card rounded-2xl border p-4 shadow-xs transition-colors cursor-pointer flex flex-col justify-between gap-2 hover:border-brand/60 ${
                card.active ? 'border-brand ring-2 ring-brand/15' : 'border-line'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink-muted leading-tight">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-ink leading-none tabular-nums">{card.value}</p>
                <p className="text-xs text-ink-muted mt-1.5 truncate">{card.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-card rounded-2xl border border-line shadow-xs">
        <div className="p-4 space-y-3 border-b border-line">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search partners"
                placeholder="Shop name, owner, mobile or partner ID…"
                className="w-full h-10 pl-10 pr-4 bg-page border border-line rounded-xl text-base sm:text-xs text-ink outline-none focus:border-brand focus:bg-card"
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            >
              Filters{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
            </Button>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearAllFilters} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
                Clear
              </Button>
            )}
            <span className="text-xs text-ink-muted ml-auto tabular-nums">
              {filteredSellers.length} of {sellers.length}
            </span>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              <select aria-label="Filter by store status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StoreStatusFilterValue)} className={selectClass}>
                <option value="ALL">All store statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE_SUSPENDED">Inactive / Suspended</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="KYC_PENDING">KYC Pending</option>
                <option value="KYC_UNDER_REVIEW">KYC Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="INACTIVE">Inactive / Paused</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <select aria-label="Filter by KYC status" value={kycFilter} onChange={(e) => setKycFilter(e.target.value as KycFilterValue)} className={selectClass}>
                <option value="ALL">All KYC statuses</option>
                <option value="PENDING_ALL">All pending KYC</option>
                <option value="PENDING">KYC Pending</option>
                <option value="UNDER_REVIEW">KYC Under Review</option>
                <option value="CHANGES_REQUESTED">Requires Changes</option>
                <option value="APPROVED">KYC Approved</option>
                <option value="REJECTED">KYC Rejected</option>
              </select>
              <select aria-label="Filter by shop pincode" value={pincodeFilter} onChange={(e) => setPincodeFilter(e.target.value)} className={selectClass}>
                <option value="ALL">All pincodes</option>
                {serviceAreas.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by vertical" value={verticalFilter} onChange={(e) => setVerticalFilter(e.target.value)} className={selectClass}>
                <option value="ALL">All verticals</option>
                {verticalConfigs.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by registration date" value={datePreset} onChange={(e) => setDatePreset(e.target.value as SellerDatePreset)} className={selectClass}>
                <option value="ALL">Joined: any time</option>
                <option value="7D">Joined last 7 days</option>
                <option value="30D">Joined last 30 days</option>
                <option value="90D">Joined last 90 days</option>
                <option value="CUSTOM">Custom date range</option>
              </select>
              <select aria-label="Filter by partner performance" value={performanceFilter} onChange={(e) => setPerformanceFilter(e.target.value as PerformanceFilterValue)} className={selectClass}>
                <option value="ALL">Performance: all partners</option>
                <option value="TOP_RATED">Top rated (4.7★+)</option>
                <option value="HIGH_GMV">High sales (₹25,000+)</option>
                <option value="NEEDS_ATTENTION">Needs attention</option>
              </select>
              <label className="inline-flex items-center gap-2 px-3 h-10 rounded-xl border border-line bg-page text-xs font-semibold text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pendingDocsOnly}
                  onChange={(e) => setPendingDocsOnly(e.target.checked)}
                  className="w-4 h-4 accent-brand cursor-pointer"
                />
                Documents to check only
              </label>
              {datePreset === 'CUSTOM' && (
                <div className="flex items-center gap-2 flex-wrap text-xs text-ink-muted">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <input type="date" aria-label="Joined from" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-10 px-2.5 bg-page border border-line rounded-xl text-xs text-ink outline-none focus:border-brand" />
                  to
                  <input type="date" aria-label="Joined to" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-10 px-2.5 bg-page border border-line rounded-xl text-xs text-ink outline-none focus:border-brand" />
                </div>
              )}
            </div>
          )}
        </div>

        {filteredSellers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Store className="w-7 h-7" />}
              title={sellers.length === 0 ? 'No partners yet' : 'No partners match'}
              description={
                sellers.length === 0
                  ? 'Approved partner registrations appear here.'
                  : 'Try another search or clear the filters.'
              }
              actionText={hasActiveFilters ? 'Clear filters' : undefined}
              onAction={hasActiveFilters ? clearAllFilters : undefined}
            />
          </div>
        ) : (
          <>
            {/* Laptop table: fits 1280 px with the sidebar open */}
            <div className="hidden md:block overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-3 px-4">Partner</th>
                    <th className="py-3 px-3">Owner</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Orders</th>
                    <th className="py-3 px-3 text-right">Sales</th>
                    <th className="py-3 pl-1 pr-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginatedSellers.map((seller) => {
                    const m = sellerMetricsMap.get(seller.id);
                    const kycMeta = KYC_STATUS_META[m?.kycStatus || getResolvedKycStatus(seller)];
                    const statusMeta = SELLER_STATUS_META[seller.status] || {
                      label: seller.status,
                      variant: 'neutral' as const,
                    };
                    const verts = seller.supportedVerticals?.length ? seller.supportedVerticals : [seller.vertical];
                    const pendingDocsCount = m?.pendingDocsCount ?? 0;

                    return (
                      <tr
                        key={seller.id}
                        onClick={() => setSelectedSellerId(seller.id)}
                        className="hover:bg-page transition-colors cursor-pointer group"
                      >
                        <td className="py-2.5 px-4 max-w-[210px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 bg-brand-soft text-brand-ink">
                              {initialsOf(seller)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink group-hover:text-brand-ink transition-colors truncate" title={seller.name}>
                                {seller.name}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                <VerticalBadge vertical={verts[0]} />
                                {verts.length > 1 && <span className="text-xs text-ink-muted">+{verts.length - 1}</span>}
                                <span className="text-xs font-mono text-ink-muted truncate">{seller.id}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 max-w-[160px]">
                          <p className="font-medium text-ink truncate" title={seller.ownerName}>
                            {seller.ownerName}
                          </p>
                          <p className="text-xs text-ink-muted tabular-nums truncate">{seller.phone}</p>
                        </td>
                        <td className="py-2.5 px-3 max-w-[140px]">
                          <p className="font-semibold text-ink truncate">{seller.villageName}</p>
                          <p className="text-xs text-ink-muted tabular-nums">{seller.pinCode}</p>
                        </td>
                        <td className="py-2.5 px-3 w-[170px]">
                          <Badge variant={statusMeta.variant} size="sm" dot className="whitespace-nowrap">
                            {statusMeta.label}
                          </Badge>
                          <p
                            className={`text-xs mt-1 ${
                              pendingDocsCount > 0 || kycMeta.variant === 'warning'
                                ? 'font-semibold text-warning-ink'
                                : kycMeta.variant === 'error'
                                ? 'font-semibold text-error-ink'
                                : 'text-ink-muted'
                            }`}
                          >
                            {kycMeta.label}
                            {pendingDocsCount > 0 &&
                              ` · ${pendingDocsCount} doc${pendingDocsCount > 1 ? 's' : ''} to check`}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-ink tabular-nums">
                          {m?.displayOrders ?? seller.totalOrders}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-ink tabular-nums whitespace-nowrap">
                          {formatINR(m?.totalSalesPaise ?? seller.gmvPaise)}
                        </td>
                        <td className="py-2.5 pl-1 pr-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            {renderPrimaryRowAction(seller)}
                            <button
                              type="button"
                              onClick={() => setSelectedSellerId(seller.id)}
                              aria-label={`Open Partner 360° for ${seller.name}`}
                              title="Open Partner 360°"
                              className="inline-flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phone cards: store and status first, then owner (with Call) and the row action */}
            <ul className="md:hidden divide-y divide-line">
              {paginatedSellers.map((seller) => {
                const m = sellerMetricsMap.get(seller.id);
                const kycMeta = KYC_STATUS_META[m?.kycStatus || getResolvedKycStatus(seller)];
                const statusMeta = SELLER_STATUS_META[seller.status] || {
                  label: seller.status,
                  variant: 'neutral' as const,
                };
                const rowAction = renderPrimaryRowAction(seller, 'md');

                return (
                  <li key={seller.id} className="p-4 space-y-3">
                    <button
                      type="button"
                      onClick={() => setSelectedSellerId(seller.id)}
                      className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 bg-brand-soft text-brand-ink">
                          {initialsOf(seller)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-ink [overflow-wrap:anywhere]">{seller.name}</span>
                          <span className="block text-xs text-ink-muted truncate">
                            {seller.ownerName} · {seller.villageName} {seller.pinCode}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0">
                        <Badge variant={statusMeta.variant} size="sm" dot>
                          {statusMeta.label}
                        </Badge>
                      </span>
                    </button>

                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <Badge variant={kycMeta.variant} size="sm">
                        {kycMeta.label}
                      </Badge>
                      <span className="tabular-nums">
                        {m?.displayOrders ?? seller.totalOrders} orders · {formatINR(m?.totalSalesPaise ?? seller.gmvPaise)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {seller.phone ? (
                        <a
                          href={`tel:${seller.phone}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card text-sm font-semibold text-ink active:scale-[0.97] transition-[scale] duration-[var(--tz-dur-fast)]"
                        >
                          <Phone className="w-4 h-4" />
                          Call partner
                        </a>
                      ) : (
                        <span />
                      )}
                      {rowAction ? (
                        <div className="grid">{rowAction}</div>
                      ) : (
                        <Button variant="secondary" onClick={() => setSelectedSellerId(seller.id)}>
                          Open
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <Pagination
              inCard
              currentPage={safePage}
              totalPages={totalPages}
              totalRecords={filteredSellers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {/* SECTION 3 — Seller 360° Profile Drawer (8 Tabs) */}
      <Seller360Drawer
        seller={selectedSeller}
        isOpen={Boolean(selectedSeller)}
        onClose={() => setSelectedSellerId(null)}
        onTriggerGovernanceAction={openGovernanceModal}
        onShowFeedback={showFeedback}
      />

      {/* SECTION 4 — Seller Governance Confirmation Modal */}
      <SellerGovernanceModal
        seller={governanceTarget?.seller || null}
        action={governanceTarget?.action || null}
        isOpen={Boolean(governanceTarget)}
        onClose={() => setGovernanceTarget(null)}
        onConfirm={handleConfirmGovernance}
      />
    </div>
  );
};
