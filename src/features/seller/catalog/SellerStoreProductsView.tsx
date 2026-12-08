import React, { useEffect, useMemo, useState } from 'react';
import { LogIn, Package, Pencil, Plus, Search, Store, X } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useAdmin } from '../../../contexts/AdminContext';
import { useCatalogMasters } from '../../admin/queries/useCatalogMasters';
import { useSellerOrders } from '../../../contexts/SellerOrdersContext';
import { Button } from '../../../components/ui/Button';
import { OrderListSkeleton } from '../../../components/feedback/Skeletons';
import { formatINR } from '../../../utils/currency';
import { coverImageUrl, stockState, type StockState, type StoreProduct } from '../../../types/storeProducts';
import { StorePicker } from '../StorePicker';
import { useStoreProducts } from './useStoreProducts';
import { AddFromCatalogDialog, AddProductDialog, EditProductDialog } from './ProductDialogs';
import { BecomePartnerButton } from '../../partnerSignup/BecomePartnerButton';

type Mode = 'CATALOG' | 'INVENTORY';
type ApprovalFilter = 'ALL' | 'APPROVED' | 'PENDING_REVIEW' | 'REJECTED';

const APPROVAL: Record<string, { label: string; tone: string }> = {
  APPROVED: { label: 'Approved', tone: 'bg-success-soft text-success-ink' },
  PENDING_REVIEW: { label: 'Pending review', tone: 'bg-warning-soft text-warning-ink' },
  REJECTED: { label: 'Rejected', tone: 'bg-error-soft text-error-ink' },
};
const STOCK: Record<StockState, { label: string; tone: string }> = {
  IN: { label: 'In stock', tone: 'text-success-ink' },
  LOW: { label: 'Low stock', tone: 'text-warning' },
  OUT: { label: 'Out of stock', tone: 'text-error-ink' },
  UNTRACKED: { label: 'Made to order', tone: 'text-ink-muted' },
};

/** Catalog listings count whole packs; other products use their unit (kg, plate, …). */
export const stockUnit = (product: StoreProduct) => (product.listing ? 'packs' : product.quantityRules.unitSymbol);

/** The seller's real products ("Menu & Products") or stock ("Inventory & Stock") for the chosen store. */
export const SellerStoreProductsView: React.FC<{ mode: Mode; onRequireAuth?: () => void }> = ({ mode, onRequireAuth }) => {
  const { authUser, authLoading } = useAuth();
  const { store, storesLoading } = useSellerOrders();
  const { categories } = useCatalogMasters();
  const { products, loading, error, reload, update, setStock, toggleAvailability, create, addFromCatalog, addImage, removeImage, reorderImages } =
    useStoreProducts(store);
  const photoActions = { addImage, removeImage, reorderImages };
  const [search, setSearch] = useState('');
  const [approval, setApproval] = useState<ApprovalFilter>('ALL');
  const [stockFilter, setStockFilter] = useState<StockState | 'ALL'>('ALL');
  const [editing, setEditing] = useState<StoreProduct | null>(null);
  const [adding, setAdding] = useState<'PRODUCT' | 'CATALOG' | null>(null);

  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!q || [p.name, p.hindiName, p.sku, categoryName.get(p.categoryId)].some((t) => t?.toLowerCase().includes(q))) &&
        (mode !== 'CATALOG' || approval === 'ALL' || p.moderationStatus === approval) &&
        (mode !== 'INVENTORY' || stockFilter === 'ALL' || stockState(p) === stockFilter)
    );
  }, [products, search, approval, stockFilter, mode, categoryName]);

  if (!authUser && !authLoading) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <LogIn className="mx-auto h-8 w-8 text-brand-ink" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">Sign in as the shop owner</h1>
        {onRequireAuth && (
          <Button variant="primary" className="mt-4" onClick={onRequireAuth}>
            Sign in
          </Button>
        )}
      </section>
    );
  }
  if (storesLoading || authLoading) return <OrderListSkeleton label="Loading products…" />;
  if (!store) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-6 text-center">
        <Store className="mx-auto h-8 w-8 text-ink-subtle" aria-hidden="true" />
        <h1 className="mt-2 text-lg font-bold text-ink">No store on this account</h1>
        <p className="mt-3 text-sm text-ink-muted">Have a shop? Register it to sell on Tazgo.</p>
        <BecomePartnerButton className="mt-3" />
      </section>
    );
  }

  const shopVerticals = store.verticals.filter((v) => v !== 'QUICK');
  const counts = (state: StockState) => products.filter((p) => stockState(p) === state).length;

  return (
    <section className="space-y-4 text-left" aria-label={mode === 'CATALOG' ? 'Menu and products' : 'Inventory and stock'}>
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-card p-4">
        <StorePicker caption={mode === 'CATALOG' ? 'Menu & products' : 'Inventory & stock'} />
        {mode === 'CATALOG' && (
          <div className="flex flex-wrap gap-2">
            {shopVerticals.length > 0 && (
              <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAdding('PRODUCT')}>
                Add product
              </Button>
            )}
            {store.verticals.includes('QUICK') && (
              <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAdding('CATALOG')}>
                Add from catalog
              </Button>
            )}
          </div>
        )}
      </header>

      <div className="flex flex-wrap gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 focus-within:border-brand sm:max-w-sm">
          <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <input
            aria-label="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, SKU or category"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div role="group" aria-label="Filter" className="-mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0">
          {mode === 'CATALOG'
            ? (['ALL', 'APPROVED', 'PENDING_REVIEW', 'REJECTED'] as ApprovalFilter[]).map((key) => (
                <FilterChip key={key} active={approval === key} onClick={() => setApproval(key)}>
                  {key === 'ALL' ? `All (${products.length})` : `${APPROVAL[key].label} (${products.filter((p) => p.moderationStatus === key).length})`}
                </FilterChip>
              ))
            : (['ALL', 'IN', 'LOW', 'OUT', 'UNTRACKED'] as const).map((key) => (
                <FilterChip key={key} active={stockFilter === key} onClick={() => setStockFilter(key)}>
                  {key === 'ALL' ? `All (${products.length})` : `${STOCK[key].label} (${counts(key)})`}
                </FilterChip>
              ))}
        </div>
      </div>

      {loading ? (
        <OrderListSkeleton count={4} label="Loading products…" />
      ) : error && !products.length ? (
        <div role="alert" className="rounded-2xl bg-error-soft p-4 text-sm text-error-ink">
          {error}
          <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-6 text-center">
          <Package className="mx-auto h-8 w-8 text-ink-subtle" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink-muted">{products.length ? 'No products match these filters.' : 'No products yet.'}</p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {shown.map((product) => (
            <li key={product.id} className="min-w-0">
              {mode === 'CATALOG' ? (
                <ProductCard
                  product={product}
                  category={categoryName.get(product.categoryId) ?? product.categoryId}
                  onEdit={() => setEditing(product)}
                  onToggle={() => toggleAvailability(product)}
                />
              ) : (
                <StockRow product={product} onSave={(qty) => setStock(product, qty)} onToggle={() => toggleAvailability(product)} />
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <EditProductDialog product={editing} onClose={() => setEditing(null)} onSave={(edit) => update(editing, edit)} photoActions={photoActions} />
      )}
      {adding === 'PRODUCT' && (
        <AddProductDialog storeId={store.id} verticals={shopVerticals} onClose={() => setAdding(null)} onCreate={create} photoActions={photoActions} />
      )}
      {adding === 'CATALOG' && (
        <AddFromCatalogDialog
          listedCatalogItemIds={new Set(products.flatMap((p) => (p.listing ? [p.listing.catalogItemId] : [])))}
          onClose={() => setAdding(null)}
          onAdd={addFromCatalog}
        />
      )}
    </section>
  );
};

const FilterChip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`min-h-10 pointer-coarse:min-h-11 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
      active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-ink hover:bg-surface-muted'
    }`}
  >
    {children}
  </button>
);

/** The cover customers see (the shop's photo, else the catalog's), else a calm neutral tile. */
const ProductThumb: React.FC<{ product: StoreProduct }> = ({ product }) => {
  // A photo that fails to load falls back to the neutral tile instead of a broken-image icon.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = coverImageUrl(product);
  return url && url !== failedUrl ? (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFailedUrl(url)}
      className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-muted object-cover"
    />
  ) : (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-ink-subtle" aria-hidden="true">
      <Package className="h-5 w-5" />
    </span>
  );
};

/** On / off switch for "customers can order this now". */
const AvailabilitySwitch: React.FC<{ product: StoreProduct; onToggle: () => Promise<void> }> = ({ product, onToggle }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        role="switch"
        aria-checked={product.isAvailable}
        aria-label={`${product.name} available to order`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await onToggle();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not change availability.');
          } finally {
            setBusy(false);
          }
        }}
        className="-my-2 -mr-1 flex h-11 w-14 shrink-0 items-center justify-center cursor-pointer disabled:opacity-60"
      >
        {/* 44 px tap area around the 28 px track. */}
        <span
          aria-hidden="true"
          className={`relative h-7 w-12 rounded-full transition-colors ${product.isAvailable ? 'bg-brand' : 'bg-line-strong'}`}
        >
          <span
            className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-card shadow-xs transition-[translate] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] ${
              product.isAvailable ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
      <span className="mt-0.5 text-xs font-semibold text-ink-muted">{product.isAvailable ? 'Available' : 'Hidden'}</span>
      {error && <span className="mt-0.5 max-w-[140px] text-right text-xs text-error-ink">{error}</span>}
    </div>
  );
};

const ProductCard: React.FC<{ product: StoreProduct; category: string; onEdit: () => void; onToggle: () => Promise<void> }> = ({
  product,
  category,
  onEdit,
  onToggle,
}) => {
  const approval = APPROVAL[product.moderationStatus] ?? { label: product.moderationStatus, tone: 'bg-surface-muted text-ink-muted' };
  const stock = STOCK[stockState(product)];
  return (
    <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <ProductThumb product={product} />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink [overflow-wrap:anywhere]">{product.name}</p>
          {product.hindiName && <p className="text-xs text-ink-muted">{product.hindiName}</p>}
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {category}
            {product.listing?.packSizeLabel ? ` · ${product.listing.packSizeLabel}` : ''}
            {/* Catalog listings get long generated SKUs; shop products show theirs. */}
            {product.sku && !product.listing ? ` · ${product.sku}` : ''}
          </p>
        </div>
        <AvailabilitySwitch product={product} onToggle={onToggle} />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-bold tabular-nums">{formatINR(product.pricePaise)}</span>
        {product.mrpPaise > product.pricePaise && <span className="text-xs text-ink-subtle line-through tabular-nums">{formatINR(product.mrpPaise)}</span>}
        <span className={`text-xs font-semibold ${stock.tone}`}>
          {product.stockQuantity !== undefined ? `${product.stockQuantity} ${stockUnit(product)} · ` : ''}
          {stock.label}
        </span>
        {product.listing?.maxQtyPerOrder ? <span className="text-xs text-ink-muted">Max {product.listing.maxQtyPerOrder} per order</span> : null}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        {/* Approved is the normal state: only waiting or rejected products get a label. */}
        {product.moderationStatus !== 'APPROVED' ? (
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${approval.tone}`}>{approval.label}</span>
        ) : (
          <span />
        )}
        <Button variant="secondary" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={onEdit}>
          Edit
        </Button>
      </div>
      {product.moderationStatus === 'REJECTED' && product.moderationNotes && (
        <p className="rounded-xl bg-error-soft p-2 text-xs text-error-ink">Admin note: {product.moderationNotes}</p>
      )}
      {product.moderationStatus === 'PENDING_REVIEW' && (
        <p className="text-xs text-ink-muted">Customers see this product after an admin approves it.</p>
      )}
    </article>
  );
};

const StockRow: React.FC<{ product: StoreProduct; onSave: (qty: number) => Promise<void>; onToggle: () => Promise<void> }> = ({
  product,
  onSave,
  onToggle,
}) => {
  const tracked = product.stockQuantity !== undefined;
  const [value, setValue] = useState(tracked ? String(product.stockQuantity) : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const stock = STOCK[stockState(product)];
  const changed = tracked && value.trim() !== '' && Number(value) !== product.stockQuantity;

  // Show the server's value whenever it changes (after a save or someone else's update).
  useEffect(() => {
    if (product.stockQuantity !== undefined) setValue(String(product.stockQuantity));
  }, [product.stockQuantity]);

  const save = async () => {
    if (!changed || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await onSave(Number(value));
      setMessage({ ok: true, text: 'Saved' });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Could not save stock.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-4">
      <ProductThumb product={product} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="line-clamp-2 font-bold text-ink [overflow-wrap:anywhere]">{product.name}</p>
        {/* Untracked products say "Made to order" once, on the right. */}
        {tracked && (
          <p className={`text-xs font-semibold ${stock.tone}`}>
            {stock.label}
            {product.lowStockThreshold !== undefined ? ` · alert at ${product.lowStockThreshold}` : ''}
          </p>
        )}
        {message && <p className={`text-xs ${message.ok ? 'text-brand-ink' : 'text-error-ink'}`}>{message.text}</p>}
      </div>
      {tracked ? (
        <form
          className="flex items-center gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label>
            <span className="sr-only">Stock for {product.name}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={product.quantityRules.quantityPrecision > 0 ? 0.001 : 1}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setMessage(null);
              }}
              className="h-10 w-20 rounded-xl border border-line px-2 text-right tabular-nums"
            />
          </label>
          <span className="text-xs text-ink-muted">{stockUnit(product)}</span>
          <Button type="submit" variant="primary" size="sm" isLoading={busy} disabled={!changed}>
            Save
          </Button>
        </form>
      ) : (
        <span className="text-xs text-ink-muted">Made to order</span>
      )}
      <AvailabilitySwitch product={product} onToggle={onToggle} />
    </article>
  );
};
