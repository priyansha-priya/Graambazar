import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { MenuItem } from '../../types/verticals';
import { formatINR } from '../../utils/currency';
import { Button } from '../../components/ui/Button';

export interface ItemChoice {
  variantId?: string;
  optionItemIds: string[];
  quantity: number;
  /** Labels of the chosen size and add-ons, for the cart. */
  detail?: string;
}

/** The smallest number of options a group needs. */
const minFor = (g: MenuItem['optionGroups'][number]) => Math.max(g.minSelect, g.isRequired ? 1 : 0);

/** Default picks: the first in-stock size, and each group's default (or first) available options. */
function initialChoice(item: MenuItem) {
  const variantId = item.variants.find((v) => v.inStock)?.id;
  const options: Record<string, string[]> = {};
  for (const g of item.optionGroups) {
    const available = g.items.filter((o) => o.isAvailable);
    const defaults = available.filter((o) => o.isDefault).map((o) => o.id);
    options[g.id] = (defaults.length ? defaults : available.slice(0, minFor(g)).map((o) => o.id)).slice(0, g.maxSelect || undefined);
  }
  return { variantId, options };
}

/** Size / add-on picker. Shows each choice's price difference from the menu; the bill comes from the server. */
export const ItemOptionsSheet: React.FC<{
  item: MenuItem;
  disabled?: boolean;
  onClose: () => void;
  onAdd: (choice: ItemChoice) => void;
}> = ({ item, disabled, onClose, onAdd }) => {
  const start = useMemo(() => initialChoice(item), [item]);
  const [variantId, setVariantId] = useState(start.variantId);
  const [options, setOptions] = useState<Record<string, string[]>>(start.options);
  const rules = item.quantityRules;
  const [quantity, setQuantity] = useState(rules.minQuantity);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (groupId: string, optionId: string, single: boolean, max: number) =>
    setOptions((current) => {
      const chosen = current[groupId] ?? [];
      if (single) return { ...current, [groupId]: [optionId] };
      if (chosen.includes(optionId)) return { ...current, [groupId]: chosen.filter((id) => id !== optionId) };
      return chosen.length >= max ? current : { ...current, [groupId]: [...chosen, optionId] };
    });

  const missing = item.optionGroups.filter((g) => (options[g.id]?.length ?? 0) < minFor(g));
  const needsSize = item.variants.length > 0 && !variantId;
  const canAdd = !disabled && !missing.length && !needsSize;
  const step = rules.quantityStep;
  const max = rules.maxQtyPerOrder;

  const add = () => {
    const variant = item.variants.find((v) => v.id === variantId);
    const optionItemIds = item.optionGroups.flatMap((g) => options[g.id] ?? []);
    const labels = [
      variant?.label,
      ...item.optionGroups.flatMap((g) => (options[g.id] ?? []).map((id) => g.items.find((o) => o.id === id)?.label)),
    ].filter(Boolean);
    onAdd({ variantId, optionItemIds, quantity, detail: labels.join(', ') || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="presentation" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Choose options for ${item.name}`}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white text-left sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] p-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#1F2937]">{item.name}</h2>
            <p className="text-sm text-[#6B7280]">From {formatINR(item.variants.length ? Math.min(...item.variants.map((v) => v.pricePaise)) : item.pricePaise)}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1 cursor-pointer hover:bg-[#F1F5F9]">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {item.variants.length > 0 && (
            <fieldset>
              <legend className="text-sm font-bold text-[#1F2937]">
                Size <span className="text-xs font-semibold text-red-700">Required</span>
              </legend>
              <div className="mt-2 space-y-2">
                {item.variants.map((v) => (
                  <label
                    key={v.id}
                    className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2 ${
                      variantId === v.id ? 'border-[#218838] bg-[#E8F5E9]' : 'border-[#E5E7EB]'
                    } ${v.inStock ? 'cursor-pointer' : 'opacity-50'}`}
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <input type="radio" name="variant" checked={variantId === v.id} disabled={!v.inStock} onChange={() => setVariantId(v.id)} />
                      {v.label}
                      {!v.inStock && <span className="text-xs text-red-700">Out of stock</span>}
                      {v.onlyLeft && <span className="text-xs text-amber-700">Only {v.onlyLeft} left</span>}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{formatINR(v.pricePaise)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {item.optionGroups.map((g) => {
            const single = g.selectionType === 'SINGLE' || g.maxSelect === 1;
            const chosen = options[g.id] ?? [];
            const need = minFor(g);
            return (
              <fieldset key={g.id}>
                <legend className="text-sm font-bold text-[#1F2937]">
                  {g.name}{' '}
                  <span className={`text-xs font-semibold ${need ? 'text-red-700' : 'text-[#6B7280]'}`}>
                    {need ? 'Required' : 'Optional'}
                    {!single && ` · up to ${g.maxSelect}`}
                  </span>
                </legend>
                <div className="mt-2 space-y-2">
                  {g.items.map((o) => (
                    <label
                      key={o.id}
                      className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2 ${
                        chosen.includes(o.id) ? 'border-[#218838] bg-[#E8F5E9]' : 'border-[#E5E7EB]'
                      } ${o.isAvailable ? 'cursor-pointer' : 'opacity-50'}`}
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <input
                          type={single ? 'radio' : 'checkbox'}
                          name={g.id}
                          checked={chosen.includes(o.id)}
                          disabled={!o.isAvailable || (!single && !chosen.includes(o.id) && chosen.length >= g.maxSelect)}
                          onChange={() => toggle(g.id, o.id, single, g.maxSelect)}
                        />
                        {o.label}
                        {!o.isAvailable && <span className="text-xs text-red-700">Unavailable</span>}
                      </span>
                      <span className="text-sm text-[#374151] tabular-nums">{o.priceDeltaPaise ? `+${formatINR(o.priceDeltaPaise)}` : ''}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>

        <footer className="flex items-center gap-3 border-t border-[#F1F5F9] p-4">
          <div className="flex items-center rounded-lg border border-[#218838] text-[#176B2C]">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity - step < rules.minQuantity - 1e-9}
              onClick={() => setQuantity((q) => Number((q - step).toFixed(rules.quantityPrecision)))}
              className="flex h-10 w-10 items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-8 text-center font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={max !== undefined && quantity + step > max + 1e-9}
              onClick={() => setQuantity((q) => Number((q + step).toFixed(rules.quantityPrecision)))}
              className="flex h-10 w-10 items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <Button variant="primary" className="flex-1" disabled={!canAdd} onClick={add}>
            {missing.length ? `Choose ${missing[0].name}` : needsSize ? 'Choose a size' : 'Add to cart'}
          </Button>
        </footer>
      </section>
    </div>
  );
};
