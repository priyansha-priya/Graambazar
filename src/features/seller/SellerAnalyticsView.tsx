/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TazgoLoader } from '../../components/feedback/TazgoLoader';
import {
  BarChart3,
  Bike,
  Download,
  IndianRupee,
  Loader2,
  PackageOpen,
  RotateCcw,
  ShoppingBag,
  Store as StoreIcon,
  Users,
  Wallet,
} from 'lucide-react';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { formatINR } from '../../utils/currency';
import { KPICard } from '../../components/data-display/KPICard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

/**
 * Store analytics from `GET /api/seller/:sellerCode/analytics?days=` only. A store without orders
 * shows zeros and "No orders yet": nothing on this screen is made up in the browser.
 */

type TimeRange = 7 | 14 | 30;
type ChartMetric = 'ORDERS' | 'REVENUE';
type ProductSort = 'REVENUE' | 'UNITS';

interface SellerAnalytics {
  sellerId: string;
  days: number;
  summary: {
    totalOrders: number;
    completedOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    deliveredRevenuePaise: number;
    avgOrderValuePaise: number;
    codPendingPaise: number;
    uniqueCustomers: number;
  };
  paymentBreakdown: Record<string, { count: number; amountPaise: number }>;
  fulfilmentBreakdown: Record<string, number>;
  topProducts: Array<{ name: string; unitsSold: number; revenuePaise: number }>;
  dailySeries: Array<{ dateKey: string; orders: number; revenuePaise: number }>;
}

interface DayPoint {
  dateKey: string;
  shortDay: string;
  dateLabel: string;
  orders: number;
  revenuePaise: number;
}

const PAYMENT_LABELS: Record<string, string> = {
  COD: 'Cash on delivery',
  SELLER_UPI: 'Partner UPI',
  ONLINE: 'Online payment',
  UDHAR: 'Udhari',
};

const FULFILMENT_LABELS: Record<string, string> = { DELIVERY: 'Delivery', PICKUP: 'Pickup' };

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Empty days for the chosen window, used until (or unless) the server's series arrives. */
const emptySeries = (days: number): SellerAnalytics['dailySeries'] =>
  Array.from({ length: days }, (_, i) => ({
    dateKey: new Date(Date.now() - (days - 1 - i) * 86400_000).toISOString().slice(0, 10),
    orders: 0,
    revenuePaise: 0,
  }));

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const Section: React.FC<{ title: string; subtitle?: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  title,
  subtitle,
  icon,
  children,
  className = '',
}) => (
  <div className={`bg-card rounded-2xl border border-line p-5 shadow-xs ${className}`}>
    <div className="flex items-center justify-between pb-3 border-b border-line">
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {icon}
    </div>
    <div className="mt-4">{children}</div>
  </div>
);

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <p className="py-6 text-center text-xs text-ink-muted">{text}</p>
);

export const SellerAnalyticsView: React.FC = () => {
  // The real stores this user manages (the same choice as the other seller screens).
  const { stores, store, storesLoading, selectStore } = useSellerOrders();
  const storeId = store?.id ?? null;

  const [days, setDays] = useState<TimeRange>(7);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('ORDERS');
  const [productSort, setProductSort] = useState<ProductSort>('REVENUE');
  const [hovered, setHovered] = useState<DayPoint | null>(null);
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setAnalytics(null);
    setError(null);
    if (!storeId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/seller/${encodeURIComponent(storeId)}/analytics?days=${days}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { analytics?: SellerAnalytics; error?: string };
        if (!active) return;
        if (res.ok && data.analytics) setAnalytics(data.analytics);
        else setError(data.error || 'Unable to load your store analytics right now.');
      })
      .catch(() => active && setError('Unable to load your store analytics right now.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [storeId, days, reloadKey]);

  const summary = analytics?.summary;
  const totalOrders = summary?.totalOrders ?? 0;
  const hasOrders = totalOrders > 0;

  const series = useMemo<DayPoint[]>(
    () =>
      (analytics?.dailySeries.length ? analytics.dailySeries : emptySeries(days)).map((pt) => {
        const dt = new Date(`${pt.dateKey}T00:00:00Z`);
        return {
          ...pt,
          shortDay: DAY_NAMES[dt.getUTCDay()],
          dateLabel: dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        };
      }),
    [analytics, days]
  );

  /** Value of the orders that were not cancelled or rejected (the server's daily revenue). */
  const orderValuePaise = useMemo(() => series.reduce((sum, d) => sum + d.revenuePaise, 0), [series]);
  const maxValue = useMemo(
    () => Math.max(1, ...series.map((d) => (chartMetric === 'ORDERS' ? d.orders : d.revenuePaise))),
    [series, chartMetric]
  );

  const topProducts = useMemo(() => {
    const list = analytics?.topProducts ?? [];
    return [...list].sort((a, b) => (productSort === 'REVENUE' ? b.revenuePaise - a.revenuePaise : b.unitsSold - a.unitsSold));
  }, [analytics, productSort]);
  const topRevenue = topProducts.reduce((sum, p) => sum + p.revenuePaise, 0);

  const payments = Object.entries(analytics?.paymentBreakdown ?? {}).sort((a, b) => b[1].count - a[1].count);
  const fulfilment = Object.entries(analytics?.fulfilmentBreakdown ?? {});

  const exportCsv = useCallback(() => {
    if (!analytics || !store) return;
    const rows = [['Date', 'Orders', 'Order value (Rs)'], ...analytics.dailySeries.map((d) => [d.dateKey, String(d.orders), (d.revenuePaise / 100).toFixed(2)])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${store.id}-analytics-${analytics.days}d.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [analytics, store]);

  if (storesLoading && !store) {
    return (
      <div className="flex justify-center py-16">
        <TazgoLoader inline size={96} messages={['Loading your store…']} />
      </div>
    );
  }

  if (!store) {
    return (
      <div className="bg-card rounded-2xl border border-line p-8 text-center space-y-2">
        <StoreIcon className="w-8 h-8 mx-auto text-ink-subtle" />
        <p className="text-sm font-bold text-ink">No store yet</p>
        <p className="text-xs text-ink-muted">Analytics appear here once you have a Tazgo store.</p>
      </div>
    );
  }

  const location = [store.locality, store.city].filter(Boolean).join(', ');

  return (
    <div className="space-y-6 text-left animate-fade-in">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs uppercase font-bold tracking-wider text-ink-muted">Store analytics</span>
            <Badge variant="primary" size="sm">
              दुकान एनालिटिक्स
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0">
            <h1 className="text-2xl font-bold text-ink">Store Analytics</h1>
            {stores.length > 1 && (
              <select
                aria-label="Switch store"
                value={store.id}
                onChange={(e) => selectStore(e.target.value)}
                className="w-full sm:w-auto min-w-0 max-w-full sm:max-w-xs h-9 pointer-coarse:h-11 text-sm font-semibold px-3 bg-surface-muted border border-line-strong rounded-xl text-ink cursor-pointer"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            <strong>{store.name}</strong>
            {location ? ` • ${location}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-surface-muted p-1 rounded-full border border-line">
            {([7, 14, 30] as TimeRange[]).map((range) => (
              <button
                key={range}
                onClick={() => setDays(range)}
                aria-pressed={days === range}
                className={`min-h-8 pointer-coarse:min-h-11 px-3.5 text-xs font-bold rounded-full cursor-pointer ${
                  days === range ? 'bg-brand text-on-brand shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Last {range} Days
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={!analytics}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {error ? (
        <div className="bg-card rounded-2xl border border-line p-6 text-center space-y-3">
          <p className="text-sm text-error" role="alert">
            {error}
          </p>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          {loading && !analytics && (
            <div className="flex items-center gap-2 text-xs text-ink-muted" role="status">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading figures…
            </div>
          )}
          {analytics && !hasOrders && (
            <div className="rounded-2xl border border-line bg-surface-muted px-4 py-3 text-xs text-ink flex items-start gap-2" role="status">
              <PackageOpen className="w-4 h-4 text-brand-ink shrink-0" />
              <span>
                <strong>No orders in the last {analytics.days} days.</strong> Your figures will fill in here as customers
                order{store.isPaused ? ': turn your store on from the dashboard so customers can find it.' : '.'}
              </span>
            </div>
          )}

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <KPICard
              size="sm"
              title="Order value"
              value={formatINR(orderValuePaise)}
              icon={<IndianRupee className="w-5 h-5" />}
              helperText="Orders not cancelled or rejected"
              badgeText={`${days}D`}
            />
            <KPICard
              size="sm"
              title="Orders"
              value={`${totalOrders}`}
              icon={<ShoppingBag className="w-5 h-5" />}
              helperText={`${summary?.completedOrders ?? 0} completed · ${summary?.pendingOrders ?? 0} open · ${summary?.cancelledOrders ?? 0} cancelled`}
            />
            <KPICard
              size="sm"
              title="Average completed order"
              value={formatINR(summary?.avgOrderValuePaise ?? 0)}
              icon={<BarChart3 className="w-5 h-5" />}
              helperText={`${formatINR(summary?.deliveredRevenuePaise ?? 0)} from completed orders`}
            />
            <KPICard
              size="sm"
              title="Customers"
              value={`${summary?.uniqueCustomers ?? 0}`}
              icon={<Users className="w-5 h-5" />}
              helperText="Different customers who ordered"
            />
          </div>

          {/* Daily chart */}
          <div className="bg-card rounded-2xl border border-line p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-ink">Daily orders and order value</h2>
                  <Badge variant="primary" size="sm">
                    दैनिक ऑर्डर ग्राफ
                  </Badge>
                </div>
                <p className="text-xs text-ink-muted mt-0.5">Orders placed with your store each day</p>
              </div>
              <div className="flex bg-page border border-line p-1 rounded-full text-xs font-semibold self-start sm:self-auto">
                {(['ORDERS', 'REVENUE'] as ChartMetric[]).map((metric) => (
                  <button
                    key={metric}
                    onClick={() => setChartMetric(metric)}
                    type="button"
                    aria-pressed={chartMetric === metric}
                    className={`px-3 py-1 pointer-coarse:min-h-11 rounded-full transition-colors cursor-pointer flex items-center gap-1.5 ${
                      chartMetric === metric ? 'bg-brand text-on-brand shadow-xs' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {metric === 'ORDERS' ? <ShoppingBag className="w-3 h-3" /> : <IndianRupee className="w-3 h-3" />}
                    <span>{metric === 'ORDERS' ? 'Orders' : 'Order value (₹)'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="h-10 mt-3 flex items-center px-3 bg-page rounded-xl border border-line text-xs">
              {hovered ? (
                <div className="flex flex-wrap items-center gap-4 text-ink font-medium">
                  <span className="font-bold text-brand-ink">
                    {hovered.dateLabel} ({hovered.shortDay}):
                  </span>
                  <span>
                    <strong>{hovered.orders}</strong> orders
                  </span>
                  <span>
                    Value: <strong>{formatINR(hovered.revenuePaise)}</strong>
                  </span>
                </div>
              ) : (
                <span className="text-ink-muted">Point at a day to see its orders and order value.</span>
              )}
            </div>

            {/* Loading: a chart-sized placeholder. No orders: say so instead of drawing empty columns
                that read like data. */}
            {!analytics ? (
              <div className="mt-4 h-64 rounded-xl skeleton-shimmer" aria-hidden="true" />
            ) : !hasOrders ? (
              <div className="mt-4 flex h-40 items-center justify-center rounded-xl border border-dashed border-line-strong text-sm text-ink-muted">
                No orders to chart for these days yet.
              </div>
            ) : (
            <div className="mt-4 relative pt-6 pb-2">
              <div className="absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between pointer-events-none opacity-40">
                <div className="border-b border-dashed border-line-strong w-full" />
                <div className="border-b border-dashed border-line-strong w-full" />
                <div className="border-b border-dashed border-line-strong w-full" />
                <div className="border-b border-solid border-line-strong w-full" />
              </div>
              <div className="h-64 flex items-end justify-between gap-0.5 sm:gap-2 px-1 sm:px-2 z-10 relative">
                {series.map((d, index) => {
                  const value = chartMetric === 'ORDERS' ? d.orders : d.revenuePaise;
                  // A day without orders has no bar.
                  const height = value > 0 ? Math.max(4, Math.round((value / maxValue) * 100)) : 0;
                  const isHovered = hovered?.dateKey === d.dateKey;
                  return (
                    <div
                      key={d.dateKey}
                      onMouseEnter={() => setHovered(d)}
                      onMouseLeave={() => setHovered(null)}
                      className="flex-1 min-w-0 flex flex-col items-center h-full justify-end group cursor-default"
                    >
                      <div className="w-full max-w-[42px] flex flex-col justify-end h-full">
                        <div
                          style={{ height: `${height}%` }}
                          className={`w-full rounded-t-md ${isHovered ? 'bg-brand-hover' : 'bg-brand'}`}
                        />
                      </div>
                      {/* 30 days: a date every fifth day so the labels don't overlap. */}
                      <div className={`mt-2 text-center ${days === 30 && index % 5 !== 0 ? 'invisible' : ''}`}>
                        <span className={`block text-xs font-bold ${isHovered ? 'text-brand-ink' : 'text-ink'}`}>
                          {days === 30 ? d.dateLabel.split(' ')[0] : d.shortDay}
                        </span>
                        {days !== 30 && <span className="block text-xs text-ink-muted">{d.dateLabel.split(' ')[0]}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            )}

            <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-end text-xs gap-2">
              <span className="font-semibold text-ink">Total for the period:</span>
              <span className="font-bold text-brand-ink">
                {totalOrders} orders ({formatINR(orderValuePaise)})
              </span>
            </div>
          </div>

          {/* Top products + payment / fulfilment */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-card rounded-2xl border border-line p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-ink">Top-selling products</h2>
                    <Badge variant="primary" size="sm">
                      बेस्ट सेलिंग उत्पाद
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5">Your best sellers in this period</p>
                </div>
                <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-full text-xs font-semibold self-start">
                  {(['REVENUE', 'UNITS'] as ProductSort[]).map((sort) => (
                    <button
                      key={sort}
                      onClick={() => setProductSort(sort)}
                      aria-pressed={productSort === sort}
                      className={`min-h-8 pointer-coarse:min-h-11 px-3 rounded-full cursor-pointer ${
                        productSort === sort ? 'bg-card text-ink shadow-xs font-bold' : 'text-ink-muted'
                      }`}
                    >
                      {sort === 'REVENUE' ? 'By value (₹)' : 'By units sold'}
                    </button>
                  ))}
                </div>
              </div>
              {topProducts.length === 0 ? (
                <Empty text="No products sold yet in this period." />
              ) : (
                <div className="mt-4 divide-y divide-line">
                  {topProducts.map((product, rank) => {
                    const share = pct(product.revenuePaise, topRevenue);
                    return (
                      <div key={product.name} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 bg-surface-muted text-ink-muted">
                            {rank + 1}
                          </span>
                          <p className="text-xs font-bold text-ink truncate">{product.name}</p>
                        </div>
                        <div className="flex items-center gap-6 shrink-0">
                          <div className="text-right">
                            <span className="text-xs font-bold text-ink block">{product.unitsSold} sold</span>
                            <span className="text-xs font-bold text-brand-ink block">{formatINR(product.revenuePaise)}</span>
                          </div>
                          <div className="w-20 hidden sm:block">
                            <div className="flex justify-between text-xs text-ink-muted font-semibold mb-1">
                              <span>Share</span>
                              <span>{share}%</span>
                            </div>
                            <div className="w-full bg-line h-1.5 rounded-full overflow-hidden">
                              <div style={{ width: `${share}%` }} className="bg-brand h-full rounded-full" />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <Section title="Payments" subtitle="How customers paid" icon={<Wallet className="w-5 h-5 text-brand-ink" />}>
                {payments.length === 0 ? (
                  <Empty text="No payments yet." />
                ) : (
                  <div className="space-y-3">
                    {payments.map(([method, { count, amountPaise }]) => (
                      <div key={method} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-ink">{PAYMENT_LABELS[method] ?? method.replace(/_/g, ' ')}</span>
                          <span className="font-extrabold text-brand-ink">{pct(count, totalOrders)}%</span>
                        </div>
                        <div className="w-full bg-line h-1.5 rounded-full overflow-hidden">
                          <div style={{ width: `${pct(count, totalOrders)}%` }} className="bg-brand h-full rounded-full" />
                        </div>
                        <span className="text-xs text-ink-muted block">
                          {count} orders · {formatINR(amountPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="Delivery and pickup" icon={<Bike className="w-5 h-5 text-brand-ink" />}>
                {!hasOrders ? (
                  <Empty text="No orders yet." />
                ) : (
                  <div className="space-y-3">
                    {fulfilment.map(([mode, count]) => (
                      <div key={mode} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-ink">{FULFILMENT_LABELS[mode] ?? mode}</span>
                          <span className="font-extrabold text-brand-ink">
                            {count} ({pct(count, totalOrders)}%)
                          </span>
                        </div>
                        <div className="w-full bg-line h-1.5 rounded-full overflow-hidden">
                          <div style={{ width: `${pct(count, totalOrders)}%` }} className="bg-brand h-full rounded-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
