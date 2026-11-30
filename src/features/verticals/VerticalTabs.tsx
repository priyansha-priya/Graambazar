import React, { useEffect, useRef } from 'react';
import { Shirt, Sofa, Store, Utensils, Zap, type LucideIcon } from 'lucide-react';
import type { PublicVertical } from '../../types/verticals';

/** Icon names stored in the `verticals` table; unknown names fall back to a shop icon. */
const ICONS: Record<string, LucideIcon> = { Zap, Utensils, Shirt, Sofa, Store };

export const verticalIcon = (vertical: PublicVertical): LucideIcon =>
  (vertical.icon && ICONS[vertical.icon]) || Store;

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
      list.scrollTo({ left: Math.max(0, left - 16), behavior: 'smooth' });
    }
  }, [activeId, verticals]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Shop by section"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            className={`flex min-h-[56px] min-w-[132px] max-w-[236px] shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors cursor-pointer ${
              active
                ? 'border-[#218838] bg-[#218838] text-white shadow-sm'
                : 'border-[#E5E7EB] bg-white text-[#1F2937] hover:border-[#218838]/50'
            } ${unavailable && !active ? 'opacity-60' : ''}`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                active ? 'bg-white/20' : 'bg-[#E8F5E9] text-[#218838]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold">{vertical.name}</span>
                {typeof vertical.shopCount === 'number' && vertical.kind === 'STORES' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#475569]'
                    }`}
                    aria-label={`${vertical.shopCount} shops`}
                  >
                    {vertical.shopCount}
                  </span>
                )}
              </span>
              {vertical.hindiName && (
                <span className={`block truncate text-[11px] ${active ? 'text-white/85' : 'text-[#6B7280]'}`}>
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
