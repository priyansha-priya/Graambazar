import React, { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { lockBodyScroll } from '../../utils/scrollLock';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 'max-w-md',
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const drawerMarkup = (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay animate-fade-in"
        onClick={onClose}
      />

      {/* Phones: a full-screen sheet that slides up. From 640 px: a panel that slides in from the right. */}
      <div className="fixed inset-y-0 right-0 max-w-full h-full flex sm:pl-10 pointer-events-none">
        <div
          className={`drawer-panel pointer-events-auto w-screen ${width} max-sm:max-w-none h-full max-h-[100dvh] bg-card shadow-lg flex flex-col overflow-hidden sm:border-l border-line`}
        >
          {/* Drawer Header */}
          <div className="shrink-0 px-5 sm:px-6 py-4 sm:py-5 border-b border-line bg-page flex items-center justify-between gap-3">
            <div className="min-w-0 text-left">
              <h3 className="text-base sm:text-lg font-bold text-ink truncate">{title}</h3>
              {subtitle && (
                <p className="text-xs text-ink-muted mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-m-2 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink hover:bg-line rounded-full transition-colors cursor-pointer shrink-0"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Drawer Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-5 sm:p-6">
            {children}
          </div>

          {/* Drawer Footer */}
          {footer && (
            <div className="shrink-0 p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-line bg-page flex flex-wrap items-center justify-end gap-3">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return drawerMarkup;
  return createPortal(drawerMarkup, document.body);
};
