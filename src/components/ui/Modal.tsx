import React, { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { lockBodyScroll } from '../../utils/scrollLock';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  footer?: ReactNode;
  /** Slides up from the bottom edge on phones (centred dialog from 640 px). */
  mobileSheet?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  mobileSheet = false,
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

  const sizeClasses: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const modalMarkup = (
    <div
      className={`fixed inset-0 z-50 flex justify-center overflow-hidden sm:items-center sm:p-6 ${
        mobileSheet ? 'items-end' : 'items-center p-3'
      }`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay animate-fade-in"
        onClick={onClose}
      />

      {/* Modal Dialog Card */}
      <div
        className={`relative w-full ${sizeClasses[size]} bg-card shadow-2xl border-line overflow-hidden z-10 flex flex-col sm:rounded-2xl sm:border sm:max-h-[90dvh] ${
          mobileSheet ? 'sheet-panel rounded-t-2xl border-t max-h-[92dvh]' : 'rounded-2xl border max-h-[calc(100dvh-1.5rem)]'
        }`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-line bg-page">
          <div className="min-w-0 text-left">
            <h3 className="text-base sm:text-lg font-bold text-ink leading-6 truncate">
              {title}
            </h3>
            {description && (
              <p className="text-xs text-ink-muted mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-m-2 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink hover:bg-line rounded-full transition-colors cursor-pointer shrink-0"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-5 sm:p-6 text-sm text-ink">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-5 sm:px-6 py-4 border-t border-line bg-page">
            {footer}
          </div>
        )}
        {mobileSheet && <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)] shrink-0 sm:hidden" />}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalMarkup;
  return createPortal(modalMarkup, document.body);
};
