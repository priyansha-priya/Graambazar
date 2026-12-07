/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle,
  ChevronRight,
  Clock,
  Eye,
  IndianRupee,
  Receipt,
  Search,
  ShieldCheck,
  Star,
  Store,
  UserCheck,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useAdminAuditLogs, useAdminCoverage } from './queries/useAdminOps';
import { useEngagement } from './queries/useEngagement';
import { useCatalogMasters } from './queries/useCatalogMasters';
import { useAdminFinance } from './queries/useAdminFinance';
import { useAdminCustomers } from './queries/useAdminCustomers';
import { useAdminApplications, useAdminSellers } from './queries/useAdminPartners';
import { useAdminProducts } from './queries/useAdminProducts';
import { useAdminOrders } from './queries/useAdminOrders';
import { MasterSellerRecord } from '../../types/admin';
import { Order } from '../../types/order';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { KPICard } from '../../components/data-display/KPICard';
import { PageHeader } from '../../components/layout/PageHeader';
import { adminPath } from '../../routing/routes';
import { VerticalBadge } from './components/VerticalBadge';
import { formatINR } from '../../utils/currency';
import { AdminViewType } from '../../components/layout/AdminSidebar';
import { AdminOrderDetailDrawer } from './components/AdminOrderDetailDrawer';
import { Seller360Drawer } from './components/sellers/Seller360Drawer';
import {
  SellerGovernanceActionType,
  SellerGovernanceModal,
} from './components/sellers/SellerActionModals';
import { SELLER_STATUS_META } from './components/sellers/seller360Helpers';
import {
  DashboardDatePreset,
  buildDashboardActivityFeed,
  computeDashboardKpis,
  computePendingAdminAlerts,
  computeTopSellers,
  computeTopSellingProducts,
  computeVerticalOverview,
  computeServiceAreaSalesOverview,
} from './components/dashboard/dashboardHelpers';
import { DashboardTrendsSection } from './components/dashboard/DashboardTrendsSection';
import {
  PlatformRevenueOverviewCard,
  RecentOrdersWidget,
  TopSellingProductsWidget,
  ServiceAreaSalesOverviewWidget,
} from './components/dashboard/DashboardPerformanceWidgets';
import {
  PendingAdminActionsWidget,
  RecentActivityFeedWidget,
} from './components/dashboard/DashboardAttentionAndActivity';

interface AdminDashboardViewProps {
  onNavigate: (view: AdminViewType) => void;
}

interface DashboardKpiTile {
  label: string;
  value: string | number;
  helper: string;
  badgeText?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  targetView: AdminViewType;
  actionLabel: string;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const {
    currentAdmin,
    pendingProductsCount,
    openSupportCasesCount,
  } = useAdmin();
  const { auditLogs } = useAdminAuditLogs();
  const { serviceAreas } = useAdminCoverage();
  const { reviews } = useEngagement();
  const { verticalConfigs, categories } = useCatalogMasters();
  const { payouts, paymentTransactions, refundLedger } = useAdminFinance();
  const { customers } = useAdminCustomers();
  const { sellers, updateSellerStatus, requestSellerKycChanges } = useAdminSellers();
  const { applications } = useAdminApplications();
  const { products } = useAdminProducts();
  const { adminOrders: orders, adminCancelOrder, recordOrderReturn, processOrderRefund } = useAdminOrders();

  // Dynamic Trend Date Filter state (default Last 7 Days for real live orders)
  const [datePreset, setDatePreset] = useState<DashboardDatePreset>('7D');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Reusable detail drawers (zero duplicate order/seller detail systems)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [governanceTarget, setGovernanceTarget] = useState<{
    seller: MasterSellerRecord;
    action: SellerGovernanceActionType;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const selectedOrder: Order | null = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const selectedSeller: MasterSellerRecord | null = useMemo(
    () => (selectedSellerId ? sellers.find((s) => s.id === selectedSellerId) || null : null),
    [sellers, selectedSellerId]
  );

  // All business metrics computed dynamically from live context state
  const kpis = useMemo(
    () =>
      computeDashboardKpis({
        sellers,
        orders,
        customers,
        products,
        serviceAreas,
        payouts,
        paymentTransactions,
        refundLedger,
        applications,
      }),
    [
      sellers,
      orders,
      customers,
      products,
      serviceAreas,
      payouts,
      paymentTransactions,
      refundLedger,
      applications,
    ]
  );

  const verticalOverview = useMemo(
    () => computeVerticalOverview(verticalConfigs, sellers, products, orders),
    [verticalConfigs, sellers, products, orders]
  );

  const topSellers = useMemo(
    () => computeTopSellers(sellers, orders, products, payouts, refundLedger),
    [sellers, orders, products, payouts, refundLedger]
  );

  const topSellingProducts = useMemo(
    () => computeTopSellingProducts(orders, products, categories, 5),
    [orders, products, categories]
  );

  const serviceAreaSales = useMemo(
    () => computeServiceAreaSalesOverview(serviceAreas, sellers, orders, customers),
    [serviceAreas, sellers, orders, customers]
  );

  const pendingAlerts = useMemo(
    () =>
      computePendingAdminAlerts({
        kpis,
        pendingProductsCount,
        openSupportCasesCount,
        applicationsInReview: applications.filter((a) => a.status === 'PENDING_REVIEW').length,
        reviews,
      }),
    [kpis, pendingProductsCount, openSupportCasesCount, applications, reviews]
  );

  const recentActivities = useMemo(
    () =>
      buildDashboardActivityFeed({
        orders,
        sellers,
        products,
        paymentTransactions,
        payouts,
        refundLedger,
        auditLogs,
        limit: 30,
      }),
    [orders, sellers, products, paymentTransactions, payouts, refundLedger, auditLogs]
  );

  const activeVerticalsCount = verticalConfigs.filter((v) => v.isEnabled).length;
  const foodSellers = sellers.filter((s) => s.vertical === 'FOOD');
  const foodFssaiRate = foodSellers.length
    ? Math.round((foodSellers.filter((s) => s.fssaiVerified).length / foodSellers.length) * 100)
    : 100;
  const activeSellerPct =
    kpis.totalSellers > 0
      ? Math.round((kpis.activeSellers / kpis.totalSellers) * 100)
      : 0;

  // The figures an admin checks first; the rest lives on each screen.
  const keyTiles: DashboardKpiTile[] = [
    {
      label: "Today's orders",
      value: kpis.todaysOrders.toLocaleString('en-IN'),
      helper: `${kpis.totalOrders.toLocaleString('en-IN')} orders in all`,
      icon: CalendarClock,
      iconBg: 'bg-info-soft text-info',
      targetView: 'ORDERS',
      actionLabel: 'Orders',
    },
    {
      label: 'Orders in progress',
      value: kpis.pendingOrders.toLocaleString('en-IN'),
      helper: `${kpis.cancelledOrders.toLocaleString('en-IN')} cancelled or failed`,
      icon: Clock,
      iconBg: 'bg-warning-soft text-warning',
      targetView: 'ORDERS',
      actionLabel: 'Orders',
    },
    {
      label: 'Total GMV',
      value: formatINR(kpis.totalGmvPaise),
      helper: 'Gross sales',
      icon: IndianRupee,
      iconBg: 'bg-brand-soft text-brand-ink',
      targetView: 'PAYOUTS',
      actionLabel: 'Finance',
    },
    {
      label: 'Commission revenue',
      value: formatINR(kpis.finance.totalCommissionPaise),
      helper: `Net earnings ${formatINR(kpis.finance.netPlatformEarningsPaise)}`,
      icon: Receipt,
      iconBg: 'bg-brand-soft text-brand-ink',
      targetView: 'PAYOUTS',
      actionLabel: 'Finance',
    },
    {
      label: 'Active partners',
      value: kpis.activeSellers.toLocaleString('en-IN'),
      badgeText: `${activeSellerPct}% live`,
      helper: `${kpis.totalSellers.toLocaleString('en-IN')} registered`,
      icon: Store,
      iconBg: 'bg-success-soft text-success',
      targetView: 'SELLERS',
      actionLabel: 'Partners',
    },
    {
      label: 'Active customers',
      value: kpis.activeCustomers.toLocaleString('en-IN'),
      helper: `${kpis.totalCustomers.toLocaleString('en-IN')} registered`,
      icon: UserCheck,
      iconBg: 'bg-success-soft text-success',
      targetView: 'CUSTOMERS',
      actionLabel: 'Customers',
    },
  ];

  // Find an order, partner or customer straight from the dashboard (the first phone task).
  const query = searchQuery.trim().toLowerCase();
  const orderMatches = useMemo(
    () =>
      query.length < 2
        ? []
        : orders
            .filter(
              (o) =>
                o.orderNumber.toLowerCase().includes(query) ||
                o.customerName.toLowerCase().includes(query) ||
                (o.customerPhone || '').includes(query)
            )
            .slice(0, 5),
    [orders, query]
  );
  const partnerMatches = useMemo(
    () =>
      query.length < 2
        ? []
        : sellers
            .filter(
              (s) =>
                s.name.toLowerCase().includes(query) ||
                s.ownerName.toLowerCase().includes(query) ||
                (s.phone || '').includes(query)
            )
            .slice(0, 5),
    [sellers, query]
  );

  // Governance modal submission (for actions triggered inside Seller360Drawer)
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

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Dashboard"
        description={`${activeVerticalsCount} live sections · ${kpis.activeServiceAreas} active service areas`}
      />

      {feedback && (
        <div
          role="status"
          className="p-3.5 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center justify-between gap-2"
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

      <PendingAdminActionsWidget alerts={pendingAlerts} onNavigate={onNavigate} />

      <section className="bg-card rounded-2xl border border-line p-4 shadow-xs space-y-3">
        <label htmlFor="dashboard-search" className="block text-sm font-bold text-ink">
          Find an order, partner or customer
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="dashboard-search"
            type="search"
            inputMode="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Order number, name or phone…"
            className="w-full h-10 pointer-coarse:h-11 pl-10 pr-4 bg-page border border-line rounded-xl text-base sm:text-xs text-ink outline-none focus:border-brand focus:bg-card"
          />
        </div>
        {query.length >= 2 && (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Orders</h3>
              {orderMatches.length === 0 ? (
                <p className="text-xs text-ink-muted py-2">No orders match.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {orderMatches.map((o) => (
                    <li key={o.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(o.id)}
                        className="w-full min-h-10 pointer-coarse:min-h-11 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-page"
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-ink">{o.orderNumber}</span>
                          <span className="block text-xs text-ink-muted truncate">
                            {o.customerName} · {o.sellerName}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 shrink-0 text-xs font-bold text-ink tabular-nums">
                          {formatINR(o.totalPaise)}
                          <ChevronRight className="w-4 h-4 text-ink-subtle" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Partners</h3>
              {partnerMatches.length === 0 ? (
                <p className="text-xs text-ink-muted py-2">No partners match.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {partnerMatches.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedSellerId(s.id)}
                        className="w-full min-h-10 pointer-coarse:min-h-11 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-page"
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-ink truncate">{s.name}</span>
                          <span className="block text-xs text-ink-muted truncate">
                            {s.ownerName} · {s.phone}
                          </span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-ink-subtle shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate(adminPath('CUSTOMERS'), { state: { q: searchQuery.trim() } })}
              className="md:col-span-2 min-h-10 pointer-coarse:min-h-11 px-3 rounded-xl border border-line bg-page text-xs font-bold text-brand-ink flex items-center justify-between gap-2 cursor-pointer hover:border-line-strong"
            >
              <span className="truncate">Search customers for “{searchQuery.trim()}”</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3">
        {keyTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <KPICard
              key={tile.label}
              title={tile.label}
              value={tile.value}
              badgeText={tile.badgeText}
              helperText={tile.helper}
              icon={<Icon className="w-4 h-4" />}
              iconBgClass={tile.iconBg}
              size="sm"
              onClick={() => onNavigate(tile.targetView)}
              actionLabel={tile.actionLabel}
            />
          );
        })}
      </div>

      <DashboardTrendsSection
        orders={orders}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        customFrom={customFrom}
        onCustomFromChange={setCustomFrom}
        customTo={customTo}
        onCustomToChange={setCustomTo}
      />

      <RecentOrdersWidget
        orders={orders}
        onSelectOrder={(order) => setSelectedOrderId(order.id)}
        onViewAll={() => onNavigate('ORDERS')}
      />

      {/* Top partners and top products sit side by side only on wide screens */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 items-start">
        <section className="2xl:col-span-7 bg-card rounded-2xl border border-line p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-bold text-ink">Top Partners Performance</h2>
              <p className="text-xs text-ink-muted">
                Ranked by total sales &amp; orders — click any partner to open their Partner 360° profile
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('SELLERS')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              View All
            </Button>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto scroll-shadow-x">
            <table className="w-full text-xs text-left">
              <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-y border-line">
                <tr>
                  <th className="py-3 px-3">Partner Name</th>
                  <th className="py-3 px-2.5 text-right">Orders</th>
                  <th className="py-3 px-2.5 text-right">Total Sales</th>
                  <th className="py-3 px-2.5 text-center">Rating</th>
                  <th className="py-3 px-2.5 text-right">Active SKUs</th>
                  <th className="py-3 px-2.5">Status</th>
                  <th className="py-3 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {topSellers.slice(0, 6).map((row) => {
                  const { seller } = row;
                  const statusMeta = SELLER_STATUS_META[seller.status] || {
                    label: seller.status,
                    variant: 'neutral' as const,
                  };
                  return (
                    <tr
                      key={seller.id}
                      onClick={() => setSelectedSellerId(seller.id)}
                      className="hover:bg-page transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-3">
                        <p className="font-bold text-ink group-hover:text-brand-ink transition-colors">
                          {seller.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {seller.villageName} • {seller.ownerName}
                        </p>
                      </td>
                      <td className="py-3 px-2.5 text-right font-bold text-ink tabular-nums">
                        {row.totalOrders}
                      </td>
                      <td className="py-3 px-2.5 text-right font-bold text-ink tabular-nums whitespace-nowrap">
                        {formatINR(row.totalSalesPaise)}
                      </td>
                      <td className="py-3 px-2.5 text-center whitespace-nowrap">
                        {row.avgRating > 0 ? (
                          <span className="inline-flex items-center gap-1 font-bold text-ink bg-warning-soft border border-warning-line/70 px-2 py-0.5 rounded-full text-xs">
                            <Star className="w-3 h-3 fill-accent text-accent-ink" />
                            {row.avgRating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-muted">New</span>
                        )}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums whitespace-nowrap">
                        <span className="font-bold text-ink">{row.activeProductCount}</span>
                        <span className="text-ink-muted"> / {row.totalProductCount}</span>
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <Badge variant={statusMeta.variant} size="sm" dot>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td
                        className="py-3 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSellerId(seller.id)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          360°
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Seller Cards */}
          <div className="md:hidden space-y-2.5">
            {topSellers.slice(0, 6).map((row) => {
              const { seller } = row;
              const statusMeta = SELLER_STATUS_META[seller.status] || {
                label: seller.status,
                variant: 'neutral' as const,
              };
              return (
                <button
                  key={seller.id}
                  type="button"
                  onClick={() => setSelectedSellerId(seller.id)}
                  className="w-full text-left p-3.5 rounded-xl border border-line bg-page hover:border-brand/60 transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{seller.name}</p>
                      <p className="text-xs text-ink-muted">
                        {seller.villageName} • {seller.ownerName}
                      </p>
                    </div>
                    <Badge variant={statusMeta.variant} size="sm" dot>
                      {statusMeta.label}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-line text-center">
                    <div>
                      <p className="text-xs text-ink-muted">Orders</p>
                      <p className="text-xs font-bold text-ink">{row.totalOrders}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Sales</p>
                      <p className="text-xs font-bold text-ink">
                        {formatINR(row.totalSalesPaise)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Rating</p>
                      <p className="text-xs font-bold text-ink">
                        {row.avgRating > 0 ? `★ ${row.avgRating.toFixed(1)}` : 'New'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Active SKUs</p>
                      <p className="text-xs font-bold text-ink">{row.activeProductCount}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div className="2xl:col-span-5">
          <TopSellingProductsWidget
            products={topSellingProducts}
            onViewAll={() => onNavigate('PRODUCTS')}
          />
        </div>
      </div>

      <PlatformRevenueOverviewCard finance={kpis.finance} onNavigate={onNavigate} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <ServiceAreaSalesOverviewWidget
          serviceAreas={serviceAreaSales}
          onNavigate={onNavigate}
        />

        <section className="bg-card rounded-2xl border border-line p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Business Vertical Overview</h2>
              <p className="text-xs text-ink-muted">
                Orders, GMV, products, and active partners across configured marketplace verticals
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('VERTICALS')}>
              Manage Verticals
            </Button>
          </div>

          <div className="space-y-3">
            {verticalOverview.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl bg-page border border-line space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <VerticalBadge vertical={v.id} />
                    <span className="font-bold text-ink">{v.name}</span>
                    {!v.isEnabled && (
                      <Badge variant="neutral" size="sm">
                        Coming Soon
                      </Badge>
                    )}
                  </div>
                  <div className="text-right font-bold text-ink tabular-nums">
                    {formatINR(v.gmvPaise)}{' '}
                    <span className="text-xs font-semibold text-ink-muted">
                      ({v.pct}%)
                    </span>
                  </div>
                </div>
                <div className="w-full bg-line rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-brand h-2 rounded-full transition-all"
                    style={{ width: `${Math.max(v.pct, v.activeSellersCount > 0 ? 4 : 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-ink-muted">
                  <span>
                    <strong className="text-ink">{v.ordersCount}</strong> orders •{' '}
                    <strong className="text-ink">{v.productCount}</strong> products
                  </span>
                  <span>
                    <strong className="text-ink">{v.activeSellersCount}</strong> active of{' '}
                    {v.totalSellersCount} partner(s)
                  </span>
                </div>
              </div>
            ))}
          </div>

              <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-ink-muted">
              <ShieldCheck className="w-4 h-4 text-brand-ink" />
              <span>
                Food FSSAI verification rate: <strong>{foodFssaiRate}% of food partners</strong>
              </span>
            </div>
            {openSupportCasesCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('SUPPORT')}
                className="text-warning font-semibold bg-warning-soft px-2.5 py-1 rounded-full border border-warning-line cursor-pointer hover:bg-warning-line/40"
              >
                {openSupportCasesCount} Open Support Dispute(s)
              </button>
            )}
          </div>
        </section>
      </div>

      <RecentActivityFeedWidget
        activities={recentActivities}
        onOpenOrder={(orderId) => setSelectedOrderId(orderId)}
        onOpenSeller={(sellerId) => setSelectedSellerId(sellerId)}
        onNavigate={onNavigate}
      />

      {/* Reused Existing Order Detail Drawer */}
      <AdminOrderDetailDrawer
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        adminName={currentAdmin.name}
        onCancelOrder={(orderId, payload) => {
          void adminCancelOrder(orderId, payload).then((ok) => ok && showFeedback('Order cancellation recorded.'));
        }}
        onRecordReturn={(orderId, payload) => {
          void recordOrderReturn(orderId, payload).then((ok) => ok && showFeedback('Order return details recorded.'));
        }}
        onProcessRefund={(orderId, payload) => {
          return processOrderRefund(orderId, payload).then((ok) => { if (ok) showFeedback('Order refund processed.'); return ok; });
        }}
      />

      {/* Reused Existing Seller 360° Drawer */}
      <Seller360Drawer
        seller={selectedSeller}
        isOpen={Boolean(selectedSeller)}
        onClose={() => setSelectedSellerId(null)}
        onTriggerGovernanceAction={(seller, action) =>
          setGovernanceTarget({ seller, action })
        }
        onShowFeedback={showFeedback}
      />

      {/* Reused Existing Seller Governance Confirmation Modal */}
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
