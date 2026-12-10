import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Clock, History, ImageOff, MapPin, Search, Store, X } from 'lucide-react';
import { useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from '../../contexts/LocationContext';
import { Button } from '../../components/ui/Button';
import { LoadingRegion } from '../../components/feedback/Skeletons';
import { Skeleton } from '../../components/feedback/Loader';
import { formatPrice } from '../../utils/currency';
import { queryKeys } from '../../lib/queryKeys';
import { QUICK_VERTICAL_ID, homePath, quickSearchPath, shopPath, withItem, type ReturnState } from '../../routing/routes';
import { DeliveryHeader } from '../verticals/DeliveryHeader';
import { verticalIcon } from '../verticals/VerticalTabs';
import { fetchVerticals, locationQuery } from '../verticals/verticalApi';
import type { QuickItem } from '../../types/quick';
import { MIN_SEARCH_LETTERS, useSearch, type SearchItem, type SearchShop } from './useSearch';

const TYPING_PAUSE_MS = 250;
const RECENT_LIMIT = 5;
const RECENT_KEY = 'tazgo_recent_searches';

function readRecent(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved.filter((s): s is string => typeof s === 'string').slice(0, RECENT_LIMIT) : [];
  } catch {
    return [];
  }
}

/** The last searches on this device, kept per account (guests share one list), newest first. */
function useRecentSearches() {
  const { authUser } = useAuth();
  const key = authUser ? `${RECENT_KEY}.account.${authUser.uid}` : `${RECENT_KEY}.guest`;
  const [saved, setSaved] = useState(() => ({ key, list: readRecent(key) }));
  const list = saved.key === key ? saved.list : readRecent(key);

  const write = (next: string[]) => {
    setSaved({ key, list: next });
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch {
      // Storage full or blocked: the list just isn't kept.
    }
  };

  const remember = (term: string) => {
    const q = term.trim();
    if (q.length < MIN_SEARCH_LETTERS) return;
    write([q, ...list.filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_LIMIT));
  };

  return { recent: list, remember, clear: () => write([]) };
}

/**
 * `/search?q=`: one search across every section for the delivery location (`GET /api/search`).
 * Shops and their items open the shop menu; quick store items open the quick store's item sheet,
 * where they are added to the cart with the usual pack-size controls.
 */
export const SearchView: React.FC<{ onChooseLocation: () => void }> = ({ onChooseLocation }) => {
  const { location } = useLocation();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const urlTerm = new URLSearchParams(routerLocation.search).get('q') ?? '';
  const [text, setText] = useState(urlTerm);
  const [term, setTerm] = useState(urlTerm);
  const inputRef = useRef<HTMLInputElement>(null);

  // The URL keeps the search (shareable, survives Back); typing replaces it after a short pause.
  useEffect(() => {
    if (text === term) return;
    const timer = window.setTimeout(() => {
      setTerm(text);
      const q = text.trim();
      navigate(q ? `/search?${new URLSearchParams({ q }).toString()}` : '/search', { replace: true });
    }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [text, term, navigate]);

  // Back / forward to another search (our own URL updates already match what was typed).
  useEffect(() => {
    setText((current) => (current.trim() === urlTerm ? current : urlTerm));
    setTerm((current) => (current.trim() === urlTerm ? current : urlTerm));
  }, [urlTerm]);

  const search = useSearch(term, location);
  const { recent, remember, clear: clearRecent } = useRecentSearches();
  const q = term.trim();
  const from = `${routerLocation.pathname}${routerLocation.search}`;
  const go = (path: string) => navigate(path, { state: { from } satisfies ReturnState });
  // Opening a result keeps the search among the recent ones.
  const open = (path: string) => {
    remember(q);
    go(path);
  };
  // A recent search: search at once, without the typing pause.
  const runSearch = (value: string) => {
    setText(value);
    setTerm(value);
    remember(value);
    navigate(`/search?${new URLSearchParams({ q: value }).toString()}`, { replace: true });
  };
  const openQuickItem = (item: QuickItem) => {
    const path = quickSearchPath(QUICK_VERTICAL_ID, q);
    const [pathname, query] = path.split('?');
    open(withItem(pathname, `?${query}`, item.id));
  };

  const data = search.data;
  const shown = data !== undefined;
  const nothing = data && data.shops.length === 0 && data.items.length === 0 && data.quick.items.length === 0;

  return (
    <div className="mx-auto max-w-3xl space-y-4 pt-1 text-left">
      <h1 className="sr-only">Search</h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          remember(text);
          inputRef.current?.blur(); // closes the phone keyboard so the results show
        }}
      >
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand">
          <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoFocus
            aria-label="Search shops, dishes and products"
            placeholder="Search shops, dishes and products"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setText('');
                inputRef.current?.focus();
              }}
              className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </form>

      {!location ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <MapPin className="mx-auto h-7 w-7 text-brand-ink" aria-hidden="true" />
          <h2 className="mt-2 font-bold text-ink">Where should we deliver?</h2>
          <p className="mt-1 text-sm text-ink-muted">Search shows only what can reach your address.</p>
          <Button variant="primary" className="mt-4" onClick={onChooseLocation}>
            Set delivery location
          </Button>
        </div>
      ) : (
        <>
          <DeliveryHeader location={location} onChooseLocation={onChooseLocation} />
          {q.length === 0 && recent.length > 0 ? (
            <RecentSearches
              recent={recent}
              onPick={runSearch}
              onClear={() => {
                clearRecent();
                inputRef.current?.focus(); // the list (and its button) goes away
              }}
            />
          ) : q.length < MIN_SEARCH_LETTERS ? (
            <p role="status" className="text-sm text-ink-muted">
              {q.length === 0 ? 'Find shops, dishes and products from every section.' : 'Type at least 2 letters to search.'}
            </p>
          ) : search.isError && !data ? (
            <div role="alert" className="rounded-xl bg-error-soft p-4 text-sm text-error-ink">
              {search.error.message}
              <button type="button" className="ml-2 font-semibold underline cursor-pointer" onClick={() => void search.refetch()}>
                Retry
              </button>
            </div>
          ) : !shown ? (
            <ResultsSkeleton />
          ) : nothing ? (
            <div className="space-y-6">
              <div className="rounded-2xl bg-card p-6 text-center">
                <h2 className="font-bold text-ink">No results for “{q}”</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {data.quick.serviceable
                    ? 'Check the spelling or try a shorter word.'
                    : `Check the spelling or try a shorter word. ${data.quick.reason ?? ''}`.trim()}
                </p>
                <p className="mt-2 text-sm text-ink-muted">Try a dish like “paneer”, a product like “atta”, or a shop name.</p>
              </div>
              <SectionTiles location={location} onOpen={(id) => go(homePath(id))} />
            </div>
          ) : (
            <div
              className={`space-y-6 transition-opacity duration-[var(--tz-dur-fast)] ${search.isPlaceholderData ? 'opacity-60' : ''}`}
              aria-busy={search.isFetching}
            >
              {data.shops.length > 0 && (
                <ResultSection title="Shops">
                  {data.shops.map((shop) => (
                    <ShopRow key={shop.id} shop={shop} onOpen={() => open(shopPath(shop.vertical, shop.id))} />
                  ))}
                </ResultSection>
              )}
              {data.quick.serviceable && data.quick.items.length > 0 && (
                <ResultSection
                  title={data.quick.store.name}
                  aside={
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {data.quick.store.etaMinutes} min
                    </span>
                  }
                  footer={
                    <button
                      type="button"
                      onClick={() => open(quickSearchPath(QUICK_VERTICAL_ID, q))}
                      className="flex min-h-11 w-full items-center justify-center gap-1 text-sm font-semibold text-brand-ink cursor-pointer"
                    >
                      See all in this store <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  }
                >
                  {data.quick.items.map((item) => (
                    <QuickRow key={item.productId} item={item} onOpen={() => openQuickItem(item)} />
                  ))}
                </ResultSection>
              )}
              {data.items.length > 0 && (
                <ResultSection title="Dishes and products">
                  {data.items.map((item) => (
                    <ItemRow key={item.productId} item={item} onOpen={() => open(shopPath(item.vertical, item.shop.id))} />
                  ))}
                </ResultSection>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const RecentSearches: React.FC<{ recent: string[]; onPick: (value: string) => void; onClear: () => void }> = ({
  recent,
  onPick,
  onClear,
}) => (
  <section aria-labelledby="recent-searches">
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 id="recent-searches" className="text-base font-bold text-ink">
        Recent searches
      </h2>
      <button
        type="button"
        onClick={onClear}
        className="-mr-2 min-h-11 px-2 text-sm font-semibold text-brand-ink cursor-pointer"
      >
        Clear
      </button>
    </div>
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
      {recent.map((value) => (
        <li key={value}>
          <button type="button" onClick={() => onPick(value)} className={`${rowClass} min-h-12`}>
            <History className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-sm text-ink">{value}</span>
          </button>
        </li>
      ))}
    </ul>
  </section>
);

/** The sections open at this address, as a way on when a search finds nothing. */
const SectionTiles: React.FC<{ location: Parameters<typeof locationQuery>[0]; onOpen: (verticalId: string) => void }> = ({
  location,
  onOpen,
}) => {
  const verticals = useQuery({
    queryKey: queryKeys.verticals(locationQuery(location).toString()),
    queryFn: ({ signal }) => fetchVerticals(location, signal),
    staleTime: 5 * 60_000,
  });
  const open = verticals.data?.filter((v) => v.serviceable !== false) ?? [];
  if (open.length === 0) return null;
  return (
    <section aria-labelledby="browse-sections">
      <h2 id="browse-sections" className="mb-2 text-base font-bold text-ink">
        Browse instead
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {open.map((vertical) => {
          const Icon = verticalIcon(vertical);
          return (
            <li key={vertical.id}>
              <button
                type="button"
                onClick={() => onOpen(vertical.id)}
                className="flex min-h-16 w-full items-center gap-2.5 rounded-2xl border border-line bg-card p-3 text-left cursor-pointer transition-[background-color,scale] duration-[var(--tz-dur-fast)] ease-[var(--tz-ease-out)] hover:bg-surface-muted active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 break-words text-sm font-semibold text-ink">{vertical.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const ResultSection: React.FC<{ title: string; aside?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  aside,
  footer,
  children,
}) => (
  <section aria-label={title}>
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="min-w-0 break-words text-base font-bold text-ink">{title}</h2>
      {aside}
    </div>
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">{children}</ul>
    {footer}
  </section>
);

const rowClass =
  'flex min-h-16 w-full items-center gap-3 px-3 py-2.5 text-left cursor-pointer transition-colors duration-[var(--tz-dur-fast)] hover:bg-surface-muted active:bg-surface-muted';

const Thumb: React.FC<{ src?: string }> = ({ src }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return src && failedSrc !== src ? (
    <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} className="h-12 w-12 shrink-0 rounded-xl bg-surface-muted object-cover" />
  ) : (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-ink-subtle">
      <ImageOff className="h-5 w-5" aria-hidden="true" />
    </span>
  );
};

const ShopRow: React.FC<{ shop: SearchShop; onOpen: () => void }> = ({ shop, onOpen }) => (
  <li>
    <button type="button" onClick={onOpen} className={rowClass}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
        <Store className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold text-ink">{shop.name}</span>
        <span className="block truncate text-xs text-ink-muted">
          {[shop.verticalName, shop.locality].filter(Boolean).join(' · ')}
        </span>
      </span>
      {shop.isPaused && <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-muted">Closed</span>}
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
    </button>
  </li>
);

const Price: React.FC<{ pricePaise: number; mrpPaise: number; from?: boolean }> = ({ pricePaise, mrpPaise, from }) => (
  <span className="text-sm">
    {from && <span className="text-ink-muted">from </span>}
    <span className="font-bold tabular-nums text-ink">{formatPrice(pricePaise)}</span>
    {mrpPaise > pricePaise && (
      <span className="ml-1.5 text-xs tabular-nums text-ink-subtle line-through">
        <span className="sr-only">MRP </span>
        {formatPrice(mrpPaise)}
      </span>
    )}
  </span>
);

const ItemRow: React.FC<{ item: SearchItem; onOpen: () => void }> = ({ item, onOpen }) => (
  <li>
    <button type="button" onClick={onOpen} className={rowClass}>
      <Thumb src={item.imageUrl} />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold text-ink">{item.name}</span>
        <span className="block truncate text-xs text-ink-muted">
          {item.shop.name}
          {item.shop.isPaused ? ' · Closed' : ''}
        </span>
        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
          <Price pricePaise={item.pricePaise} mrpPaise={item.mrpPaise} from={item.hasSizes} />
          {!item.inStock && <span className="text-xs font-semibold text-error-ink">Out of stock</span>}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
    </button>
  </li>
);

const QuickRow: React.FC<{ item: QuickItem; onOpen: () => void }> = ({ item, onOpen }) => (
  <li>
    <button type="button" onClick={onOpen} className={rowClass}>
      <Thumb src={item.imageUrls[0]} />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold text-ink">{item.name}</span>
        <span className="block truncate text-xs text-ink-muted">{[item.brand, item.packSize].filter(Boolean).join(' · ')}</span>
        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
          <Price pricePaise={item.pricePaise} mrpPaise={item.mrpPaise} />
          {!item.inStock && <span className="text-xs font-semibold text-error-ink">Out of stock</span>}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
    </button>
  </li>
);

const ResultsSkeleton: React.FC = () => (
  <LoadingRegion label="Searching…" className="space-y-3">
    <Skeleton className="h-5 w-24 rounded-md" />
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
        <Skeleton className="h-12 w-12 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-3/4 rounded-md" />
          <Skeleton className="h-3 w-1/2 rounded-md" />
        </div>
      </div>
    ))}
  </LoadingRegion>
);
