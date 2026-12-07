/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  AlertTriangle,
  ClipboardList,
  RotateCcw,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Phone,
  SlidersHorizontal,
  Truck,
  Store,
} from 'lucide-react';
import {
  AdminCancelOrderPayload,
  RecordOrderReturnPayload,
  ProcessOrderRefundPayload,
} from '../../contexts/OrderContext';
import { useAdmin } from '../../contexts/AdminContext';
import { useEngagement } from './queries/useEngagement';
import { useCatalogMasters } from './queries/useCatalogMasters';
import { useAdminOrders } from './queries/useAdminOrders';
import { Order, PaymentMethod, PaymentStatus } from '../../types/order';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Pagination } from '../../components/data-display/Pagination';
import { PageHeader } from '../../components/layout/PageHeader';
import { VerticalBadge } from './components/VerticalBadge';
import { AdminOrderDetailDrawer } from './components/AdminOrderDetailDrawer';
import { OrderStatusWorkflowDropdown } from './components/OrderStatusWorkflowDropdown';
import {
  AdminCancelOrderModal,
  RecordReturnModal,
  ProcessRefundModal,
} from './components/AdminOrderActionModals';
import {
  ORDER_STATUS_META,
  WORKFLOW_STATUS_OPTIONS,
  WorkflowStatusKey,
  PAYMENT_STATUS_META,
  REFUND_STATUS_META,
  RETURN_STATUS_META,
  computeOrderFinancials,
  getDeliveryAddressParts,
  getOrderPrimaryVertical,
  mapOrderStatusToWorkflowKey,
  matchesWorkflowFilter,
} from './components/orderManagementHelpers';
import { formatINR } from '../../utils/currency';
import { exportToCsv } from '../../utils/exportCsv';

type DateRangeFilter = 'ALL' | 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'CUSTOM';

const PAGE_SIZE = 25;

/** The only status changes an admin makes; the seller moves orders forward through `nextActions`. */
const ADMIN_ORDER_ACTIONS: WorkflowStatusKey[] = ['cancelled', 'returned', 'refunded'];

export const AdminOrdersView: React.FC = () => {
  const {
    hasPermission,
    currentAdmin,
  } = useAdmin();
  const { platformSettings } = useEngagement();
  const { verticalConfigs } = useCatalogMasters();
  const { adminOrders, adminCancelOrder, recordOrderReturn, processOrderRefund } = useAdminOrders();

  // Every platform order from GET /api/admin/orders, newest first.
  const orders = useMemo(
    () =>
      [...adminOrders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [adminOrders]
  );

  const canManage = hasPermission('ORDERS', 'manage');
  const canExport = hasPermission('ORDERS', 'export');

  // Filter & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkflowStatusKey>('ALL');
  const [villageFilter, setVillageFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [fulfilmentFilter, setFulfilmentFilter] = useState<'ALL' | 'DELIVERY' | 'PICKUP'>('ALL');
  const [verticalFilter, setVerticalFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('ALL');
  const [customFromDate, setCustomFromDate] = useState('');
  const [customToDate, setCustomToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // Selected Order for Detail Drawer (resolved live from context)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  // Inline Workflow Confirmation Modal Targets (when admin selects Cancelled / Returned / Refunded in row dropdown)
  const [cancelModalOrderId, setCancelModalOrderId] = useState<string | null>(null);
  const [returnModalOrderId, setReturnModalOrderId] = useState<string | null>(null);
  const [refundModalOrderId, setRefundModalOrderId] = useState<string | null>(null);

  const cancelModalOrder = useMemo(
    () => (cancelModalOrderId ? orders.find((o) => o.id === cancelModalOrderId) || null : null),
    [orders, cancelModalOrderId]
  );
  const returnModalOrder = useMemo(
    () => (returnModalOrderId ? orders.find((o) => o.id === returnModalOrderId) || null : null),
    [orders, returnModalOrderId]
  );
  const refundModalOrder = useMemo(
    () => (refundModalOrderId ? orders.find((o) => o.id === refundModalOrderId) || null : null),
    [orders, refundModalOrderId]
  );

  // Toast feedback state
  const [toast, setToast] = useState<{ type: 'success' | 'info'; message: string } | null>(null);
  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const isFoodPrepSlaBreached = (order: Order): boolean => {
    const isFood = order.items.some((it) => it.catalogueType.toUpperCase() === 'FOOD');
    if (!isFood) return false;
    if (order.status !== 'placed' && order.status !== 'pending' && order.status !== 'preparing') {
      return false;
    }
    const elapsedMins = (Date.now() - new Date(order.createdAt).getTime()) / 60000;
    return elapsedMins > (platformSettings.foodPrepSlaMins || 35);
  };

  // Admin order actions: the server decides; the list reloads from /api/admin/orders after each one.
  // Order progress (preparing, ready, …) belongs to the seller, so admins only cancel, return, refund.
  const handleInlineWorkflowChange = (order: Order, nextKey: WorkflowStatusKey) => {
    if (!canManage) return;
    if (nextKey === 'cancelled') setCancelModalOrderId(order.id);
    else if (nextKey === 'returned') setReturnModalOrderId(order.id);
    else if (nextKey === 'refunded') setRefundModalOrderId(order.id);
  };

  const handleAdminCancelOrder = async (orderId: string, payload: AdminCancelOrderPayload) => {
    if (!canManage) return;
    if (!(await adminCancelOrder(orderId, payload))) return;
    // The server writes the ORDER_CANCELLED audit row with the signed-in admin.
    showToast('Order cancelled.');
  };

  const handleRecordReturn = async (orderId: string, payload: RecordOrderReturnPayload) => {
    if (!canManage) return;
    if (!(await recordOrderReturn(orderId, payload))) return;
    showToast(`Return record saved (${RETURN_STATUS_META[payload.status].label}).`);
  };

  const handleProcessRefund = async (orderId: string, payload: ProcessOrderRefundPayload): Promise<boolean> => {
    if (!canManage) return false;
    if (!(await processOrderRefund(orderId, payload))) return false;
    showToast(
      `Refund ${REFUND_STATUS_META[payload.status].label} (${formatINR(payload.amountPaise)}) recorded.`
    );
    return true;
  };

  // Delivery pincodes that appear in the orders (pickup orders have none).
  const villageOptions = useMemo(() => {
    const pincodes = new Set<string>();
    orders.forEach((o) => {
      const pincode = getDeliveryAddressParts(o)?.pincode;
      if (pincode) pincodes.add(pincode);
    });
    return Array.from(pincodes).sort();
  }, [orders]);

  // Workflow status counts for dropdown, chips & KPI strip
  const workflowCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    orders.forEach((o) => {
      const key = mapOrderStatusToWorkflowKey(o.status);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [orders]);

  const slaBreachCount = useMemo(
    () => orders.filter((o) => isFoodPrepSlaBreached(o)).length,
    [orders, platformSettings.foodPrepSlaMins]
  );

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return orders.filter((o) => {
      const address = getDeliveryAddressParts(o);
      const landmark = [address?.line, address?.landmark, address?.city].filter(Boolean).join(' ');
      const phone = address?.recipientPhone || o.customerPhone || '';
      const orderVillage = address?.pincode || '';
      const orderVertical = getOrderPrimaryVertical(o);

      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        landmark.toLowerCase().includes(q) ||
        orderVillage.includes(q) ||
        phone.toLowerCase().includes(q);

      const matchesStatus = matchesWorkflowFilter(o.status, statusFilter);
      const matchesVillage = villageFilter === 'ALL' || orderVillage === villageFilter;
      const matchesPayment = paymentFilter === 'ALL' || o.paymentMethod === paymentFilter;
      const matchesPaymentStatus =
        paymentStatusFilter === 'ALL' || o.paymentStatus === paymentStatusFilter;
      const matchesFulfilment =
        fulfilmentFilter === 'ALL' || o.fulfilmentMode === fulfilmentFilter;
      const matchesVertical =
        verticalFilter === 'ALL' ||
        orderVertical === verticalFilter ||
        o.items.some((it) => it.catalogueType.toUpperCase() === verticalFilter);

      const createdTs = new Date(o.createdAt).getTime();
      let matchesDate = true;
      if (dateRange === 'TODAY') {
        matchesDate = createdTs >= startOfToday.getTime();
      } else if (dateRange === 'LAST_7_DAYS') {
        matchesDate = createdTs >= now - 7 * 24 * 60 * 60 * 1000;
      } else if (dateRange === 'LAST_30_DAYS') {
        matchesDate = createdTs >= now - 30 * 24 * 60 * 60 * 1000;
      } else if (dateRange === 'CUSTOM') {
        if (customFromDate) {
          const fromTs = new Date(`${customFromDate}T00:00:00`).getTime();
          if (createdTs < fromTs) matchesDate = false;
        }
        if (customToDate) {
          const toTs = new Date(`${customToDate}T23:59:59.999`).getTime();
          if (createdTs > toTs) matchesDate = false;
        }
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesVillage &&
        matchesPayment &&
        matchesPaymentStatus &&
        matchesFulfilment &&
        matchesVertical &&
        matchesDate
      );
    });
  }, [
    orders,
    searchQuery,
    statusFilter,
    villageFilter,
    paymentFilter,
    paymentStatusFilter,
    fulfilmentFilter,
    verticalFilter,
    dateRange,
    customFromDate,
    customToDate,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, safeCurrentPage]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'ALL' ||
    villageFilter !== 'ALL' ||
    paymentFilter !== 'ALL' ||
    paymentStatusFilter !== 'ALL' ||
    fulfilmentFilter !== 'ALL' ||
    verticalFilter !== 'ALL' ||
    dateRange !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setVillageFilter('ALL');
    setPaymentFilter('ALL');
    setPaymentStatusFilter('ALL');
    setFulfilmentFilter('ALL');
    setVerticalFilter('ALL');
    setDateRange('ALL');
    setCustomFromDate('');
    setCustomToDate('');
    setCurrentPage(1);
  };

  const handleExportOrdersCsv = () => {
    exportToCsv(
      `grambazaar_orders_${new Date().toISOString().split('T')[0]}`,
      [
        { header: 'Order Number', accessor: (o) => o.orderNumber },
        { header: 'Order ID', accessor: (o) => o.id },
        { header: 'Date & Time', accessor: (o) => new Date(o.createdAt).toLocaleString() },
        { header: 'Vertical', accessor: (o) => getOrderPrimaryVertical(o) },
        { header: 'Customer Name', accessor: (o) => o.customerName },
        {
          header: 'Customer Phone',
          accessor: (o) => getDeliveryAddressParts(o)?.recipientPhone || o.customerPhone,
        },
        { header: 'Merchant Store', accessor: (o) => o.sellerName },
        { header: 'Fulfilment Type', accessor: (o) => o.fulfilmentMode },
        {
          header: 'Delivery Area',
          accessor: (o) => getDeliveryAddressParts(o)?.area || 'Store Pickup',
        },
        { header: 'Payment Method', accessor: (o) => o.paymentMethod },
        { header: 'Payment Status', accessor: (o) => o.paymentStatus },
        {
          header: 'Total Discount (INR)',
          accessor: (o) => (computeOrderFinancials(o).totalDiscountPaise / 100).toFixed(2),
        },
        {
          header: 'Tax (INR)',
          accessor: (o) => (computeOrderFinancials(o).taxPaise / 100).toFixed(2),
        },
        { header: 'Total Paid (INR)', accessor: (o) => (o.totalPaise / 100).toFixed(2) },
        {
          header: 'Refunded Total (INR)',
          accessor: (o) => ((o.refundedPaise ?? 0) / 100).toFixed(2),
        },
        { header: 'Return Status', accessor: (o) => o.returnInfo?.status || 'NONE' },
        { header: 'Latest Refund Status', accessor: (o) => o.refundInfo?.status || 'NONE' },
        { header: 'Order Status', accessor: (o) => ORDER_STATUS_META[o.status]?.label || o.status },
      ],
      filteredOrders
    );
  };

  const advancedFilterCount =
    [verticalFilter, villageFilter, paymentFilter, paymentStatusFilter, fulfilmentFilter, dateRange].filter(
      (v) => v !== 'ALL'
    ).length;

  const selectClass =
    'w-full h-10 px-3 bg-page border border-line rounded-xl text-xs font-semibold text-ink outline-none focus:border-brand';

  const orderPhone = (order: Order) => getDeliveryAddressParts(order)?.recipientPhone || order.customerPhone;

  return (
    <div className="space-y-5 animate-fade-in text-left">
      <PageHeader
        title="Orders"
        description="Every order on Tazgo. Open one to cancel it, record a return or refund."
        badge={
          slaBreachCount > 0 ? (
            <Badge variant="error" size="sm">
              <AlertTriangle className="w-3 h-3" />
              {slaBreachCount} late ({platformSettings.foodPrepSlaMins}m prep)
            </Badge>
          ) : undefined
        }
        actions={
          canExport ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportOrdersCsv}
              disabled={filteredOrders.length === 0}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
          ) : undefined
        }
      />

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="min-h-10 px-2 text-success-ink text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-card rounded-2xl border border-line shadow-xs">
        {/* Search + status inline, the rest behind "Filters" */}
        <div className="p-4 space-y-3 border-b border-line">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search orders"
                placeholder="Order number, customer phone or name, partner…"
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
              <Button variant="ghost" size="sm" onClick={resetFilters} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
                Clear
              </Button>
            )}
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Vertical</span>
                <select
                  value={verticalFilter}
                  onChange={(e) => {
                    setVerticalFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">All verticals</option>
                  {verticalConfigs.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Delivery pincode</span>
                <select
                  value={villageFilter}
                  onChange={(e) => {
                    setVillageFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">All pincodes</option>
                  {villageOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Payment method</span>
                <select
                  value={paymentFilter}
                  onChange={(e) => {
                    setPaymentFilter(e.target.value as 'ALL' | PaymentMethod);
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">All methods</option>
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="SELLER_UPI">Partner UPI</option>
                  <option value="UDHAR">Udhari credit</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Payment status</span>
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value as 'ALL' | PaymentStatus);
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">All payment statuses</option>
                  {(Object.keys(PAYMENT_STATUS_META) as PaymentStatus[]).map((key) => (
                    <option key={key} value={key}>
                      {PAYMENT_STATUS_META[key].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Fulfilment</span>
                <select
                  value={fulfilmentFilter}
                  onChange={(e) => {
                    setFulfilmentFilter(e.target.value as 'ALL' | 'DELIVERY' | 'PICKUP');
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">Delivery and pickup</option>
                  <option value="DELIVERY">Delivery</option>
                  <option value="PICKUP">Pickup</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-ink-muted space-y-1">
                <span>Placed</span>
                <select
                  value={dateRange}
                  onChange={(e) => {
                    setDateRange(e.target.value as DateRangeFilter);
                    setCurrentPage(1);
                  }}
                  className={selectClass}
                >
                  <option value="ALL">Any date</option>
                  <option value="TODAY">Today</option>
                  <option value="LAST_7_DAYS">Last 7 days</option>
                  <option value="LAST_30_DAYS">Last 30 days</option>
                  <option value="CUSTOM">Custom range</option>
                </select>
              </label>
              {dateRange === 'CUSTOM' && (
                <div className="sm:col-span-2 lg:col-span-3 xl:col-span-6 flex flex-wrap items-center gap-3 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-ink-muted" />
                  <label className="flex items-center gap-2 text-ink-muted">
                    From
                    <input
                      type="date"
                      value={customFromDate}
                      onChange={(e) => {
                        setCustomFromDate(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="h-10 px-2.5 bg-page border border-line rounded-xl text-xs text-ink"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-ink-muted">
                    To
                    <input
                      type="date"
                      value={customToDate}
                      onChange={(e) => {
                        setCustomToDate(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="h-10 px-2.5 bg-page border border-line rounded-xl text-xs text-ink"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Status chips (the counts live here only) */}
          <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap -mx-1 px-1 pb-0.5">
            {[{ key: 'ALL' as const, label: 'All', count: orders.length }, ...WORKFLOW_STATUS_OPTIONS.map((opt) => ({
              key: opt.key,
              label: opt.label,
              count: workflowCounts[opt.key] || 0,
            }))].map((chip) => {
              const isSelected = statusFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setStatusFilter(chip.key);
                    setCurrentPage(1);
                  }}
                  className={`shrink-0 inline-flex items-center gap-1.5 min-h-9 pointer-coarse:min-h-11 px-3 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                    isSelected
                      ? 'bg-brand-soft text-brand-ink border-brand'
                      : 'bg-page text-ink-muted border-line hover:bg-surface-muted'
                  }`}
                >
                  {chip.label}
                  <span className="tabular-nums font-bold">{chip.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {paginatedOrders.length > 0 ? (
          <>
            {/* Laptop table: five columns that fit 1280 px with the sidebar open */}
            <div className="hidden md:block overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Partner</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-1 pr-3">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginatedOrders.map((order, rowIdx) => {
                    const primaryVertical = getOrderPrimaryVertical(order);
                    const slaBreached = isFoodPrepSlaBreached(order);
                    const payStatusMeta = PAYMENT_STATUS_META[order.paymentStatus];
                    const fin = computeOrderFinancials(order);
                    const address = getDeliveryAddressParts(order);
                    const openUpward =
                      paginatedOrders.length > 3 && rowIdx >= paginatedOrders.length - 3;

                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className="cursor-pointer hover:bg-page transition-colors group"
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <p className="font-mono font-bold text-ink group-hover:text-brand-ink transition-colors">
                            {order.orderNumber}
                          </p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                            })}
                            {', '}
                            {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {' · '}
                            {fin.totalQuantity} item{fin.totalQuantity !== 1 ? 's' : ''}
                          </p>
                        </td>

                        <td className="py-2.5 px-3 max-w-[180px]">
                          <p className="font-bold text-ink truncate" title={order.customerName}>
                            {order.customerName}
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            <span className="tabular-nums">{orderPhone(order)}</span>
                            {' · '}
                            {address?.area || 'Pickup'}
                          </p>
                        </td>

                        <td className="py-2.5 px-3 max-w-[180px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <VerticalBadge vertical={primaryVertical} />
                            <span className="font-bold text-ink truncate" title={order.sellerName}>
                              {order.sellerName}
                            </span>
                          </div>
                          <p className="text-xs text-ink-muted inline-flex items-center gap-1 mt-0.5">
                            {order.fulfilmentMode === 'DELIVERY' ? (
                              <>
                                <Truck className="w-3 h-3" /> Delivery
                              </>
                            ) : (
                              <>
                                <Store className="w-3 h-3" /> Pickup
                              </>
                            )}
                          </p>
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <p className="font-bold text-ink tabular-nums whitespace-nowrap">{formatINR(order.totalPaise)}</p>
                          <p className="text-xs text-ink-muted mt-0.5 whitespace-nowrap">
                            {order.paymentMethod === 'SELLER_UPI' ? 'UPI' : order.paymentMethod}
                            {' · '}
                            <span
                              className={
                                payStatusMeta.variant === 'error'
                                  ? 'text-error-ink font-semibold'
                                  : payStatusMeta.variant === 'warning'
                                  ? 'text-warning-ink font-semibold'
                                  : ''
                              }
                            >
                              {payStatusMeta.label}
                            </span>
                          </p>
                          {order.refundInfo && (
                            <p className="text-xs font-semibold text-warning-ink">
                              Refund {formatINR(order.refundInfo.amountPaise)} ·{' '}
                              {REFUND_STATUS_META[order.refundInfo.status].label}
                            </p>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <OrderStatusWorkflowDropdown
                              currentStatus={order.status}
                              fulfilmentMode={order.fulfilmentMode}
                              disabled={!canManage}
                              allowedKeys={ADMIN_ORDER_ACTIONS}
                              openUpward={openUpward}
                              onSelectWorkflowStatus={(nextKey) =>
                                handleInlineWorkflowChange(order, nextKey)
                              }
                            />
                            {slaBreached && (
                              <span title={`Food preparation is past ${platformSettings.foodPrepSlaMins} minutes`}>
                                <Badge variant="error" size="sm">
                                  <AlertTriangle className="w-3 h-3" />
                                  Late
                                </Badge>
                              </span>
                            )}
                          </div>
                          {order.returnInfo && order.status !== 'refunded' && (
                            <p className="text-xs text-ink-muted font-medium mt-1">
                              {RETURN_STATUS_META[order.returnInfo.status].label}
                            </p>
                          )}
                        </td>

                        <td className="py-2.5 pl-1 pr-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrderId(order.id);
                            }}
                            aria-label={`Open order ${order.orderNumber}`}
                            title="Open order"
                            className="inline-flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phone cards: order and status first, then customer (with Call), partner and amount */}
            <ul className="md:hidden divide-y divide-line">
              {paginatedOrders.map((order, idx) => {
                const payStatusMeta = PAYMENT_STATUS_META[order.paymentStatus];
                const openUpward = paginatedOrders.length > 2 && idx >= paginatedOrders.length - 2;
                const phone = orderPhone(order);

                return (
                  <li key={order.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="min-w-0 min-h-11 text-left cursor-pointer"
                      >
                        <p className="font-mono font-bold text-sm text-ink [overflow-wrap:anywhere]">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {new Date(order.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </button>
                      <OrderStatusWorkflowDropdown
                        currentStatus={order.status}
                        fulfilmentMode={order.fulfilmentMode}
                        disabled={!canManage}
                        allowedKeys={ADMIN_ORDER_ACTIONS}
                        openUpward={openUpward}
                        onSelectWorkflowStatus={(nextKey) =>
                          handleInlineWorkflowChange(order, nextKey)
                        }
                      />
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-xs">
                      <p className="font-semibold text-ink truncate">{order.customerName}</p>
                      <p className="font-bold text-ink tabular-nums text-right">{formatINR(order.totalPaise)}</p>
                      <p className="text-ink-muted truncate">{order.sellerName}</p>
                      <p className="text-right">
                        <Badge variant={payStatusMeta.variant} size="sm">
                          {payStatusMeta.label}
                        </Badge>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {phone ? (
                        <a
                          href={`tel:${phone}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card text-sm font-semibold text-ink active:scale-[0.97] transition-[scale] duration-[var(--tz-dur-fast)]"
                        >
                          <Phone className="w-4 h-4" />
                          Call customer
                        </a>
                      ) : (
                        <span />
                      )}
                      <Button variant="primary" onClick={() => setSelectedOrderId(order.id)}>
                        Open order
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Pagination
              inCard
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalRecords={filteredOrders.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        ) : (
          <div className="p-8">
            <EmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title={orders.length === 0 ? 'No orders yet' : 'No orders match'}
              description={
                orders.length === 0
                  ? 'Orders appear here as soon as customers place them.'
                  : 'Try another search or clear the filters.'
              }
              actionText={hasActiveFilters ? 'Clear filters' : undefined}
              onAction={hasActiveFilters ? resetFilters : undefined}
            />
          </div>
        )}
      </div>

      {/* Detailed Order Management Drawer */}
      <AdminOrderDetailDrawer
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        adminName={currentAdmin?.name || 'Super Admin'}
        onCancelOrder={canManage ? handleAdminCancelOrder : undefined}
        onRecordReturn={canManage ? handleRecordReturn : undefined}
        onProcessRefund={canManage ? handleProcessRefund : undefined}
      />

      {/* Inline Workflow Confirmation Modals (Triggered when selecting Cancelled / Returned / Refunded) */}
      <AdminCancelOrderModal
        order={cancelModalOrder}
        isOpen={Boolean(cancelModalOrder)}
        onClose={() => setCancelModalOrderId(null)}
        onConfirmCancel={handleAdminCancelOrder}
      />

      <RecordReturnModal
        order={returnModalOrder}
        isOpen={Boolean(returnModalOrder)}
        onClose={() => setReturnModalOrderId(null)}
        onConfirmReturn={handleRecordReturn}
      />

      <ProcessRefundModal
        order={refundModalOrder}
        isOpen={Boolean(refundModalOrder)}
        onClose={() => setRefundModalOrderId(null)}
        adminName={currentAdmin?.name || 'Super Admin'}
        onConfirmRefund={handleProcessRefund}
      />
    </div>
  );
};
