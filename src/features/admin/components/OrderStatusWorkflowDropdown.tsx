/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ShieldAlert } from 'lucide-react';
import { OrderStatus } from '../../../types/order';
import {
  ORDER_STATUS_META,
  WORKFLOW_STATUS_OPTIONS,
  WorkflowStatusKey,
  mapOrderStatusToWorkflowKey,
} from './orderManagementHelpers';

/* ============================================================================
 * 1. INLINE ORDER ROW STATUS WORKFLOW DROPDOWN (Updates an order's status)
 * ========================================================================== */

export interface OrderStatusWorkflowDropdownProps {
  currentStatus: OrderStatus;
  fulfilmentMode: 'DELIVERY' | 'PICKUP';
  disabled?: boolean;
  openUpward?: boolean;
  /** Limits the menu to these choices (e.g. the admin actions); all workflow steps when omitted. */
  allowedKeys?: WorkflowStatusKey[];
  onSelectWorkflowStatus: (nextKey: WorkflowStatusKey) => void;
}

export const OrderStatusWorkflowDropdown: React.FC<OrderStatusWorkflowDropdownProps> = ({
  currentStatus,
  fulfilmentMode,
  disabled = false,
  openUpward = false,
  allowedKeys,
  onSelectWorkflowStatus,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const options = allowedKeys
    ? WORKFLOW_STATUS_OPTIONS.filter((opt) => allowedKeys.includes(opt.key))
    : WORKFLOW_STATUS_OPTIONS;

  const currentMeta = ORDER_STATUS_META[currentStatus];
  const currentKey = mapOrderStatusToWorkflowKey(currentStatus);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Order status: ${currentMeta.label}. Click to change workflow status`}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-opacity whitespace-nowrap before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-[''] ${
          currentMeta.bgClass
        } ${currentMeta.textClass} ${
          disabled ? 'cursor-default' : `${currentMeta.hoverClass} cursor-pointer`
        }`}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${currentMeta.dotClass}`} />
        <span>{currentMeta.label}</span>
        {!disabled && (
          <ChevronDown
            className={`w-3 h-3 opacity-80 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute left-0 sm:right-0 sm:left-auto ${
            openUpward ? 'bottom-full mb-1.5' : 'mt-1.5'
          } w-60 bg-card border border-line rounded-2xl shadow-lg py-1.5 z-50 popover-in`}
        >
          <div className="px-3 py-1.5 border-b border-line flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {allowedKeys ? 'Admin actions' : 'Status Workflow'}
            </span>
            <span className="text-xs font-semibold text-ink-subtle">
              {fulfilmentMode === 'PICKUP' ? 'Pickup' : 'Delivery'}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto py-1 divide-y divide-line">
            {options.map((opt) => {
              const isSelected = currentKey === opt.key && currentStatus !== 'delivery_failed';
              const displayLabel =
                opt.key === 'ready'
                  ? fulfilmentMode === 'PICKUP'
                    ? 'Ready (Pickup)'
                    : 'Ready (Delivery)'
                  : opt.label;

              return (
                <button
                  key={opt.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setIsOpen(false);
                    if (!isSelected) {
                      onSelectWorkflowStatus(opt.key);
                    }
                  }}
                  className={`w-full min-h-10 px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-page' : 'hover:bg-page'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold ${opt.bgClass} ${opt.textClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${opt.dotClass}`} />
                      {displayLabel}
                    </span>
                    {opt.requiresConfirmation && !isSelected && (
                      <span title="Requires confirmation modal">
                        <ShieldAlert className="w-3 h-3 text-ink-subtle shrink-0" />
                      </span>
                    )}
                  </div>

                  {isSelected && <Check className={`w-3.5 h-3.5 shrink-0 ${opt.textClass}`} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
