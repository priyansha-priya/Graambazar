import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useAdmin } from '../../../contexts/AdminContext';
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
import { ApiError, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { catalogCategoriesQuery, catalogMastersQuery, type CatalogMasters } from './catalogMastersQuery';
import { adminErrorMessage } from './adminOrdersQuery';

const NO_CATEGORIES: CategoryRecord[] = [];
const EMPTY: CatalogMasters = {
  verticals: [],
  attributes: [],
  units: [],
  optionGroups: [],
  brands: [],
  variantMasters: [],
  availabilityConfigs: [],
};
const SAVE_FAILED = 'Changes save nahi ho paaye. Please try again.';
const enc = encodeURIComponent;
type Row = { id: string };
type Method = 'POST' | 'PATCH' | 'DELETE';

/**
 * The catalog masters (verticals, categories, attributes, units, option groups, brands, catalog
 * items, availability rules) and the admin writes to them. The lists are public: partner screens
 * read categories, units and catalog items through this hook too. Each admin write shows its change
 * at once, then puts the server's record in its place; a refused write is undone, shows the
 * server's message in the admin error banner and reloads the list. The server audits every write.
 */
export function useCatalogMasters() {
  const { reportApiError } = useAdmin();
  const queryClient = useQueryClient();
  const masters = useQuery(catalogMastersQuery()).data ?? EMPTY;
  const categories = useQuery(catalogCategoriesQuery()).data ?? NO_CATEGORIES;

  /**
   * One optimistic write to one list: `list` names it inside the masters bundle (categories have
   * their own query). `field` is the reply field with the saved record, or `deleted` for a delete.
   */
  const write = async (
    list: keyof CatalogMasters | 'categories',
    id: string,
    change: (rows: Row[]) => Row[],
    url: string,
    method: Method,
    field: string,
    body?: unknown
  ) => {
    const key: QueryKey = list === 'categories' ? queryKeys.catalogCategories : queryKeys.catalogMasters;
    const get = (data: unknown) => (list === 'categories' ? (data as Row[]) : ((data as Record<string, Row[]>)[list] ?? []));
    const put = (data: unknown, rows: Row[]) => (list === 'categories' ? rows : { ...(data as object), [list]: rows });
    const update = (fn: (rows: Row[]) => Row[]) => queryClient.setQueryData(key, (data: unknown) => (data === undefined ? data : put(data, fn(get(data)))));

    // A refresh already on its way must not overwrite the change shown below.
    await queryClient.cancelQueries({ queryKey: key });
    const before = get(queryClient.getQueryData(key) ?? (list === 'categories' ? [] : EMPTY)).find((r) => r.id === id);
    update(change);
    try {
      const reply = await apiSend<Record<string, unknown>>(url, method, body, SAVE_FAILED);
      const saved = reply[field];
      if (!saved) throw new ApiError(SAVE_FAILED, 500);
      // A refresh during the request may have dropped the new row or brought the deleted one back.
      await queryClient.cancelQueries({ queryKey: key });
      if (queryClient.getQueryData(key) === undefined) void queryClient.invalidateQueries({ queryKey: key });
      else if (field === 'deleted') update(change);
      else update((rows) => (rows.some((r) => r.id === id) ? rows.map((r) => (r.id === id ? (saved as Row) : r)) : [saved as Row, ...rows]));
      // Live sections and the section overview on the dashboard.
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminSummary });
      reportApiError(null);
    } catch (error) {
      reportApiError(adminErrorMessage(error));
      // Undo only this record (a deleted category's subcategories come back with the reload).
      update((rows) =>
        !before ? rows.filter((r) => r.id !== id) : rows.some((r) => r.id === id) ? rows.map((r) => (r.id === id ? before : r)) : [before, ...rows]
      );
      void queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const patchRow = <T extends Row>(id: string, fn: (r: T) => T) => (rows: Row[]) => rows.map((r) => (r.id === id ? fn(r as T) : r));
  const dropRow = (id: string) => (rows: Row[]) => rows.filter((r) => r.id !== id);
  const toggleActive = (id: string) => patchRow<Row & { isActive: boolean }>(id, (r) => ({ ...r, isActive: !r.isActive }));

  // Verticals
  const toggleVerticalEnabled = (verticalId: string) =>
    void write('verticals', verticalId, patchRow<VerticalConfigRecord>(verticalId, (v) => ({ ...v, isEnabled: !v.isEnabled })), `/api/admin/masters/verticals/${enc(verticalId)}/toggle`, 'PATCH', 'vertical');
  const addVertical = (vertical: Omit<VerticalConfigRecord, 'sellerCount' | 'sortOrder'>) => {
    const cleanId = vertical.id.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!cleanId) return { success: false, message: 'Vertical ID is required.' };
    if (masters.verticals.some((v) => v.id === cleanId)) return { success: false, message: `Vertical ${cleanId} already exists.` };
    // The server puts a new section last; the reply replaces this row.
    const created: VerticalConfigRecord = { ...vertical, id: cleanId, sellerCount: 0, sortOrder: masters.verticals.length + 1 };
    void write('verticals', cleanId, (rows) => [...rows, created], '/api/admin/masters/verticals', 'POST', 'vertical', { ...vertical, id: cleanId });
    return { success: true, message: `Vertical "${vertical.name}" created.` };
  };
  const updateVertical = (verticalId: string, patch: Partial<VerticalConfigRecord>) =>
    void write('verticals', verticalId, patchRow<VerticalConfigRecord>(verticalId, (v) => ({ ...v, ...patch })), `/api/admin/masters/verticals/${enc(verticalId)}`, 'PATCH', 'vertical', patch);
  /** Server first: saves the display order (every id once, first = shown first); true when saved. */
  const reorderVerticals = async (ids: string[]): Promise<boolean> => {
    try {
      const { verticals } = await apiSend<{ verticals: VerticalConfigRecord[] }>('/api/admin/masters/verticals/order', 'PUT', { ids }, SAVE_FAILED);
      await queryClient.cancelQueries({ queryKey: queryKeys.catalogMasters });
      queryClient.setQueryData(queryKeys.catalogMasters, (data: CatalogMasters | undefined) => (data ? { ...data, verticals } : data));
      // Home tabs follow the new order.
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'verticals'] });
      reportApiError(null);
      return true;
    } catch (error) {
      reportApiError(adminErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalogMasters });
      return false;
    }
  };

  // Categories
  const toggleCategoryStatus = (categoryId: string) =>
    void write('categories', categoryId, toggleActive(categoryId), `/api/admin/categories/${enc(categoryId)}/toggle`, 'PATCH', 'category');
  const addCategory = (newCat: Omit<CategoryRecord, 'id' | 'itemCount'>) => {
    const id = `cat_${Date.now()}`;
    void write('categories', id, (rows) => [...rows, { ...newCat, id, itemCount: 0 }], '/api/admin/categories', 'POST', 'category', { ...newCat, id });
  };
  const updateCategory = (categoryId: string, patch: Partial<CategoryRecord>) =>
    void write('categories', categoryId, patchRow<CategoryRecord>(categoryId, (c) => ({ ...c, ...patch })), `/api/admin/categories/${enc(categoryId)}`, 'PATCH', 'category', patch);
  const deleteCategory = (categoryId: string) =>
    void write(
      'categories',
      categoryId,
      (rows) => (rows as CategoryRecord[]).filter((c) => c.id !== categoryId && c.parentId !== categoryId),
      `/api/admin/categories/${enc(categoryId)}`,
      'DELETE',
      'deleted'
    );

  /** add / update / toggle / delete for a masters list under `/api/admin/masters/<path>`. */
  const crud = <T extends Row>(list: keyof CatalogMasters, path: string, field: string, prefix: string, extra: Partial<T> = {}) => ({
    add: (record: Omit<T, 'id'>) => {
      const id = `${prefix}_${Date.now()}`;
      void write(list, id, (rows) => [{ ...extra, ...record, id } as Row, ...rows], `/api/admin/masters/${path}`, 'POST', field, { ...record, id });
    },
    update: (rowId: string, patch: Partial<T>) =>
      void write(list, rowId, patchRow<T>(rowId, (r) => ({ ...r, ...patch })), `/api/admin/masters/${path}/${enc(rowId)}`, 'PATCH', field, patch),
    toggle: (rowId: string) => void write(list, rowId, toggleActive(rowId), `/api/admin/masters/${path}/${enc(rowId)}/toggle`, 'PATCH', field),
    remove: (rowId: string) => void write(list, rowId, dropRow(rowId), `/api/admin/masters/${path}/${enc(rowId)}`, 'DELETE', 'deleted'),
  });
  const attr = crud<AttributeMasterRecord>('attributes', 'attributes', 'attribute', 'attr');
  const unit = crud<UnitMasterRecord>('units', 'units', 'unit', 'unit');
  const group = crud<OptionGroupMasterRecord>('optionGroups', 'option-groups', 'optionGroup', 'opt');
  const brand = crud<BrandMasterRecord>('brands', 'brands', 'brand', 'brand', { productCount: 0 });
  const variant = crud<VariantSizeMasterRecord>('variantMasters', 'variants', 'variantMaster', 'var');
  const avail = crud<AvailabilityStockConfigRecord>('availabilityConfigs', 'availability', 'availabilityConfig', 'avail');

  const duplicateOptionGroup = (groupId: string) => {
    const src = masters.optionGroups.find((g) => g.id === groupId);
    if (!src) return;
    const id = `opt_${Date.now()}`;
    const copy: OptionGroupMasterRecord = { ...src, id, name: `${src.name} (Copy)`, options: src.options.map((o, idx) => ({ ...o, id: `${id}_o_${idx}` })) };
    void write('optionGroups', id, (rows) => [copy, ...rows], `/api/admin/masters/option-groups/${enc(groupId)}/duplicate`, 'POST', 'optionGroup', { id });
  };
  const toggleBrandVerified = (brandId: string) =>
    void write('brands', brandId, patchRow<BrandMasterRecord>(brandId, (b) => ({ ...b, isVerified: !b.isVerified })), `/api/admin/masters/brands/${enc(brandId)}/toggle-verified`, 'PATCH', 'brand');

  return {
    verticalConfigs: masters.verticals,
    toggleVerticalEnabled,
    addVertical,
    updateVertical,
    reorderVerticals,
    categories,
    toggleCategoryStatus,
    addCategory,
    updateCategory,
    deleteCategory,
    attributes: masters.attributes,
    addAttribute: attr.add,
    updateAttribute: attr.update,
    toggleAttributeStatus: attr.toggle,
    deleteAttribute: attr.remove,
    units: masters.units,
    addUnit: unit.add,
    updateUnit: unit.update,
    toggleUnitStatus: unit.toggle,
    deleteUnit: unit.remove,
    optionGroups: masters.optionGroups,
    addOptionGroup: group.add,
    updateOptionGroup: group.update,
    duplicateOptionGroup,
    toggleOptionGroupStatus: group.toggle,
    deleteOptionGroup: group.remove,
    brands: masters.brands,
    addBrand: brand.add as (record: Omit<BrandMasterRecord, 'id' | 'productCount'>) => void,
    updateBrand: brand.update,
    toggleBrandVerified,
    toggleBrandStatus: brand.toggle,
    deleteBrand: brand.remove,
    variantMasters: masters.variantMasters,
    addVariantMaster: variant.add,
    updateVariantMaster: variant.update,
    toggleVariantMasterStatus: variant.toggle,
    deleteVariantMaster: variant.remove,
    availabilityConfigs: masters.availabilityConfigs,
    addAvailabilityConfig: avail.add,
    updateAvailabilityConfig: avail.update,
    toggleAvailabilityConfigStatus: avail.toggle,
    deleteAvailabilityConfig: avail.remove,
  };
}
