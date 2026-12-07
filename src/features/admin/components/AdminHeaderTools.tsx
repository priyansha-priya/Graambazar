import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../../utils/scrollLock';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Headphones,
  Package,
  Search,
  Star,
  Store,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useQueries, type UseQueryOptions } from '@tanstack/react-query';
import { useAdmin } from '../../../contexts/AdminContext';
import { adminCoverageQuery } from '../queries/adminOpsQuery';
import { adminCustomersQuery } from '../queries/adminCustomersQuery';
import { adminSellersQuery } from '../queries/adminPartnersQuery';
import { adminProductsQuery } from '../queries/adminProductsQuery';
import { adminOrdersQuery } from '../queries/adminOrdersQuery';
import { useAdminCoverage } from '../queries/useAdminOps';
import { useAdminCustomers } from '../queries/useAdminCustomers';
import { useAdminSellers } from '../queries/useAdminPartners';
import { useAdminProducts } from '../queries/useAdminProducts';
import { useAdminOrders } from '../queries/useAdminOrders';
import { AdminViewType } from '../../../components/layout/AdminSidebar';

interface AdminHeaderToolsProps {
  onSelectView: (view: AdminViewType) => void;
}

interface QuickResult {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  targetView: AdminViewType;
}

export const AdminHeaderTools: React.FC<AdminHeaderToolsProps> = ({ onSelectView }) => {
  const {
    pendingApplicationsCount,
    pendingProductsCount,
    openSupportCasesCount,
    pendingPayoutsCount,
    flaggedReviewsCount,
    hasPermission,
  } = useAdmin();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBellOpen, setIsBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsBellOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isBellOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setIsBellOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [isBellOpen]);

  const alerts = [
    {
      id: 'kyc',
      count: pendingApplicationsCount,
      title: `${pendingApplicationsCount} Partner KYC Application(s) Pending`,
      subtitle: 'Review documents & approve new local shops',
      view: 'APPLICATIONS' as AdminViewType,
      icon: <UserCheck className="w-4 h-4 text-error" />,
    },
    {
      id: 'products',
      count: pendingProductsCount,
      title: `${pendingProductsCount} Product SKU(s) Awaiting Moderation`,
      subtitle: 'Verify pricing, attributes & catalog quality',
      view: 'PRODUCTS' as AdminViewType,
      icon: <Package className="w-4 h-4 text-warning" />,
    },
    {
      id: 'support',
      count: openSupportCasesCount,
      title: `${openSupportCasesCount} Open Support Dispute(s)`,
      subtitle: 'Resolve buyer complaints & refund requests',
      view: 'SUPPORT' as AdminViewType,
      icon: <Headphones className="w-4 h-4 text-warning" />,
    },
    {
      id: 'payouts',
      count: pendingPayoutsCount,
      title: `${pendingPayoutsCount} Partner Payout Batch(es) Due`,
      subtitle: 'Verify settlements and record bank UTRs',
      view: 'PAYOUTS' as AdminViewType,
      icon: <Wallet className="w-4 h-4 text-info" />,
    },
    {
      id: 'reviews',
      count: flaggedReviewsCount,
      title: `${flaggedReviewsCount} Flagged Customer Review(s)`,
      subtitle: 'Moderate spam or low-rating quality alerts',
      view: 'REVIEWS' as AdminViewType,
      icon: <Star className="w-4 h-4 text-warning" />,
    },
  ].filter((a) => a.count > 0 && hasPermission(a.view, 'view'));

  const totalAlerts = alerts.reduce((sum, a) => sum + a.count, 0);

  return (
    <>
      {/* Global Quick Search Trigger */}
      <button
        type="button"
        onClick={() => setIsSearchOpen(true)}
        className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium bg-page hover:bg-surface-muted text-ink-muted border border-line transition-colors cursor-pointer"
        title="Global Admin Search (Ctrl+K)"
      >
        <Search className="w-3.5 h-3.5 text-brand-ink" />
        <span className="hidden lg:inline">Quick Search...</span>
        <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-xs font-semibold bg-card border border-line rounded text-ink-muted">
          ⌘K
        </kbd>
      </button>

      {/* Unified Notification Bell Dropdown */}
      <div ref={bellRef} className="relative">
        <button
          type="button"
          onClick={() => setIsBellOpen((prev) => !prev)}
          aria-label="Admin notifications"
          className="relative w-9 h-9 rounded-full bg-card hover:bg-page border border-line flex items-center justify-center text-ink-muted transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {totalAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-error-fill text-on-inverse text-xs font-bold flex items-center justify-center">
              {totalAlerts}
            </span>
          )}
        </button>

        {isBellOpen && (
          <div className="popover-in absolute right-0 mt-2 w-80 bg-card border border-line rounded-2xl shadow-lg overflow-hidden z-50 text-left">
            <div className="px-4 py-3 bg-page border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                <span className="text-xs font-bold text-ink">Admin Action Queue</span>
              </div>
              <span className="text-xs font-semibold text-ink-muted">{totalAlerts} pending</span>
            </div>

            <div className="p-2 max-h-80 overflow-y-auto divide-y divide-line">
              {alerts.length === 0 ? (
                <p className="p-4 text-xs text-center text-ink-muted">
                  All clear — no pending operational alerts.
                </p>
              ) : (
                alerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      setIsBellOpen(false);
                      onSelectView(alert.view);
                    }}
                    className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-page transition-colors cursor-pointer text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-page border border-line flex items-center justify-center shrink-0">
                      {alert.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ink">{alert.title}</p>
                      <p className="text-xs text-ink-muted">{alert.subtitle}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-subtle mt-1 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {isSearchOpen && <QuickSearchDialog onClose={() => setIsSearchOpen(false)} onSelectView={onSelectView} />}
    </>
  );
};

/** The Ctrl+K search. Its five lists load only once it is opened, not on every admin page load. */
const QuickSearchDialog: React.FC<{ onClose: () => void; onSelectView: (view: AdminViewType) => void }> = ({ onClose, onSelectView }) => {
  const { pendingPayoutsCount, hasPermission } = useAdmin();
  const { serviceAreas } = useAdminCoverage();
  const { customers } = useAdminCustomers();
  const { sellers } = useAdminSellers();
  const { products } = useAdminProducts();
  const { adminOrders: orders } = useAdminOrders();
  // The hooks above give empty lists while loading or after a failure; say so instead of "no results".
  const { loading, failed } = useQueries({
    queries: [adminCoverageQuery(true), adminCustomersQuery(true), adminSellersQuery(true), adminProductsQuery(true), adminOrdersQuery(true)] as UseQueryOptions[],
    combine: (results) => ({
      loading: results.some((q) => q.isPending),
      failed: results.some((q) => q.data === undefined && q.isError),
    }),
  });
  const [query, setQuery] = useState('');

  useEffect(() => lockBodyScroll(), []);

  const searchResults = useMemo<QuickResult[]>(() => {
    const q = query.trim().toLowerCase();
    const results: QuickResult[] = [];

    if (!q) {
      const quickJumps: QuickResult[] = [
        { id: 'nav_customers', category: 'Quick Jump', title: 'Customers Management', subtitle: loading ? 'Customer list' : `${customers.length} registered customers`, targetView: 'CUSTOMERS' },
        { id: 'nav_payouts', category: 'Quick Jump', title: 'Payments & Partner Payouts', subtitle: `${pendingPayoutsCount} pending settlement batches`, targetView: 'PAYOUTS' },
        { id: 'nav_analytics', category: 'Quick Jump', title: 'Reports & Analytics', subtitle: 'GMV trends, payment mix & city growth', targetView: 'ANALYTICS' },
        { id: 'nav_banners', category: 'Quick Jump', title: 'Home Banners & CMS', subtitle: 'Manage hero promos, featured shops & policies', targetView: 'CMS_BANNERS' },
      ];
      return quickJumps.filter((r) => hasPermission(r.targetView, 'view'));
    }

    sellers.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.villageName.toLowerCase().includes(q) || s.phone.includes(q)) {
        results.push({
          id: `sel_${s.id}`,
          category: 'Seller',
          title: s.name,
          subtitle: `${s.villageName} • ${s.status}`,
          targetView: 'SELLERS',
        });
      }
    });

    customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.villageName.toLowerCase().includes(q)) {
        results.push({
          id: `cust_${c.id}`,
          category: 'Customer',
          title: c.name,
          subtitle: `${c.phone} • ${c.villageName}`,
          targetView: 'CUSTOMERS',
        });
      }
    });

    orders.forEach((o) => {
      if (o.id.toLowerCase().includes(q) || o.sellerName.toLowerCase().includes(q)) {
        results.push({
          id: `ord_${o.id}`,
          category: 'Order',
          title: o.id,
          subtitle: `${o.sellerName} • ${o.status}`,
          targetView: 'ORDERS',
        });
      }
    });

    products.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.sellerName.toLowerCase().includes(q)) {
        results.push({
          id: `prod_${p.id}`,
          category: 'Product',
          title: p.name,
          subtitle: `${p.sellerName} • ${p.vertical}`,
          targetView: 'PRODUCTS',
        });
      }
    });

    serviceAreas.forEach((v) => {
      if (v.name.toLowerCase().includes(q) || v.postalCode.includes(q)) {
        results.push({
          id: `area_${v.id}`,
          category: 'Service Area',
          title: v.name,
          subtitle: `PIN ${v.postalCode} • ${v.district}`,
          targetView: 'SELLER_COVERAGE',
        });
      }
    });

    return results.filter((r) => hasPermission(r.targetView, 'view')).slice(0, 10);
  }, [query, sellers, customers, orders, products, serviceAreas, pendingPayoutsCount, hasPermission, loading]);

  return (
    <>
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 pb-6 bg-overlay backdrop-blur-xs overflow-hidden"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Global Admin Search"
          >
            <div
              className="w-full max-w-lg max-h-[calc(100dvh-5.5rem)] bg-card rounded-2xl border border-line shadow-lg flex flex-col overflow-hidden text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 flex items-center gap-2.5 px-4 py-3 border-b border-line">
                <Search className="w-4 h-4 text-brand-ink shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search partners, customers, order IDs, products, cities, or pincodes..."
                  className="min-w-0 flex-1 text-sm text-ink placeholder-ink-subtle outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1 text-ink-muted hover:text-ink rounded-xl cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-2 space-y-1">
                {searchResults.length === 0 ? (
                  <p className="p-6 text-xs text-center text-ink-muted" role="status">
                    {loading
                      ? 'Loading partners, customers, orders and products…'
                      : failed
                        ? 'Some lists could not be loaded, so results may be missing. Close search and try again.'
                        : <>No matching partners, customers, orders, or products found for &ldquo;{query}&rdquo;.</>}
                  </p>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        setQuery('');
                        onSelectView(res.targetView);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-page transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
                          {res.category === 'Seller' ? (
                            <Store className="w-3.5 h-3.5" />
                          ) : res.category === 'Customer' ? (
                            <Users className="w-3.5 h-3.5" />
                          ) : (
                            <Search className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{res.title}</p>
                          <p className="text-xs text-ink-muted truncate">{res.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted shrink-0">
                        {res.category === 'Seller' ? 'Partner' : res.category}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
