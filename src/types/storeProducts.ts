/**
 * A store's own product, from `GET /api/seller/:sellerCode/products` (every approval state),
 * merged with the quick-commerce listing fields from `GET /api/seller/:sellerCode/catalog-listings`.
 */
export interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  hindiName?: string;
  description?: string;
  vertical: string;
  /** Category slug. */
  categoryId: string;
  unitId: string;
  inventoryMode: string;
  pricePaise: number;
  mrpPaise: number;
  /** Absent when stock is not tracked. */
  stockQuantity?: number;
  lowStockThreshold?: number;
  prepTimeMinutes?: number;
  dietType?: 'VEG' | 'NON_VEG' | 'EGG';
  quantityRules: { unitSymbol: string; quantityPrecision: number };
  moderationStatus: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | string;
  moderationNotes?: string;
  isActive: boolean;
  isAvailable: boolean;
  updatedAt: string;
  /** Quick-commerce listing extras (present for catalog listings only). */
  listing?: {
    catalogItemId: string;
    packSizeLabel?: string;
    imageUrl?: string;
    maxQtyPerOrder: number | null;
  };
}

/** `GET /api/seller/:sellerCode/catalog-listings` item. */
export interface CatalogListingRecord {
  id: string;
  catalogItemId: string;
  maxQtyPerOrder: number | null;
  catalogItem: { id: string; name: string; packSizeLabel?: string; imageUrls?: string[] };
}

export type StockState = 'UNTRACKED' | 'OUT' | 'LOW' | 'IN';

/** Display grouping for stock (the server decides what can be ordered). */
export function stockState(p: Pick<StoreProduct, 'stockQuantity' | 'lowStockThreshold'>): StockState {
  if (p.stockQuantity === undefined || p.stockQuantity === null) return 'UNTRACKED';
  if (p.stockQuantity <= 0) return 'OUT';
  if (p.lowStockThreshold !== undefined && p.stockQuantity <= p.lowStockThreshold) return 'LOW';
  return 'IN';
}
