import { queryOptions } from '@tanstack/react-query';
import { apiGet } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type {
  AttributeMasterRecord,
  AvailabilityStockConfigRecord,
  BrandMasterRecord,
  CategoryRecord,
  OptionGroupMasterRecord,
  UnitMasterRecord,
  VariantSizeMasterRecord,
  VerticalConfigRecord,
} from '../../../types/admin';

export type CatalogMasters = {
  verticals: VerticalConfigRecord[];
  attributes: AttributeMasterRecord[];
  units: UnitMasterRecord[];
  optionGroups: OptionGroupMasterRecord[];
  brands: BrandMasterRecord[];
  variantMasters: VariantSizeMasterRecord[];
  availabilityConfigs: AvailabilityStockConfigRecord[];
};

/** The catalog masters (`GET /api/catalog/masters`): public, read by admin and partner screens. */
export const catalogMastersQuery = () =>
  queryOptions({
    queryKey: queryKeys.catalogMasters,
    // Changes only through admin writes, which update the cache; Retry reloads it.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<CatalogMasters> => {
      const d = await apiGet<Partial<CatalogMasters>>('/api/catalog/masters', 'Unable to load the catalog masters.');
      return {
        verticals: d.verticals ?? [],
        attributes: d.attributes ?? [],
        units: d.units ?? [],
        optionGroups: d.optionGroups ?? [],
        brands: d.brands ?? [],
        variantMasters: d.variantMasters ?? [],
        availabilityConfigs: d.availabilityConfigs ?? [],
      };
    },
  });

/** Categories and subcategories (`GET /api/catalog/categories`): public, read by admin and partner screens. */
export const catalogCategoriesQuery = () =>
  queryOptions({
    queryKey: queryKeys.catalogCategories,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: () =>
      apiGet<{ categories?: CategoryRecord[] }>('/api/catalog/categories', 'Unable to load categories.').then((d) => d.categories ?? []),
  });
