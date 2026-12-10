import React, { useState } from 'react';
import { Minus, Package, Plus } from 'lucide-react';
import { QuickItem } from '../../../types/quick';
import { formatPrice } from '../../../utils/currency';
import { TickNumber } from '../../../components/ui/TickNumber';

export const QuickItemStockStatus: React.FC<{ item: QuickItem }> = ({ item }) => (
  <>
    {!item.inStock ? (
      <p className="mt-1 text-xs font-medium text-error-ink">Out of stock</p>
    ) : item.lowStockCount !== undefined ? (
      <p className="mt-1 text-xs font-medium text-warning-ink">Only {item.lowStockCount} left</p>
    ) : null}
  </>
);

/** Add button and stepper share one 44 px box, so swapping them never moves the card. */
const CONTROL = 'flex h-11 w-full items-center rounded-xl text-sm font-bold';

export const QuickQuantityControl: React.FC<{
  item: QuickItem;
  quantity: number;
  onAdd: () => void;
  onDecrease: () => void;
  onIncrease: () => void;
}> = ({ item, quantity, onAdd, onDecrease, onIncrease }) => {
  const min = item.quantityRules?.minQuantity ?? 1;
  if (quantity <= 0) {
    const cannotAdd = !item.inStock
      || (item.maxQtyPerOrder !== undefined && min > item.maxQtyPerOrder + 1e-9)
      || (item.lowStockCount !== undefined && min > item.lowStockCount + 1e-9);
    return (
      <div className="mt-auto pt-2">
        <button
          type="button"
          onClick={onAdd}
          disabled={cannotAdd}
          aria-label={cannotAdd ? undefined : `Add ${item.name} to cart`}
          className={`${CONTROL} justify-center border transition-[scale,background-color] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] enabled:active:scale-[0.97] ${
            cannotAdd
              ? 'border-line text-ink-subtle cursor-not-allowed'
              : 'border-brand bg-card text-brand-ink hover:bg-brand-soft cursor-pointer'
          }`}
        >
          {!item.inStock ? 'Out of stock' : cannotAdd ? 'Unavailable' : 'Add'}
        </button>
      </div>
    );
  }

  const step = item.quantityRules?.quantityStep ?? 1;
  const max = item.maxQtyPerOrder;
  const cannotIncrease = !item.inStock
    || (max !== undefined && quantity + step > max + 1e-9)
    || (item.lowStockCount !== undefined && quantity + step > item.lowStockCount + 1e-9);
  const atMax = max !== undefined && quantity + step > max + 1e-9 && item.inStock;
  const precision = item.quantityRules?.quantityPrecision ?? 0;
  const stepButton = 'flex h-full w-11 shrink-0 items-center justify-center rounded-xl text-on-brand hover:bg-black/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="mt-auto pt-2">
      <div className={`${CONTROL} justify-between bg-brand text-on-brand`}>
        <button type="button" onClick={onDecrease} aria-label={`Decrease ${item.name}`} className={stepButton}>
          <Minus className="h-4 w-4" />
        </button>
        <span aria-live="polite" className="min-w-0 flex-1 text-center tabular-nums">
          <TickNumber value={quantity}>{quantity.toLocaleString('en-IN', { maximumFractionDigits: precision })}</TickNumber>
        </span>
        <button type="button" onClick={onIncrease} disabled={cannotIncrease} aria-label={`Increase ${item.name}`} className={stepButton}>
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {atMax && <p className="mt-1 text-center text-xs font-medium text-ink-muted">Max {max} per order</p>}
    </div>
  );
};

/** Product photo in a square frame; a calm neutral tile when there is none (or it fails to load). */
export const QuickItemImage: React.FC<{ item: QuickItem }> = ({ item }) => {
  const src = item.imageUrls[0];
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <span className="relative block aspect-square overflow-hidden rounded-xl bg-surface-muted">
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover transition-[scale] duration-[var(--tz-dur-base)] ease-[var(--tz-ease-out)] motion-safe:group-hover:scale-[1.03]"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-ink-subtle">
          <Package aria-hidden="true" className="h-9 w-9" strokeWidth={1.5} />
        </span>
      )}
      {item.inStock && item.mrpPaise > item.pricePaise && item.discountPercent > 0 && (
        <span className="absolute left-1.5 top-1.5 rounded-md bg-success-fill px-1.5 py-0.5 text-xs font-bold text-white">
          {item.discountPercent}% off
        </span>
      )}
    </span>
  );
};

export const QuickItemCard: React.FC<{
  item: QuickItem;
  quantity: number;
  onOpen: () => void;
  onAdd: () => void;
  onDecrease: () => void;
  onIncrease: () => void;
}> = ({ item, quantity, onOpen, onAdd, onDecrease, onIncrease }) => (
  // relative: keeps the sr-only labels inside the card, so a scrolling rail can't widen the page.
  <article className={`relative flex w-full flex-col rounded-2xl border border-line bg-card p-2.5 shadow-xs ${item.inStock ? '' : 'opacity-70'}`}>
    <button type="button" onClick={onOpen} className="group text-left cursor-pointer">
      <QuickItemImage item={item} />
      <span className="mt-2 min-h-10 text-sm font-semibold leading-5 text-ink line-clamp-2">{item.name}</span>
      <span className="block truncate text-xs text-ink-muted">{item.brand ? `${item.brand} · ` : ''}{item.packSize}</span>
    </button>
    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
      <span className="font-bold text-ink">{formatPrice(item.pricePaise)}</span>
      {item.mrpPaise > item.pricePaise && (
        <span className="text-xs text-ink-subtle line-through">
          <span className="sr-only">MRP </span>
          {formatPrice(item.mrpPaise)}
        </span>
      )}
    </p>
    <QuickItemStockStatus item={item} />
    <QuickQuantityControl item={item} quantity={quantity} onAdd={onAdd} onDecrease={onDecrease} onIncrease={onIncrease} />
  </article>
);
