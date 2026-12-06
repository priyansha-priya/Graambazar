import React, { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { lockBodyScroll } from '../../utils/scrollLock';

/**
 * The partner and admin side menus share one frame: a sticky column on laptops (collapsible to
 * icons) and, on phones, a drawer that slides in from the left with a close button. Colours are the
 * app's semantic tokens, so the menu follows light and dark mode like every other surface.
 */

export interface SidebarRenderState {
  /** Icons only (desktop collapsed). Never true in the phone drawer. */
  collapsed: boolean;
  /** Rendering inside the phone drawer. */
  mobile: boolean;
}

interface PortalSidebarFrameProps {
  /** Accessible name of the menu, e.g. "Partner menu". */
  label: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  isMobileOpen: boolean;
  onMobileClose?: () => void;
  /** Store or product mark, name and line under it. */
  header: (state: SidebarRenderState) => ReactNode;
  /** Optional block under the header (the partner's open / paused switch). */
  top?: (state: SidebarRenderState) => ReactNode;
  children: (state: SidebarRenderState) => ReactNode;
  footer?: (state: SidebarRenderState) => ReactNode;
}

const FrameContent: React.FC<
  Omit<PortalSidebarFrameProps, 'isMobileOpen' | 'collapsed'> & {
    state: SidebarRenderState;
    closeRef?: React.Ref<HTMLButtonElement>;
  }
> = ({ label, onToggleCollapsed, onMobileClose, header, top, children, footer, state, closeRef }) => (
  <nav aria-label={label} className="flex flex-col h-full bg-card text-ink border-r border-line">
    <div className="h-16 px-3 flex items-center justify-between gap-2 border-b border-line shrink-0">
      <div className={`flex items-center gap-3 min-w-0 ${state.collapsed ? 'justify-center w-full' : ''}`}>
        {header(state)}
      </div>
      {state.mobile ? (
        <button
          ref={closeRef}
          type="button"
          onClick={onMobileClose}
          aria-label="Close menu"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      ) : (
        !state.collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Collapse menu"
            title="Collapse menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )
      )}
    </div>

    {state.collapsed && (
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label="Expand menu"
        title="Expand menu"
        className="mx-auto mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    )}

    {top?.(state)}

    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll px-3 py-3 space-y-4">
      {children(state)}
    </div>

    {footer && (
      <div className="p-3 border-t border-line space-y-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {footer(state)}
      </div>
    )}
  </nav>
);

export const PortalSidebarFrame: React.FC<PortalSidebarFrameProps> = (props) => {
  const { collapsed, isMobileOpen, onMobileClose } = props;
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onMobileClose);
  onCloseRef.current = onMobileClose;

  // Phone drawer open: lock the page, focus the close button, Escape closes, Tab stays inside the
  // drawer, focus goes back to the menu button when it closes.
  useEffect(() => {
    if (!isMobileOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const unlock = lockBodyScroll();
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])')
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = panelRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [isMobileOpen]);

  // Always mounted so it can slide both ways (a transition, interruptible mid-way); inert while shut.
  const drawer = (
    <div
      className={`fixed inset-0 z-50 md:hidden ${isMobileOpen ? '' : 'pointer-events-none'}`}
      inert={!isMobileOpen}
      aria-hidden={!isMobileOpen}
    >
      <div
        className={`absolute inset-0 bg-overlay transition-opacity duration-[var(--tz-dur-sheet)] ease-[var(--tz-ease-out)] ${
          isMobileOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onMobileClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={props.label}
        className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] h-full max-h-[100dvh] overflow-hidden shadow-lg transition-[translate] duration-[var(--tz-dur-sheet)] ease-[var(--tz-ease-out)] ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <FrameContent {...props} state={{ collapsed: false, mobile: true }} closeRef={closeRef} />
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden md:block shrink-0 select-none ${collapsed ? 'w-18' : 'w-64'}`}>
        <div className="sticky top-16 h-[calc(100dvh-4rem)]">
          <FrameContent {...props} state={{ collapsed, mobile: false }} />
        </div>
      </aside>
      {typeof document === 'undefined' ? drawer : createPortal(drawer, document.body)}
    </>
  );
};

/** Group heading inside a side menu (a thin rule when collapsed). */
export const SidebarGroupLabel: React.FC<{ collapsed: boolean; children: ReactNode }> = ({ collapsed, children }) =>
  collapsed ? (
    <div className="my-1.5 border-t border-line" />
  ) : (
    <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle text-left">{children}</p>
  );

export type SidebarBadgeTone = 'danger' | 'warning' | 'primary';

const BADGE_TONE: Record<SidebarBadgeTone, string> = {
  danger: 'bg-error-fill text-white',
  warning: 'bg-warning-soft text-warning-ink border border-warning-line',
  primary: 'bg-brand-soft text-brand-ink',
};

interface SidebarItemProps {
  icon: ReactNode;
  label: string;
  hindiLabel?: string;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  badgeTone?: SidebarBadgeTone;
  onClick: () => void;
  /** Nested item under a group (Masters). */
  nested?: boolean;
}

/** One side-menu entry: 40 px on laptops, 44 px on touch screens. */
export const SidebarItem: React.FC<SidebarItemProps> = ({
  icon,
  label,
  hindiLabel,
  active,
  collapsed,
  badge,
  badgeTone = 'primary',
  onClick,
  nested = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    title={collapsed ? label : undefined}
    aria-label={collapsed ? (badge ? `${label}, ${badge}` : label) : undefined}
    aria-current={active ? 'page' : undefined}
    className={`relative w-full flex items-center gap-3 rounded-xl text-left min-h-10 pointer-coarse:min-h-11 transition-colors cursor-pointer ${
      collapsed ? 'justify-center px-2' : nested ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
    } ${
      active
        ? 'bg-brand-soft text-brand-ink font-semibold'
        : 'text-ink-muted hover:bg-surface-muted hover:text-ink font-medium'
    }`}
  >
    <span className={`shrink-0 ${active ? 'text-brand-ink' : 'text-ink-subtle'}`}>{icon}</span>
    {!collapsed && (
      <span className="flex-1 min-w-0">
        <span className="block truncate text-sm">{label}</span>
        {hindiLabel && (
          <span className={`block truncate text-xs font-normal ${active ? 'text-brand-ink/80' : 'text-ink-subtle'}`}>
            {hindiLabel}
          </span>
        )}
      </span>
    )}
    {badge !== undefined && badge > 0 && (
      <span
        className={`min-w-5 px-1.5 py-0.5 rounded-full text-xs font-semibold leading-none text-center shrink-0 tabular-nums ${
          BADGE_TONE[badgeTone]
        } ${collapsed ? 'absolute -top-1 -right-1 ring-2 ring-card' : ''}`}
      >
        {badge}
      </span>
    )}
  </button>
);
