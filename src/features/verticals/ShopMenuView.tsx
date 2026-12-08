import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, Minus, PauseCircle, Plus, Search, UtensilsCrossed, X } from 'lucide-react';
import { MenuSkeleton } from '../../components/feedback/Skeletons';
import { useCart } from '../../contexts/CartContext';
import type { MenuItem, PublicShop, PublicVertical, ShopMenu } from '../../types/verticals';
import { formatPrice } from '../../utils/currency';
import { cartLineKey, type CartVertical, type NewCartLine } from '../cart/cartTypes';
import { ItemOptionsSheet, type ItemChoice } from './ItemOptionsSheet';
import { isAbort } from './verticalApi';
import { TickNumber } from '../../components/ui/TickNumber';
import { TopNotice } from '../../components/feedback/TopNotice';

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
    <section className="mx-auto max-w-3xl space-y-4 text-left" aria-label={`${shop.name} menu`}>
      <header className="rounded-2xl border border-line bg-card p-4 shadow-xs">
        <button type="button" onClick={onBack} className="-ml-1 flex min-h-11 items-center gap-1 px-1 text-left text-sm font-semibold text-brand-ink cursor-pointer">
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 [overflow-wrap:anywhere]">All {vertical.name.toLowerCase()} shops</span>
        </button>
        <h1 className="mt-1 break-words text-xl font-bold text-ink">{shop.name}</h1>
        <p className="text-sm text-ink-muted">{[shop.locality, shop.city].filter(Boolean).join(', ')}</p>
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
          {(menu?.shop.openingHours || shop.openingHours) && (
            <span className="flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-ink-muted">
              <Clock className="h-3 w-3" aria-hidden="true" /> {menu?.shop.openingHours || shop.openingHours}
            </span>
          )}
          {shop.minimumOrderPaise > 0 && (
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-ink-muted">Min order {formatPrice(shop.minimumOrderPaise)}</span>
          )}
        </div>
        {paused && (
          <p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning-ink">
            <PauseCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> This shop is not taking orders right now. You can still browse.
          </p>
        )}
      </header>

      {loading && <MenuSkeleton />}
      {!loading && error && (
        <div role="alert" className="rounded-2xl bg-error-soft p-4 text-sm text-error-ink">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}
      {!loading && !error && menu && menu.items.length === 0 && (
        <p className="rounded-2xl bg-card p-6 text-center text-sm text-ink-muted">This shop has not added any items yet.</p>
      )}

      {!loading && !error && menu && menu.items.length > 0 && (
        <>
          <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand">
            <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <input
              aria-label={`Search ${shop.name}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search this menu"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          {sections.length > 1 && (
            <nav
              aria-label="Menu categories"
              className="sticky top-16 z-20 -mx-4 flex gap-2 overflow-x-auto bg-page px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {sections.map(([id, section]) => (
                <a
                  key={id}
                  href={`#menu-${id}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink hover:border-brand/50"
                >
                  {section.name} <span className="text-ink-muted">{section.items.length}</span>
                </a>
              ))}
            </nav>
          )}

          {sections.length === 0 && <p className="rounded-2xl bg-card p-5 text-sm text-ink-muted">No items match “{search.trim()}”.</p>}

          {sections.map(([id, section]) => (
            <section key={id} id={`menu-${id}`} className="scroll-mt-32" aria-label={section.name}>
              <h2 className="text-lg font-bold text-ink">
                {section.name}
                {section.hindiName && <span className="ml-2 text-sm font-medium text-ink-muted">{section.hindiName}</span>}
              </h2>
              <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card">
                {section.items.map((item) => {
                  const simpleKey = cartLineKey({ productId: item.productId, optionItemIds: [] });
                  const simpleLine = cartFromThisShop?.lines.find((l) => l.key === simpleKey);
                  const itemLines = cartFromThisShop?.lines.filter((l) => l.productId === item.productId) ?? [];
                  const inCart = itemLines.reduce((s, l) => s + l.quantity, 0);
                  // The stepper's minus takes one off the line added last; plus asks for options again.
                  const lastLine = itemLines[itemLines.length - 1];
                  const choices = hasChoices(item);
                  const stepperLine = choices ? lastLine : simpleLine;
                  const canBuy = item.inStock && !paused;
                  return (
                    <li key={item.productId} className={`flex items-start justify-between gap-3 p-4 ${item.inStock ? '' : 'opacity-70'}`}>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-start gap-1.5 font-semibold leading-snug text-ink">
                          <span className="mt-0.5"><DietMark diet={item.dietType} /></span>
                          <span className="min-w-0">{item.name}</span>
                        </p>
                        {item.hindiName && <p className="text-xs text-ink-muted">{item.hindiName}</p>}
                        <p className="mt-1 text-sm">
                          <span className="font-bold tabular-nums">{formatPrice(item.pricePaise)}</span>
                          {item.mrpPaise > item.pricePaise && (
                            <span className="ml-1.5 text-xs text-ink-subtle line-through tabular-nums">
                              <span className="sr-only">MRP </span>
                              {formatPrice(item.mrpPaise)}
                            </span>
                          )}
                          <span className="ml-1 text-xs text-ink-muted">/ {item.unitLabel}</span>
                        </p>
                        {item.description && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">{item.description}</p>}
                        <p className="mt-1.5 flex flex-wrap gap-x-2 text-xs font-medium">
                          {item.prepTimeMinutes && <span className="text-ink-muted">{item.prepTimeMinutes} min</span>}
                          {item.onlyLeft && <span className="text-warning-ink">Only {item.onlyLeft} left</span>}
                          {item.quantityRules.maxQtyPerOrder && <span className="text-ink-muted">Max {item.quantityRules.maxQtyPerOrder} per order</span>}
                        </p>
                      </div>
                      <div className="flex w-28 shrink-0 flex-col items-stretch gap-1.5">
                        <MenuItemImage src={item.imageUrl} />
                        {!item.inStock ? (
                          <span className="flex h-11 items-center justify-center rounded-xl border border-line text-xs font-bold text-ink-subtle">Out of stock</span>
                        ) : stepperLine ? (
                          <div className="flex h-11 items-center justify-between rounded-xl bg-brand text-on-brand">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name}`}
                              onClick={() => setQuantity(vertical.id, stepperLine.key, stepperLine.quantity - stepperLine.rules.step)}
                              className="flex h-full w-10 items-center justify-center rounded-xl hover:bg-black/10 cursor-pointer"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span aria-live="polite" className="min-w-0 flex-1 text-center text-sm font-bold tabular-nums"><TickNumber value={choices ? inCart : stepperLine.quantity} /></span>
                            <button
                              type="button"
                              aria-label={choices ? `Add another ${item.name}, choose options` : `Increase ${item.name}`}
                              disabled={!choices && stepperLine.rules.max !== undefined && stepperLine.quantity >= stepperLine.rules.max - 1e-9}
                              onClick={() =>
                                choices ? setPicking(item) : setQuantity(vertical.id, stepperLine.key, stepperLine.quantity + stepperLine.rules.step)
                              }
                              className="flex h-full w-10 items-center justify-center rounded-xl hover:bg-black/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            aria-label={choices ? `Add ${item.name}, choose options` : `Add ${item.name}`}
                            onClick={() =>
                              choices ? setPicking(item) : add(item, { optionItemIds: [], quantity: item.quantityRules.minQuantity })
                            }
                            className="h-11 rounded-xl border border-brand bg-card text-sm font-bold text-brand-ink transition-[scale,background-color] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-brand-soft enabled:active:scale-[0.97] cursor-pointer disabled:cursor-not-allowed disabled:border-line disabled:text-ink-subtle"
                          >
                            Add
                          </button>
                        )}
                        {choices && item.inStock && (
                          <span className="text-center text-xs font-medium text-ink-muted">
                            {inCart > 0 ? 'Customised' : 'Customisable'}
                          </span>
                        )}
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
        <TopNotice message={notice} />
      )}
    </section>
  );
};

/** Fixed square slot so every row lines up; a dish icon until the Partner adds a photo (or it fails to load). */
const MenuItemImage: React.FC<{ src?: string }> = ({ src }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  return (
    <div className="aspect-square w-full overflow-hidden rounded-xl bg-surface-muted">
      {showImage ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src ?? null)} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-ink-subtle">
          <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
        </span>
      )}
    </div>
  );
};
