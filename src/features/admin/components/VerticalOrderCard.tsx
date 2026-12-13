import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { VerticalConfigRecord } from '../../../types/admin';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

interface Props {
  verticals: VerticalConfigRecord[];
  canManage: boolean;
  onSave: (ids: string[]) => Promise<boolean>;
  onSaved: (message: string) => void;
}

/**
 * The order customers see the sections in (home tabs on web and app) and partners see them in
 * signup. Moves stay local until Save order; the server's saved order then comes back as `verticals`.
 */
export const VerticalOrderCard: React.FC<Props> = ({ verticals, canManage, onSave, onSaved }) => {
  const savedIds = verticals.map((v) => v.id);
  const savedKey = savedIds.join(',');
  const [ids, setIds] = useState(savedIds);
  const [saving, setSaving] = useState(false);

  // A save, a new section or a reload changes the saved order: start again from it.
  useEffect(() => setIds(savedKey ? savedKey.split(',') : []), [savedKey]);

  const byId = new Map(verticals.map((v) => [v.id, v]));
  const rows = ids.map((id) => byId.get(id)).filter((v): v is VerticalConfigRecord => Boolean(v));
  const changed = ids.join(',') !== savedKey;

  const move = (index: number, by: -1 | 1) =>
    setIds((list) => {
      const next = [...list];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  const save = async () => {
    setSaving(true);
    const ok = await onSave(ids);
    setSaving(false);
    if (ok) onSaved('Section order saved. Customers see it on their next visit.');
  };

  if (rows.length < 2) return null;

  return (
    <section className="bg-card rounded-2xl border border-line p-5 shadow-xs space-y-4" aria-labelledby="vertical-order-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="vertical-order-title" className="font-bold text-sm text-ink">Order customers see</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Home tabs on the website and app, and the list in partner signup, follow this order. Disabled sections stay hidden.
          </p>
        </div>
        {canManage && changed && (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIds(savedKey.split(','))} disabled={saving}>
              Undo changes
            </Button>
            <Button variant="primary" size="sm" onClick={save} isLoading={saving}>
              Save order
            </Button>
          </div>
        )}
      </div>

      <ol className="divide-y divide-line border border-line rounded-xl overflow-hidden">
        {rows.map((v, index) => (
          <li key={v.id} className="flex items-center gap-2 sm:gap-3 px-3 py-1.5 min-h-11 bg-card">
            <span className="w-5 shrink-0 text-center text-xs font-bold text-ink-subtle tabular-nums">{index + 1}</span>
            <span className={`flex-1 min-w-0 break-words text-sm font-semibold leading-snug ${v.isEnabled ? 'text-ink' : 'text-ink-muted'}`}>
              {v.name}
            </span>
            {!v.isEnabled && (
              <Badge variant="neutral" size="sm">
                Disabled
              </Badge>
            )}
            {canManage && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0 || saving}
                  aria-label={`Move ${v.name} up`}
                  className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 rounded-lg flex items-center justify-center text-ink-muted hover:bg-surface-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === rows.length - 1 || saving}
                  aria-label={`Move ${v.name} down`}
                  className="w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 rounded-lg flex items-center justify-center text-ink-muted hover:bg-surface-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
};
