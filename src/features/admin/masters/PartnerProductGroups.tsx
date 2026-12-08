import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers } from 'lucide-react';
import { apiGet, apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';

interface CatalogGroup {
  verticalId: string;
  normalizedName: string;
  name: string;
  productCount: number;
  storeCount: number;
  existingCatalogItemId: string | null;
  existingCatalogItemName: string | null;
}

const keyOf = (g: CatalogGroup) => `${g.verticalId}|${g.normalizedName}`;
const sectionLabel = (id: string) => id.charAt(0) + id.slice(1).toLowerCase().replace(/_/g, ' ');

/**
 * Grouping tool: approved products that two or more Partners sell under the same name. Adding a group
 * links all of them to one catalog item (the existing one with that name, or a new one).
 */
export const PartnerProductGroups: React.FC<{ onDone: (message: string) => void }> = ({ onDone }) => {
  const queryClient = useQueryClient();
  const { data: groups = [] } = useQuery({
    queryKey: queryKeys.adminCatalogGroups,
    queryFn: () => apiGet<{ groups: CatalogGroup[] }>('/api/admin/catalog-groups', 'Unable to load matching products.').then((r) => r.groups),
    staleTime: 60_000,
  });
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!groups.length) return null;

  const start = () => {
    setPicked(new Set(groups.map(keyOf)));
    setError('');
    setOpen(true);
  };
  const toggle = (key: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const apply = async () => {
    if (busy || !picked.size) return;
    setBusy(true);
    setError('');
    try {
      const chosen = groups.filter((g) => picked.has(keyOf(g))).map(({ verticalId, normalizedName }) => ({ verticalId, normalizedName }));
      const result = await apiSend<{ created: number; linked: number; groups: CatalogGroup[] }>('/api/admin/catalog-groups', 'POST', { groups: chosen }, 'Unable to add these products to the catalog.');
      queryClient.setQueryData(queryKeys.adminCatalogGroups, result.groups);
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalogMasters });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts });
      setOpen(false);
      onDone(`Linked ${result.linked} products; ${result.created} new catalog item${result.created === 1 ? '' : 's'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add these products to the catalog.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-brand/40 bg-brand-soft p-4 sm:flex-row sm:items-center">
        <Layers className="hidden h-5 w-5 shrink-0 text-brand-ink sm:block" aria-hidden="true" />
        <p className="flex-1 text-sm text-ink">
          <strong>{groups.length} {groups.length === 1 ? 'dish is' : 'dishes are'} sold by more than one Partner</strong> but are not in the catalog yet.
          Add them so new Partners can pick them.
        </p>
        <Button variant="primary" size="sm" onClick={start}>
          Review and add
        </Button>
      </div>
      <Modal
        isOpen={open}
        onClose={() => !busy && setOpen(false)}
        title="Add Partner products to the catalog"
        description="Each name becomes one catalog item, and every shop's product with that name is linked to it. Prices stay per shop."
        size="lg"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-sm text-ink-muted">{picked.size} selected</span>
            <Button variant="primary" size="sm" isLoading={busy} disabled={!picked.size} onClick={() => void apply()}>
              Add to catalog
            </Button>
          </div>
        }
      >
        <ul className="divide-y divide-line">
          {groups.map((g) => {
            const key = keyOf(g);
            return (
              <li key={key}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2.5">
                  <input type="checkbox" checked={picked.has(key)} onChange={() => toggle(key)} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink [overflow-wrap:anywhere]">{g.name}</span>
                    <span className="block text-xs text-ink-muted">
                      {sectionLabel(g.verticalId)} · {g.storeCount} shops · {g.productCount} products
                      {g.existingCatalogItemName ? ` · links to “${g.existingCatalogItemName}”` : ' · new catalog item'}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {error && (
          <p role="alert" className="mt-3 text-sm text-error-ink">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
};
