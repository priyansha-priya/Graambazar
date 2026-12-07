import React, { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../utils/scrollLock';

export interface SheetProps {
  onClose: () => void;
  /** Accessible name of the dialog. */
  label: string;
  className?: string;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet on phones, centred dialog from 640 px. Rendered in a portal on `document.body`, so a
 * transformed ancestor can never move it off screen. Escape and a tap on the backdrop close it;
 * Tab stays inside, and focus goes back to the opener when it closes.
 */
export const Sheet: React.FC<SheetProps> = ({ onClose, label, className = '', children }) => {
  const panelRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  // Closes once: Escape or a backdrop tap during the drag-close slide must not close twice
  // (some callers go back in history to close).
  const closedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const unlockScroll = lockBodyScroll();
    panelRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      // A dialog opened on top (e.g. the replace-cart prompt) handles its own keys.
      const modals = document.querySelectorAll('[aria-modal="true"]');
      if (modals[modals.length - 1] !== panelRef.current) return;
      if (event.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      unlockScroll();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  useDragToClose(panelRef, backdropRef, onCloseRef);

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay animate-fade-in sm:items-center sm:p-4"
      role="presentation"
      onClick={() => onCloseRef.current()}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={`sheet-panel relative w-full max-w-lg rounded-t-2xl bg-card text-left shadow-lg outline-none sm:rounded-2xl ${className}`}
      >
        {/* Grab handle: says the sheet can be dragged down (phones only). */}
        <div aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong sm:hidden" />
        {children}
        {/* Room for the home indicator on notched phones, added to the caller's own padding. */}
        <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)] shrink-0 sm:hidden" />
      </section>
    </div>,
    document.body,
  );
};

const DRAG_START_PX = 8;
/** Let go past this share of the sheet's height, or flick faster than this (px/ms), and it closes. */
const CLOSE_SHARE = 0.3;
const CLOSE_SPEED = 0.5;
const SHEET_MS = 280; // --tz-dur-sheet

/**
 * Phones: drag the sheet down to close it. It follows the finger, a short drag springs back, a long
 * drag or a flick closes it. Only starts on a downward drag when the content under the finger is
 * scrolled to the top, so scrolling inside the sheet still works. Uses `translate`, which adds to
 * the opening animation's `transform` instead of fighting it.
 */
function useDragToClose(
  panelRef: React.RefObject<HTMLElement | null>,
  backdropRef: React.RefObject<HTMLDivElement | null>,
  onCloseRef: React.RefObject<() => void>,
) {
  useEffect(() => {
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !backdrop) return;
    const phone = window.matchMedia('(max-width: 639px)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let state: 'idle' | 'maybe' | 'drag' | 'closing' = 'idle';
    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let speed = 0;
    let offset = 0;
    let closeTimer: number | undefined;

    const moveTo = (y: number, animate: boolean) => {
      offset = y;
      const timing = animate && !reduceMotion.matches ? `${SHEET_MS}ms var(--tz-ease-out)` : '';
      panel.style.transition = timing ? `translate ${timing}` : 'none';
      panel.style.translate = y ? `0 ${y}px` : '';
      backdrop.style.transition = timing ? `opacity ${timing}` : 'none';
      backdrop.style.opacity = y ? String(Math.max(0, 1 - y / panel.offsetHeight)) : '';
    };

    // True when the finger is on content that is scrolled down: then the drag scrolls it instead.
    const onScrolledContent = (target: HTMLElement) => {
      for (let el: HTMLElement | null = target; el; el = el.parentElement) {
        if (el.scrollTop > 0) return true;
        if (el === panel) return false;
      }
      return false;
    };

    const onStart = (event: TouchEvent) => {
      if (state !== 'idle' || !phone.matches || event.touches.length !== 1) return;
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select') || onScrolledContent(target)) return;
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = lastY = touch.clientY;
      lastTime = event.timeStamp;
      speed = 0;
      state = 'maybe';
    };

    const onMove = (event: TouchEvent) => {
      if (state !== 'maybe' && state !== 'drag') return;
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (state === 'maybe') {
        // Up or sideways: leave the gesture to the browser (scrolling, a carousel).
        if (dy < 0 || Math.abs(dx) > Math.abs(dy)) {
          if (Math.abs(dx) + Math.abs(dy) > 4) state = 'idle';
          return;
        }
        if (dy <= 2) return; // jitter: no intent yet, so don't cancel the browser's scroll
        event.preventDefault(); // a clear downward pull: keep the browser from claiming it
        if (dy < DRAG_START_PX) return;
        state = 'drag';
        // The backdrop's fade-in (fill-mode both) would pin its opacity: drop it to follow the drag.
        backdrop.style.animation = 'none';
      }
      event.preventDefault();
      const elapsed = event.timeStamp - lastTime;
      if (elapsed > 0) speed = (touch.clientY - lastY) / elapsed;
      lastY = touch.clientY;
      lastTime = event.timeStamp;
      moveTo(Math.max(0, dy - DRAG_START_PX), false);
    };

    const onEnd = (event: TouchEvent) => {
      if (state !== 'drag') {
        if (state === 'maybe') state = 'idle';
        return;
      }
      if (event.cancelable) event.preventDefault(); // a drag is not a tap on the button under it
      if (offset > panel.offsetHeight * CLOSE_SHARE || speed > CLOSE_SPEED) {
        state = 'closing';
        moveTo(panel.offsetHeight, true);
        closeTimer = window.setTimeout(() => onCloseRef.current(), reduceMotion.matches ? 0 : SHEET_MS);
      } else {
        state = 'idle';
        moveTo(0, true);
      }
    };

    panel.addEventListener('touchstart', onStart, { passive: true });
    panel.addEventListener('touchmove', onMove, { passive: false });
    panel.addEventListener('touchend', onEnd, { passive: false });
    panel.addEventListener('touchcancel', onEnd);
    return () => {
      window.clearTimeout(closeTimer);
      panel.removeEventListener('touchstart', onStart);
      panel.removeEventListener('touchmove', onMove);
      panel.removeEventListener('touchend', onEnd);
      panel.removeEventListener('touchcancel', onEnd);
    };
  }, [panelRef, backdropRef, onCloseRef]);
}
