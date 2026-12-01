import React from 'react';
import { Minus, Package, Plus } from 'lucide-react';
import { QuickItem } from '../../../types/quick';
import { formatINR } from '../../../utils/currency';

export const QuickItemStockStatus: React.FC<{ item: QuickItem }> = ({ item }) => (
  <>
    {!item.inStock ? (
      <p className="mt-1 text-xs font-medium text-error-ink">Out of stock</p>
    ) : item.lowStockCount !== undefined ? (
      <p className="mt-1 text-xs font-medium text-warning-ink">Only {item.lowStockCount} left</p>
    ) : null}
  </>
);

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
      <button
        type="button"
        onClick={onAdd}
        disabled={cannotAdd}
        className="mt-auto pt-2"
      >
        <span className={`block rounded-lg border px-3 py-2 text-sm font-bold ${item.inStock ? 'border-green-700 text-success-ink hover:bg-success-soft' : 'border-line text-ink-subtle'}`}>
          {!item.inStock ? 'Out of stock' : cannotAdd ? 'Unavailable' : 'Add to cart'}
        </span>
      </button>
    );
  }

  const step = item.quantityRules?.quantityStep ?? 1;
  const max = item.maxQtyPerOrder;
  const cannotIncrease = !item.inStock
    || (max !== undefined && quantity + step > max + 1e-9)
    || (item.lowStockCount !== undefined && quantity + step > item.lowStockCount + 1e-9);
  const atMax = max !== undefined && quantity + step > max + 1e-9 && item.inStock;
  const precision = item.quantityRules?.quantityPrecision ?? 0;

  return (
    <div className="mt-auto pt-2">
      <div className="flex items-center justify-between rounded-lg border border-green-700 px-2 py-1.5">
        <button type="button" onClick={onDecrease} aria-label={`Decrease ${item.name}`} className="rounded p-1 text-success-ink hover:bg-success-soft">
          <Minus className="h-4 w-4" />
        </button>
        <span aria-live="polite" className="min-w-10 text-center text-sm font-bold">
          {quantity.toLocaleString('en-IN', { maximumFractionDigits: precision })}
        </span>
        <button type="button" onClick={onIncrease} disabled={cannotIncrease} aria-label={`Increase ${item.name}`} className="rounded p-1 text-success-ink hover:bg-success-soft disabled:cursor-not-allowed disabled:opacity-40">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {atMax && <p className="mt-1 text-center text-xs font-medium text-ink-muted">Max {max} per order</p>}
    </div>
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
  <article className="rounded-2xl border border-line bg-card p-3 shadow-sm flex flex-col">
    <button type="button" onClick={onOpen} className="text-left">
      <div className="h-32 rounded-xl bg-surface-muted flex items-center justify-center overflow-hidden">
        {item.imageUrls[0] ? (
          <img src={item.imageUrls[0]} alt={item.name} className="h-full w-full object-contain" loading="lazy" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-green-50 to-amber-50 text-ink-subtle">
            <Package aria-hidden="true" className="h-8 w-8 text-success-ink/60" />
            <span className="text-xs">Image coming soon</span>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm font-semibold text-ink line-clamp-2">{item.name}</p>
      <p className="text-xs text-ink-muted">{item.brand ? `${item.brand} · ` : ''}{item.packSize}</p>
    </button>
    <div className="mt-2 flex items-baseline gap-2">
      <span className="font-bold">{formatINR(item.pricePaise)}</span>
      {item.mrpPaise > item.pricePaise && <><span className="text-xs text-ink-subtle line-through">{formatINR(item.mrpPaise)}</span><span className="text-xs text-success-ink">{item.discountPercent}% off</span></>}
    </div>
    <QuickItemStockStatus item={item} />
    <QuickQuantityControl item={item} quantity={quantity} onAdd={onAdd} onDecrease={onDecrease} onIncrease={onIncrease} />
  </article>
);
