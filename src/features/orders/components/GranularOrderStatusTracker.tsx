import React, { useState } from 'react';
import { Order, OrderStatus } from '../../../types/order';
import { formatTimeOnly, formatTimeAgo } from '../../../utils/dates';
import { Badge } from '../../../components/ui/Badge';
import {
  Check,
  CheckCircle2,
  Clock,
  Truck,
  Store,
  MapPin,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Phone,
  AlertTriangle,
  XCircle,
  PackageCheck,
  Sparkles,
} from 'lucide-react';

export interface GranularOrderStatusTrackerProps {
  order: Order;
  compact?: boolean;
  defaultExpanded?: boolean;
  className?: string;
  onTrackOrder?: (orderId: string) => void;
}

interface MilestoneDefinition {
  id: 'accepted' | 'preparing' | 'out_for_delivery' | 'completed';
  label: string;
  shortLabel: string;
  vernacularLabel: string; // Hindi context for rural users
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MILESTONES: MilestoneDefinition[] = [
  {
    id: 'accepted',
    label: 'Accepted',
    shortLabel: 'Accepted',
    vernacularLabel: 'स्वीकृत (Confirmed)',
    description: 'Shopkeeper confirmed and accepted order',
    icon: Store,
  },
  {
    id: 'preparing',
    label: 'Preparing',
    shortLabel: 'Preparing',
    vernacularLabel: 'तैयारी (Packing)',
    description: 'Freshly cooking or packing items in store',
    icon: Clock,
  },
  {
    id: 'out_for_delivery',
    label: 'Out for Delivery',
    shortLabel: 'On the Way',
    vernacularLabel: 'रास्ते में (Dispatched)',
    description: 'Runner dispatched towards your village landmark',
    icon: Truck,
  },
  {
    id: 'completed',
    label: 'Delivered',
    shortLabel: 'Delivered',
    vernacularLabel: 'पहुंचा (Delivered)',
    description: 'Handed over and payment completed',
    icon: PackageCheck,
  },
];

type MilestoneState = 'completed' | 'active' | 'pending';

export const GranularOrderStatusTracker: React.FC<GranularOrderStatusTrackerProps> = ({
  order,
  compact = false,
  defaultExpanded = false,
  className = '',
  onTrackOrder,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const isCancelled = order.status === 'cancelled' || order.status === 'rejected';

  // Compute status milestone states and overall progress bar percentage
  const getMilestoneState = (milestoneId: MilestoneDefinition['id']): MilestoneState => {
    if (isCancelled) return 'pending';

    switch (milestoneId) {
      case 'accepted':
        if (order.status === 'placed') return 'active';
        return 'completed';

      case 'preparing':
        if (order.status === 'placed') return 'pending';
        if (order.status === 'accepted' || order.status === 'preparing') return 'active';
        return 'completed';

      case 'out_for_delivery':
        if (['placed', 'accepted', 'preparing'].includes(order.status)) return 'pending';
        if (['ready_for_delivery', 'ready_for_pickup', 'out_for_delivery'].includes(order.status))
          return 'active';
        return 'completed';

      case 'completed':
        if (order.status === 'completed') return 'completed';
        return 'pending';

      default:
        return 'pending';
    }
  };

  const getProgressPercentage = (): number => {
    if (isCancelled) return 0;
    switch (order.status) {
      case 'placed':
        return 12;
      case 'accepted':
        return 38;
      case 'preparing':
        return 50;
      case 'ready_for_delivery':
      case 'ready_for_pickup':
        return 72;
      case 'out_for_delivery':
        return 88;
      case 'completed':
        return 100;
      default:
        return 0;
    }
  };

  // Find historical event timestamp for a milestone if recorded
  const getMilestoneTimestamp = (milestoneId: MilestoneDefinition['id']): string | undefined => {
    if (!order.statusHistory || order.statusHistory.length === 0) return undefined;

    let targetStatuses: OrderStatus[] = [];
    if (milestoneId === 'accepted') targetStatuses = ['accepted'];
    else if (milestoneId === 'preparing') targetStatuses = ['preparing'];
    else if (milestoneId === 'out_for_delivery')
      targetStatuses = ['ready_for_delivery', 'ready_for_pickup', 'out_for_delivery'];
    else if (milestoneId === 'completed') targetStatuses = ['completed'];

    const event = order.statusHistory
      .slice()
      .reverse()
      .find((ev) => targetStatuses.includes(ev.toStatus));

    return event ? event.timestamp : undefined;
  };

  const progress = getProgressPercentage();

  // If order was cancelled or rejected, render clear cancellation alert
  if (isCancelled) {
    const cancelEvent = order.statusHistory
      ?.slice()
      .reverse()
      .find((e) => e.toStatus === 'cancelled' || e.toStatus === 'rejected');

    return (
      <div
        className={`bg-error-soft border border-error-line rounded-xl p-3.5 text-left text-xs ${className}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-error-ink">
                Order {order.status === 'rejected' ? 'Rejected by Seller' : 'Cancelled'}
              </p>
              <p className="text-error-ink mt-0.5">
                {cancelEvent?.reason || 'Order was stopped and will not be fulfilled.'}
              </p>
              {cancelEvent?.timestamp && (
                <p className="text-[11px] text-error/80 mt-1">
                  Updated at {formatTimeOnly(cancelEvent.timestamp)}
                </p>
              )}
            </div>
          </div>
          <Badge variant="error" size="sm">
            TERMINATED
          </Badge>
        </div>
      </div>
    );
  }

  // Active / in-flight milestone summary
  const currentActiveMilestone = MILESTONES.find((m) => getMilestoneState(m.id) === 'active');

  return (
    <div
      className={`bg-page rounded-xl border border-line p-3.5 sm:p-4 text-left transition-all ${className}`}
    >
      {/* Top Status Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-ink flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-ink" />
            Live Milestones
          </span>
          <span className="text-xs text-ink-muted">
            · {progress === 100 ? 'Completed' : `${progress}% fulfilled`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[11px] font-semibold text-brand-ink hover:text-brand-ink flex items-center gap-1 transition-colors cursor-pointer"
        >
          {isExpanded ? (
            <>
              <span>Hide Details</span>
              <ChevronUp className="w-3 h-3" />
            </>
          ) : (
            <>
              <span>Timeline Details</span>
              <ChevronDown className="w-3 h-3" />
            </>
          )}
        </button>
      </div>

      {/* HORIZONTAL STEPPER PROGRESS BAR */}
      <div className="relative pt-1 pb-2">
        {/* Background Track Line */}
        <div className="absolute top-[18px] left-[6%] right-[6%] h-1.5 bg-line rounded-full z-0 overflow-hidden">
          <div
            className="h-full bg-brand transition-all duration-700 ease-in-out rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Milestone Node Points */}
        <div className="relative z-10 flex items-start justify-between">
          {MILESTONES.map((milestone, idx) => {
            const state = getMilestoneState(milestone.id);
            const rawTime = getMilestoneTimestamp(milestone.id);
            const formattedTime = rawTime ? formatTimeOnly(rawTime) : null;
            const Icon = milestone.icon;

            return (
              <div
                key={milestone.id}
                className="flex flex-col items-center text-center group cursor-default"
                style={{ width: '24%' }}
              >
                {/* Node Circle */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-xs ${
                    state === 'completed'
                      ? 'bg-brand text-white ring-3 ring-brand-soft-line'
                      : state === 'active'
                      ? 'bg-card border-2 border-brand text-brand-ink ring-3 ring-brand-soft-line animate-pulse'
                      : 'bg-surface-muted border border-line-strong text-ink-subtle'
                  }`}
                  title={`${milestone.label}: ${state}`}
                >
                  {state === 'completed' ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>

                {/* Milestone Label */}
                <p
                  className={`mt-1.5 text-[11px] sm:text-xs font-bold leading-tight ${
                    state === 'completed'
                      ? 'text-ink'
                      : state === 'active'
                      ? 'text-brand-ink'
                      : 'text-ink-subtle'
                  }`}
                >
                  {milestone.label}
                </p>

                {/* Micro Subtext / Time */}
                <span className="text-[10px] text-ink-muted font-mono mt-0.5 truncate max-w-full">
                  {formattedTime || (state === 'active' ? 'Now' : '—')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* CONTEXTUAL LIVE ALERT CARD (When Order is in progress or out for delivery) */}
      {order.status !== 'completed' && (
        <div className="mt-3 p-2.5 sm:p-3 bg-card rounded-lg border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
            </span>
            <span className="text-ink font-medium">
              {order.status === 'placed' && 'Awaiting shopkeeper order confirmation...'}
              {order.status === 'accepted' && 'Shopkeeper confirmed order! Cooking/Packing will begin soon.'}
              {order.status === 'preparing' &&
                `Preparing items at store. Estimated delivery: ~${order.estimatedDeliveryMinutes || 25} mins.`}
              {['ready_for_delivery', 'ready_for_pickup'].includes(order.status) &&
                'Order packed and ready for delivery runner handover.'}
              {order.status === 'out_for_delivery' && (
                <>
                  Runner <strong>{order.assignedRunnerName || 'Shop Runner'}</strong> is on the way to{' '}
                  <span className="text-brand-ink font-bold">
                    {order.deliveryAddress?.landmark || 'Village Landmark'}
                  </span>
                </>
              )}
            </span>
          </div>

          {/* Quick Handover PIN / OTP helper when out for delivery */}
          {['ready_for_delivery', 'out_for_delivery'].includes(order.status) && (
            <div className="flex items-center gap-1.5 self-start sm:self-auto bg-brand-soft border border-success-line px-2.5 py-1 rounded-full text-[11px] font-bold text-brand-ink whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Handover OTP: {order.orderNumber.slice(-4) || '4821'}</span>
            </div>
          )}
        </div>
      )}

      {/* EXPANDED GRANULAR AUDIT TRAIL */}
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-line space-y-2 text-xs animate-fade-in">
          <p className="font-bold text-ink text-[11px] uppercase tracking-wider mb-2">
            Detailed Milestone Log:
          </p>

          <div className="space-y-2.5 pl-1">
            {MILESTONES.map((m, idx) => {
              const state = getMilestoneState(m.id);
              const timestamp = getMilestoneTimestamp(m.id);
              const Icon = m.icon;

              return (
                <div key={m.id} className="flex items-start gap-2.5">
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      state === 'completed'
                        ? 'bg-brand text-white'
                        : state === 'active'
                        ? 'border-2 border-brand bg-card text-brand-ink'
                        : 'bg-line text-ink-subtle'
                    }`}
                  >
                    {state === 'completed' ? (
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </div>

                  <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-0.5">
                    <div>
                      <span
                        className={`font-semibold ${
                          state === 'completed'
                            ? 'text-ink'
                            : state === 'active'
                            ? 'text-brand-ink'
                            : 'text-ink-subtle'
                        }`}
                      >
                        {m.label} ({m.vernacularLabel})
                      </span>
                      <p className="text-[11px] text-ink-muted">{m.description}</p>
                    </div>

                    <div className="text-[11px] text-ink-muted font-mono shrink-0 sm:text-right">
                      {timestamp ? (
                        <>
                          <span>{formatTimeOnly(timestamp)}</span>
                          <span className="text-ink-subtle block text-[10px]">
                            {formatTimeAgo(timestamp)}
                          </span>
                        </>
                      ) : (
                        <span className="text-ink-subtle">
                          {state === 'active' ? 'In Progress' : 'Pending'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Links */}
          <div className="mt-3 pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-ink-muted">
              Seller Contact:{' '}
              <a
                href={`tel:${order.sellerPhone}`}
                className="font-bold text-brand-ink hover:underline"
              >
                +91 {order.sellerPhone}
              </a>
            </div>

            {onTrackOrder && (
              <button
                type="button"
                onClick={() => onTrackOrder(order.id)}
                className="text-xs font-bold text-brand-ink hover:text-brand-ink hover:underline cursor-pointer"
              >
                Open Full Live Tracker →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
