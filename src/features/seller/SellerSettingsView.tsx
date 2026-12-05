/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle, Loader2, RefreshCw, Save, ShieldAlert, ShieldCheck, Store as StoreIcon } from 'lucide-react';
import { useSellerOrders } from '../../contexts/SellerOrdersContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';

/** `GET|PATCH /api/seller/:sellerCode/profile` → `profile` (the fields this screen uses). */
interface StoreProfile {
  id: string;
  publicName: string;
  contactPhone: string;
  deliveryRadiusKm: number;
  openingHours: string;
  isOpenNow: boolean;
  isPaused: boolean;
  minimumOrderPaise: number;
  packagingFeePaise: number;
  deliveryFeePaise: number;
  fssaiVerified: boolean;
}

interface FormState {
  publicName: string;
  contactPhone: string;
  deliveryRadiusKm: string;
  opensAt: string;
  closesAt: string;
  minimumOrderInr: string;
  packagingFeeInr: string;
  deliveryFeeInr: string;
}

/** "08:00 AM" → "08:00" (the value of an `<input type="time">`). */
function toTimeInput(value: string | undefined): string {
  const match = value?.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return '';
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hours += 12;
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
}

/** "21:30" → "09:30 PM" (the server's opening-hours format). */
function toServerTime(value: string): string {
  const [h, m] = value.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

const rupees = (paise: number) => String(paise / 100);

function formFrom(profile: StoreProfile): FormState {
  const [opens, closes] = profile.openingHours.split('-').map((part) => part.trim());
  return {
    publicName: profile.publicName,
    contactPhone: profile.contactPhone,
    deliveryRadiusKm: String(profile.deliveryRadiusKm),
    opensAt: toTimeInput(opens),
    closesAt: toTimeInput(closes),
    minimumOrderInr: rupees(profile.minimumOrderPaise),
    packagingFeeInr: rupees(profile.packagingFeePaise),
    deliveryFeeInr: rupees(profile.deliveryFeePaise),
  };
}

/** Rupees typed in the form → whole paise, or null when it isn't a non-negative amount. */
function toPaise(value: string): number | null {
  const amount = Number(value);
  if (value.trim() === '' || !Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}

export const SellerSettingsView: React.FC = () => {
  const { store, storesLoading, reloadStores } = useSellerOrders();
  const storeId = store?.id ?? null;
  // The store on screen now, so a save that finishes after a store switch is not shown.
  const storeIdRef = useRef(storeId);
  storeIdRef.current = storeId;

  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setProfile(null);
    setForm(null);
    setLoadError(null);
    setFeedback(null);
    if (!storeId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/seller/${encodeURIComponent(storeId)}/profile`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { profile?: StoreProfile; error?: string };
        if (!active) return;
        if (res.ok && data.profile) {
          setProfile(data.profile);
          setForm(formFrom(data.profile));
        } else {
          setLoadError(data.error || 'Unable to load your store settings right now.');
        }
      })
      .catch(() => active && setLoadError('Unable to load your store settings right now.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [storeId, reloadKey]);

  const setField = useCallback(
    (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    },
    []
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !storeId || isSaving) return;
    setFeedback(null);

    const minimumOrderPaise = toPaise(form.minimumOrderInr);
    const packagingFeePaise = toPaise(form.packagingFeeInr);
    const deliveryFeePaise = toPaise(form.deliveryFeeInr);
    if (minimumOrderPaise === null || packagingFeePaise === null || deliveryFeePaise === null) {
      setFeedback({ type: 'error', text: 'Amounts must be zero or more.' });
      return;
    }
    if (!form.opensAt || !form.closesAt) {
      setFeedback({ type: 'error', text: 'Choose both an opening and a closing time.' });
      return;
    }
    if (form.opensAt === form.closesAt) {
      setFeedback({ type: 'error', text: 'Opening and closing times must be different.' });
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/seller/${encodeURIComponent(storeId)}/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicName: form.publicName.trim(),
          contactPhone: form.contactPhone.trim(),
          deliveryRadiusKm: Number(form.deliveryRadiusKm),
          openingHours: `${toServerTime(form.opensAt)} - ${toServerTime(form.closesAt)}`,
          minimumOrderPaise,
          packagingFeePaise,
          deliveryFeePaise,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { profile?: StoreProfile; error?: string };
      if (storeIdRef.current !== storeId) return;
      if (res.ok && data.profile) {
        const nameChanged = data.profile.publicName !== profile?.publicName;
        setProfile(data.profile);
        setForm(formFrom(data.profile));
        setFeedback({ type: 'success', text: 'Store settings saved.' });
        // The header and sidebar show the store name from my-stores.
        if (nameChanged) reloadStores();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Unable to save your store settings.' });
      }
    } catch {
      if (storeIdRef.current !== storeId) return;
      setFeedback({ type: 'error', text: 'Unable to save your store settings. Check your connection.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (storesLoading && !store) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-ink-muted" role="status">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading your store…
      </div>
    );
  }

  if (!store) {
    return (
      <div className="bg-card rounded-2xl border border-line p-8 text-center space-y-2">
        <StoreIcon className="w-8 h-8 mx-auto text-ink-subtle" />
        <p className="text-sm font-bold text-ink">No store yet</p>
        <p className="text-xs text-ink-muted">Store settings appear here once you have a Tazgo store.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-xl font-black text-ink">Store Settings</h1>
            {store.primaryVerticalName && <Badge variant="primary">{store.primaryVerticalName}</Badge>}
            {profile && (
              // Pause / resume happens in the sidebar, which updates the store, not this profile.
              <Badge variant={store.isPaused ? 'warning' : profile.isOpenNow ? 'success' : 'neutral'} size="sm">
                {store.isPaused ? 'Paused' : profile.isOpenNow ? 'Open now' : 'Closed now'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            Your store name, contact number, opening hours, delivery distance and charges.
          </p>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`p-2.5 px-3 text-xs font-semibold rounded-xl flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-success-soft border-success-line text-success-ink'
                : 'bg-error-soft border-error-line text-error-ink'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-success shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-error shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {loading && !form && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted" role="status">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading store settings…
        </div>
      )}

      {loadError && (
        <div className="bg-card rounded-2xl border border-error-line p-6 text-center space-y-3" role="alert">
          <AlertCircle className="w-7 h-7 mx-auto text-error" />
          <p className="text-sm font-semibold text-ink">{loadError}</p>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </Button>
        </div>
      )}

      {form && profile && (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-2xl border border-line p-5 shadow-xs space-y-5">
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-ink">Store identity & contact</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="store-name"
                  label="Store name"
                  value={form.publicName}
                  onChange={setField('publicName')}
                  maxLength={140}
                  required
                />
                <Input
                  id="store-phone"
                  label="Store phone / WhatsApp"
                  type="tel"
                  inputMode="tel"
                  value={form.contactPhone}
                  onChange={setField('contactPhone')}
                  helperText="10-digit mobile number"
                  required
                />
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-line">
              <h3 className="text-sm font-bold text-ink">Opening hours & delivery</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Input
                  id="store-opens"
                  label="Opens at"
                  type="time"
                  value={form.opensAt}
                  onChange={setField('opensAt')}
                  required
                />
                <Input
                  id="store-closes"
                  label="Closes at"
                  type="time"
                  value={form.closesAt}
                  onChange={setField('closesAt')}
                  required
                />
                <div className="col-span-2 sm:col-span-1">
                  <Input
                    id="store-radius"
                    label="Delivery distance"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    rightAddon="km"
                    value={form.deliveryRadiusKm}
                    onChange={setField('deliveryRadiusKm')}
                    helperText="Up to 50 km"
                    required
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-line">
              <h3 className="text-sm font-bold text-ink">Charges</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  id="store-min-order"
                  label="Minimum order"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.01}
                  leftAddon="₹"
                  value={form.minimumOrderInr}
                  onChange={setField('minimumOrderInr')}
                  required
                />
                <Input
                  id="store-delivery-fee"
                  label="Delivery fee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.01}
                  leftAddon="₹"
                  value={form.deliveryFeeInr}
                  onChange={setField('deliveryFeeInr')}
                  required
                />
                <Input
                  id="store-packaging-fee"
                  label="Packaging fee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.01}
                  leftAddon="₹"
                  value={form.packagingFeeInr}
                  onChange={setField('packagingFeeInr')}
                  required
                />
              </div>
              <p className="text-[11px] text-ink-muted">Customers pay cash on delivery or at pickup.</p>
            </section>

            <div className="pt-3 border-t border-line flex items-center justify-end">
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={isSaving}
                leftIcon={isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              >
                {isSaving ? 'Saving…' : 'Save settings'}
              </Button>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-line p-5 shadow-xs space-y-3 self-start">
            <h3 className="text-sm font-bold text-ink">Food safety licence</h3>
            {profile.fssaiVerified ? (
              <div className="p-3 bg-success-soft rounded-xl border border-success-line flex items-center gap-2.5 text-xs text-success-ink">
                <ShieldCheck className="w-5 h-5 text-success shrink-0" />
                <span className="font-semibold">FSSAI licence verified</span>
              </div>
            ) : (
              <div className="p-3 bg-warning-soft rounded-xl border border-warning-line flex items-center gap-2.5 text-xs text-warning-ink">
                <ShieldAlert className="w-5 h-5 text-warning shrink-0" />
                <span className="font-semibold">FSSAI licence not verified yet</span>
              </div>
            )}
            <p className="text-[11px] text-ink-muted">The Tazgo team verifies your licence from your partner documents.</p>
          </div>
        </form>
      )}
    </div>
  );
};
