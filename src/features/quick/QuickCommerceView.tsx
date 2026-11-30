import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from '../../contexts/LocationContext';
import { useCart } from '../../contexts/CartContext';
import { QuickItem, QuickStore } from '../../types/quick';
import { QuickItemCard } from './components/QuickItemCard';
import type { CartVertical } from '../cart/cartTypes';
import { Button } from '../../components/ui/Button';
import { Search, ShoppingCart, MapPin, Clock, X } from 'lucide-react';
import { Skeleton } from '../../components/feedback/Loader';
import { LoadingRegion, ProductGridSkeleton, QuickHomeSkeleton } from '../../components/feedback/Skeletons';

interface QuickHomeResponse {
  serviceable: boolean;
  reason?: string;
  store: QuickStore | null;
  departments?: Array<{ id: string; name: string; hindiName?: string; icon?: string; itemCount: number; categories: Array<{ id: string; name: string; hindiName?: string; icon?: string; itemCount: number }> }>;
  collections?: Array<{ id: string; title: string; subtitle?: string; items: QuickItem[] }>;
}

export const QuickCommerceView: React.FC<{ vertical: CartVertical; onChooseLocation: () => void; onOpenCart: () => void }> = ({ vertical, onChooseLocation, onOpenCart }) => {
  const { location } = useLocation();
  const { addToCart, getCart, itemCount } = useCart();
  const [home, setHome] = useState<QuickHomeResponse | null>(null);
  const [items, setItems] = useState<QuickItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<{ item: QuickItem; packSizes: QuickItem[]; description?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  /** Name of the item whose details are loading (shows a shimmer sheet). */
  const [openingItem, setOpeningItem] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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

  const loadHome = useCallback(async () => {
    if (!query) { setHome(null); setItems([]); return; }
    setLoading(true); setError(''); setSelectedCategory(null); setSearch('');
    try {
      const response = await fetch(`/api/quick/home?${query}`);
      const data = await response.json() as QuickHomeResponse & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Unable to load the store.');
      setHome(data); setItems([]);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load the store.'); }
    finally { setLoading(false); }
  }, [query]);

  useEffect(() => { void loadHome(); }, [loadHome]);

  const loadCategory = async (slug: string) => {
    if (!query) return;
    setLoading(true); setError(''); setSearch(''); setSelectedCategory(slug);
    try {
      const response = await fetch(`/api/quick/categories/${encodeURIComponent(slug)}?${query}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load this category.');
      setItems(data.items || []);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to load this category.'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (search.trim().length < 2 || !query) { if (search.trim().length === 0) setItems([]); return; }
    const timer = window.setTimeout(async () => {
      setLoading(true); setError(''); setSelectedCategory(null);
      try {
        const response = await fetch(`/api/quick/search?${query}&q=${encodeURIComponent(search.trim())}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Search failed.');
        setItems(data.items || []);
      } catch (err) { setError(err instanceof Error ? err.message : 'Search failed.'); }
      finally { setLoading(false); }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, query]);

  const openItem = async (item: QuickItem) => {
    setOpeningItem(item.name); setError('');
    try {
      const response = await fetch(`/api/quick/items/${item.id}?${query}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Item details are unavailable.');
      setDetail({ item: data.item, packSizes: data.packSizes || [], description: data.item.description });
    } catch (err) { setError(err instanceof Error ? err.message : 'Item details are unavailable.'); }
    finally { setOpeningItem(null); }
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
    if (existing && rules.max !== undefined && existing.quantity >= rules.max) {
      setNotice(`Maximum ${rules.max} allowed for ${item.name}.`);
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
        setDetail(null);
      }
    }
    window.setTimeout(() => setNotice(''), 3500);
  };

  if (!location) return <div className="mx-auto max-w-xl p-6 text-center"><MapPin className="mx-auto h-8 w-8 text-green-700"/><h1 className="mt-3 text-xl font-bold">Choose your delivery location</h1><p className="mt-2 text-sm text-slate-600">Enter a pincode to see items available for delivery.</p><Button variant="primary" className="mt-4" onClick={onChooseLocation}>Choose location</Button></div>;

  const showingList = items.length > 0 || Boolean(selectedCategory) || search.trim().length >= 2;
  return <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 pb-28 text-left">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
      <div><p className="text-xs uppercase tracking-wide text-slate-500">Delivering to</p><button type="button" onClick={onChooseLocation} className="mt-1 flex items-center gap-1 text-sm font-semibold text-slate-900"><MapPin className="h-4 w-4 text-green-700"/>{location.addressLine || location.city || location.pincode}, {location.pincode}</button></div>
      <button type="button" onClick={onOpenCart} className="rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white"><ShoppingCart className="mr-2 inline h-4 w-4"/>Cart ({itemCount(vertical.id)})</button>
    </header>
    <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"><Search className="h-4 w-4 text-slate-500"/><input aria-label="Search products" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" className="min-w-0 flex-1 bg-transparent text-sm outline-none"/>{search && <button aria-label="Clear search" onClick={() => setSearch('')}><X className="h-4 w-4"/></button>}</label>
    {loading && !home && <QuickHomeSkeleton />}
    {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error} <button className="ml-2 underline" onClick={() => void loadHome()}>Retry</button></div>}
    {home?.serviceable === false && <div className="rounded-2xl bg-amber-50 p-6 text-center"><h2 className="font-bold">Delivery isn’t available here yet</h2><p className="mt-1 text-sm">{home.reason || 'Try another pincode.'}</p><Button variant="outline" className="mt-3" onClick={onChooseLocation}>Change location</Button></div>}
    {home?.serviceable && home.store && <>
      <section className="flex items-center justify-between rounded-2xl bg-green-800 p-5 text-white"><div><p className="text-xs text-green-100">Quick delivery from</p><h1 className="text-xl font-bold">{home.store.name}</h1><p className="mt-1 text-sm text-green-100">{home.store.isPlatformOwned ? 'Dark store' : 'Partner store'}</p></div><p className="flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold"><Clock className="h-4 w-4"/>{home.store.etaMinutes} min</p></section>
      {!showingList && <>
        {(home.departments || []).map((department) => <section key={department.id}><h2 className="mb-2 text-lg font-bold">{department.name}</h2><div className="flex gap-2 overflow-x-auto pb-2">{department.categories.map((category) => <button key={category.id} onClick={() => void loadCategory(category.id)} className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium">{category.name} <span className="text-slate-500">{category.itemCount}</span></button>)}</div></section>)}
        {(home.collections || []).map((collection) => <section key={collection.id}><h2 className="text-lg font-bold">{collection.title}</h2>{collection.subtitle && <p className="text-sm text-slate-500">{collection.subtitle}</p>}<div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{collection.items.map((item) => <QuickItemCard key={item.productId} item={item} onOpen={() => void openItem(item)} onAdd={() => add(item)}/>)}</div></section>)}
      </>}
      {showingList && <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">{search ? 'Search results' : selectedCategory}</h2><button onClick={() => void loadHome()} className="text-sm text-green-800 underline">Back to home</button></div>{loading ? <ProductGridSkeleton count={10} label={search ? 'Searching…' : 'Loading products…'} /> : items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{items.map((item) => <QuickItemCard key={item.productId} item={item} onOpen={() => void openItem(item)} onAdd={() => add(item)}/>)}</div> : <p className="rounded-xl bg-white p-5 text-sm text-slate-600">No products found.</p>}</section>}
    </>}
    {notice && <p role="status" className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-lg rounded-xl bg-slate-900 p-3 text-sm text-white">{notice}</p>}
    {openingItem && !detail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={() => setOpeningItem(null)}><section role="dialog" aria-modal="true" aria-label={openingItem} onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-t-2xl bg-white p-5 sm:rounded-2xl"><h2 className="text-lg font-bold">{openingItem}</h2><LoadingRegion label="Loading pack sizes…" className="mt-3 space-y-2"><Skeleton className="h-3.5 w-11/12 rounded-md"/><Skeleton className="h-3.5 w-3/4 rounded-md"/><Skeleton className="mt-3 h-3 w-28 rounded-md"/>{[0, 1].map((i) => <Skeleton key={i} className="h-[72px] w-full"/>)}</LoadingRegion></section></div>}
    {detail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={() => setDetail(null)}><section role="dialog" aria-modal="true" aria-label={detail.item.name} onClick={(event) => event.stopPropagation()} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl"><div className="flex justify-between"><h2 className="text-lg font-bold">{detail.item.name}</h2><button aria-label="Close details" onClick={() => setDetail(null)}><X/></button></div>{detail.description && <p className="mt-2 text-sm text-slate-600">{detail.description}</p>}<p className="mt-3 text-xs font-semibold uppercase text-slate-500">Choose pack size</p><div className="mt-2 space-y-2">{detail.packSizes.map((pack) => <div key={pack.productId} className="flex items-center justify-between rounded-xl border p-3"><div><p className="font-medium">{pack.packSize}</p><p className="text-sm">₹{(pack.pricePaise / 100).toFixed(2)}</p>{pack.maxQtyPerOrder && <p className="text-xs text-slate-500">Max {pack.maxQtyPerOrder}</p>}</div><button disabled={!pack.inStock} onClick={() => add(pack)} className="rounded-lg border border-green-700 px-3 py-2 text-sm font-bold text-green-800 disabled:opacity-40">{pack.inStock ? 'Add' : 'Out of stock'}</button></div>)}</div></section></div>}
  </main>;
};
