/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  IndianRupee,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { Order } from '../../../../types/order';
import { formatINR } from '../../../../utils/currency';
import {
  DashboardDatePreset,
  SalesGranularity,
  computeDashboardTrends,
} from './dashboardHelpers';

/** Tooltip placement: the outer bars anchor to the chart edge. */
const tipPosition = (idx: number, count: number) =>
  idx < 2 ? 'left-0' : idx >= count - 2 ? 'right-0' : 'left-1/2 -translate-x-1/2';

export interface DashboardTrendsSectionProps {
  orders: Order[];
  datePreset: DashboardDatePreset;
  onDatePresetChange: (preset: DashboardDatePreset) => void;
  customFrom: string;
  onCustomFromChange: (val: string) => void;
  customTo: string;
  onCustomToChange: (val: string) => void;
}

const DATE_PRESET_OPTIONS: { key: DashboardDatePreset; label: string }[] = [
  { key: '7D', label: 'Last 7 Days' },
  { key: '30D', label: 'Last 30 Days' },
  { key: '90D', label: 'Last 90 Days' },
  { key: 'CUSTOM', label: 'Custom Range' },
  { key: 'ALL', label: 'All Time' },
];

const GRANULARITY_OPTIONS: { key: SalesGranularity; label: string }[] = [
  { key: 'DAILY', label: 'Daily GMV' },
  { key: 'WEEKLY', label: 'Weekly GMV' },
  { key: 'MONTHLY', label: 'Monthly GMV' },
];

export const DashboardTrendsSection: React.FC<DashboardTrendsSectionProps> = ({
  orders,
  datePreset,
  onDatePresetChange,
  customFrom,
  onCustomFromChange,
  customTo,
  onCustomToChange,
}) => {
  const [granularity, setGranularity] = useState<SalesGranularity>('DAILY');
  const [hoveredSalesIdx, setHoveredSalesIdx] = useState<number | null>(null);
  const [hoveredOrderIdx, setHoveredOrderIdx] = useState<number | null>(null);

  const trends = useMemo(
    () =>
      computeDashboardTrends(
        orders,
        datePreset,
        customFrom,
        customTo,
        granularity
      ),
    [orders, datePreset, customFrom, customTo, granularity]
  );

  const maxGmv = useMemo(
    () => Math.max(...trends.buckets.map((b) => b.gmvPaise), 1),
    [trends.buckets]
  );

  const maxOrders = useMemo(
    () => Math.max(...trends.buckets.map((b) => b.totalOrders), 1),
    [trends.buckets]
  );

  const handlePresetSwitch = (preset: DashboardDatePreset) => {
    onDatePresetChange(preset);
    if (preset === '7D') setGranularity('DAILY');
    if (preset === '30D' && granularity === 'MONTHLY') setGranularity('WEEKLY');
  };

  return (
    <section className="space-y-4">
      {/* Unified Date Filter Bar */}
      <div className="bg-card rounded-2xl border border-line p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">
              Sales &amp; Order Trends
            </h2>
            <p className="text-xs text-ink-muted">
              Dynamically computed from live marketplace orders for the selected date window
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap bg-surface-muted p-1 rounded-xl border border-line gap-0.5">
            {DATE_PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handlePresetSwitch(opt.key)}
                className={`min-h-10 pointer-coarse:min-h-11 px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                  datePreset === opt.key
                    ? 'bg-brand text-on-brand shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {datePreset === 'CUSTOM' && (
            <div className="flex items-center gap-2 flex-wrap bg-page px-3 py-1.5 rounded-xl border border-line">
              <Calendar className="w-3.5 h-3.5 text-ink-muted" />
              <input
                type="date"
                aria-label="Trend start date"
                value={customFrom}
                onChange={(e) => onCustomFromChange(e.target.value)}
                className="min-h-10 text-base sm:text-xs bg-card border border-line rounded-xl px-2 text-ink outline-none focus:border-brand"
              />
              <span className="text-xs text-ink-muted">to</span>
              <input
                type="date"
                aria-label="Trend end date"
                value={customTo}
                onChange={(e) => onCustomToChange(e.target.value)}
                className="min-h-10 text-base sm:text-xs bg-card border border-line rounded-xl px-2 text-ink outline-none focus:border-brand"
              />
            </div>
          )}
        </div>
      </div>

      {/* 2-Column Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Chart 1: Sales Trend (Daily / Weekly / Monthly GMV) */}
        <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-brand-ink" />
                <h3 className="text-sm font-bold text-ink">Sales Trend (GMV)</h3>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Valid order GMV: <strong className="text-ink">{formatINR(trends.periodGmvPaise)}</strong>
                {' • '}Avg Order Value:{' '}
                <strong className="text-ink">{formatINR(trends.avgOrderValuePaise)}</strong>
              </p>
            </div>

            <div className="inline-flex bg-page p-1 rounded-full border border-line self-start sm:self-auto">
              {GRANULARITY_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setGranularity(opt.key)}
                  className={`min-h-10 pointer-coarse:min-h-11 px-3 rounded-full text-xs font-semibold cursor-pointer ${
                    granularity === opt.key
                      ? 'bg-brand text-on-brand'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {trends.buckets.length === 0 ? (
            <div className="h-52 rounded-xl bg-page border border-dashed border-line flex flex-col items-center justify-center text-center p-4">
              <BarChart3 className="w-6 h-6 text-ink-subtle mb-1.5" />
              <p className="text-xs font-semibold text-ink">
                No sales orders in selected date range
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                Choose a broader window or clear custom dates to view live sales activity.
              </p>
            </div>
          ) : (
            <div className="pt-2">
              <div className="h-52 flex items-end gap-2 sm:gap-3 px-2 pt-8 pb-2 bg-page rounded-xl border border-line">
                {trends.buckets.map((bucket, idx) => {
                  const heightPct = Math.max(
                    bucket.gmvPaise > 0 ? Math.round((bucket.gmvPaise / maxGmv) * 100) : 0,
                    bucket.gmvPaise > 0 ? 8 : 2
                  );
                  const isHovered = hoveredSalesIdx === idx;
                  return (
                    <div
                      key={bucket.key}
                      onMouseEnter={() => setHoveredSalesIdx(idx)}
                      onMouseLeave={() => setHoveredSalesIdx(null)}
                      className="flex-1 min-w-0 h-full flex flex-col items-center justify-end relative group"
                    >
                      {/* Hover tooltip; outer bars anchor it to the chart edge so it never widens the page */}
                      {isHovered && (
                      <div
                        className={`absolute -top-7 ${tipPosition(idx, trends.buckets.length)} px-2 py-1 rounded-xl bg-inverse text-on-inverse text-xs font-semibold whitespace-nowrap shadow-md pointer-events-none z-10`}
                      >
                        {bucket.label}: {formatINR(bucket.gmvPaise)} ({bucket.totalOrders} ord)
                      </div>
                      )}

                      <span className="text-xs font-bold text-ink mb-1 tabular-nums truncate max-w-full">
                        {formatINR(bucket.gmvPaise)}
                      </span>

                      <div className="w-full max-w-[48px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-300 ${
                            isHovered ? 'bg-brand-hover' : 'bg-brand'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>

                      <span className="text-xs font-medium text-ink-muted mt-1.5 truncate max-w-full">
                        {bucket.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Chart 2: Orders Trend (Total, Completed, Pending, Cancelled) */}
        <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-info" />
                <h3 className="text-sm font-bold text-ink">Orders Trend by Status</h3>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Total: <strong className="text-ink">{trends.periodOrders}</strong>
                {' • '}Completed: <strong className="text-success">{trends.periodCompleted}</strong>
                {' • '}Pending: <strong className="text-warning">{trends.periodPending}</strong>
                {' • '}Cancelled: <strong className="text-error">{trends.periodCancelled}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-success-fill" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-accent" />
                Pending
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-error-fill" />
                Cancelled
              </span>
            </div>
          </div>

          {trends.buckets.length === 0 ? (
            <div className="h-52 rounded-xl bg-page border border-dashed border-line flex flex-col items-center justify-center text-center p-4">
              <ShoppingBag className="w-6 h-6 text-ink-subtle mb-1.5" />
              <p className="text-xs font-semibold text-ink">
                No orders recorded in selected period
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                Orders placed or updated within the date filter will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="pt-2">
              <div className="h-52 flex items-end gap-2 sm:gap-3 px-2 pt-8 pb-2 bg-page rounded-xl border border-line">
                {trends.buckets.map((bucket, idx) => {
                  const totalHeightPct = Math.max(
                    Math.round((bucket.totalOrders / maxOrders) * 100),
                    10
                  );
                  const otherCount = Math.max(
                    0,
                    bucket.totalOrders -
                      bucket.completedOrders -
                      bucket.pendingOrders -
                      bucket.cancelledOrders
                  );
                  const compPct = (bucket.completedOrders / bucket.totalOrders) * 100;
                  const pendPct = (bucket.pendingOrders / bucket.totalOrders) * 100;
                  const cancPct = (bucket.cancelledOrders / bucket.totalOrders) * 100;
                  const otherPct = (otherCount / bucket.totalOrders) * 100;
                  const isHovered = hoveredOrderIdx === idx;

                  return (
                    <div
                      key={bucket.key}
                      onMouseEnter={() => setHoveredOrderIdx(idx)}
                      onMouseLeave={() => setHoveredOrderIdx(null)}
                      className="flex-1 min-w-0 h-full flex flex-col items-center justify-end relative"
                    >
                      {/* Hover tooltip; outer bars anchor it to the chart edge so it never widens the page */}
                      {isHovered && (
                      <div
                        className={`absolute -top-7 ${tipPosition(idx, trends.buckets.length)} px-2.5 py-1 rounded-xl bg-inverse text-on-inverse text-xs font-semibold whitespace-nowrap shadow-md pointer-events-none z-10`}
                      >
                        {bucket.label}: {bucket.totalOrders} total • {bucket.completedOrders} done •{' '}
                        {bucket.pendingOrders} pend • {bucket.cancelledOrders} canc
                      </div>
                      )}

                      <span className="text-xs font-bold text-ink mb-1 tabular-nums">
                        {bucket.totalOrders}
                      </span>

                      <div className="w-full max-w-[48px] flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-lg overflow-hidden flex flex-col justify-end bg-line transition-all duration-300"
                          style={{ height: `${totalHeightPct}%` }}
                        >
                          {otherPct > 0 && (
                            <div
                              className="w-full bg-ink-subtle"
                              style={{ height: `${otherPct}%` }}
                            />
                          )}
                          {cancPct > 0 && (
                            <div
                              className="w-full bg-error-fill"
                              style={{ height: `${cancPct}%` }}
                            />
                          )}
                          {pendPct > 0 && (
                            <div
                              className="w-full bg-accent"
                              style={{ height: `${pendPct}%` }}
                            />
                          )}
                          {compPct > 0 && (
                            <div
                              className="w-full bg-success-fill"
                              style={{ height: `${compPct}%` }}
                            />
                          )}
                        </div>
                      </div>

                      <span className="text-xs font-medium text-ink-muted mt-1.5 truncate max-w-full">
                        {bucket.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
