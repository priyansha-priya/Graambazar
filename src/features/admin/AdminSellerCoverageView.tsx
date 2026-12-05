/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Edit2, MapPin, RefreshCw, Search, Store, Truck } from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useAuth } from '../../contexts/AuthContext';
import { CoverageCheckResult, SellerCoverageRecord } from '../../types/admin';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/feedback/EmptyState';

/** Same rule as the backend: six digits, not starting with 0. */
const PINCODE = /^[1-9][0-9]{5}$/;
const MAX_SERVICE_PINCODES = 100;

/** Splits "209801, 209802 209803" into unique pincodes; returns the bad entries separately. */
function parsePincodes(text: string): { pincodes: string[]; invalid: string[] } {
  const parts = text.split(/[\s,]+/).map((p) => p.trim()).filter(Boolean);
  const invalid = parts.filter((p) => !PINCODE.test(p));
  return { pincodes: [...new Set(parts.filter((p) => PINCODE.test(p)))], invalid };
}

const describeRadius = (shop: SellerCoverageRecord) =>
  shop.deliveryRadiusKm === null ? 'No radius limit' : `${shop.deliveryRadiusKm} km`;

export const AdminSellerCoverageView: React.FC = () => {
  const {
    sellerCoverage,
    updateSellerCoverage,
    checkPincodeCoverage,
    refreshAdminData,
    hasPermission,
    lastApiError,
    clearApiError,
  } = useAdmin();
  const { authUser } = useAuth();
  const canManage = hasPermission('SELLER_COVERAGE', 'manage');

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Pincode check
  const [checkPincode, setCheckPincode] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [checkResult, setCheckResult] = useState<CoverageCheckResult | null>(null);

  // Edit modal
  const [editing, setEditing] = useState<SellerCoverageRecord | null>(null);
  const [radiusText, setRadiusText] = useState('');
  const [pincodesText, setPincodesText] = useState('');
  const [formError, setFormError] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // The server's message (set by adminRequest) is read live, not from the closure of save().
  const listedPincodes = parsePincodes(pincodesText).pincodes;
  const missesOwnPincode =
    Boolean(editing) && listedPincodes.length > 0 && !listedPincodes.includes(editing?.pincode ?? '');
  const modalError = formError || (saveFailed ? lastApiError || 'Coverage could not be saved. Please try again.' : '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sellerCoverage;
    return sellerCoverage.filter(
      (shop) =>
        shop.name.toLowerCase().includes(q) ||
        shop.id.toLowerCase().includes(q) ||
        shop.pincode.includes(q) ||
        shop.servicePincodes.some((p) => p.includes(q))
    );
  }, [sellerCoverage, search]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  const refresh = async () => {
    setRefreshing(true);
    await refreshAdminData();
    setRefreshing(false);
  };

  const runCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const pincode = checkPincode.trim();
    if (!PINCODE.test(pincode)) {
      setCheckError('Enter a six-digit pincode.');
      return;
    }
    setCheckError('');
    setChecking(true);
    clearApiError();
    const result = await checkPincodeCoverage(pincode);
    setChecking(false);
    if (!result) {
      setCheckResult(null);
      setCheckError('Could not check this pincode. Please try again.');
      return;
    }
    setCheckResult(result);
  };

  const openEdit = (shop: SellerCoverageRecord) => {
    setEditing(shop);
    setRadiusText(shop.deliveryRadiusKm === null ? '' : String(shop.deliveryRadiusKm));
    setPincodesText(shop.servicePincodes.join(', '));
    setFormError('');
    setSaveFailed(false);
    clearApiError();
  };

  const save = async () => {
    if (!editing) return;
    const radiusRaw = radiusText.trim();
    let deliveryRadiusKm: number | null = null;
    if (radiusRaw) {
      const radius = Number(radiusRaw);
      if (!Number.isFinite(radius) || radius <= 0 || radius > 999.99 || Math.round(radius * 100) !== radius * 100) {
        setFormError('Radius must be a positive number of km (up to 999.99, two decimals), or empty for no limit.');
        return;
      }
      deliveryRadiusKm = radius;
    }
    const { pincodes, invalid } = parsePincodes(pincodesText);
    if (invalid.length) {
      setFormError(`Not a six-digit pincode: ${invalid.slice(0, 5).join(', ')}`);
      return;
    }
    if (pincodes.length > MAX_SERVICE_PINCODES) {
      setFormError(`At most ${MAX_SERVICE_PINCODES} service pincodes.`);
      return;
    }
    setFormError('');
    setSaveFailed(false);
    setSaving(true);
    const ok = await updateSellerCoverage(editing.id, { deliveryRadiusKm, servicePincodes: pincodes });
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    setEditing(null);
    showToast(`Coverage saved for ${editing.name}.`);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-black text-ink">Partner Delivery Coverage</h1>
            <Badge variant="primary">{sellerCoverage.length} Shops</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Where each shop delivers. With a delivery pincode list, the shop delivers only to those pincodes
            (and within its radius, if set). Without a list it delivers within its radius, or only to its own
            pincode when it has no coordinates. Customers only see shops that cover their address.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void refresh()}
          isLoading={refreshing}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh
        </Button>
      </div>

      {toast && (
        <div role="status" className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold">
          {toast}
        </div>
      )}

      {/* Pincode check */}
      <form
        onSubmit={(e) => void runCheck(e)}
        className="bg-card rounded-2xl border border-line p-4 shadow-xs space-y-3"
      >
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-brand-ink" />
          <h2 className="text-sm font-bold text-ink">Who delivers to a pincode?</h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Input
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 209801"
              value={checkPincode}
              onChange={(e) => setCheckPincode(e.target.value.replace(/\D/g, ''))}
              error={checkError || undefined}
              aria-label="Pincode to check"
            />
          </div>
          <Button type="submit" variant="primary" size="md" isLoading={checking} disabled={!authUser}>
            Check
          </Button>
        </div>
        {checkResult && (
          <div className="rounded-xl border border-line bg-page p-3 text-xs space-y-2">
            {checkResult.sellers.length === 0 ? (
              <p className="text-ink-muted">No active shop delivers to {checkResult.pincode}.</p>
            ) : (
              <>
                <p className="font-semibold text-ink">
                  {checkResult.sellers.length} shop{checkResult.sellers.length === 1 ? '' : 's'} deliver to{' '}
                  {checkResult.pincode}:
                </p>
                <ul className="space-y-1">
                  {checkResult.sellers.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2">
                      <span className="text-ink">
                        {s.name} <span className="text-ink-subtle font-mono">({s.id})</span>
                      </span>
                      <span className="text-ink-muted">
                        {s.distanceKm !== null ? `${s.distanceKm} km` : `shop pincode ${s.pincode}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </form>

      {/* Search */}
      <div className="bg-card rounded-2xl border border-line p-4 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by shop, slug or pincode…"
            className="w-full h-11 pl-10 pr-4 rounded-full border border-line bg-page text-sm text-ink placeholder-ink-subtle focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      {/* List */}
      {!authUser ? (
        <EmptyState
          icon={<MapPin className="w-8 h-8" />}
          title="Sign in as an admin"
          description="Partner coverage is only available to signed-in admins."
        />
      ) : sellerCoverage.length === 0 ? (
        <EmptyState
          icon={<Store className="w-8 h-8" />}
          title="No coverage loaded"
          description="No shops came back from the server. Check that you are signed in as an admin, then try again."
          actionText="Try again"
          onAction={() => void refresh()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-8 h-8" />}
          title="No matching shops"
          description="Try another shop name, slug or pincode."
        />
      ) : (
        <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-page text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Shop</th>
                  <th className="py-3 px-4 text-left">Shop pincode</th>
                  <th className="py-3 px-4 text-left">Radius</th>
                  <th className="py-3 px-4 text-left">Delivery pincodes</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  {canManage && <th className="py-3 px-4 text-right">Edit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((shop) => (
                  <tr key={shop.id} className="hover:bg-page/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-bold text-ink">{shop.name}</p>
                      <p className="text-[11px] text-ink-subtle font-mono">{shop.id}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-ink">{shop.pincode}</td>
                    <td className="py-3 px-4 text-ink">
                      {shop.offersDelivery ? describeRadius(shop) : <span className="text-ink-muted">Pickup only</span>}
                    </td>
                    <td className="py-3 px-4">
                      {shop.servicePincodes.length === 0 ? (
                        <span className="text-xs text-ink-subtle">No list</span>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {shop.servicePincodes.slice(0, 6).map((p) => (
                            <span key={p} className="text-[10px] font-mono bg-surface-muted text-ink-muted px-2 py-0.5 rounded-md">
                              {p}
                            </span>
                          ))}
                          {shop.servicePincodes.length > 6 && (
                            <span className="text-[10px] text-ink-subtle">+{shop.servicePincodes.length - 6} more</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={shop.status === 'ACTIVE' ? 'success' : 'neutral'}>{shop.status}</Badge>
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(shop)}
                          leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                          aria-label={`Edit coverage for ${shop.name}`}
                        >
                          Edit
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        title={editing ? `Coverage: ${editing.name}` : 'Coverage'}
        description={editing ? `Shop pincode ${editing.pincode}.` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => void save()} isLoading={saving}>
              Save coverage
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {editing && !editing.offersDelivery && (
            <p className="text-xs bg-warning-soft border border-warning-line text-warning-ink rounded-xl px-3 py-2">
              This shop is pickup only, so these settings have no effect until it offers delivery.
            </p>
          )}
          <Input
            label="Delivery radius (km)"
            inputMode="decimal"
            placeholder="Empty = no radius limit"
            value={radiusText}
            onChange={(e) => setRadiusText(e.target.value)}
            helperText="Distance from the shop. Needs the shop's coordinates."
          />
          <div>
            <label htmlFor="coverage-pincodes" className="block text-xs font-semibold text-ink mb-1.5">
              Delivery pincodes (only these)
            </label>
            <textarea
              id="coverage-pincodes"
              rows={4}
              value={pincodesText}
              onChange={(e) => setPincodesText(e.target.value)}
              placeholder="209801, 209802"
              className="w-full rounded-xl border border-line bg-page px-3 py-2 text-sm text-ink placeholder-ink-subtle focus:outline-none focus:border-brand font-mono"
            />
            <p className="text-[11px] text-ink-muted mt-1">
              Comma or space separated, up to {MAX_SERVICE_PINCODES}. Leave empty for no pincode limit. A list
              replaces the shop's own pincode, so include it if the shop should keep delivering there.
            </p>
            {editing && missesOwnPincode && (
              <p className="text-[11px] mt-1 bg-warning-soft border border-warning-line text-warning-ink rounded-lg px-2 py-1">
                The list does not include the shop's own pincode {editing.pincode}: the shop would stop delivering there.
              </p>
            )}
          </div>
          {modalError && (
            <p role="alert" className="text-xs text-error-ink bg-error-soft border border-error-line rounded-xl px-3 py-2">
              {modalError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};
