import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useAdmin } from '../../../contexts/AdminContext';
import { useCatalogMasters } from '../../admin/queries/useCatalogMasters';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { formatINR } from '../../../utils/currency';
import type { StoreProduct } from '../../../types/storeProducts';
import type { NewProduct, ProductEdit } from './useStoreProducts';
import { ProductPhotos, type ProductPhotoActions } from './ProductPhotos';
import { CatalogNameField } from './CatalogNameField';
import type { CatalogSuggestion } from './useCatalogSuggest';

/** "199.50" → 19950 paise; empty → undefined. The server checks the values (price ≤ MRP, …). */
const toPaise = (rupees: string) => (rupees.trim() === '' ? undefined : Math.round(Number(rupees) * 100));
const toNumber = (value: string) => (value.trim() === '' ? undefined : Number(value));
const rupees = (paise: number | undefined) => (paise === undefined ? '' : (paise / 100).toFixed(2));

const inputClass = 'mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm';

const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block text-sm font-medium text-ink">
    {label}
    {children}
    {hint && <span className="mt-0.5 block text-xs font-normal text-ink-muted">{hint}</span>}
  </label>
);

/** Save / cancel footer with the server's error message. */
function useSubmit(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

const Footer: React.FC<{ busy: boolean; label: string; onSubmit: () => void; disabled?: boolean }> = ({
  busy,
  label,
  onSubmit,
  disabled,
}) => (
  <div className="flex justify-end gap-2">
    <Button variant="primary" size="sm" isLoading={busy} disabled={disabled} onClick={onSubmit}>
      {label}
    </Button>
  </div>
);

export const EditProductDialog: React.FC<{
  product: StoreProduct;
  onClose: () => void;
  onSave: (edit: ProductEdit) => Promise<void>;
  photoActions: ProductPhotoActions;
}> = ({ product, onClose, onSave, photoActions }) => {
  const listing = Boolean(product.listing);
  const food = product.vertical === 'FOOD';
  const tracked = product.stockQuantity !== undefined;
  const [form, setForm] = useState({
    name: product.name,
    hindiName: product.hindiName ?? '',
    description: product.description ?? '',
    price: rupees(product.pricePaise),
    mrp: rupees(product.mrpPaise),
    stock: tracked ? String(product.stockQuantity) : '',
    lowStock: product.lowStockThreshold !== undefined ? String(product.lowStockThreshold) : '',
    prep: product.prepTimeMinutes !== undefined ? String(product.prepTimeMinutes) : '',
    maxQty: product.listing?.maxQtyPerOrder ? String(product.listing.maxQtyPerOrder) : '',
  });
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: event.target.value }));
  const { busy, error, submit } = useSubmit(onClose);

  const save = () =>
    submit(() =>
      onSave({
        ...(listing ? {} : { name: form.name, hindiName: form.hindiName, description: form.description }),
        pricePaise: toPaise(form.price),
        mrpPaise: toPaise(form.mrp),
        stockQuantity: tracked ? toNumber(form.stock) : undefined,
        lowStockThreshold: !listing && tracked ? toNumber(form.lowStock) : undefined,
        prepTimeMinutes: food ? toNumber(form.prep) : undefined,
        maxQtyPerOrder: listing ? (form.maxQty.trim() === '' ? null : Number(form.maxQty)) : undefined,
      })
    );

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={`Edit ${product.name}`}
      size="md"
      footer={<Footer busy={busy} label="Save changes" onSubmit={() => void save()} />}
    >
      <div className="space-y-3">
        <ProductPhotos
          productId={product.id}
          productName={product.name}
          images={product.images ?? []}
          catalogImageUrl={product.listing?.imageUrl}
          actions={photoActions}
        />
        <p className="text-xs text-ink-muted">Photos save as soon as they upload. Use Save changes for the details below.</p>
        {!listing && (
          <>
            <Field
              label="Name"
              hint={product.catalogItemId ? 'From the Tazgo catalog. Changing the name makes it your own dish.' : undefined}
            >
              <input className={inputClass} value={form.name} onChange={set('name')} maxLength={180} />
            </Field>
            <Field label="Hindi name (optional)">
              <input className={inputClass} value={form.hindiName} onChange={set('hindiName')} maxLength={180} />
            </Field>
            <Field label="Description (optional)">
              <textarea className={inputClass} rows={3} maxLength={1000} value={form.description} onChange={set('description')} />
            </Field>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price (₹)">
            <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.price} onChange={set('price')} />
          </Field>
          <Field label="MRP (₹)">
            <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.mrp} onChange={set('mrp')} />
          </Field>
        </div>
        {tracked && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Stock (${listing ? 'packs' : product.quantityRules.unitSymbol})`}>
              <input className={inputClass} type="number" inputMode="decimal" min={0} value={form.stock} onChange={set('stock')} />
            </Field>
            {!listing && (
              <Field label="Low-stock alert at">
                <input className={inputClass} type="number" inputMode="decimal" min={0} value={form.lowStock} onChange={set('lowStock')} />
              </Field>
            )}
          </div>
        )}
        {food && (
          <Field label="Preparation time (minutes)">
            <input className={inputClass} type="number" inputMode="numeric" min={0} step={1} value={form.prep} onChange={set('prep')} />
          </Field>
        )}
        {listing && (
          <Field label="Max per order" hint="Leave empty for no limit.">
            <input className={inputClass} type="number" inputMode="numeric" min={1} step={1} value={form.maxQty} onChange={set('maxQty')} />
          </Field>
        )}
        {error && (
          <p role="alert" className="text-sm text-error-ink">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
};

export const AddProductDialog: React.FC<{
  storeId: string;
  verticals: string[];
  onClose: () => void;
  onCreate: (product: NewProduct) => Promise<StoreProduct>;
  photoActions: ProductPhotoActions;
}> = ({ storeId, verticals, onClose, onCreate, photoActions }) => {
  // After the product is created, the dialog moves on to its photos (the upload needs its id).
  const [created, setCreated] = useState<StoreProduct | null>(null);
  const { categories, units } = useCatalogMasters();
  const [form, setForm] = useState({
    vertical: verticals[0] ?? '',
    categoryId: '',
    unitId: '',
    name: '',
    hindiName: '',
    description: '',
    price: '',
    mrp: '',
    trackStock: verticals[0] !== 'FOOD',
    stock: '',
    lowStock: '',
    dietType: 'VEG' as 'VEG' | 'NON_VEG' | 'EGG',
    prep: '',
  });
  // A Tazgo catalog item the partner picked: its name, category, type and text are used as they are.
  const [linked, setLinked] = useState<CatalogSuggestion | null>(null);
  const food = form.vertical === 'FOOD';
  const verticalCategories = useMemo(
    () => categories.filter((c) => c.isActive && c.vertical === form.vertical).sort((a, b) => a.name.localeCompare(b.name)),
    [categories, form.vertical]
  );
  const verticalUnits = useMemo(() => units.filter((u) => u.isActive && u.verticals.includes(form.vertical)), [units, form.vertical]);
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: event.target.value }));
  const { busy, error, submit } = useSubmit(() => undefined);
  const ready = (linked || (form.name.trim() && form.categoryId)) && form.unitId && form.price && form.mrp && (!form.trackStock || form.stock !== '');

  const pickCatalogItem = (item: CatalogSuggestion | null) => {
    setLinked(item);
    if (!item) return;
    setForm((f) => ({
      ...f,
      name: item.name,
      categoryId: item.categorySlug,
      // Starts as the catalog's text; the partner may change it for their shop.
      description: item.description ?? '',
      unitId: verticalUnits.some((u) => u.id === item.unitId) ? item.unitId : f.unitId,
      dietType: item.dietType ?? f.dietType,
    }));
  };

  const save = () =>
    submit(async () => {
      const product = await onCreate({
        catalogItemId: linked?.id,
        name: form.name.trim(),
        hindiName: linked ? undefined : form.hindiName.trim() || undefined,
        description: linked ? form.description.trim() : form.description.trim() || undefined,
        vertical: form.vertical,
        categoryId: form.categoryId,
        unitId: form.unitId,
        pricePaise: toPaise(form.price) ?? 0,
        mrpPaise: toPaise(form.mrp) ?? 0,
        inventoryMode: form.trackStock ? 'QUANTITY_STOCK' : 'PREPARED_FOOD',
        stockQuantity: form.trackStock ? toNumber(form.stock) : undefined,
        lowStockThreshold: form.trackStock ? toNumber(form.lowStock) : undefined,
        dietType: food ? form.dietType : undefined,
        prepTimeMinutes: food ? toNumber(form.prep) : undefined,
      });
      setCreated(product);
    });

  if (created) {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Add photos"
        description={
          created.moderationStatus === 'APPROVED'
            ? `${created.name} is live on your menu. Add up to 5 of your own photos, or keep the Tazgo photo.`
            : `${created.name} is sent for review. Add up to 5 photos now, or later from Edit.`
        }
        size="md"
        footer={
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        }
      >
        <ProductPhotos productId={created.id} productName={created.name} images={[]} actions={photoActions} />
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title="Add a product"
      description={linked ? 'This dish comes from the Tazgo catalog, so customers see it as soon as you add it.' : 'New products go to an admin for review before customers can see them.'}
      size="md"
      footer={<Footer busy={busy} label={linked ? 'Add to menu' : 'Submit for review'} onSubmit={() => void save()} disabled={!ready} />}
    >
      <div className="space-y-3">
        {verticals.length > 1 && (
          <Field label="Section">
            <select
              className={inputClass}
              value={form.vertical}
              onChange={(event) => {
                setLinked(null);
                setForm((f) => ({ ...f, vertical: event.target.value, categoryId: '', unitId: '', trackStock: event.target.value !== 'FOOD' }));
              }}
            >
              {verticals.map((v) => (
                <option key={v} value={v}>
                  {v.charAt(0) + v.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </Field>
        )}
        <CatalogNameField
          storeId={storeId}
          vertical={form.vertical}
          value={form.name}
          onChange={(name) => setForm((f) => ({ ...f, name }))}
          linked={linked}
          onPick={pickCatalogItem}
          inputClass={inputClass}
        />
        {!linked && (
          <Field label="Hindi name (optional)">
            <input className={inputClass} value={form.hindiName} onChange={set('hindiName')} maxLength={180} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          {!linked && (
            <Field label="Category">
              <select className={inputClass} value={form.categoryId} onChange={set('categoryId')}>
                <option value="">Choose…</option>
                {verticalCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Sold per">
            <select className={inputClass} value={form.unitId} onChange={set('unitId')}>
              <option value="">Choose…</option>
              {verticalUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price (₹)">
            <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.price} onChange={set('price')} />
          </Field>
          <Field label="MRP (₹)">
            <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.mrp} onChange={set('mrp')} />
          </Field>
        </div>
        {food && (
          <div className="grid grid-cols-2 gap-3">
            {!linked && (
              <Field label="Type">
                <select className={inputClass} value={form.dietType} onChange={set('dietType')}>
                  <option value="VEG">Veg</option>
                  <option value="NON_VEG">Non-veg</option>
                  <option value="EGG">Contains egg</option>
                </select>
              </Field>
            )}
            <Field label="Prep time (min)">
              <input className={inputClass} type="number" inputMode="numeric" min={0} step={1} value={form.prep} onChange={set('prep')} />
            </Field>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input type="checkbox" checked={form.trackStock} onChange={(event) => setForm((f) => ({ ...f, trackStock: event.target.checked }))} />
          Track stock for this product
        </label>
        {form.trackStock && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Stock now">
              <input className={inputClass} type="number" inputMode="decimal" min={0} value={form.stock} onChange={set('stock')} />
            </Field>
            <Field label="Low-stock alert at">
              <input className={inputClass} type="number" inputMode="decimal" min={0} value={form.lowStock} onChange={set('lowStock')} />
            </Field>
          </div>
        )}
        <Field label="Description (optional)" hint={linked ? 'From the Tazgo catalog. Edit it for your shop if you like.' : undefined}>
          <textarea className={inputClass} rows={3} maxLength={1000} value={form.description} onChange={set('description')} />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-error-ink">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
};

export const AddFromCatalogDialog: React.FC<{
  listedCatalogItemIds: Set<string>;
  onClose: () => void;
  onAdd: (input: { catalogItemId: string; pricePaise: number; mrpPaise?: number; stockQuantity: number; maxQtyPerOrder?: number }) => Promise<void>;
}> = ({ listedCatalogItemIds, onClose, onAdd }) => {
  const { variantMasters } = useCatalogMasters();
  const [search, setSearch] = useState('');
  const [chosenId, setChosenId] = useState('');
  const [form, setForm] = useState({ price: '', mrp: '', stock: '', maxQty: '' });
  const { busy, error, submit } = useSubmit(onClose);

  const available = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variantMasters
      .filter((item) => item.isActive && !listedCatalogItemIds.has(item.id))
      .filter((item) => !q || `${item.name} ${item.sizeLabel}`.toLowerCase().includes(q))
      .slice(0, 30);
  }, [variantMasters, listedCatalogItemIds, search]);
  const chosen = variantMasters.find((item) => item.id === chosenId);
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const save = () =>
    chosen &&
    submit(() =>
      onAdd({
        catalogItemId: chosen.id,
        pricePaise: toPaise(form.price) ?? 0,
        mrpPaise: toPaise(form.mrp),
        stockQuantity: toNumber(form.stock) ?? 0,
        maxQtyPerOrder: toNumber(form.maxQty),
      })
    );

  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title="Add from the Tazgo catalog"
      size="md"
      footer={<Footer busy={busy} label="List in my store" onSubmit={() => void save()} disabled={!chosen || !form.price} />}
    >
      {!chosen ? (
        <div className="space-y-3">
          <label className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 focus-within:border-brand">
            <Search className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <input
              autoFocus
              aria-label="Search the catalog"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search catalog items"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          {available.length === 0 ? (
            <p className="text-sm text-ink-muted">No catalog items to add{search ? ` for “${search.trim()}”` : ''}.</p>
          ) : (
            <ul className="max-h-[50dvh] divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {available.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setChosenId(item.id);
                      setForm((f) => ({ ...f, mrp: rupees(item.mrpPaise) }));
                    }}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-page cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{item.name}</span>
                      <span className="text-xs text-ink-muted">{item.sizeLabel}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-muted">MRP {formatINR(item.mrpPaise)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-page p-3 text-sm">
            <span>
              <span className="block font-semibold text-ink">{chosen.name}</span>
              <span className="text-xs text-ink-muted">{chosen.sizeLabel}</span>
            </span>
            <button type="button" className="text-xs font-semibold text-brand-ink underline cursor-pointer" onClick={() => setChosenId('')}>
              Change
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Your price (₹)">
              <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.price} onChange={set('price')} />
            </Field>
            <Field label="MRP (₹)">
              <input className={inputClass} type="number" inputMode="decimal" min={0} step="0.01" value={form.mrp} onChange={set('mrp')} />
            </Field>
            <Field label="Stock now">
              <input className={inputClass} type="number" inputMode="numeric" min={0} step={1} value={form.stock} onChange={set('stock')} />
            </Field>
            <Field label="Max per order" hint="Optional">
              <input className={inputClass} type="number" inputMode="numeric" min={1} step={1} value={form.maxQty} onChange={set('maxQty')} />
            </Field>
          </div>
          {error && (
            <p role="alert" className="text-sm text-error-ink">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
};
