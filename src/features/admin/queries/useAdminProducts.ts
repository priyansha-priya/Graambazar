import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { ADMIN_ROLES, useAdmin } from '../../../contexts/AdminContext';
import type { AdminRole, ProductModerationStatus, UniversalProductRecord } from '../../../types/admin';
import { apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { adminErrorMessage } from './adminOrdersQuery';
import { adminProductsQuery } from './adminProductsQuery';

const NO_PRODUCTS: UniversalProductRecord[] = [];
const SAVE_FAILED = 'Changes save nahi ho paaye. Please try again.';
type NewProduct = Omit<UniversalProductRecord, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * Admin products and their writes (`/api/admin/products…`). Each write shows its change at once,
 * then puts the server's record in its place. A refused write is undone, shows the server's
 * message in the admin error banner and reloads the list. The product routes don't audit, so the audit rows are
 * still written from here (logAuditEvent), as before.
 */
export function useAdminProducts() {
  const { dbProfile } = useAuth();
  const { reportApiError, logAuditEvent } = useAdmin();
  const queryClient = useQueryClient();
  const enabled = ADMIN_ROLES.includes(dbProfile?.role as AdminRole);
  const query = useQuery(adminProductsQuery(enabled));
  const products = enabled ? (query.data ?? NO_PRODUCTS) : NO_PRODUCTS;

  /** Applies `change` to the cached list now, then sends the request; true when the server saved it. */
  const write = useCallback(
    async (
      change: (list: UniversalProductRecord[]) => UniversalProductRecord[],
      url: string,
      method: 'POST' | 'PATCH',
      body: unknown,
      tempId: string
    ): Promise<boolean> => {
      const key = queryKeys.adminProducts;
      // A refresh already on its way must not overwrite the change shown below.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<UniversalProductRecord[]>(key);
      queryClient.setQueryData<UniversalProductRecord[]>(key, (list) => change(list ?? []));
      try {
        const res = await apiSend<{ product?: UniversalProductRecord }>(url, method, body, SAVE_FAILED);
        if (!res.product) throw new Error(SAVE_FAILED);
        const saved = res.product;
        queryClient.setQueryData<UniversalProductRecord[]>(key, (list) => (list ?? []).map((p) => (p.id === tempId ? saved : p)));
        reportApiError(null);
        return true;
      } catch (error) {
        reportApiError(adminErrorMessage(error));
        // Undo at once, then reload in case the server changed something anyway.
        queryClient.setQueryData(key, previous);
        void queryClient.invalidateQueries({ queryKey: key });
        return false;
      }
    },
    [queryClient, reportApiError]
  );

  const productUrl = (id: string, suffix = '') => `/api/admin/products/${encodeURIComponent(id)}${suffix}`;
  const now = () => new Date().toISOString();
  const patchOne = (id: string, fn: (p: UniversalProductRecord) => UniversalProductRecord) => (list: UniversalProductRecord[]) =>
    list.map((p) => (p.id === id ? fn(p) : p));

  const addProduct = (product: NewProduct) => {
    const id = `prod_${Date.now()}`;
    const at = now();
    void write((list) => [{ ...product, id, createdAt: at, updatedAt: at }, ...list], '/api/admin/products', 'POST', { ...product, id }, id);
    logAuditEvent('PRODUCT_CREATED', 'Product', id, `Created universal product ${product.name} (${product.vertical}) for ${product.sellerName}`);
  };

  const updateProduct = (productId: string, patch: Partial<UniversalProductRecord>) => {
    logAuditEvent('PRODUCT_UPDATED', 'Product', productId, `Updated product ${productId}`);
    return write(patchOne(productId, (p) => ({ ...p, ...patch, updatedAt: now() })), productUrl(productId), 'PATCH', patch, productId);
  };

  const moderateProduct = (productId: string, status: ProductModerationStatus, notes: string) => {
    const target = products.find((p) => p.id === productId);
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
      { status, notes },
      productId
    );
    logAuditEvent(`PRODUCT_${status}`, 'Product', productId, `Product "${target?.name}" moderation set to ${status}. Notes: ${notes}`, notes);
  };

  const updateProductInventory = (productId: string, stockQuantity: number, variantStocks?: Record<string, number>) => {
    const target = products.find((p) => p.id === productId);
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
    logAuditEvent('INVENTORY_UPDATED', 'Product', productId, `Updated stock for "${target?.name}" to ${stockQuantity}`);
  };

  const toggleProductAvailability = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    void write(
      patchOne(productId, (p) => ({ ...p, isAvailable: !p.isAvailable, updatedAt: now() })),
      productUrl(productId, '/toggle-availability'),
      'PATCH',
      undefined,
      productId
    );
    logAuditEvent('PRODUCT_AVAILABILITY_TOGGLED', 'Product', productId, `Toggled availability for "${target?.name}" to ${!target?.isAvailable}`);
  };

  return { products, addProduct, updateProduct, moderateProduct, updateProductInventory, toggleProductAvailability };
}
