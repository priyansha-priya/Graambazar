/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  RotateCcw,
  Eye,
  Edit3,
  Power,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Pagination } from './Pagination';
import { EmptyState } from '../feedback/EmptyState';
import { TableSkeleton } from '../feedback/Skeletons';

export interface MasterTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  cellClassName?: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T, index: number) => React.ReactNode;
}

export interface MasterTableFilterOption {
  value: string;
  label: string;
}

export interface MasterTableFilterConfig<T> {
  id: string;
  label: string;
  allLabel: string;
  options: MasterTableFilterOption[];
  defaultValue?: string;
  predicate: (row: T, selectedValue: string) => boolean;
}

export interface MasterTableExtraAction<T> {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: (row: T) => void;
  visible?: (row: T) => boolean;
  variant?: 'default' | 'primary' | 'danger';
}

export interface MasterTableActionsConfig<T> {
  canManage: boolean;
  onView?: (row: T) => void;
  onEdit?: (row: T) => void;
  onToggleStatus?: (row: T) => void;
  onDelete?: (row: T) => void;
  extraActions?: MasterTableExtraAction<T>[];
  getRowLabel?: (row: T) => string;
}

export interface MasterDataTableProps<T extends { id: string; isActive?: boolean }> {
  data: T[];
  columns: MasterTableColumn<T>[];
  searchMatcher: (row: T, query: string) => boolean;
  searchPlaceholder?: string;
  filters?: MasterTableFilterConfig<T>[];
  enableStatusFilter?: boolean;
  showStatusColumn?: boolean;
  statusAccessor?: (row: T) => boolean;
  actions?: MasterTableActionsConfig<T>;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  defaultSort?: { key: string; direction: 'asc' | 'desc' };
  onFilterStateChange?: (filterValues: Record<string, string>) => void;
  isLoading?: boolean;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  toolbarRight?: React.ReactNode;
  rowClassName?: (row: T) => string;
  className?: string;
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const EXTRA_ACTION_STYLES: Record<'default' | 'primary' | 'danger', string> = {
  default:
    'border-line bg-card text-ink-muted hover:text-brand-ink hover:border-brand hover:bg-brand-soft/40',
  primary:
    'border-line bg-card text-ink-muted hover:text-info hover:border-info hover:bg-blue-50',
  danger:
    'border-line bg-card text-ink-muted hover:text-error hover:border-error-line hover:bg-error-soft',
};

export function MasterDataTable<T extends { id: string; isActive?: boolean }>({
  data,
  columns,
  searchMatcher,
  searchPlaceholder = 'Search records...',
  filters = [],
  enableStatusFilter = true,
  showStatusColumn = true,
  statusAccessor,
  actions,
  defaultPageSize = 8,
  pageSizeOptions = [8, 15, 25],
  defaultSort,
  onFilterStateChange,
  isLoading = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'No records match your current search or filter criteria.',
  emptyActionLabel,
  onEmptyAction,
  toolbarRight,
  rowClassName,
  className = '',
}: MasterDataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [filterValues, setFilterValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    filters.forEach((f) => {
      initial[f.id] = f.defaultValue ?? 'ALL';
    });
    return initial;
  });
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(
    defaultSort ?? null
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const resolveStatus = (row: T): boolean =>
    statusAccessor ? statusAccessor(row) : Boolean(row.isActive);

  const handleFilterChange = (filterId: string, value: string) => {
    setFilterValues((prev) => {
      const next = { ...prev, [filterId]: value };
      if (onFilterStateChange) {
        onFilterStateChange(next);
      }
      return next;
    });
    setCurrentPage(1);
  };

  const activeCustomFilterCount = filters.reduce((count, f) => {
    const val = filterValues[f.id] ?? 'ALL';
    return val !== 'ALL' ? count + 1 : count;
  }, 0);

  const activeFilterCount =
    activeCustomFilterCount +
    (searchQuery.trim() !== '' ? 1 : 0) +
    (enableStatusFilter && statusFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    const resetMap: Record<string, string> = {};
    filters.forEach((f) => {
      resetMap[f.id] = 'ALL';
    });
    setFilterValues(resetMap);
    if (onFilterStateChange) {
      onFilterStateChange(resetMap);
    }
    setCurrentPage(1);
  };

  const handleToggleSort = (columnKey: string) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== columnKey) {
        return { key: columnKey, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { key: columnKey, direction: 'desc' };
      }
      return null;
    });
    setCurrentPage(1);
  };

  const filteredAndSortedData = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = data.filter((row) => {
      if (normalizedQuery && !searchMatcher(row, normalizedQuery)) {
        return false;
      }

      if (enableStatusFilter && statusFilter !== 'ALL') {
        const isRowActive = resolveStatus(row);
        if (statusFilter === 'ACTIVE' && !isRowActive) return false;
        if (statusFilter === 'INACTIVE' && isRowActive) return false;
      }

      for (const filter of filters) {
        const selectedVal = filterValues[filter.id] ?? 'ALL';
        if (selectedVal !== 'ALL' && !filter.predicate(row, selectedVal)) {
          return false;
        }
      }

      return true;
    });

    if (!sortConfig) {
      return filtered;
    }

    const targetCol = columns.find((col) => col.key === sortConfig.key);
    if (!targetCol || !targetCol.sortValue) {
      return filtered;
    }

    const getVal = targetCol.sortValue;
    return [...filtered].sort((a, b) => {
      const aVal = getVal(a);
      const bVal = getVal(b);

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const comparison = String(aVal).localeCompare(String(bVal), undefined, {
        numeric: true,
        sensitivity: 'base',
      });
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [
    data,
    searchQuery,
    searchMatcher,
    enableStatusFilter,
    statusFilter,
    filters,
    filterValues,
    sortConfig,
    columns,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedData.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(
    () => filteredAndSortedData.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAndSortedData, safePage, pageSize]
  );

  const hasActionsColumn = Boolean(
    actions &&
      (actions.onView ||
        (actions.canManage &&
          (actions.onEdit ||
            actions.onToggleStatus ||
            actions.onDelete ||
            (actions.extraActions && actions.extraActions.length > 0))) ||
        (actions.extraActions && actions.extraActions.length > 0))
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Standardized Search & Filter Toolbar */}
      <div className="bg-card rounded-2xl border border-line p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full h-10 pl-10 pr-9 bg-page border border-line rounded-full text-xs text-ink placeholder:text-ink-muted outline-none focus:border-brand focus:bg-card transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
                title="Clear search"
                className="w-6 h-6 rounded-full text-ink-muted hover:text-ink hover:bg-line flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns & Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {filters.map((filter) => (
              <select
                key={filter.id}
                value={filterValues[filter.id] ?? 'ALL'}
                onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                aria-label={filter.label}
                className="h-10 px-3.5 bg-page border border-line rounded-full text-xs font-semibold text-ink outline-none focus:border-brand focus:bg-card transition-colors cursor-pointer"
              >
                <option value="ALL">{filter.allLabel}</option>
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ))}

            {enableStatusFilter && (
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
                  setCurrentPage(1);
                }}
                aria-label="Filter by status"
                className="h-10 px-3.5 bg-page border border-line rounded-full text-xs font-semibold text-ink outline-none focus:border-brand focus:bg-card transition-colors cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="INACTIVE">Inactive Only</option>
              </select>
            )}

            {toolbarRight}

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Reset ({activeFilterCount})
              </Button>
            )}
          </div>
        </div>

        {/* Subtle Result Meta & Rows-Per-Page Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-line/70 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand-ink" />
            <span>
              <strong className="text-ink">{filteredAndSortedData.length}</strong> of{' '}
              <strong className="text-ink">{data.length}</strong> records matched
              {hasActiveFilters ? ' (filtered)' : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="master-table-page-size" className="text-xs text-ink-muted">
              Rows per page:
            </label>
            <select
              id="master-table-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-7 px-2 bg-page border border-line rounded-xl text-xs font-semibold text-ink outline-none focus:border-brand cursor-pointer"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Loading, Empty, or Data Table View */}
      {isLoading ? (
        <TableSkeleton label="Loading master records…" columns={Math.max(2, Math.min(columns.length, 7))} />
      ) : paginatedRows.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={
            hasActiveFilters
              ? 'No records match your current search or filters. Clear filters to view all items.'
              : emptyDescription
          }
          actionText={hasActiveFilters ? 'Reset Filters' : emptyActionLabel}
          onAction={hasActiveFilters ? resetFilters : onEmptyAction}
        />
      ) : (
        <div className="space-y-3">
          <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
            <div className="overflow-x-auto scroll-shadow-x">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-page text-ink-muted uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    {columns.map((col) => {
                      const isSorted = sortConfig?.key === col.key;
                      const alignClass = ALIGN_CLASSES[col.align || 'left'];
                      return (
                        <th
                          key={col.key}
                          style={col.width ? { width: col.width } : undefined}
                          className={`py-2.5 pointer-coarse:py-3 px-4 whitespace-nowrap select-none ${alignClass}`}
                        >
                          {col.sortable && col.sortValue ? (
                            <button
                              type="button"
                              onClick={() => handleToggleSort(col.key)}
                              className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider hover:text-ink transition-colors cursor-pointer ${
                                isSorted ? 'text-brand-ink' : 'text-ink-muted'
                              }`}
                            >
                              <span>{col.header}</span>
                              {isSorted ? (
                                sortConfig.direction === 'asc' ? (
                                  <ArrowUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ArrowDown className="w-3.5 h-3.5" />
                                )
                              ) : (
                                <ArrowUpDown className="w-3 h-3 opacity-60" />
                              )}
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      );
                    })}

                    {showStatusColumn && (
                      <th className="py-2.5 pointer-coarse:py-3 px-4 whitespace-nowrap select-none">Status</th>
                    )}

                    {hasActionsColumn && (
                      <th className="py-2.5 pointer-coarse:py-3 px-4 text-right whitespace-nowrap select-none">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {paginatedRows.map((row, idx) => {
                    const isRowActive = resolveStatus(row);
                    const rowLabel = actions?.getRowLabel ? actions.getRowLabel(row) : 'record';

                    return (
                      <tr
                        key={row.id}
                        className={`hover:bg-page/80 transition-colors ${
                          rowClassName ? rowClassName(row) : ''
                        }`}
                      >
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`py-2.5 pointer-coarse:py-3 px-4 ${ALIGN_CLASSES[col.align || 'left']} ${
                              col.cellClassName || ''
                            }`}
                          >
                            {col.render(row, idx)}
                          </td>
                        ))}

                        {showStatusColumn && (
                          <td className="py-2.5 pointer-coarse:py-3 px-4 whitespace-nowrap">
                            <Badge variant={isRowActive ? 'success' : 'neutral'} size="sm" dot>
                              {isRowActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                        )}

                        {hasActionsColumn && actions && (
                          <td className="py-2.5 pointer-coarse:py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {actions.extraActions?.map((extra) => {
                                if (extra.visible && !extra.visible(row)) return null;
                                const styleClass =
                                  EXTRA_ACTION_STYLES[extra.variant || 'default'];
                                return (
                                  <button
                                    key={extra.id}
                                    type="button"
                                    onClick={() => extra.onClick(row)}
                                    title={extra.label}
                                    aria-label={`${extra.label}: ${rowLabel}`}
                                    className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${styleClass}`}
                                  >
                                    {extra.icon}
                                  </button>
                                );
                              })}

                              {actions.onView && (
                                <button
                                  type="button"
                                  onClick={() => actions.onView!(row)}
                                  title="View Details"
                                  aria-label={`View ${rowLabel}`}
                                  className="w-8 h-8 rounded-full border border-line bg-card text-ink-muted hover:text-brand-ink hover:border-brand hover:bg-brand-soft/40 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {actions.canManage && actions.onEdit && (
                                <button
                                  type="button"
                                  onClick={() => actions.onEdit!(row)}
                                  title="Edit"
                                  aria-label={`Edit ${rowLabel}`}
                                  className="w-8 h-8 rounded-full border border-line bg-card text-ink-muted hover:text-info hover:border-info hover:bg-blue-50 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-info"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {actions.canManage && actions.onToggleStatus && (
                                <button
                                  type="button"
                                  onClick={() => actions.onToggleStatus!(row)}
                                  title={isRowActive ? 'Mark Inactive' : 'Mark Active'}
                                  aria-label={`${
                                    isRowActive ? 'Deactivate' : 'Activate'
                                  } ${rowLabel}`}
                                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                                    isRowActive
                                      ? 'border-success-line bg-success-soft text-success hover:bg-warning-soft hover:text-warning hover:border-warning-line'
                                      : 'border-line bg-surface-muted text-ink-muted hover:bg-success-soft hover:text-success hover:border-success-line'
                                  }`}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {actions.canManage && actions.onDelete && (
                                <button
                                  type="button"
                                  onClick={() => actions.onDelete!(row)}
                                  title="Delete"
                                  aria-label={`Delete ${rowLabel}`}
                                  className="w-8 h-8 rounded-full border border-line bg-card text-ink-muted hover:text-error hover:border-error-line hover:bg-error-soft flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-error"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalRecords={filteredAndSortedData.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
}
