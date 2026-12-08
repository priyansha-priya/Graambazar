/** One of a shop product's own photos (up to 5, position 0 = cover). */
export interface ProductImage {
  id: string;
  url: string;
  position: number;
  width?: number;
  height?: number;
  /** Who uploaded it; null for photos from before photo upload existed. */
  uploadedBy: { name: string; role: 'PARTNER' | 'ADMIN' } | null;
  createdAt: string;
}

/** Most photos a product can have (the server enforces it too). */
export const MAX_PRODUCT_IMAGES = 5;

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
  /** Linked to a Tazgo catalog item (shared name and details). */
  catalogItemId?: string;
  isActive: boolean;
  isAvailable: boolean;
  updatedAt: string;
  /** The shop's own photos, cover first (empty when it has none). */
  images: ProductImage[];
  /** Quick-commerce listing extras (present for catalog listings only). */
  listing?: {
    catalogItemId: string;
    packSizeLabel?: string;
    /** The catalog's first photo: what customers see while the shop has no photos of its own. */
    imageUrl?: string;
    maxQtyPerOrder: number | null;
  };
}

/** The photo customers see first: the shop's cover, else the catalog photo, else none. */
export const coverImageUrl = (p: Pick<StoreProduct, 'images' | 'listing'>): string | undefined =>
  p.images?.[0]?.url ?? p.listing?.imageUrl;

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
