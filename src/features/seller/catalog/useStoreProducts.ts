import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiSend } from '../../../lib/api';
import { uploadWithProgress } from '../../../lib/uploadWithProgress';
import { queryKeys } from '../../../lib/queryKeys';
import type { ManagedStore } from '../../../types/sellerOrders';
import type { CatalogListingRecord, ProductImage, StoreProduct } from '../../../types/storeProducts';

/**
 * The chosen store's real products and their actions (session cookie; the server checks
 * ownership, prices, MRP and stock rules and its messages are shown as they are).
 * Quick-commerce catalog listings are edited through the listing route, which also handles the
 * max quantity per order; other products through the product routes.
 */
const SAVE_FAILED = 'Something went wrong. Please try again.';
const LOAD_FAILED = 'Unable to load products.';
const send = <T = unknown>(url: string, method: 'POST' | 'PATCH', body: unknown) => apiSend<T>(url, method, body, SAVE_FAILED);
const NO_PRODUCTS: StoreProduct[] = [];
const imagesUrl = (base: string, productId: string) => `${base}/products/${encodeURIComponent(productId)}/images`;

/** The store's products, with quick-commerce listing details merged in. */
async function loadProducts(base: string, hasQuick: boolean): Promise<StoreProduct[]> {
  const [productData, listingData] = await Promise.all([
    apiGet<{ products: StoreProduct[] }>(`${base}/products`, LOAD_FAILED),
    hasQuick
      ? apiGet<{ products: CatalogListingRecord[] }>(`${base}/catalog-listings`, LOAD_FAILED)
      : Promise.resolve({ products: [] as CatalogListingRecord[] }),
  ]);
  const listings = new Map(listingData.products.map((l) => [l.id, l]));
  return productData.products.map((p) => {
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
  });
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
  /** Picked from the Tazgo catalog: the server uses the item's shared details and approves it. */
  catalogItemId?: string;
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
  const queryClient = useQueryClient();
  const base = store ? `/api/seller/${encodeURIComponent(store.id)}` : '';
  const hasQuick = Boolean(store?.verticals.includes('QUICK'));
  const key = queryKeys.storeProducts(store?.id ?? '', hasQuick);
  const query = useQuery({ queryKey: key, queryFn: () => loadProducts(base, hasQuick), enabled: !!store });
  const products = store ? (query.data ?? NO_PRODUCTS) : NO_PRODUCTS;
  const loading = query.isPending;
  const error = store && query.error ? query.error.message : '';

  const { refetch } = query;
  const reload = useCallback(async () => {
    if (store) await refetch();
  }, [store, refetch]);
  // After a write, show the server's values (a failed reload shows its error, as before).
  const storeId = store?.id ?? '';
  const afterWrite = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.storeProducts(storeId, hasQuick) }),
    [queryClient, storeId, hasQuick]
  );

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
      await afterWrite();
    },
    [base, afterWrite]
  );

  const setStock = useCallback(
    async (product: StoreProduct, stockQuantity: number) => {
      if (product.listing) await send(`${base}/catalog-listings/${product.id}`, 'PATCH', { stockQuantity });
      else await send(`${base}/products/${product.id}/inventory`, 'PATCH', { stockQuantity });
      await afterWrite();
    },
    [base, afterWrite]
  );

  const toggleAvailability = useCallback(
    async (product: StoreProduct) => {
      await send(`${base}/products/${product.id}/availability`, 'PATCH', {});
      await afterWrite();
    },
    [base, afterWrite]
  );

  /** Creates the product (pending review) and returns it, so photos can be added to it next. */
  const create = useCallback(
    async (product: NewProduct): Promise<StoreProduct> => {
      const { product: created } = await send<{ product: Omit<StoreProduct, 'images'> }>(`${base}/products`, 'POST', { ...product, isAvailable: true });
      await afterWrite();
      return { ...created, images: [] } as StoreProduct;
    },
    [base, afterWrite]
  );

  // Photos (up to 5, first = cover). Each call returns the product's photos; the list reloads after.
  const addImage = useCallback(
    async (productId: string, photo: Blob, onProgress: (fraction: number) => void, signal: AbortSignal) => {
      const { images } = await uploadWithProgress<{ images: ProductImage[] }>(imagesUrl(base, productId), photo, {
        onProgress,
        signal,
        fallback: 'Could not upload the photo. Please try again.',
      });
      await afterWrite();
      return images;
    },
    [base, afterWrite]
  );
  const removeImage = useCallback(
    async (productId: string, imageId: string) => {
      const { images } = await apiSend<{ images: ProductImage[] }>(`${imagesUrl(base, productId)}/${encodeURIComponent(imageId)}`, 'DELETE', undefined, SAVE_FAILED);
      await afterWrite();
      return images;
    },
    [base, afterWrite]
  );
  const reorderImages = useCallback(
    async (productId: string, imageIds: string[]) => {
      const { images } = await send<{ images: ProductImage[] }>(`${imagesUrl(base, productId)}/order`, 'PATCH', { imageIds });
      await afterWrite();
      return images;
    },
    [base, afterWrite]
  );

  const addFromCatalog = useCallback(
    async (input: { catalogItemId: string; pricePaise: number; mrpPaise?: number; stockQuantity: number; maxQtyPerOrder?: number }) => {
      await send(`${base}/catalog-listings`, 'POST', input);
      await afterWrite();
    },
    [base, afterWrite]
  );

  return { products, loading, error, reload, update, setStock, toggleAvailability, create, addFromCatalog, addImage, removeImage, reorderImages };
}
