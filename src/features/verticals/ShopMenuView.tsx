import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, Loader2, Minus, PauseCircle, Plus, Search, X } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import type { MenuItem, PublicShop, PublicVertical, ShopMenu } from '../../types/verticals';
import { formatINR } from '../../utils/currency';
import { cartLineKey, type CartVertical, type NewCartLine } from '../cart/cartTypes';
import { ItemOptionsSheet, type ItemChoice } from './ItemOptionsSheet';
import { isAbort } from './verticalApi';

const DIET_STYLES: Record<string, { label: string; color: string }> = {
  VEG: { label: 'Veg', color: '#16A34A' },
  NON_VEG: { label: 'Non-veg', color: '#B91C1C' },
  EGG: { label: 'Contains egg', color: '#D97706' },
};

const DietMark: React.FC<{ diet?: string }> = ({ diet }) => {
  const style = diet ? DIET_STYLES[diet] : undefined;
  if (!style) return null;
  return (
    <span
      title={style.label}
      aria-label={style.label}
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-2"
      style={{ borderColor: style.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: style.color }} />
    </span>
  );
};

/** An item with sizes or add-ons opens the picker; a plain item is added straight away. */
const hasChoices = (item: MenuItem) => item.variants.length > 0 || item.optionGroups.length > 0;

const rulesOf = (item: MenuItem): NewCartLine['rules'] => ({
  min: item.quantityRules.minQuantity,
  step: item.quantityRules.quantityStep,
  precision: item.quantityRules.quantityPrecision,
  max: item.quantityRules.maxQtyPerOrder,
});

export const ShopMenuView: React.FC<{
  vertical: PublicVertical;
  shop: PublicShop;
  onBack: () => void;
}> = ({ vertical, shop, onBack }) => {
  const { getCart, addToCart, setQuantity } = useCart();
  const [menu, setMenu] = useState<ShopMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/catalog/sellers/${encodeURIComponent(shop.id)}/menu?vertical=${encodeURIComponent(vertical.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as ShopMenu & { error?: string };
        if (!response.ok) throw new Error(data.error || 'Unable to load this menu.');
        setMenu(data);
      })
      .catch((err) => {
        if (isAbort(err)) return;
        setError(err instanceof Error ? err.message : 'Unable to load this menu.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [shop.id, vertical.id, reloadKey]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const cartVertical: CartVertical = useMemo(() => ({ id: vertical.id, name: vertical.name, kind: 'STORES' }), [vertical]);
  const cart = getCart(vertical.id);
  const cartFromThisShop = cart?.shop.id === shop.id ? cart : undefined;
  const paused = shop.isPaused || Boolean(menu?.shop.isPaused);

  const add = useCallback(
    (item: MenuItem, choice: ItemChoice) => {
      const result = addToCart(
        cartVertical,
        { id: shop.id, name: shop.name },
        {
          productId: item.productId,
          variantId: choice.variantId,
          optionItemIds: choice.optionItemIds,
          quantity: choice.quantity,
          name: item.name,
          detail: choice.detail,
          rules: rulesOf(item),
        }
      );
      if (result === 'added') setNotice(`${item.name} added to your ${vertical.name} cart`);
      setPicking(null);
    },
    [addToCart, cartVertical, shop.id, shop.name, vertical.name]
  );

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const items = (menu?.items ?? []).filter(
      (i) => !q || [i.name, i.hindiName, i.description, i.categoryName].some((t) => t?.toLowerCase().includes(q))
    );
    const byCategory = new Map<string, { name: string; hindiName?: string; items: MenuItem[] }>();
    for (const item of items) {
      const section = byCategory.get(item.categoryId) ?? { name: item.categoryName, hindiName: item.categoryHindiName, items: [] };
      section.items.push(item);
      byCategory.set(item.categoryId, section);
    }
    return [...byCategory.entries()];
  }, [menu, search]);

  return (
    <section className="space-y-4 text-left" aria-label={`${shop.name} menu`}>
      <header className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <button type="button" onClick={onBack} className="flex min-h-[40px] items-center gap-1 text-sm font-semibold text-[#176B2C] cursor-pointer">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All {vertical.name.toLowerCase()} shops
        </button>
        <h1 className="mt-1 text-xl font-bold text-[#1F2937]">{shop.name}</h1>
        <p className="text-sm text-[#6B7280]">{[shop.locality, shop.city].filter(Boolean).join(', ')}</p>
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
          {(menu?.shop.openingHours || shop.openingHours) && (
            <span className="flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">
              <Clock className="h-3 w-3" aria-hidden="true" /> {menu?.shop.openingHours || shop.openingHours}
            </span>
          )}
          {shop.minimumOrderPaise > 0 && (
            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">Min order {formatINR(shop.minimumOrderPaise)}</span>
          )}
        </div>
        {paused && (
          <p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <PauseCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> This shop is not taking orders right now. You can still browse.
          </p>
        )}
      </header>

      {loading && (
        <p className="flex items-center gap-2 text-sm text-[#6B7280]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading menu…
        </p>
      )}
      {!loading && error && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}
      {!loading && !error && menu && menu.items.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-[#6B7280]">This shop has not added any items yet.</p>
      )}

      {!loading && !error && menu && menu.items.length > 0 && (
        <>
          <label className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5">
            <Search className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
            <input
              aria-label={`Search ${shop.name}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search this menu"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          {sections.length > 1 && (
            <nav aria-label="Menu categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {sections.map(([id, section]) => (
                <a
                  key={id}
                  href={`#menu-${id}`}
                  className="shrink-0 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-sm font-medium text-[#374151] hover:border-[#218838]/50"
                >
                  {section.name} <span className="text-[#6B7280]">{section.items.length}</span>
                </a>
              ))}
            </nav>
          )}

          {sections.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-[#6B7280]">No items match “{search.trim()}”.</p>}

          {sections.map(([id, section]) => (
            <section key={id} id={`menu-${id}`} className="scroll-mt-24" aria-label={section.name}>
              <h2 className="text-lg font-bold text-[#1F2937]">
                {section.name}
                {section.hindiName && <span className="ml-2 text-sm font-medium text-[#6B7280]">{section.hindiName}</span>}
              </h2>
              <ul className="mt-2 divide-y divide-[#F1F5F9] rounded-2xl border border-[#E5E7EB] bg-white">
                {section.items.map((item) => {
                  const simpleKey = cartLineKey({ productId: item.productId, optionItemIds: [] });
                  const simpleLine = cartFromThisShop?.lines.find((l) => l.key === simpleKey);
                  const inCart = cartFromThisShop?.lines.filter((l) => l.productId === item.productId).reduce((s, l) => s + l.quantity, 0) ?? 0;
                  const choices = hasChoices(item);
                  const canBuy = item.inStock && !paused;
                  return (
                    <li key={item.productId} className="flex items-start justify-between gap-3 p-3.5">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-semibold text-[#1F2937]">
                          <DietMark diet={item.dietType} />
                          <span className="min-w-0">{item.name}</span>
                        </p>
                        {item.hindiName && <p className="text-xs text-[#6B7280]">{item.hindiName}</p>}
                        <p className="mt-1 text-sm">
                          <span className="font-bold tabular-nums">{formatINR(item.pricePaise)}</span>
                          {item.mrpPaise > item.pricePaise && (
                            <span className="ml-1.5 text-xs text-[#9CA3AF] line-through tabular-nums">{formatINR(item.mrpPaise)}</span>
                          )}
                          <span className="ml-1.5 text-xs text-[#6B7280]">/ {item.unitLabel}</span>
                        </p>
                        {item.description && <p className="mt-1 line-clamp-2 text-xs text-[#6B7280]">{item.description}</p>}
                        <p className="mt-1 flex flex-wrap gap-x-2 text-[11px] font-semibold">
                          {item.prepTimeMinutes && <span className="text-[#6B7280]">{item.prepTimeMinutes} min</span>}
                          {item.onlyLeft && <span className="text-amber-700">Only {item.onlyLeft} left</span>}
                          {item.quantityRules.maxQtyPerOrder && <span className="text-[#6B7280]">Max {item.quantityRules.maxQtyPerOrder} per order</span>}
                          {choices && <span className="text-[#6B7280]">Customisable</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {!item.inStock ? (
                          <span className="rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs font-bold text-[#9CA3AF]">Out of stock</span>
                        ) : !choices && simpleLine ? (
                          <div className="flex items-center rounded-lg border border-[#218838] text-[#176B2C]">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name}`}
                              onClick={() => setQuantity(vertical.id, simpleLine.key, simpleLine.quantity - simpleLine.rules.step)}
                              className="flex h-9 w-9 items-center justify-center cursor-pointer"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="min-w-7 text-center text-sm font-bold tabular-nums">{simpleLine.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Increase ${item.name}`}
                              disabled={simpleLine.rules.max !== undefined && simpleLine.quantity >= simpleLine.rules.max - 1e-9}
                              onClick={() => setQuantity(vertical.id, simpleLine.key, simpleLine.quantity + simpleLine.rules.step)}
                              className="flex h-9 w-9 items-center justify-center cursor-pointer disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() =>
                              choices ? setPicking(item) : add(item, { optionItemIds: [], quantity: item.quantityRules.minQuantity })
                            }
                            className="min-h-[40px] rounded-lg border border-[#218838] px-4 text-sm font-bold text-[#176B2C] hover:bg-[#E8F5E9] cursor-pointer disabled:cursor-not-allowed disabled:border-[#E5E7EB] disabled:text-[#9CA3AF]"
                          >
                            Add{choices ? ' +' : ''}
                          </button>
                        )}
                        {choices && inCart > 0 && <span className="text-[11px] font-semibold text-[#176B2C]">{inCart} in cart</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}

      {picking && <ItemOptionsSheet item={picking} disabled={paused} onClose={() => setPicking(null)} onAdd={(choice) => add(picking, choice)} />}
      {notice && (
        <p role="status" className="fixed bottom-24 left-4 right-4 z-40 mx-auto max-w-md rounded-xl bg-[#1F2937] p-3 text-center text-sm text-white">
          {notice}
        </p>
      )}
    </section>
  );
};
