/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../../utils/scrollLock';
import {
  Mail,
  MessageCircle,
  X,
  Home,
  ShoppingBag,
  ClipboardList,
  BookOpen,
  MapPin,
  Phone,
  ShieldCheck,
  ChevronRight,
  Globe,
  Store,
  Calendar,
  History,
  Menu as MenuIcon,
  ArrowRight,
  CreditCard,
  LayoutGrid,
  Sun,
  Moon,
  Monitor,
  type LucideIcon,
} from 'lucide-react';
import { PortalViewSwitch } from './PortalViewSwitch';
import type { UserPortalRole } from '../../routing/routes';
import { useTheme, type ColorSchemePreference } from '../../contexts/ThemeContext';
import { formatLocation, useLocation } from '../../contexts/LocationContext';
import { useCart } from '../../contexts/CartContext';
import { useCustomerOrders } from '../../features/orders/useCustomerOrders';
import { useUdhari } from '../../contexts/UdhariContext';
import { useAdmin } from '../../contexts/AdminContext';
import { useEngagement } from '../../features/admin/queries/useEngagement';
import { formatINR } from '../../utils/currency';
import { formatDateTime } from '../../utils/dates';
import type { PublicVertical } from '../../types/verticals';
import { fetchVerticals, isAbort } from '../../features/verticals/verticalApi';
import { verticalIcon } from '../../features/verticals/VerticalTabs';
import { orderStatusTone, paymentMethodLabel } from '../../features/orders/orderDisplay';
import { Button } from '../ui/Button';

interface CustomerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (
    view: 'MARKETPLACE' | 'CART' | 'CHECKOUT' | 'ORDER_HISTORY' | 'MY_UDHAR',
    /** A section (vertical id from GET /api/catalog/verticals) to open; the current one when absent. */
    verticalId?: string
  ) => void;
  onTrackOrder: (orderId: string) => void;
  onOpenVillageModal: () => void;
  onOpenAllSections?: () => void;
  /** Super admin only: the Customer / Partner / Admin View switch at the bottom. */
  onSwitchPortal?: (role: UserPortalRole) => void;
  /** Opens partner registration (shown to accounts without a store). */
  onBecomePartner?: () => void;
  /** Title and small line of that entry, from the account's partner registration. */
  partnerEntry?: { title: string; subtitle: string; attention: boolean };
}

const APPEARANCE_OPTIONS: { value: ColorSchemePreference; label: string; Icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

type DrawerTab = 'MENU' | 'ORDER_HISTORY';
type OrderListFilter = 'ALL' | 'ACTIVE' | 'PAST';

export const CustomerDrawer: React.FC<CustomerDrawerProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onTrackOrder,
  onOpenVillageModal,
  onOpenAllSections,
  onSwitchPortal,
  onBecomePartner,
  partnerEntry,
}) => {
  const { location } = useLocation();
  const locationLabel = location ? formatLocation(location) : 'Add delivery location';
  const { totalItemCount: cartItemCount } = useCart();
  const { orders, activeOrders, pastOrders } = useCustomerOrders();
  const { getCustomerLedgersGrouped } = useUdhari();
  const { colorScheme, setColorScheme } = useTheme();
  // Tagline and support numbers come from Admin → Settings (platform_settings, public to everyone).
  const { platformSettings } = useEngagement();
  const tagline = platformSettings.tagline.trim() || 'Fresh food. Fast essentials.';
  const helpline = platformSettings.supportPhone.trim();
  const whatsapp = platformSettings.whatsappSupport.trim();
  const supportEmail = platformSettings.supportEmail?.trim() ?? '';

  const [activeTab, setActiveTab] = useState<DrawerTab>('MENU');
  // The sections offered at this location (same list as the home tabs), loaded when the drawer opens.
  const [verticals, setVerticals] = useState<PublicVertical[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    fetchVerticals(location, controller.signal)
      .then(setVerticals)
      .catch((err) => {
        if (!isAbort(err)) setVerticals([]);
      });
    return () => controller.abort();
  }, [isOpen, location]);
  const [orderFilter, setOrderFilter] = useState<OrderListFilter>('ALL');

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock body scroll and close drawer cleanly on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const sortedOrders = useMemo(() => {
    const source =
      orderFilter === 'ACTIVE'
        ? activeOrders
        : orderFilter === 'PAST'
        ? pastOrders
        : orders;

    return [...source].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [orders, activeOrders, pastOrders, orderFilter]);

  if (!isOpen) return null;

  const customerLedgers = getCustomerLedgersGrouped('user_cust_1');
  const totalCustomerUdharOwed = customerLedgers.reduce(
    (acc, curr) => acc + curr.profile.outstandingBalancePaise,
    0
  );

  const shopMenuItems = [
    {
      label: 'Home & Explore',
      hindiLabel: 'मुख्य पृष्ठ व दुकानें',
      icon: <Home className="w-4 h-4 text-brand-ink" />,
      action: () => onNavigate('MARKETPLACE'),
    },
    ...verticals.map((vertical) => {
      const Icon = verticalIcon(vertical);
      return {
        label: vertical.name,
        hindiLabel: vertical.hindiName ?? '',
        icon: <Icon className="w-4 h-4 text-brand-ink" />,
        action: () => onNavigate('MARKETPLACE', vertical.id),
      };
    }),
  ];

  const accountOrderItems = [
    {
      label: 'My Cart',
      hindiLabel: 'मेरी खरीदारी की टोकरी',
      icon: <ShoppingBag className="w-4 h-4 text-info" />,
      badge: cartItemCount > 0 ? `${cartItemCount} items` : undefined,
      action: () => onNavigate('CART'),
    },
    {
      label: 'My Orders & Live Tracking',
      hindiLabel: 'मेरे आर्डर व लाइव ट्रैकिंग',
      icon: <ClipboardList className="w-4 h-4 text-brand-ink" />,
      badge: activeOrders.length > 0 ? `${activeOrders.length} active` : undefined,
      badgeColor: 'bg-accent text-on-accent',
      action: () => onNavigate('ORDER_HISTORY'),
    },
    {
      label: 'Mera Udhar Khata',
      hindiLabel: 'दुकानदार क्रेडिट बहीखाता',
      icon: <BookOpen className="w-4 h-4 text-warning" />,
      badge: totalCustomerUdharOwed > 0 ? formatINR(totalCustomerUdharOwed) : 'Clean',
      badgeColor:
        totalCustomerUdharOwed > 0
          ? 'bg-error-soft text-error font-bold'
          : 'bg-success-soft text-success-ink font-bold',
      action: () => onNavigate('MY_UDHAR'),
    },
  ];

  const drawerMarkup = (
    <div className="fixed inset-0 z-50 flex overflow-hidden" role="dialog" aria-modal="true" aria-label="Customer Menu and Order History">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay backdrop-blur-xs animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer Body */}
      <div className="relative w-[340px] sm:w-96 max-w-[90vw] h-full max-h-[100dvh] bg-card shadow-2xl flex flex-col overflow-hidden z-10 animate-slide-right text-left">
        {/* Header */}
        <div className="p-4 bg-brand text-on-brand flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center font-black text-lg">
              TZ
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-tight leading-none">
                Tazgo
              </h3>
              <p className="text-xs text-white/85 mt-1">{tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="-m-1.5 w-11 h-11 shrink-0 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current delivery location */}
        <div className="px-4 py-1.5 bg-page border-b border-line flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 overflow-hidden">
            <MapPin className="w-4 h-4 text-brand-ink shrink-0" />
            <div className="truncate">
              <p className="text-sm font-bold text-ink truncate">{locationLabel}</p>
              <p className="text-xs text-ink-muted truncate">{location ? `Pincode ${location.pincode}` : 'Choose a pincode'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenVillageModal();
            }}
            className="-mr-2 min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-brand-ink hover:bg-brand-soft transition-colors cursor-pointer"
          >
            Change
          </button>
        </div>

        {/* Dedicated Drawer Tab Switcher: Menu | Order History */}
        <div
          role="tablist"
          aria-label="Customer drawer sections"
          className="px-3 py-2 bg-card border-b border-line shrink-0"
        >
          <div className="grid grid-cols-2 p-1 rounded-full bg-surface-muted border border-line">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'MENU'}
              onClick={() => setActiveTab('MENU')}
              className={`flex min-h-11 items-center justify-center gap-1.5 px-3 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'MENU'
                  ? 'bg-brand text-on-brand shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <MenuIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Menu</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ORDER_HISTORY'}
              onClick={() => setActiveTab('ORDER_HISTORY')}
              className={`flex min-h-11 items-center justify-center gap-1.5 px-3 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'ORDER_HISTORY'
                  ? 'bg-brand text-on-brand shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>Orders</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-bold leading-none tabular-nums ${
                  activeTab === 'ORDER_HISTORY'
                    ? 'bg-white/20 text-white'
                    : 'bg-line text-ink'
                }`}
              >
                {orders.length}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Panel Body */}
        {activeTab === 'MENU' ? (
          <div role="tabpanel" className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-3 space-y-4">
            {/* Browse All Sections CTA */}
            {onOpenAllSections && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAllSections();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-brand-soft hover:bg-brand-soft/70 border border-brand/30 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-brand-ink">All sections</p>
                    <p className="text-xs text-ink-muted">
                      Every page you can open, in one place
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-brand-ink" />
              </button>
            )}

            {/* Section 1: Marketplace */}
            <div className="space-y-1">
              <p className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Shop &amp; Explore
              </p>
              {shopMenuItems.map((item, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-page transition-colors cursor-pointer text-left group border border-transparent hover:border-line"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-page group-hover:bg-card flex items-center justify-center border border-line transition-colors">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">{item.label}</p>
                      {item.hindiLabel && <p className="text-xs text-ink-muted">{item.hindiLabel}</p>}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
                </button>
              ))}
            </div>

            {/* Section 2: Cart, Orders & Credit */}
            <div className="space-y-1 pt-2 border-t border-line">
              <p className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Cart, Orders &amp; Credit
              </p>
              {accountOrderItems.map((item, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-page transition-colors cursor-pointer text-left group border border-transparent hover:border-line"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-page group-hover:bg-card flex items-center justify-center border border-line transition-colors">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">{item.label}</p>
                      <p className="text-xs text-ink-muted">{item.hindiLabel}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.badge && (
                      <span
                        className={`shrink-0 whitespace-nowrap text-xs px-2 py-0.5 rounded-full font-semibold tabular-nums ${
                          item.badgeColor || 'bg-brand-soft text-brand-ink'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
                  </div>
                </button>
              ))}
            </div>

            {/* Sell on Tazgo: partner registration for accounts without a store. */}
            {onBecomePartner && (
              <div className="pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => {
                    onBecomePartner();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-brand-soft hover:brightness-95 transition cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-8 h-8 rounded-lg bg-card flex items-center justify-center border border-line">
                      <Store className="w-4 h-4 text-brand-ink" />
                      {partnerEntry?.attention && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-error ring-2 ring-card" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">{partnerEntry?.title ?? 'Become a partner'}</p>
                      <p className={`text-xs ${partnerEntry?.attention ? 'text-error font-semibold' : 'text-ink-muted'}`}>
                        {partnerEntry?.subtitle ?? "Sell your shop's products on Tazgo"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
                </button>
              </div>
            )}

            {/* Appearance: light / dark / follow the phone */}
            <div className="pt-3 border-t border-line space-y-1">
              <p id="drawer-appearance-label" className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Appearance
              </p>
              <div role="radiogroup" aria-labelledby="drawer-appearance-label" className="mx-3 grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
                {APPEARANCE_OPTIONS.map(({ value, label, Icon }) => {
                  const selected = colorScheme === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setColorScheme(value)}
                      className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        selected ? 'bg-card text-brand-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Help Section */}
            <div className="pt-3 border-t border-line space-y-1">
              <p className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Support &amp; Trust
              </p>

              <div className="p-3 bg-page rounded-xl border border-line space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <ShieldCheck className="w-4 h-4 text-brand-ink" />
                  <span>Straight from shops near you</span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Orders go directly to the shop, delivered by its own riders. Pay with Cash on Delivery.
                </p>
                {helpline && (
                  <a
                    href={`tel:${helpline.replace(/[^\d+]/g, '')}`}
                    className="flex min-h-11 items-center gap-2 text-sm text-brand-ink font-bold hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Helpline: {helpline}</span>
                  </a>
                )}
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center gap-2 text-sm text-brand-ink font-bold hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp: {whatsapp}</span>
                  </a>
                )}
                {supportEmail && (
                  <a
                    href={`mailto:${supportEmail}`}
                    className="flex min-h-11 items-center gap-2 text-sm text-brand-ink font-bold hover:underline break-all"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Email: {supportEmail}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* DEDICATED ORDER HISTORY SCROLLABLE LIST VIEW */
          <div role="tabpanel" className="flex-1 flex flex-col min-h-0 bg-page">
            {/* Sub-filter Pills + Full Page Shortcut */}
            <div className="px-3 py-2.5 bg-card border-b border-line space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Your orders ({sortedOrders.length})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('ORDER_HISTORY');
                    onClose();
                  }}
                  className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-bold text-brand-ink hover:bg-brand-soft cursor-pointer"
                >
                  <span>All orders</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: 'ALL', label: `All (${orders.length})` },
                    { key: 'ACTIVE', label: `Active (${activeOrders.length})` },
                    { key: 'PAST', label: `Past (${pastOrders.length})` },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setOrderFilter(pill.key)}
                    className={`min-h-11 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      orderFilter === pill.key
                        ? 'bg-brand-soft text-brand-ink border border-brand/30 font-bold'
                        : 'bg-surface-muted text-ink-muted hover:text-ink border border-transparent'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Orders List */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scroll p-3 space-y-2.5">
              {sortedOrders.length === 0 ? (
                <div className="bg-card rounded-2xl border border-line p-6 text-center space-y-2.5 mt-4">
                  <div className="w-11 h-11 rounded-full bg-surface-muted text-ink-muted flex items-center justify-center mx-auto">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-ink">
                    {orderFilter === 'PAST'
                      ? 'No past orders yet'
                      : orderFilter === 'ACTIVE'
                      ? 'No active orders right now'
                      : 'No orders yet'}
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Find shops near you and place your first order.
                  </p>
                  <div className="pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onNavigate('MARKETPLACE');
                        onClose();
                      }}
                    >
                      Explore shops
                    </Button>
                  </div>
                </div>
              ) : (
                sortedOrders.map((order) => {
                  const totalUnits = order.items.reduce(
                    (sum, item) => sum + item.requestedQuantity,
                    0
                  );
                  const previewItems = order.items
                    .slice(0, 2)
                    .map((i) => `${i.productName} ×${i.requestedQuantity}`)
                    .join(', ');
                  const extraCount = order.items.length - 2;

                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        onTrackOrder(order.id);
                        onClose();
                      }}
                      className="w-full select-text bg-card rounded-xl border border-line hover:border-brand hover:shadow-sm p-3 text-left transition-all cursor-pointer group space-y-2"
                    >
                      {/* Top Row: Order Number + Status Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 break-all font-mono text-xs font-bold text-ink bg-surface-muted px-2 py-0.5 rounded-md">
                          {order.orderNumber}
                        </span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${orderStatusTone(order)}`}>{order.statusLabel}</span>
                      </div>

                      {/* Middle Row: Shop Name & Items Preview */}
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold text-ink group-hover:text-brand-ink flex items-center gap-1.5 truncate">
                          <Store className="w-3.5 h-3.5 text-brand-ink shrink-0" />
                          <span className="truncate">{order.sellerName}</span>
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {previewItems}
                          {extraCount > 0 ? ` +${extraCount} more` : ''} ({totalUnits}{' '}
                          {totalUnits === 1 ? 'item' : 'items'})
                        </p>
                      </div>

                      {/* Bottom Row: Date, Amount & Track Link */}
                      <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="text-ink-muted flex items-center gap-1 truncate">
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span className="truncate">{formatDateTime(order.createdAt)}</span>
                          </p>
                          <p className="text-ink-muted flex items-center gap-1 mt-0.5">
                            <CreditCard className="w-3 h-3 shrink-0" />
                            <span>{paymentMethodLabel(order.paymentMethod)}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-sm font-bold text-ink tabular-nums">
                            {formatINR(order.totalPaise)}
                          </span>
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand-soft text-brand-ink group-hover:bg-brand group-hover:text-white transition-colors">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {onSwitchPortal && (
          <div className="px-4 py-3 border-t border-line shrink-0">
            <PortalViewSwitch
              active="CUSTOMER"
              onSelect={(role) => {
                onClose();
                onSwitchPortal(role);
              }}
            />
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-line bg-page text-xs text-ink-muted flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-brand-ink" />
            <span className="font-semibold text-ink">हिन्दी / English</span>
          </div>
          <span className="font-mono">Tazgo</span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return drawerMarkup;
  return createPortal(drawerMarkup, document.body);
};
