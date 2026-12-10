import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type { AdminRole, ProductModerationStatus, UniversalProductRecord } from '../../../types/admin';
import { apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminProductsQuery } from './adminProductsQuery';
import { optimisticWrite } from './optimisticWrite';

const NO_PRODUCTS: UniversalProductRecord[] = [];
const SAVE_FAILED = 'Changes save nahi ho paaye. Please try again.';
type NewProduct = Omit<UniversalProductRecord, 'id' | 'createdAt' | 'updatedAt'>;
export interface CatalogChoice { action: 'ADD' | 'LINK' | 'NONE'; catalogItemId?: string }

/**
 * Admin products and their writes (`/api/admin/products…`). Each write shows its change at once,
 * then puts the server's record in its place. A refused write is undone, shows the server's
 * message in the admin error banner and reloads the list. The server writes the audit row for every
 * product write.
 */
export function useAdminProducts() {
  const { dbProfile } = useAuth();
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const enabled = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const query = useQuery(adminProductsQuery(enabled));
  const products = enabled ? (query.data ?? NO_PRODUCTS) : NO_PRODUCTS;

  /** Applies `change` to the cached list now, then sends the request; true when the server saved it. */
  const write = (
    change: (list: UniversalProductRecord[]) => UniversalProductRecord[],
    url: string,
    method: 'POST' | 'PATCH',
    body: unknown,
    id: string
  ) =>
    optimisticWrite<UniversalProductRecord>({
      queryClient,
      key: queryKeys.adminProducts,
      id,
      change,
      send: () => apiSend<{ product?: UniversalProductRecord }>(url, method, body, SAVE_FAILED).then((r) => r.product),
      reportApiError,
    });

  const productUrl = (id: string, suffix = '') => `/api/admin/products/${encodeURIComponent(id)}${suffix}`;
  const now = () => new Date().toISOString();
  const patchOne = (id: string, fn: (p: UniversalProductRecord) => UniversalProductRecord) => (list: UniversalProductRecord[]) =>
    list.map((p) => (p.id === id ? fn(p) : p));

  const addProduct = (product: NewProduct) => {
    const id = `prod_${Date.now()}`;
    const at = now();
    void write((list) => [{ ...product, id, createdAt: at, updatedAt: at }, ...list], '/api/admin/products', 'POST', { ...product, id }, id);
  };

  const updateProduct = (productId: string, patch: Partial<UniversalProductRecord>) =>
    write(patchOne(productId, (p) => ({ ...p, ...patch, updatedAt: now() })), productUrl(productId), 'PATCH', patch, productId);

  /** `catalog`: on approval, add the product to the Tazgo catalog (default), link it, or leave it out. */
  const moderateProduct = (productId: string, status: ProductModerationStatus, notes: string, catalog?: CatalogChoice) => {
    void write(
      patchOne(productId, (p) => ({
        ...p,
        moderationStatus: status,
        moderationNotes: notes,
        isAvailable: status === 'APPROVED' ? true : p.isAvailable,
        updatedAt: now(),
      })),
      productUrl(productId, '/moderate'),
      'PATCH',
      { status, notes, ...(status === 'APPROVED' && catalog ? { catalogAction: catalog.action, catalogItemId: catalog.catalogItemId } : {}) },
      productId
    );
  };

  const updateProductInventory = (productId: string, stockQuantity: number, variantStocks?: Record<string, number>) => {
    void write(
      patchOne(productId, (p) => {
        const variants = variantStocks
          ? p.variants.map((v) =>
              variantStocks[v.id] !== undefined
                ? { ...v, stockQuantity: Math.max(0, variantStocks[v.id]), isAvailable: variantStocks[v.id] > 0 }
                : v
            )
          : p.variants;
        const totalStock =
          p.inventoryMode === 'VARIANT_STOCK' && variants.length > 0
            ? variants.reduce((sum, v) => sum + v.stockQuantity, 0)
            : Math.max(0, stockQuantity);
        return {
          ...p,
          stockQuantity: totalStock,
          variants,
          isAvailable: totalStock > 0 || p.inventoryMode === 'PREPARED_FOOD' || p.inventoryMode === 'MADE_TO_ORDER',
          updatedAt: now(),
        };
      }),
      productUrl(productId, '/inventory'),
      'PATCH',
      { stockQuantity, variantStocks },
      productId
    );
  };

  const toggleProductAvailability = (productId: string) => {
    void write(
      patchOne(productId, (p) => ({ ...p, isAvailable: !p.isAvailable, updatedAt: now() })),
      productUrl(productId, '/toggle-availability'),
      'PATCH',
      undefined,
      productId
    );
  };

  /**
   * Adds an approved product the Tazgo catalog does not have yet, so other Partners get it as a suggestion.
   * Not optimistic: the confirm dialog waits and shows the server's message (rejects with it) on failure.
   */
  const addToCatalog = async (productId: string) => {
    let product: UniversalProductRecord | undefined;
    try {
      ({ product } = await apiSend<{ product?: UniversalProductRecord }>(
        productUrl(productId, '/add-to-catalog'),
        'POST',
        undefined,
        'Could not add this product to the catalog.'
      ));
    } catch (error) {
      // A refusal (409) means the list is stale, e.g. already linked: reload so the button reflects it.
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts });
      throw error;
    }
    if (!product) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts });
      return;
    }
    const saved = product;
    // Stop a list reload already in flight from bringing the button back.
    await queryClient.cancelQueries({ queryKey: queryKeys.adminProducts });
    queryClient.setQueryData<UniversalProductRecord[]>(queryKeys.adminProducts, (list) =>
      list?.map((p) => (p.id === productId ? saved : p))
    );
  };

  return { products, addProduct, updateProduct, moderateProduct, updateProductInventory, toggleProductAvailability, addToCatalog };
}
