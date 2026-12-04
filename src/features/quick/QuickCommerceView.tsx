import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatLocation, useLocation } from '../../contexts/LocationContext';
import { useCart } from '../../contexts/CartContext';
import { QuickItem, QuickStore } from '../../types/quick';
import { QuickItemCard, QuickItemStockStatus, QuickQuantityControl } from './components/QuickItemCard';
import type { CartVertical } from '../cart/cartTypes';
import { Button } from '../../components/ui/Button';
import { Search, ShoppingCart, MapPin, Clock, X } from 'lucide-react';
import { Skeleton } from '../../components/feedback/Loader';
import { LoadingRegion, ProductGridSkeleton, QuickHomeSkeleton } from '../../components/feedback/Skeletons';
import { formatINR } from '../../utils/currency';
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
export const QuickCommerceView: React.FC<{ vertical: CartVertical; page: HomePage; onChooseLocation: () => void; onOpenCart: () => void }> = ({ vertical, page, onChooseLocation, onOpenCart }) => {
  const { location } = useLocation();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const urlParams = useMemo(() => new URLSearchParams(routerLocation.search), [routerLocation.search]);
  const selectedCategory = page.kind === 'category' ? page.category : null;
  const search = page.kind === 'search' ? urlParams.get('q') ?? '' : '';
  const itemId = urlParams.get('item');
  /** Name of the item just clicked, for the loading sheet (unknown when the link was opened directly). */
  const openingName = useRef<string | null>(null);
  const { addToCart, getCart, itemCount, setQuantity } = useCart();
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
  return <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 pb-28 text-left">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm border border-line">
      <div><p className="text-xs uppercase tracking-wide text-ink-muted">Delivering to</p><button type="button" onClick={onChooseLocation} className="mt-1 flex items-center gap-1 text-sm font-semibold text-ink"><MapPin className="h-4 w-4 text-brand-ink"/>{formatLocation(location, 'short')}</button></div>
      <button type="button" onClick={onOpenCart} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-on-brand hover:bg-brand-hover"><ShoppingCart className="mr-2 inline h-4 w-4"/>Cart ({itemCount(vertical.id)})</button>
    </header>
    <label className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2"><Search className="h-4 w-4 text-ink-muted"/><input aria-label="Search products" value={search} onChange={(event) => { const value = event.target.value; browseController.current?.abort(); browseController.current = null; searchPending.current = value.trim().length >= 2; setLoading(searchPending.current); setItems([]); changeSearch(value); }} placeholder="Search products" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>{search && <button type="button" aria-label="Clear search" onClick={() => { browseController.current?.abort(); browseController.current = null; searchPending.current = false; setLoading(false); changeSearch(''); }}><X className="h-4 w-4"/></button>}</label>
    {search.trim().length === 1 && <p role="status" className="text-sm text-ink-muted">Type at least 2 letters to search.</p>}
    {loading && !home && <QuickHomeSkeleton />}
    {error && <div role="alert" className="rounded-xl bg-error-soft p-3 text-sm text-error-ink">{error} <button className="ml-2 underline" onClick={retry}>Retry</button></div>}
    {home?.serviceable === false && <div className="rounded-2xl bg-warning-soft p-6 text-center"><h2 className="font-bold">Delivery isn’t available here yet</h2><p className="mt-1 text-sm">{home.reason || 'Try another pincode.'}</p><Button variant="outline" className="mt-3" onClick={onChooseLocation}>Change location</Button></div>}
    {home?.serviceable && home.store && <>
      <section className="flex items-center justify-between rounded-2xl bg-brand-hover p-5 text-white"><div><p className="text-xs text-white/80">Quick delivery from</p><h1 className="text-xl font-bold">{home.store.name}</h1><p className="mt-1 text-sm text-white/80">{home.store.isPlatformOwned ? 'Dark store' : 'Partner store'}</p></div><p className="flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold"><Clock className="h-4 w-4"/>{home.store.etaMinutes} min</p></section>
      {!showingList && <>
        {(home.departments || []).map((department) => <section key={department.id}><h2 className="mb-2 text-lg font-bold">{department.name}</h2><div className="flex gap-2 overflow-x-auto pb-2">{department.categories.map((category) => <button key={category.id} onClick={() => navigate(quickCategoryPath(vertical.id, category.id))} className="shrink-0 rounded-full border border-line bg-card px-4 py-2 text-sm font-medium">{category.name} <span className="text-ink-muted">{category.itemCount}</span></button>)}</div></section>)}
        {(home.collections || []).map((collection) => <section key={collection.id}><h2 className="text-lg font-bold">{collection.title}</h2>{collection.subtitle && <p className="text-sm text-ink-muted">{collection.subtitle}</p>}<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{collection.items.map((item) => <QuickItemCard key={item.productId} item={item} quantity={getCart(vertical.id)?.lines.find((line) => line.productId === item.productId && line.optionItemIds.length === 0)?.quantity ?? 0} onOpen={() => openItem(item)} onAdd={() => add(item)} onDecrease={() => changeQuantity(item, -1)} onIncrease={() => changeQuantity(item, 1)}/>)}</div></section>)}
      </>}
      {showingList && <section>
        <nav aria-label="Breadcrumb" className="mb-3 flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={goHome} className="text-brand-ink underline">Store home</button>
          <span aria-hidden="true" className="text-ink-subtle">/</span>
          <span aria-current="page" className="min-w-0 break-words font-semibold text-ink">{search.trim() ? `Search: ${search.trim()}` : categoryName}</span>
        </nav>
        {loading ? <ProductGridSkeleton count={10} label={search ? 'Searching…' : 'Loading products…'} /> : items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{items.map((item) => <QuickItemCard key={item.productId} item={item} quantity={getCart(vertical.id)?.lines.find((line) => line.productId === item.productId && line.optionItemIds.length === 0)?.quantity ?? 0} onOpen={() => openItem(item)} onAdd={() => add(item)} onDecrease={() => changeQuantity(item, -1)} onIncrease={() => changeQuantity(item, 1)}/>)}</div> : search.trim().length >= 2 ? <p className="rounded-xl bg-card p-5 text-sm text-ink-muted">No results for “{search.trim()}”.</p> : <p className="rounded-xl bg-card p-5 text-sm text-ink-muted">No products found.</p>}
      </section>}
    </>}
    {notice && <p role="status" className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-lg rounded-xl bg-inverse p-3 text-sm text-on-inverse">{notice}</p>}
    {openingItem && !detail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={closeItem}><section role="dialog" aria-modal="true" aria-label={openingItem} onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-t-2xl bg-card p-5 sm:rounded-2xl"><h2 className="text-lg font-bold">{openingItem}</h2><LoadingRegion label="Loading pack sizes…" className="mt-3 space-y-2"><Skeleton className="h-3.5 w-11/12 rounded-md"/><Skeleton className="h-3.5 w-3/4 rounded-md"/><Skeleton className="mt-3 h-3 w-28 rounded-md"/>{[0, 1].map((i) => <Skeleton key={i} className="h-[72px] w-full"/>)}</LoadingRegion></section></div>}
    {detail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={closeItem}><section role="dialog" aria-modal="true" aria-label={detail.item.name} onClick={(event) => event.stopPropagation()} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-card p-5 sm:rounded-2xl"><div className="flex justify-between gap-3"><h2 className="min-w-0 break-words text-lg font-bold">{detail.item.name}</h2><button aria-label="Close details" onClick={closeItem}><X/></button></div>{detail.description && <p className="mt-2 text-sm text-ink-muted">{detail.description}</p>}<p className="mt-3 text-xs font-semibold uppercase text-ink-muted">Choose pack size</p><div className="mt-2 space-y-2">{detail.packSizes.map((pack) => <div key={pack.productId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"><div className="min-w-0 flex-1"><p className="break-words font-medium">{pack.packSize}</p><p className="text-sm">{formatINR(pack.pricePaise)}</p><QuickItemStockStatus item={pack}/></div><QuickQuantityControl item={pack} quantity={getCart(vertical.id)?.lines.find((line) => line.productId === pack.productId && line.optionItemIds.length === 0)?.quantity ?? 0} onAdd={() => add(pack)} onDecrease={() => changeQuantity(pack, -1)} onIncrease={() => changeQuantity(pack, 1)}/></div>)}</div></section></div>}
  </main>;
};
