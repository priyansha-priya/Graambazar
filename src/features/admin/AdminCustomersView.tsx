/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  MapPin,
  RotateCcw,
  Search,
  ShoppingBag,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { AdminCustomerRecord } from '../../types/admin';
import { KPICard } from '../../components/data-display/KPICard';
import { Pagination } from '../../components/data-display/Pagination';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatINR } from '../../utils/currency';
import { exportToCsv } from '../../utils/exportCsv';
import { Customer360Drawer } from './components/customers/Customer360Drawer';
import { getCustomerInitials } from './components/customers/customer360Helpers';

const PAGE_SIZE = 8;

export const AdminCustomersView: React.FC = () => {
  const {
    customers,
    toggleCustomerBlock,
    hasPermission,
  } = useAdmin();

  const canManage = hasPermission('CUSTOMERS', 'manage');
  const canExport = hasPermission('CUSTOMERS', 'export');

  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'BLOCKED'>('ALL');
  const [udhariOnly, setUdhariOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Reactive ID lookup so profile drawer always reflects latest customer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<AdminCustomerRecord | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blockError, setBlockError] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerId
        ? customers.find((c) => c.id === selectedCustomerId) || null
        : null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesSearch =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.landmark.toLowerCase().includes(q) ||
        `${c.city || c.villageName} ${c.pincode || c.villageId}`.toLowerCase().includes(q);
      const matchesCity = cityFilter === 'ALL' || (c.city || c.villageName) === cityFilter;
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesUdhari = !udhariOnly || c.udhariBalancePaise > 0;
      return matchesSearch && matchesCity && matchesStatus && matchesUdhari;
    });
  }, [customers, searchQuery, cityFilter, statusFilter, udhariOnly]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, cityFilter, statusFilter, udhariOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, currentPage]);

  const totalSpendPaise = customers.reduce((sum, c) => sum + c.totalSpendPaise, 0);
  const totalUdhariPaise = customers.reduce((sum, c) => sum + c.udhariBalancePaise, 0);
  const activeCount = customers.filter((c) => c.status === 'ACTIVE').length;
  const blockedCount = customers.filter((c) => c.status === 'BLOCKED').length;

  const cityNames = useMemo(() => {
    const set = new Set<string>();
    customers.forEach((customer) => {
      const city = (customer.city || customer.villageName).trim();
      if (city) set.add(city);
    });
    return Array.from(set);
  }, [customers]);

  const openBlockModal = (customer: AdminCustomerRecord) => {
    setBlockTarget(customer);
    setBlockReason(customer.blockReason || '');
    setBlockError('');
  };

  const handleConfirmBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTarget) return;
    if (blockTarget.status === 'ACTIVE' && !blockReason.trim()) {
      setBlockError('Please provide a reason for blocking this buyer account.');
      return;
    }
    const willBlock = blockTarget.status === 'ACTIVE';
    const saved = await toggleCustomerBlock(
      blockTarget.id,
      willBlock,
      willBlock ? blockReason.trim() : 'Account restored by Admin after review'
    );
    if (!saved) {
      setBlockError('The account status could not be updated. Please try again.');
      return;
    }
    showToast(
      willBlock
        ? `Blocked ${blockTarget.name}'s account and logged to audit trail.`
        : `Restored ${blockTarget.name}'s account.`
    );
    setBlockTarget(null);
    setBlockReason('');
    setBlockError('');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setCityFilter('ALL');
    setStatusFilter('ALL');
    setUdhariOnly(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `grambazaar_customers_${new Date().toISOString().split('T')[0]}`,
      [
        { header: 'Customer ID', accessor: (c) => c.id },
        { header: 'Name', accessor: (c) => c.name },
        { header: 'Phone', accessor: (c) => c.phone },
        { header: 'Email', accessor: (c) => c.email },
        { header: 'City / Pincode', accessor: (c) => [c.city || c.villageName, c.pincode || c.villageId].filter(Boolean).join(' · ') },
        { header: 'Landmark', accessor: (c) => c.landmark },
        { header: 'Registered On', accessor: (c) => c.joinedAt },
        { header: 'Last Order Date', accessor: (c) => c.lastOrderAt },
        { header: 'Total Orders', accessor: (c) => c.totalOrders },
        { header: 'Total Spend (INR)', accessor: (c) => (c.totalSpendPaise / 100).toFixed(2) },
        { header: 'Udhari Balance (INR)', accessor: (c) => (c.udhariBalancePaise / 100).toFixed(2) },
        { header: 'Status', accessor: (c) => c.status },
      ],
      filteredCustomers
    );
  };

  const hasFilters = Boolean(
    searchQuery || cityFilter !== 'ALL' || statusFilter !== 'ALL' || udhariOnly
  );

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Breadcrumb + Header */}
      <div className="space-y-2">
        <Breadcrumbs
          items={[
            { label: 'Admin Panel' },
            { label: 'Operations' },
            { label: 'Customer Management', active: true },
          ]}
        />

        <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h1 className="text-xl font-black text-ink">
                Customers Management (Customer 360°)
              </h1>
              <Badge variant="primary">Buyer Directory</Badge>
            </div>
            <p className="text-xs text-ink-muted">
              Monitor customer accounts, service locations, lifetime spend, Udhari balances, complete order history, refunds, and COD abuse controls.
            </p>
          </div>

          {canExport && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export Customers CSV
            </Button>
          )}
        </div>
      </div>

      {toastMsg && (
        <div className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Preserved KPI Row (Clickable to Filter Directory) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Registered Customers"
          value={customers.length}
          helperText={`${activeCount} active across ${cityNames.length} cities`}
          icon={<Users className="w-5 h-5" />}
          iconBgClass="bg-brand-soft text-brand-ink"
          onClick={resetFilters}
          actionLabel="Show All"
        />
        <KPICard
          title="Cumulative Buyer Spend"
          value={formatINR(totalSpendPaise)}
          helperText="Verified completed orders"
          icon={<ShoppingBag className="w-5 h-5" />}
          iconBgClass="bg-info-soft text-info"
          onClick={() => {
            setUdhariOnly(false);
            setStatusFilter('ACTIVE');
          }}
          actionLabel="Active Buyers"
        />
        <KPICard
          title="Active Buyer Udhari"
          value={formatINR(totalUdhariPaise)}
          helperText="Across partner-segregated khatas"
          icon={<BookOpen className="w-5 h-5" />}
          iconBgClass="bg-warning-soft text-warning"
          onClick={() => {
            setStatusFilter('ALL');
            setUdhariOnly((prev) => !prev);
          }}
          actionLabel={udhariOnly ? 'Clear Filter' : 'Filter Udhari'}
        />
        <KPICard
          title="Blocked / Flagged"
          value={blockedCount}
          helperText="COD refusal & policy holds"
          icon={<Ban className="w-5 h-5" />}
          iconBgClass="bg-error-soft text-error"
          onClick={() => {
            setUdhariOnly(false);
            setStatusFilter('BLOCKED');
          }}
          actionLabel="View Blocked"
        />
      </div>

      {/* Preserved Filters + Udhari Quick Toggle */}
      <div className="bg-card rounded-2xl border border-line p-4 shadow-xs flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer ID, name, phone, email, city, pincode, or landmark..."
            className="w-full h-10 pl-10 pr-4 text-xs border border-line rounded-xl focus:outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter customers by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="h-10 px-3 text-xs font-semibold text-ink bg-card border border-line rounded-xl focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Cities</option>
            {cityNames.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter customers by account status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'BLOCKED')}
            className="h-10 px-3 text-xs font-semibold text-ink bg-card border border-line rounded-xl focus:outline-none focus:border-brand"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="BLOCKED">Blocked</option>
          </select>

          <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-line bg-page text-xs font-semibold text-ink cursor-pointer select-none">
            <input
              type="checkbox"
              checked={udhariOnly}
              onChange={(e) => setUdhariOnly(e.target.checked)}
              className="w-3.5 h-3.5 accent-brand cursor-pointer"
            />
            <span>Has Udhari</span>
          </label>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Directory Table (Desktop) & Card List (Mobile) */}
      {filteredCustomers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" />}
          title="No matching customers found"
          description="Try clearing search keywords or switching the city/status filters."
          actionText="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">City, Pincode &amp; Landmark</th>
                    <th className="py-3.5 px-4 text-right">Orders</th>
                    <th className="py-3.5 px-4 text-right">Lifetime Spend</th>
                    <th className="py-3.5 px-4 text-right">Udhari Due</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginatedCustomers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCustomerId(c.id)}
                      className="hover:bg-page/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center text-xs font-black shrink-0">
                            {getCustomerInitials(c.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-ink group-hover:text-brand-ink transition-colors truncate">
                                {c.name}
                              </p>
                              <span className="text-[10px] font-mono text-ink-muted">
                                {c.id}
                              </span>
                            </div>
                            <p className="text-[11px] text-ink-muted truncate">
                              {c.phone} &middot; {c.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-ink flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-brand-ink shrink-0" />
                          {[c.city || c.villageName, c.pincode || c.villageId].filter(Boolean).join(' · ')}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate max-w-[210px]">
                          {c.landmark}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-ink tabular-nums">
                        {c.totalOrders}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-ink tabular-nums whitespace-nowrap">
                        {formatINR(c.totalSpendPaise)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            c.udhariBalancePaise > 0 ? 'text-warning' : 'text-ink-muted'
                          }`}
                        >
                          {formatINR(c.udhariBalancePaise)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant={c.status === 'ACTIVE' ? 'success' : 'error'}
                          size="sm"
                          dot
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedCustomerId(c.id)}
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                          >
                            360°
                          </Button>
                          {canManage && (
                            <Button
                              variant={c.status === 'ACTIVE' ? 'destructive' : 'secondary'}
                              size="sm"
                              onClick={() => openBlockModal(c)}
                            >
                              {c.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {paginatedCustomers.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedCustomerId(c.id)}
                className="bg-card rounded-2xl border border-line p-4 shadow-xs space-y-3 cursor-pointer hover:border-brand/60 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center text-xs font-black shrink-0">
                      {getCustomerInitials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{c.name}</p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {c.phone} • <span className="font-mono">{c.id}</span>
                      </p>
                    </div>
                  </div>
                  <Badge variant={c.status === 'ACTIVE' ? 'success' : 'error'} size="sm" dot>
                    {c.status}
                  </Badge>
                </div>

                <div className="text-xs text-ink-muted bg-page p-2.5 rounded-xl border border-line">
                  <p className="font-semibold text-ink flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-ink" />
                    {[c.city || c.villageName, c.pincode || c.villageId].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">{c.landmark}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div>
                    <p className="text-[10px] text-ink-muted">Orders</p>
                    <p className="text-xs font-bold text-ink">{c.totalOrders}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-muted">Spend</p>
                    <p className="text-xs font-bold text-brand-ink">
                      {formatINR(c.totalSpendPaise)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-ink-muted">Udhari</p>
                    <p
                      className={`text-xs font-bold ${
                        c.udhariBalancePaise > 0 ? 'text-warning' : 'text-ink-muted'
                      }`}
                    >
                      {formatINR(c.udhariBalancePaise)}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center justify-end gap-2 pt-2 border-t border-line"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedCustomerId(c.id)}
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    Customer 360°
                  </Button>
                  {canManage && (
                    <Button
                      variant={c.status === 'ACTIVE' ? 'destructive' : 'secondary'}
                      size="sm"
                      onClick={() => openBlockModal(c)}
                    >
                      {c.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {filteredCustomers.length > PAGE_SIZE && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalRecords={filteredCustomers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      )}

      {/* Enhanced Customer 360° Profile Drawer */}
      <Customer360Drawer
        customer={selectedCustomer}
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomerId(null)}
        canManage={canManage}
        onRequestBlockToggle={openBlockModal}
        onShowToast={showToast}
      />

      {/* Preserved Block / Unblock Modal */}
      <Modal
        isOpen={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        title={
          blockTarget?.status === 'ACTIVE'
            ? `Block ${blockTarget.name}?`
            : `Restore ${blockTarget?.name}'s Account?`
        }
        size="sm"
      >
        {blockTarget && (
          <form onSubmit={handleConfirmBlock} className="space-y-4 text-left">
            {blockError && (
              <p className="text-xs font-semibold text-error bg-error-soft p-2.5 rounded-xl">
                {blockError}
              </p>
            )}
            <p className="text-xs text-ink-muted leading-relaxed">
              {blockTarget.status === 'ACTIVE'
                ? 'Blocked customers cannot place new COD or online orders until restored by an Admin.'
                : 'Restoring this account immediately re-enables ordering across Tazgo service areas.'}
            </p>
            {blockTarget.status === 'ACTIVE' && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-ink block mb-1.5">
                  Mandatory Reason *
                </label>
                <textarea
                  rows={3}
                  value={blockReason}
                  onChange={(e) => {
                    setBlockReason(e.target.value);
                    setBlockError('');
                  }}
                  placeholder="e.g. Repeated fake COD orders / unreachable at delivery"
                  className="w-full p-3 text-xs border border-line rounded-xl focus:outline-none focus:border-brand"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => setBlockTarget(null)}
              >
                Cancel
              </Button>
              <Button
                variant={blockTarget.status === 'ACTIVE' ? 'destructive' : 'primary'}
                size="sm"
                type="submit"
                leftIcon={
                  blockTarget.status === 'ACTIVE' ? (
                    <Ban className="w-3.5 h-3.5" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5" />
                  )
                }
              >
                {blockTarget.status === 'ACTIVE' ? 'Confirm Block' : 'Restore Account'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
