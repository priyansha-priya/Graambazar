import React from 'react';
import { QuickItem } from '../../../types/quick';
import { formatINR } from '../../../utils/currency';

export const QuickItemCard: React.FC<{ item: QuickItem; onOpen: () => void; onAdd: () => void }> = ({ item, onOpen, onAdd }) => (
  <article className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm flex flex-col">
    <button type="button" onClick={onOpen} className="text-left">
      <div className="h-32 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
        {item.imageUrls[0] ? <img src={item.imageUrls[0]} alt={item.name} className="h-full w-full object-contain" loading="lazy" /> : <span className="text-sm text-slate-400">No image</span>}
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-900 line-clamp-2">{item.name}</p>
      <p className="text-xs text-slate-500">{item.brand ? `${item.brand} · ` : ''}{item.packSize}</p>
    </button>
    <div className="mt-2 flex items-baseline gap-2">
      <span className="font-bold">{formatINR(item.pricePaise)}</span>
      {item.mrpPaise > item.pricePaise && <><span className="text-xs text-slate-400 line-through">{formatINR(item.mrpPaise)}</span><span className="text-xs text-green-700">{item.discountPercent}% off</span></>}
    </div>
    {item.lowStockCount !== undefined && <p className="mt-1 text-xs font-medium text-amber-700">Only {item.lowStockCount} left</p>}
    {item.maxQtyPerOrder && <p className="text-xs text-slate-500">Max {item.maxQtyPerOrder} per order</p>}
    <button type="button" onClick={onAdd} disabled={!item.inStock} className="mt-auto pt-2">
      <span className={`block rounded-lg border px-3 py-2 text-sm font-bold ${item.inStock ? 'border-green-700 text-green-800 hover:bg-green-50' : 'border-slate-200 text-slate-400'}`}>{item.inStock ? 'Add to cart' : 'Out of stock'}</span>
    </button>
  </article>
);
