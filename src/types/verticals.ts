/** `GET /api/catalog/verticals` item. */
export interface PublicVertical {
  id: string;
  name: string;
  hindiName?: string;
  /** A lucide icon name, e.g. `Zap`, `Utensils`, `Shirt`. */
  icon?: string;
  description?: string;
  /** QUICK opens the quick commerce storefront; STORES lists shops of the vertical. */
  kind: 'QUICK' | 'STORES';
  /** Only when a location was sent. */
  shopCount?: number;
  /** Only when a location was sent. */
  serviceable?: boolean;
  reason?: string;
}

/** `GET /api/catalog/sellers/:sellerCode/menu`. */
export interface ShopMenu {
  shop: { id: string; name: string; isPaused: boolean; openingHours?: string };
  items: MenuItem[];
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  selectionType: 'SINGLE' | 'MULTIPLE';
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  items: Array<{ id: string; label: string; priceDeltaPaise: number; isDefault: boolean; isAvailable: boolean }>;
}

export interface MenuItem {
  productId: string;
  name: string;
  hindiName?: string;
  description?: string;
  imageUrl?: string;
  vertical: string;
  categoryId: string;
  categoryName: string;
  categoryHindiName?: string;
  brandName?: string;
  unitLabel: string;
  pricePaise: number;
  mrpPaise: number;
  dietType?: 'VEG' | 'NON_VEG' | 'EGG';
  prepTimeMinutes?: number;
  quantityRules: { minQuantity: number; quantityStep: number; quantityPrecision: number; maxQtyPerOrder?: number };
  inStock: boolean;
  onlyLeft?: number;
  variants: Array<{ id: string; label: string; pricePaise: number; mrpPaise: number; inStock: boolean; onlyLeft?: number }>;
  optionGroups: MenuOptionGroup[];
}

/** `GET /api/catalog/sellers` item (public fields used by the home shop list). */
export interface PublicShop {
  id: string;
  name: string;
  businessType: string;
  description?: string;
  shopAddress: string;
  locality?: string;
  city: string;
  pincode: string;
  minimumOrderPaise: number;
  vertical: string;
  supportedVerticals: string[];
  fulfilmentModes: ('DELIVERY' | 'PICKUP')[];
  openingHours?: string;
  isPaused: boolean;
  rating: number;
  reviewCount: number;
  logoInitials: string;
  delivery?: { available: boolean; distanceKm: number | null; reason?: string };
}
