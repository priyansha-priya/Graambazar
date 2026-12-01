import { useCallback, useEffect, useRef, useState } from 'react';
import type { ManagedStore } from '../../../types/sellerOrders';
import type { CatalogListingRecord, StoreProduct } from '../../../types/storeProducts';

/**
 * The chosen store's real products and their actions (session cookie; the server checks
 * ownership, prices, MRP and stock rules and its messages are shown as they are).
 * Quick-commerce catalog listings are edited through the listing route, which also handles the
 * max quantity per order; other products through the product routes.
 */
async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export interface ProductEdit {
  name?: string;
  hindiName?: string;
  description?: string;
  pricePaise?: number;
  mrpPaise?: number;
  /** null = stop tracking stock is not supported here; send a number to set it. */
  stockQuantity?: number;
  lowStockThreshold?: number;
  prepTimeMinutes?: number;
  maxQtyPerOrder?: number | null;
}

export interface NewProduct {
  name: string;
  hindiName?: string;
  description?: string;
  vertical: string;
  categoryId: string;
  unitId: string;
  pricePaise: number;
  mrpPaise: number;
  inventoryMode: 'QUANTITY_STOCK' | 'PREPARED_FOOD';
  stockQuantity?: number;
  lowStockThreshold?: number;
  dietType?: 'VEG' | 'NON_VEG' | 'EGG';
  prepTimeMinutes?: number;
}

export function useStoreProducts(store: ManagedStore | null) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const base = store ? `/api/seller/${encodeURIComponent(store.id)}` : '';
  const hasQuick = Boolean(store?.verticals.includes('QUICK'));

  const reload = useCallback(async () => {
    if (!store) return;
    const id = ++requestId.current;
    try {
      const [productData, listingData] = await Promise.all([
        send<{ products: StoreProduct[] }>(`${base}/products`, 'GET'),
        hasQuick
          ? send<{ products: CatalogListingRecord[] }>(`${base}/catalog-listings`, 'GET')
          : Promise.resolve({ products: [] as CatalogListingRecord[] }),
      ]);
      if (id !== requestId.current) return;
      const listings = new Map(listingData.products.map((l) => [l.id, l]));
      setProducts(
        productData.products.map((p) => {
          const l = listings.get(p.id);
          return l
            ? {
                ...p,
                listing: {
                  catalogItemId: l.catalogItemId,
                  packSizeLabel: l.catalogItem.packSizeLabel,
                  imageUrl: l.catalogItem.imageUrls?.[0],
                  maxQtyPerOrder: l.maxQtyPerOrder,
                },
              }
            : p;
        })
      );
      setError('');
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [store, base, hasQuick]);

  useEffect(() => {
    requestId.current += 1;
    setProducts([]);
    setError('');
    if (!store) return;
    setLoading(true);
    void reload();
  }, [store, reload]);

  /** Saves an edit; quick listings use the listing route. Reloads to show the server's values. */
  const update = useCallback(
    async (product: StoreProduct, edit: ProductEdit) => {
      if (product.listing) {
        const { pricePaise, mrpPaise, stockQuantity, maxQtyPerOrder } = edit;
        await send(`${base}/catalog-listings/${product.id}`, 'PATCH', { pricePaise, mrpPaise, stockQuantity, maxQtyPerOrder });
      } else {
        const { maxQtyPerOrder: _ignored, ...rest } = edit;
        await send(`${base}/products/${product.id}`, 'PATCH', rest);
      }
      await reload();
    },
    [base, reload]
  );

  const setStock = useCallback(
    async (product: StoreProduct, stockQuantity: number) => {
      if (product.listing) await send(`${base}/catalog-listings/${product.id}`, 'PATCH', { stockQuantity });
      else await send(`${base}/products/${product.id}/inventory`, 'PATCH', { stockQuantity });
      await reload();
    },
    [base, reload]
  );

  const toggleAvailability = useCallback(
    async (product: StoreProduct) => {
      await send(`${base}/products/${product.id}/availability`, 'PATCH', {});
      await reload();
    },
    [base, reload]
  );

  const create = useCallback(
    async (product: NewProduct) => {
      await send(`${base}/products`, 'POST', { ...product, isAvailable: true });
      await reload();
    },
    [base, reload]
  );

  const addFromCatalog = useCallback(
    async (input: { catalogItemId: string; pricePaise: number; mrpPaise?: number; stockQuantity: number; maxQtyPerOrder?: number }) => {
      await send(`${base}/catalog-listings`, 'POST', input);
      await reload();
    },
    [base, reload]
  );

  return { products, loading, error, reload, update, setStock, toggleAvailability, create, addFromCatalog };
}
