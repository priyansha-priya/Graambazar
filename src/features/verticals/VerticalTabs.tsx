import React, { useEffect, useRef } from 'react';
import type { ComponentType } from 'react';
import { BrandGlyph } from '../../components/ui/BrandLogo';
import type { PublicVertical } from '../../types/verticals';

type IconComponent = ComponentType<{ className?: string }>;

/** Icon names stored in the `verticals` table, mapped to the Tazgo section glyphs (brand packs v1.1, v1.2).
 *  Unknown names fall back to the Tazgo storefront glyph. */
const ICONS: Record<string, IconComponent> = {
  Zap: BrandGlyph.Quick,
  Utensils: BrandGlyph.Food,
  Shirt: BrandGlyph.Clothing,
  Sofa: BrandGlyph.Furniture,
  Store: BrandGlyph.Storefront,
};

export const verticalIcon = (vertical: PublicVertical): IconComponent =>
  (vertical.icon && ICONS[vertical.icon]) || BrandGlyph.Storefront;

interface VerticalTabsProps {
  verticals: PublicVertical[];
  activeId: string;
  onSelect: (id: string) => void;
}

export const VerticalTabs: React.FC<VerticalTabsProps> = ({ verticals, activeId, onSelect }) => {
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the chosen tab visible in the scrolling row (e.g. a remembered tab after reload).
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !tab) return;
    const left = tab.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      list.scrollTo({ left: Math.max(0, left - 16), behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [activeId, verticals]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Shop by section"
      // Tabs share the row while they fit (two tabs on a 360 px phone sit side by side) and scroll
      // sideways only when there are more than fit; on wide screens each tab stops at 240 px.
      className="-mx-4 grid auto-cols-[minmax(8.5rem,1fr)] grid-flow-col gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:auto-cols-[minmax(9.5rem,15rem)] sm:justify-start [&::-webkit-scrollbar]:hidden"
    >
      {verticals.map((vertical) => {
        const Icon = verticalIcon(vertical);
        const active = vertical.id === activeId;
        const unavailable = vertical.serviceable === false;
        return (
          <button
            key={vertical.id}
            type="button"
            role="tab"
            id={`vertical-tab-${vertical.id}`}
            aria-selected={active}
            aria-controls="vertical-panel"
            onClick={() => onSelect(vertical.id)}
            className={`flex min-h-14 min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-[background-color,border-color,color,scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] active:scale-[0.98] cursor-pointer ${
              active
                ? 'border-brand bg-brand text-on-brand shadow-sm'
                : 'border-line bg-card text-ink hover:border-brand/50'
            } ${unavailable && !active ? 'opacity-60' : ''}`}
          >
            <span
              // No icon under 400 px: two tabs then share a 360 px phone and their names still fit.
              className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg min-[400px]:flex ${
                active ? 'bg-on-brand/15' : 'bg-brand-soft text-brand-ink'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              {/* Two lines for the name on narrow tabs, so "Instant Delivery" is never cut. */}
              <span className="flex items-start gap-1.5">
                <span className="min-w-0 text-sm font-bold leading-tight line-clamp-2">{vertical.name}</span>
                {typeof vertical.shopCount === 'number' && vertical.kind === 'STORES' && (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-xs font-bold leading-none tabular-nums ${
                      active ? 'bg-on-brand/15 text-on-brand' : 'bg-surface-muted text-ink-muted'
                    }`}
                    aria-label={`${vertical.shopCount} shops`}
                  >
                    {vertical.shopCount}
                  </span>
                )}
              </span>
              {vertical.hindiName && (
                <span className={`mt-0.5 block truncate text-xs ${active ? 'text-on-brand/85' : 'text-ink-muted'}`}>
                  {vertical.hindiName}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
