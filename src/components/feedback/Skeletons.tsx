import React from 'react';
import { Skeleton } from './Loader';

/**
 * Shimmer loaders for the customer screens. Each one copies the size, padding and grid of the
 * content it stands in for, so nothing jumps when the real content arrives. Screen readers
 * hear the label once instead of every grey block.
 */
export const LoadingRegion: React.FC<{
  label: string;
  className?: string;
  /** False when nested inside another loading region (announce once). */
  announce?: boolean;
  children: React.ReactNode;
}> = ({ label, className = '', announce = true, children }) =>
  announce ? (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  ) : (
    <div className={className} aria-hidden="true">
      {children}
    </div>
  );

const repeat = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Home section tabs (VerticalTabs). */
export const TabsSkeleton: React.FC<{ announce?: boolean }> = ({ announce }) => (
  <LoadingRegion label="Loading sections…" announce={announce} className="-mx-4 grid auto-cols-[minmax(8.5rem,1fr)] grid-flow-col gap-2 overflow-hidden px-4 pb-1 sm:auto-cols-[minmax(9.5rem,15rem)] sm:justify-start">
    {repeat(2).map((i) => (
      <div key={i} className="flex min-h-14 items-center gap-2.5 rounded-2xl border border-line bg-card px-3 py-2">
        <Skeleton className="h-9 w-9 shrink-0" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-20 rounded-md" />
          <Skeleton className="h-2.5 w-24 rounded-md" />
        </div>
      </div>
    ))}
  </LoadingRegion>
);

/** One shop card (VerticalShopList ShopCard). */
const ShopCardSkeleton: React.FC = () => (
  <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3.5">
    <Skeleton className="h-14 w-14 shrink-0" />
    {/* Same line heights as the card: name 24px, business line 16px, tags that wrap like the real ones. */}
    <div className="min-w-0 flex-1">
      <Skeleton className="my-1 h-4 w-3/5 rounded-md" />
      <Skeleton className="mt-1 mb-0.5 h-3 w-2/5 rounded-md" />
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-32 rounded-full" />
      </div>
    </div>
  </div>
);

/** Shops of a section (count line + cards). */
export const ShopListSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <LoadingRegion label="Finding shops near you…" className="space-y-3">
    <Skeleton className="h-4 w-44 rounded-md" />
    <div className="grid gap-3 md:grid-cols-2">
      {repeat(count).map((i) => (
        <ShopCardSkeleton key={i} />
      ))}
    </div>
  </LoadingRegion>
);

/** A shop menu: search bar, category chips and item rows (ShopMenuView). */
export const MenuSkeleton: React.FC = () => (
  <LoadingRegion label="Loading menu…" className="space-y-4">
    <Skeleton className="h-11 w-full" />
    <div className="flex gap-2 overflow-hidden py-2">
      {repeat(3).map((i) => (
        <Skeleton key={i} className="h-11 w-32 shrink-0 rounded-full" />
      ))}
    </div>
    {repeat(2).map((section) => (
      <div key={section} className="space-y-2">
        <Skeleton className="h-5 w-40 rounded-md" />
        <div className="divide-y divide-line rounded-2xl border border-line bg-card">
          {repeat(3).map((i) => (
            <div key={i} className="flex items-start justify-between gap-3 p-3.5">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5 rounded-md" />
                <Skeleton className="h-3 w-2/5 rounded-md" />
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-3 w-4/5 rounded-md" />
              </div>
              <Skeleton className="h-11 w-28 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </LoadingRegion>
);

/** Quick commerce product cards (QuickItemCard grid). */
export const ProductGridSkeleton: React.FC<{ count?: number; label?: string; announce?: boolean }> = ({
  count = 10,
  label = 'Loading products…',
  announce,
}) => (
  <LoadingRegion label={label} announce={announce} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    {repeat(count).map((i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </LoadingRegion>
);

/** One QuickItemCard: square photo, two name lines, pack line, price, 44 px Add button. */
const ProductCardSkeleton: React.FC = () => (
  <div className="flex w-full flex-col rounded-2xl border border-line bg-card p-2.5 shadow-xs">
    <Skeleton className="aspect-square w-full" />
    <div className="mt-2 min-h-10 space-y-1.5 py-0.5">
      <Skeleton className="h-3.5 w-11/12 rounded-md" />
      <Skeleton className="h-3.5 w-2/3 rounded-md" />
    </div>
    <Skeleton className="mt-0.5 h-3 w-1/2 rounded-md" />
    <Skeleton className="mt-2 h-4 w-16 rounded-md" />
    <Skeleton className="mt-2.5 h-11 w-full" />
  </div>
);

/** Quick store home: store banner, category tiles and one product rail (QuickCommerceView). */
export const QuickHomeSkeleton: React.FC = () => (
  <LoadingRegion label="Loading store…" className="space-y-4">
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-soft px-4 py-3.5">
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-24 rounded-md" />
        <Skeleton className="h-5 w-48 rounded-md" />
      </div>
      <Skeleton className="h-9 w-20" />
    </div>
    <div>
      <Skeleton className="h-5 w-36 rounded-md" />
      <div className="mt-2 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-8">
        {repeat(8).map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <Skeleton className="h-3 w-4/5 rounded-md" />
          </div>
        ))}
      </div>
    </div>
    <div>
      <Skeleton className="h-5 w-40 rounded-md" />
      <div className="-mx-4 mt-2 flex gap-3 overflow-hidden px-4">
        {repeat(5).map((i) => (
          <div key={i} className="flex w-[9.5rem] shrink-0 sm:w-44">
            <ProductCardSkeleton />
          </div>
        ))}
      </div>
    </div>
  </LoadingRegion>
);

/** Bill: items, a couple of fees and the total (QuoteSummary). */
export const BillSkeleton: React.FC = () => (
  <LoadingRegion label="Checking prices, stock and fees…" className="mt-3 space-y-2.5">
    {['w-12', 'w-16', 'w-20'].map((width) => (
      <div key={width} className="flex justify-between">
        <Skeleton className={`h-4 ${width} rounded-md`} />
        <Skeleton className="h-4 w-16 rounded-md" />
      </div>
    ))}
    <div className="flex justify-between border-t border-line pt-2.5">
      <Skeleton className="h-5 w-16 rounded-md" />
      <Skeleton className="h-5 w-20 rounded-md" />
    </div>
  </LoadingRegion>
);

/** A small inline placeholder, e.g. a line price that is still being worked out. */
export const InlineSkeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-14' }) => (
  // A <span>, so it can sit inside a <p> (a <div> there is invalid HTML).
  <span className={`skeleton-shimmer inline-block align-middle rounded-md ${className}`} aria-hidden="true" />
);

/** Saved delivery address card (CheckoutView). */
export const AddressSkeleton: React.FC = () => (
  <LoadingRegion label="Loading saved addresses…" className="mt-3 space-y-2 rounded-xl border border-line p-3">
    <Skeleton className="h-4 w-40 rounded-md" />
    <Skeleton className="h-3.5 w-11/12 rounded-md" />
    <Skeleton className="h-3 w-28 rounded-md" />
  </LoadingRegion>
);

/** Customer order cards (My Orders). */
export const OrderListSkeleton: React.FC<{ count?: number; label?: string; announce?: boolean }> = ({
  count = 4,
  label = 'Loading your orders…',
  announce,
}) => (
  <LoadingRegion label={label} announce={announce} className="space-y-3">
    {repeat(count).map((i) => (
      <div key={i} className="space-y-2.5 rounded-2xl border border-line bg-card p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-1/2 rounded-md" />
            <Skeleton className="h-3 w-1/3 rounded-md" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-3 w-4/5 rounded-md" />
        <div className="flex justify-between pt-1">
          <Skeleton className="h-4 w-20 rounded-md" />
          <Skeleton className="h-4 w-16 rounded-md" />
        </div>
      </div>
    ))}
  </LoadingRegion>
);

/** Partner live orders, same shape as the screen: store header, order group tabs, order cards. */
export const LiveOrdersSkeleton: React.FC = () => (
  <LoadingRegion label="Loading orders…" className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-card p-4">
      {/* The real StorePicker (caption + store picker, 54 px) fills the row on phones, so the
          Updated / Refresh row (40 px) wraps under it. */}
      <div className="w-full sm:w-auto">
        <Skeleton className="my-0.5 h-3 w-20 rounded-md" />
        <Skeleton className="mt-2 h-8 w-56 max-w-full rounded-lg" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl" />
    </div>
    <div className="flex gap-2 overflow-hidden pb-1">
      {['w-16', 'w-28', 'w-28', 'w-28', 'w-24'].map((width, i) => (
        <Skeleton key={i} className={`h-10 shrink-0 rounded-full pointer-coarse:h-11 ${width}`} />
      ))}
    </div>
    <OrderListSkeleton count={3} announce={false} />
  </LoadingRegion>
);

/** One order's tracking page: steps, items and bill. */
export const OrderTrackingSkeleton: React.FC = () => (
  <LoadingRegion label="Loading your order…" className="space-y-4">
    <div className="space-y-2 rounded-2xl border border-line bg-card p-5">
      <Skeleton className="h-6 w-1/2 rounded-xl" />
      <Skeleton className="h-4 w-1/3 rounded-md" />
    </div>
    <div className="space-y-4 rounded-2xl border border-line bg-card p-5">
      {repeat(5).map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-2/5 rounded-md" />
        </div>
      ))}
    </div>
    <div className="rounded-2xl border border-line bg-card p-5">
      <BillSkeleton />
    </div>
  </LoadingRegion>
);

/** A data table (admin / seller lists): header row plus rows; the first column has an avatar. */
export const TableSkeleton: React.FC<{ rows?: number; columns?: number; label?: string; announce?: boolean }> = ({
  rows = 6,
  columns = 5,
  label = 'Loading records…',
  announce,
}) => (
  <LoadingRegion label={label} announce={announce} className="overflow-hidden rounded-2xl border border-line bg-card">
    <div className="flex items-center gap-4 border-b border-line bg-page px-4 py-3">
      {repeat(columns).map((c) => (
        <Skeleton key={c} className={`h-3 rounded-md ${c === 0 ? 'w-1/4' : 'hidden flex-1 sm:block'}`} />
      ))}
    </div>
    <div className="divide-y divide-line">
      {repeat(rows).map((r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          <div className="flex w-full items-center gap-3 sm:w-1/4">
            <Skeleton className="h-9 w-9 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-4/5 rounded-md" />
              <Skeleton className="h-3 w-1/2 rounded-md" />
            </div>
          </div>
          {repeat(columns - 1).map((c) => (
            <Skeleton key={c} className={`hidden h-3.5 flex-1 rounded-md sm:block ${c === columns - 2 ? 'max-w-[72px]' : ''}`} />
          ))}
        </div>
      ))}
    </div>
  </LoadingRegion>
);

/** Admin / seller portal page: title, stat cards, filter bar and a table. */
export const PortalPageSkeleton: React.FC = () => (
  <LoadingRegion label="Loading…" className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="w-full max-w-md space-y-2 sm:w-2/3">
        <Skeleton className="h-7 w-2/3 rounded-xl" />
        <Skeleton className="h-4 w-full rounded-md" />
      </div>
      <Skeleton className="h-10 w-36" />
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {repeat(4).map((i) => (
        <div key={i} className="space-y-2.5 rounded-2xl border border-line bg-card p-4">
          <Skeleton className="h-3 w-2/3 rounded-md" />
          <Skeleton className="h-7 w-1/2 rounded-xl" />
          <Skeleton className="h-3 w-4/5 rounded-md" />
        </div>
      ))}
    </div>
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-10 w-full max-w-sm" />
      <Skeleton className="h-10 w-28" />
      <Skeleton className="h-10 w-28" />
    </div>
    <TableSkeleton announce={false} />
  </LoadingRegion>
);

/** Whole page while a screen's code is loading (App Suspense fallback). */
export const PageSkeleton: React.FC = () => (
  <LoadingRegion label="Loading…" className="mx-auto max-w-6xl space-y-4 px-4 py-5">
    <TabsSkeleton announce={false} />
    <Skeleton className="h-24 w-full rounded-2xl" />
    <div className="grid gap-3 md:grid-cols-2">
      {repeat(4).map((i) => (
        <ShopCardSkeleton key={i} />
      ))}
    </div>
  </LoadingRegion>
);
