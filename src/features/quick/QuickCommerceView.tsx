import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from '../../contexts/LocationContext';
import { useCart } from '../../contexts/CartContext';
import { QuickItem, QuickStore } from '../../types/quick';
import { QuickItemCard, QuickItemStockStatus, QuickQuantityControl } from './components/QuickItemCard';
import type { CartVertical } from '../cart/cartTypes';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import {
  Apple, BatteryCharging, Carrot, Cherry, Clock, Coffee, Cookie, Droplet, Droplets, Egg, Fan, Flame, Home, Layers,
  MapPin, Milk, Package, Plug, Search, ShoppingBasket, Smile, Sparkles, SprayCan, Wheat, X, type LucideIcon,
} from 'lucide-react';
import { Skeleton } from '../../components/feedback/Loader';
import { LoadingRegion, ProductGridSkeleton, QuickHomeSkeleton } from '../../components/feedback/Skeletons';
import { formatPrice } from '../../utils/currency';
import { DeliveryHeader } from '../verticals/DeliveryHeader';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { homePath, quickCategoryPath, quickSearchPath, withItem, type HomePage, type ReturnState } from '../../routing/routes';

interface QuickHomeResponse {
  serviceable: boolean;
  reason?: string;
  store: QuickStore | null;
  departments?: Array<{ id: string; name: string; hindiName?: string; icon?: string; itemCount: number; categories: Array<{ id: string; name: string; hindiName?: string; icon?: string; itemCount: number }> }>;
  collections?: Array<{ id: string; title: string; subtitle?: string; items: QuickItem[] }>;
}

/**
 * The quick store. Category, search and the item sheet live in the URL (see routing/routes.ts):
 * /t/quick/c/:category, /t/quick/search?q=…, and ?item=:id on top of either or the store home.
 */
/** Lucide icon names stored on quick categories; unknown names fall back to a package. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Wheat, Layers, Droplet, Droplets, Flame, Carrot, Cherry, Apple, Milk, Egg, Cookie, Coffee, Smile, SprayCan, Fan, BatteryCharging, ShoppingBasket, Sparkles, Plug, Home,
};
const categoryIcon = (name?: string): LucideIcon => (name && CATEGORY_ICONS[name]) || Package;

/** Photo per quick category id (public/categories/*.webp, 256 px). */
const CATEGORY_IMAGES: Record<string, string> = {
  cat_groc_atta: 'atta_rice_grains',
  cat_groc_dal: 'dal_pulses',
  cat_groc_oil: 'oils_ghee',
  'qc-masala-salt-sugar': 'masala_salt_sugar',
  'qc-fresh-vegetables': 'fresh_vegetables',
  'qc-fresh-fruits': 'fresh_fruits',
  'qc-milk-curd-paneer': 'milk_curd_paneer',
  'qc-bread-eggs': 'bread_eggs',
  'qc-biscuits-namkeen': 'biscuits_chips_snacks',
  'qc-tea-coffee-drinks': 'tea_coffee_cold_drinks',
  'qc-bath-body': 'bath_hair_care',
  'qc-oral-care': 'oral_care',
  'qc-cleaning': 'cleaning_laundry',
  cat_elec_fans: 'fans_lighting',
  'qc-batteries': 'batteries_chargers',
};

/** The category's photo, or its icon for a category that has no photo yet. The first rows load at once. */
const CategoryTileArt: React.FC<{ id: string; icon?: string; eager: boolean }> = ({ id, icon, eager }) => {
  const image = CATEGORY_IMAGES[id];
  if (!image) {
    const Icon = categoryIcon(icon);
    return <Icon className="h-7 w-7" aria-hidden="true"/>;
  }
  // The photos carry a white rounded frame (up to ~25 px of 256, mostly at the top): the zoom,
  // centred a little low, pushes it outside the tile's clip. shortcut: re-crop the files to drop this.
  return <img src={`/categories/${image}.webp`} alt="" width={256} height={256} loading={eager ? 'eager' : 'lazy'} decoding="async" className="h-full w-full scale-[1.18] object-cover origin-[50%_65%]"/>;
};

export const QuickCommerceView: React.FC<{ vertical: CartVertical; page: HomePage; onChooseLocation: () => void }> = ({ vertical, page, onChooseLocation }) => {
  const { location } = useLocation();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const urlParams = useMemo(() => new URLSearchParams(routerLocation.search), [routerLocation.search]);
  const selectedCategory = page.kind === 'category' ? page.category : null;
  const search = page.kind === 'search' ? urlParams.get('q') ?? '' : '';
  const itemId = urlParams.get('item');
  /** Name of the item just clicked, for the loading sheet (unknown when the link was opened directly). */
  const openingName = useRef<string | null>(null);
  const { addToCart, getCart, setQuantity } = useCart();
  const [home, setHome] = useState<QuickHomeResponse | null>(null);
  const [items, setItems] = useState<QuickItem[]>([]);
  const [detail, setDetail] = useState<{ item: QuickItem; packSizes: QuickItem[]; description?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  /** Name of the item whose details are loading (shows a shimmer sheet). */
  const [openingItem, setOpeningItem] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const browseController = useRef<AbortController | null>(null);
  const homeController = useRef<AbortController | null>(null);
  const searchPending = useRef(false);

  const query = useMemo(() => {
    if (!location) return '';
    const params = new URLSearchParams({ pincode: location.pincode });
    if (location.latitude !== undefined && location.longitude !== undefined) {
      params.set('lat', String(location.latitude)); params.set('lng', String(location.longitude));
    }
    if (location.city) params.set('city', location.city);
    if (location.state) params.set('state', location.state);
    return params.toString();
  }, [location]);

  const loadHome = useCallback(async (resetBrowse = true): Promise<boolean> => {
    homeController.current?.abort();
    homeController.current = null;
    if (!query) { setHome(null); setItems([]); return false; }
    browseController.current?.abort();
    browseController.current = null;
    const controller = new AbortController();
    homeController.current = controller;
    setLoading(true); setError('');
    if (resetBrowse) { searchPending.current = false; setHome(null); setItems([]); }
    try {
      const response = await fetch(`/api/quick/home?${query}`, { signal: controller.signal });
      const data = await response.json() as QuickHomeResponse & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Unable to load the store.');
      if (homeController.current !== controller) return false;
      setHome(data);
      return true;
    } catch (err) {
      if (!controller.signal.aborted && homeController.current === controller) setError(err instanceof Error ? err.message : 'Unable to load the store.');
      return false;
    } finally {
      if (homeController.current === controller) {
        homeController.current = null;
        setLoading(Boolean(browseController.current) || searchPending.current);
      }
    }
  }, [query]);

  useEffect(() => { void loadHome(); }, [loadHome]);

  const loadCategory = useCallback(async (slug: string) => {
    if (!query) return;
    browseController.current?.abort();
    const controller = new AbortController();
    browseController.current = controller;
    searchPending.current = false;
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/quick/categories/${encodeURIComponent(slug)}?${query}`, { signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load this category.');
      setItems(data.items || []);
    } catch (err) { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load this category.'); }
    finally {
      if (browseController.current === controller) {
        browseController.current = null;
        setLoading(false);
      }
    }
  }, [query]);

  useEffect(() => { if (selectedCategory) void loadCategory(selectedCategory); }, [selectedCategory, loadCategory]);

  const searchItems = useCallback(async (term: string) => {
    if (!query) return;
    browseController.current?.abort();
    const controller = new AbortController();
    browseController.current = controller;
    searchPending.current = false;
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/quick/search?${query}&q=${encodeURIComponent(term)}`, { signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Search failed.');
      setItems(data.items || []);
    } catch (err) { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Search failed.'); }
    finally {
      if (browseController.current === controller) {
        browseController.current = null;
        setLoading(false);
      }
    }
  }, [query]);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 2 || !query) { searchPending.current = false; if (term.length === 0) setItems([]); return; }
    searchPending.current = true;
    setLoading(true);
    const timer = window.setTimeout(() => void searchItems(term), 250);
    return () => window.clearTimeout(timer);
  }, [search, query, searchItems]);

  // Back to the store home (aborts a category or search still loading).
  useEffect(() => {
    if (selectedCategory || search.trim().length >= 2) return;
    browseController.current?.abort();
    browseController.current = null;
    if (!homeController.current && !searchPending.current) setLoading(false);
  }, [selectedCategory, search]);

  const pagePath = withItem(routerLocation.pathname, routerLocation.search, null);
  const openItem = (item: QuickItem) => {
    openingName.current = item.name;
    navigate(withItem(routerLocation.pathname, routerLocation.search, String(item.id)), { state: { from: pagePath } satisfies ReturnState });
  };
  // Opened from this page: history back (so the browser's Back agrees); from a link: drop ?item.
  const closeItem = () => {
    if ((routerLocation.state as ReturnState | null)?.from === pagePath) navigate(-1);
    else navigate(pagePath, { replace: true });
  };

  useEffect(() => {
    if (!itemId || !query) { setDetail(null); setOpeningItem(null); return; }
    const controller = new AbortController();
    setDetail(null); setOpeningItem(openingName.current ?? 'Item details'); setError('');
    (async () => {
      try {
        const response = await fetch(`/api/quick/items/${encodeURIComponent(itemId)}?${query}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Item details are unavailable.');
        setDetail({ item: data.item, packSizes: data.packSizes || [], description: data.item.description });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Item details are unavailable.');
        navigate(withItem(window.location.pathname, window.location.search, null), { replace: true });
      } finally {
        if (!controller.signal.aborted) { setOpeningItem(null); openingName.current = null; }
      }
    })();
    return () => controller.abort();
  }, [itemId, query, navigate]);

  const changeSearch = (value: string) => {
    if (value) navigate(quickSearchPath(vertical.id, value), { replace: page.kind === 'search' });
    else navigate(homePath(vertical.id), { replace: true });
  };

  const add = (item: QuickItem) => {
    if (!home?.store || !item.inStock) return;
    const rules = {
      min: item.quantityRules?.minQuantity ?? 1,
      step: item.quantityRules?.quantityStep ?? 1,
      precision: item.quantityRules?.quantityPrecision ?? 0,
      max: item.maxQtyPerOrder,
    };
    const existing = getCart(vertical.id)?.lines.find((line) => line.productId === item.productId && line.optionItemIds.length === 0);
    const limit = [rules.max, item.lowStockCount].filter((value): value is number => value !== undefined).reduce<number | undefined>((smallest, value) => smallest === undefined ? value : Math.min(smallest, value), undefined);
    if (limit !== undefined && (rules.min > limit + 1e-9 || (existing && existing.quantity + rules.min > limit + 1e-9))) {
      setNotice(item.lowStockCount !== undefined && limit === item.lowStockCount ? `Only ${item.lowStockCount} left for ${item.name}.` : `Max ${limit} per order for ${item.name}.`);
    } else {
      const result = addToCart(vertical, { id: home.store.id, name: home.store.name }, {
        productId: item.productId,
        optionItemIds: [],
        quantity: rules.min,
        name: item.name,
        detail: item.packSize,
        rules,
      });
      if (result === 'added') {
        setNotice(`${item.name} added to cart.`);
        if (itemId) closeItem();
      }
    }
    window.setTimeout(() => setNotice(''), 3500);
  };

  const changeQuantity = (item: QuickItem, direction: -1 | 1) => {
    const line = getCart(vertical.id)?.lines.find((cartLine) => cartLine.productId === item.productId && cartLine.optionItemIds.length === 0);
    if (!line) return;
    const min = item.quantityRules?.minQuantity ?? 1;
    const step = item.quantityRules?.quantityStep ?? 1;
    const max = [item.maxQtyPerOrder, item.lowStockCount].filter((value): value is number => value !== undefined).reduce<number | undefined>((smallest, value) => smallest === undefined ? value : Math.min(smallest, value), undefined);
    const next = direction < 0 && line.quantity <= min + 1e-9 ? 0 : line.quantity + direction * step;
    if (direction > 0 && max !== undefined && next > max + 1e-9) {
      setNotice(item.lowStockCount !== undefined && max === item.lowStockCount ? `Only ${item.lowStockCount} left for ${item.name}.` : `Max ${max} per order for ${item.name}.`);
      window.setTimeout(() => setNotice(''), 3500);
      return;
    }
    setQuantity(vertical.id, line.key, next);
  };

  const goHome = () => {
    setError('');
    navigate(homePath(vertical.id));
  };

  const retry = async () => {
    if (!home) {
      const term = search.trim();
      if (await loadHome(false) && term.length >= 2) void searchItems(term);
    } else if (search.trim().length >= 2) void searchItems(search.trim());
    else if (selectedCategory) void loadCategory(selectedCategory);
    else void loadHome();
  };

  if (!location) return <div className="mx-auto max-w-xl p-6 text-center"><MapPin className="mx-auto h-8 w-8 text-brand-ink"/><h1 className="mt-3 text-xl font-bold">Choose your delivery location</h1><p className="mt-2 text-sm text-ink-muted">Enter a pincode to see items available for delivery.</p><Button variant="primary" className="mt-4" onClick={onChooseLocation}>Choose location</Button></div>;

  const showingList = Boolean(selectedCategory) || search.trim().length >= 2;
  const categoryName = home?.departments
    ?.flatMap((department) => department.categories)
    .find((category) => category.id === selectedCategory)?.name || selectedCategory;
  const quantityOf = (item: QuickItem) => getCart(vertical.id)?.lines.find((line) => line.productId === item.productId && line.optionItemIds.length === 0)?.quantity ?? 0;
  const card = (item: QuickItem) => <QuickItemCard key={item.productId} item={item} quantity={quantityOf(item)} onOpen={() => openItem(item)} onAdd={() => add(item)} onDecrease={() => changeQuantity(item, -1)} onIncrease={() => changeQuantity(item, 1)}/>;
  const categories = (home?.departments || []).flatMap((department) => department.categories);
  return <div className="mx-auto max-w-6xl space-y-4 pt-2 pb-28 text-left">
    <DeliveryHeader location={location} onChooseLocation={onChooseLocation} />
    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand"><Search className="h-4 w-4 text-ink-muted" aria-hidden="true"/><input aria-label="Search in this store" value={search} onChange={(event) => { const value = event.target.value; browseController.current?.abort(); browseController.current = null; searchPending.current = value.trim().length >= 2; setLoading(searchPending.current); setItems([]); changeSearch(value); }} placeholder="Search in this store" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>{search && <button type="button" aria-label="Clear search" onClick={() => { browseController.current?.abort(); browseController.current = null; searchPending.current = false; setLoading(false); changeSearch(''); }} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-muted cursor-pointer"><X className="h-4 w-4"/></button>}</label>
    {search.trim().length === 1 && <p role="status" className="text-sm text-ink-muted">Type at least 2 letters to search.</p>}
    {loading && !home && <QuickHomeSkeleton />}
    {error && <div role="alert" className="rounded-xl bg-error-soft p-3 text-sm text-error-ink">{error} <button className="ml-2 underline" onClick={retry}>Retry</button></div>}
    {home?.serviceable === false && <div className="rounded-2xl bg-warning-soft p-6 text-center"><h2 className="font-bold">Delivery isn’t available here yet</h2><p className="mt-1 text-sm">{home.reason || 'Try another pincode.'}</p><Button variant="outline" className="mt-3" onClick={onChooseLocation}>Change location</Button></div>}
    {home?.serviceable && home.store && <>
      <section className="flex items-center justify-between gap-3 rounded-2xl bg-brand px-4 py-3.5 text-on-brand"><div className="min-w-0"><p className="text-xs text-on-brand/80">{home.store.isPlatformOwned ? 'Delivering from' : 'Partner store'}</p><h1 className="text-lg font-bold leading-snug">{home.store.name}</h1></div><p className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-bold"><Clock className="h-4 w-4" aria-hidden="true"/>{home.store.etaMinutes} min</p></section>
      {!showingList && <>
        {categories.length > 0 && <section aria-labelledby="quick-categories">
          <h2 id="quick-categories" className="text-lg font-bold">Shop by category</h2>
          <ul className="mt-2 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-8">
            {categories.map((category, index) => {
              return <li key={category.id}>
                <button type="button" onClick={() => navigate(quickCategoryPath(vertical.id, category.id))} className="group flex w-full flex-col items-center gap-1.5 text-center cursor-pointer">
                  <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-brand-ink transition-[scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] group-active:scale-[0.96]"><CategoryTileArt id={category.id} icon={category.icon} eager={index < 8}/></span>
                  <span className="line-clamp-2 text-xs font-medium leading-tight text-ink">{category.name}</span>
                </button>
              </li>;
            })}
          </ul>
        </section>}
        {(home.collections || []).filter((collection) => collection.items.length > 0).map((collection) => <section key={collection.id} aria-labelledby={`rail-${collection.id}`}>
          <h2 id={`rail-${collection.id}`} className="text-lg font-bold">{collection.title}</h2>
          {collection.subtitle && <p className="text-sm text-ink-muted">{collection.subtitle}</p>}
          <ul className="relative -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {collection.items.map((item) => <li key={item.productId} className="flex w-[9.5rem] shrink-0 snap-start sm:w-44">{card(item)}</li>)}
          </ul>
        </section>)}
      </>}
      {showingList && <section>
        <nav aria-label="Breadcrumb" className="mb-2 flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={goHome} className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline-offset-2 hover:underline cursor-pointer">Store home</button>
          <span aria-hidden="true" className="text-ink-subtle">/</span>
          <span aria-current="page" className="min-w-0 break-words font-semibold text-ink">{search.trim() ? `Search: ${search.trim()}` : categoryName}</span>
        </nav>
        {loading ? <ProductGridSkeleton count={10} label={search ? 'Searching…' : 'Loading products…'} /> : items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{items.map(card)}</div> : search.trim().length >= 2 ? <p className="rounded-xl bg-card p-5 text-sm text-ink-muted">No results for “{search.trim()}”.</p> : <p className="rounded-xl bg-card p-5 text-sm text-ink-muted">No products found.</p>}
      </section>}
    </>}
    {notice && <p role="status" className="animate-fade-in fixed bottom-[calc(10.5rem+env(safe-area-inset-bottom))] md:bottom-24 left-4 right-4 z-40 mx-auto max-w-lg rounded-xl bg-inverse p-3 text-center text-sm text-on-inverse shadow-lg">{notice}</p>}
    {openingItem && !detail && <Sheet onClose={closeItem} label={openingItem} className="p-5"><h2 className="text-lg font-bold">{openingItem}</h2><LoadingRegion label="Loading pack sizes…" className="mt-3 space-y-2"><Skeleton className="h-3.5 w-11/12 rounded-md"/><Skeleton className="h-3.5 w-3/4 rounded-md"/><Skeleton className="mt-3 h-3 w-28 rounded-md"/>{[0, 1].map((i) => <Skeleton key={i} className="h-[72px] w-full"/>)}</LoadingRegion></Sheet>}
    {detail && <Sheet onClose={closeItem} label={detail.item.name} className="max-h-[90dvh] overflow-y-auto overscroll-contain p-5"><div className="flex items-start justify-between gap-3"><h2 className="min-w-0 break-words text-lg font-bold">{detail.item.name}</h2><button type="button" aria-label="Close details" onClick={closeItem} className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-surface-muted"><X className="h-5 w-5"/></button></div>{detail.description && <p className="mt-2 text-sm text-ink-muted">{detail.description}</p>}<p className="mt-3 text-xs font-semibold uppercase text-ink-muted">Choose pack size</p><div className="mt-2 space-y-2">{detail.packSizes.map((pack) => <div key={pack.productId} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3"><div className="min-w-0 flex-1"><p className="break-words font-medium">{pack.packSize}</p><p className="text-sm"><span className="font-bold">{formatPrice(pack.pricePaise)}</span>{pack.mrpPaise > pack.pricePaise && <span className="ml-1.5 text-xs text-ink-subtle line-through"><span className="sr-only">MRP </span>{formatPrice(pack.mrpPaise)}</span>}</p><QuickItemStockStatus item={pack}/></div><div className="-mt-2 w-32 shrink-0"><QuickQuantityControl item={pack} quantity={quantityOf(pack)} onAdd={() => add(pack)} onDecrease={() => changeQuantity(pack, -1)} onIncrease={() => changeQuantity(pack, 1)}/></div></div>)}</div></Sheet>}
  </div>;
};
