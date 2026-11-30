export interface QuickStore {
  id: string;
  name: string;
  isPlatformOwned: boolean;
  distanceKm: number | null;
  etaMinutes: number;
  openingHours?: string;
}

export interface QuickItem {
  id: string;
  productId: string;
  name: string;
  brand?: string;
  packSize: string;
  categoryId: string;
  imageUrls: string[];
  dietType?: 'VEG' | 'NON_VEG' | 'EGG';
  mrpPaise: number;
  pricePaise: number;
  discountPercent: number;
  inStock: boolean;
  lowStockCount?: number;
  maxQtyPerOrder?: number;
  quantityRules?: {
    unitSymbol: string;
    minQuantity: number;
    quantityStep: number;
    quantityPrecision: number;
    localUnit?: { label: string; grams: number };
  };
}

export interface QuickQuoteLine {
  productId: string;
  name: string | null;
  quantity: number;
  unitPricePaise: number | null;
  lineTotalPaise: number | null;
  available: boolean;
  maxQtyPerOrder: number | null;
  stockQuantity: number | null;
  issues: string[];
}

export interface QuickQuote {
  serviceable: boolean;
  reason?: string;
  store: QuickStore | null;
  items?: QuickQuoteLine[];
  itemSubtotalPaise?: number;
  fees?: {
    deliveryFeePaise: number;
    handlingFeePaise: number;
    smallCartFeePaise: number;
    packagingFeePaise: number;
    amountForFreeDeliveryPaise: number;
    amountForMinimumCartPaise: number;
  } | null;
  totalPaise?: number;
  canCheckout?: boolean;
  nudge?: string | null;
}

export interface QuickCartItem {
  catalogItemId: string;
  productId: string;
  name: string;
  packSize: string;
  quantity: number;
  quantityRules?: QuickItem['quantityRules'];
  maxQtyPerOrder?: number;
}
