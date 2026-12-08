import React, { useId, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { useCatalogSuggest, type CatalogSuggestion } from './useCatalogSuggest';

const DIET_DOT: Record<string, string> = { VEG: 'bg-success', NON_VEG: 'bg-error', EGG: 'bg-warning' };

const Thumb: React.FC<{ url: string | null; name: string }> = ({ url, name }) =>
  url ? (
    <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
  ) : (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-sm font-bold text-ink-muted">
      {name.charAt(0).toUpperCase()}
    </span>
  );

const Meta: React.FC<{ item: CatalogSuggestion }> = ({ item }) => (
  <span className="flex items-center gap-1.5 text-xs text-ink-muted">
    {item.dietType && <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DIET_DOT[item.dietType] ?? 'bg-ink-muted'}`} />}
    {item.categoryName}
  </span>
);

/**
 * Product name with Tazgo catalog suggestions. Picking one links the product to the catalog item
 * (shared name, photo, category, type and description) so it goes live without review; "Use my own
 * name" unlinks it again.
 */
export const CatalogNameField: React.FC<{
  storeId: string;
  vertical: string;
  value: string;
  onChange: (value: string) => void;
  linked: CatalogSuggestion | null;
  onPick: (item: CatalogSuggestion | null) => void;
  inputClass: string;
}> = ({ storeId, vertical, value, onChange, linked, onPick, inputClass }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { items, loading } = useCatalogSuggest(storeId, vertical, value, !linked);
  const listId = useId();
  const showList = open && !linked && items.length > 0;

  if (linked) {
    return (
      <div className="block text-sm font-medium text-ink">
        Product name
        <div className="mt-1 flex items-center gap-3 rounded-xl border border-brand/40 bg-brand-soft p-2.5">
          <Thumb url={linked.imageUrl} name={linked.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">{linked.name}</p>
            <Meta item={linked} />
          </div>
          <button
            type="button"
            onClick={() => onPick(null)}
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Use my own name
          </button>
        </div>
        <span className="mt-1 flex items-center gap-1 text-xs font-normal text-success-ink">
          <Check className="h-3.5 w-3.5" aria-hidden="true" /> From the Tazgo catalog: goes live without review. You set the price.
        </span>
      </div>
    );
  }

  const pick = (item: CatalogSuggestion) => {
    // A shop lists a catalog item once: one already on the menu is shown but can't be picked.
    if (item.alreadyListed) return;
    onPick(item);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showList) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + items.length) % items.length);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      pick(items[active]!);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-ink">
        Product name
        <span className="relative block">
          <input
            className={inputClass}
            value={value}
            maxLength={180}
            placeholder="e.g. Paneer Butter Masala"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            onChange={(event) => {
              onChange(event.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
          />
          {loading && <Loader2 aria-hidden="true" className="absolute right-3 top-1/2 mt-0.5 h-4 w-4 -translate-y-1/2 animate-spin text-ink-muted" />}
        </span>
        <span className="mt-0.5 block text-xs font-normal text-ink-muted">Pick a match from the Tazgo catalog to go live at once, or keep typing for your own dish.</span>
      </label>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matches in the Tazgo catalog"
          className="absolute inset-x-0 top-[calc(100%-1.25rem)] z-20 max-h-72 overflow-y-auto rounded-xl border border-line bg-card p-1 shadow-lg"
        >
          {items.map((item, index) => (
            <li
              key={item.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              aria-disabled={item.alreadyListed || undefined}
              // mousedown keeps the input focused, so blur doesn't close the list before the pick.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(item);
              }}
              onMouseEnter={() => setActive(index)}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 ${item.alreadyListed ? 'cursor-default opacity-60' : 'cursor-pointer'} ${index === active ? 'bg-surface-muted' : ''}`}
            >
              <Thumb url={item.imageUrl} name={item.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{item.name}</span>
                <Meta item={item} />
              </span>
              {item.alreadyListed && <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-muted">In your menu</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
