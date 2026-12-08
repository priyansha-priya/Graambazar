/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ChevronRight,
  Download,
  Phone,
  RotateCcw,
  Search,
  ShoppingBag,
  UserCheck,
  Users,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';
import { useAdminCustomers } from './queries/useAdminCustomers';
import { AdminCustomerRecord } from '../../types/admin';
import { KPICard } from '../../components/data-display/KPICard';
import { Pagination } from '../../components/data-display/Pagination';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatINR } from '../../utils/currency';
import { exportToCsv } from '../../utils/exportCsv';
import { Customer360Drawer } from './components/customers/Customer360Drawer';
import { getCustomerInitials } from './components/customers/customer360Helpers';

const PAGE_SIZE = 25;

export const AdminCustomersView: React.FC = () => {
  const {
    hasPermission,
  } = useAdmin();
  const { customers, toggleCustomerBlock } = useAdminCustomers();

  const canManage = hasPermission('CUSTOMERS', 'manage');
  const canExport = hasPermission('CUSTOMERS', 'export');

  const handoverQuery = (useLocation().state as { q?: unknown } | null)?.q;
  const [searchQuery, setSearchQuery] = useState(typeof handoverQuery === 'string' ? handoverQuery : '');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'BLOCKED'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  // Reactive ID lookup so profile drawer always reflects latest customer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [blockTarget, setBlockTarget] = useState<AdminCustomerRecord | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blockError, setBlockError] = useState('');
  const [blockSaving, setBlockSaving] = useState(false);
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
      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [customers, searchQuery, cityFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, cityFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  // An action or reload can shorten the list; never show a page past the end.
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, safePage]);

  const totalSpendPaise = customers.reduce((sum, c) => sum + c.totalSpendPaise, 0);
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
    if (!blockTarget || blockSaving) return;
    if (blockTarget.status === 'ACTIVE' && !blockReason.trim()) {
      setBlockError('Please provide a reason for blocking this buyer account.');
      return;
    }
    const willBlock = blockTarget.status === 'ACTIVE';
    setBlockSaving(true);
    const saved = await toggleCustomerBlock(
      blockTarget.id,
      willBlock,
      willBlock ? blockReason.trim() : 'Account restored by Admin after review'
    );
    setBlockSaving(false);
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

  const hasFilters = Boolean(searchQuery || cityFilter !== 'ALL' || statusFilter !== 'ALL');

  const statusBadge = (c: AdminCustomerRecord) => (
    <Badge variant={c.status === 'ACTIVE' ? 'success' : 'error'} size="sm" dot>
      {c.status === 'ACTIVE' ? 'Active' : 'Blocked'}
    </Badge>
  );

  const location = (c: AdminCustomerRecord) =>
    [c.city || c.villageName, c.pincode || c.villageId].filter(Boolean).join(' · ');

  return (
    <div className="space-y-5 animate-fade-in text-left">
      <PageHeader
        title="Customers"
        description="Find a customer by phone or name, see their orders, block or restore the account."
        actions={
          canExport ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
          ) : undefined
        }
      />

      {toastMsg && (
        <div
          role="status"
          className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Figure tiles double as filters (laptop; phones search first) */}
      <div className="hidden md:grid grid-cols-3 gap-4">
        <KPICard
          title="Registered customers"
          value={customers.length.toLocaleString('en-IN')}
          helperText={`${activeCount} active across ${cityNames.length} cities`}
          icon={<Users className="w-5 h-5" />}
          iconBgClass="bg-brand-soft text-brand-ink"
          onClick={resetFilters}
          actionLabel="Show all"
        />
        <KPICard
          title="Customer spend"
          value={formatINR(totalSpendPaise)}
          helperText="Completed orders"
          icon={<ShoppingBag className="w-5 h-5" />}
          iconBgClass="bg-info-soft text-info"
          onClick={() => setStatusFilter('ACTIVE')}
          actionLabel="Active customers"
        />
        <KPICard
          title="Blocked"
          value={blockedCount.toLocaleString('en-IN')}
          helperText="COD refusals and policy holds"
          icon={<Ban className="w-5 h-5" />}
          iconBgClass="bg-error-soft text-error"
          onClick={() => setStatusFilter('BLOCKED')}
          actionLabel="View blocked"
        />
      </div>

      <div className="bg-card rounded-2xl border border-line shadow-xs">
        <div className="p-4 border-b border-line flex flex-col lg:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search customers"
              placeholder="Phone, name, email, city or pincode…"
              className="w-full h-10 pl-10 pr-4 bg-page border border-line rounded-xl text-base sm:text-xs text-ink outline-none focus:border-brand focus:bg-card"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              aria-label="Filter customers by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="h-10 px-3 text-xs font-semibold text-ink bg-page border border-line rounded-xl outline-none focus:border-brand"
            >
              <option value="ALL">All cities</option>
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
              className="h-10 px-3 text-xs font-semibold text-ink bg-page border border-line rounded-xl outline-none focus:border-brand"
            >
              <option value="ALL">Active and blocked</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
            </select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
                Clear
              </Button>
            )}
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="w-7 h-7" />}
              title={customers.length === 0 ? 'No customers yet' : 'No customers match'}
              description={
                customers.length === 0
                  ? 'Customers appear here after they sign up.'
                  : 'Check the phone number, or clear the city and status filters.'
              }
              actionText={hasFilters ? 'Clear filters' : undefined}
              onAction={hasFilters ? resetFilters : undefined}
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3 text-right">Orders</th>
                    <th className="py-3 px-3 text-right">Spend</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-1 pr-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paginatedCustomers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCustomerId(c.id)}
                      className="hover:bg-page transition-colors cursor-pointer group"
                    >
                      <td className="py-2.5 px-4 max-w-[300px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center text-xs font-bold shrink-0">
                            {getCustomerInitials(c.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-ink group-hover:text-brand-ink transition-colors truncate" title={c.name}>
                              {c.name}
                            </p>
                            <p className="text-xs text-ink-muted truncate">
                              <span className="tabular-nums">{c.phone}</span>
                              {c.email ? ` · ${c.email}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 max-w-[220px]">
                        <p className="font-semibold text-ink truncate">{location(c)}</p>
                        {c.landmark && <p className="text-xs text-ink-muted truncate">{c.landmark}</p>}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-ink tabular-nums">{c.totalOrders}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-ink tabular-nums whitespace-nowrap">
                        {formatINR(c.totalSpendPaise)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{statusBadge(c)}</td>
                      <td className="py-2.5 pl-1 pr-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {canManage && (
                            <Button
                              variant={c.status === 'ACTIVE' ? 'ghost' : 'secondary'}
                              size="sm"
                              onClick={() => openBlockModal(c)}
                            >
                              {c.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerId(c.id)}
                            aria-label={`Open Customer 360° for ${c.name}`}
                            title="Open Customer 360°"
                            className="inline-flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone cards: name and status first, then phone (with Call) and block */}
            <ul className="md:hidden divide-y divide-line">
              {paginatedCustomers.map((c) => (
                <li key={c.id} className="p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerId(c.id)}
                    className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center text-xs font-bold shrink-0">
                        {getCustomerInitials(c.name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-ink [overflow-wrap:anywhere]">{c.name}</span>
                        <span className="block text-xs text-ink-muted truncate">
                          <span className="tabular-nums">{c.phone}</span> · {location(c)}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0">{statusBadge(c)}</span>
                  </button>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {c.totalOrders} order{c.totalOrders === 1 ? '' : 's'} · {formatINR(c.totalSpendPaise)} spent
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {c.phone ? (
                      <a
                        href={`tel:${c.phone}`}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card text-sm font-semibold text-ink active:scale-[0.97] transition-[scale] duration-[var(--tz-dur-fast)]"
                      >
                        <Phone className="w-4 h-4" />
                        Call
                      </a>
                    ) : (
                      <span />
                    )}
                    {canManage ? (
                      <Button
                        variant={c.status === 'ACTIVE' ? 'secondary' : 'primary'}
                        onClick={() => openBlockModal(c)}
                      >
                        {c.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                      </Button>
                    ) : (
                      <Button variant="secondary" onClick={() => setSelectedCustomerId(c.id)}>
                        Open
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <Pagination
              inCard
              currentPage={safePage}
              totalPages={totalPages}
              totalRecords={filteredCustomers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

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
        hideClose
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
                  className="w-full p-3 text-base sm:text-xs bg-page border border-line rounded-xl focus:outline-none focus:border-brand"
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
                isLoading={blockSaving}
                disabled={blockSaving}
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
