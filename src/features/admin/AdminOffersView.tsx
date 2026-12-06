/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Tag,
  Plus,
  Search,
  CheckCircle2,
  Edit3,
  Trash2,
  Percent,
  IndianRupee,
  Truck,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { OfferCouponRecord } from '../../types/admin';
import { formatPaiseToINR } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { VerticalBadge } from './components/VerticalBadge';

export const AdminOffersView: React.FC = () => {
  const {
    offers,
    verticalConfigs,
    addOffer,
    updateOffer,
    toggleOfferStatus,
    deleteOffer,
    hasPermission,
    lastApiError,
  } = useAdmin();

  const canManage = hasPermission('OFFERS', 'manage');
  const [searchQuery, setSearchQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<OfferCouponRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OfferCouponRecord | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  // The server's own message (read at render time) explains a refused save inside the dialog.
  const modalError = formError || (saveFailed ? lastApiError || 'The server did not save this coupon. Please try again.' : '');
  const [form, setForm] = useState({
    code: '',
    title: '',
    discountType: 'FLAT' as 'FLAT' | 'PERCENTAGE' | 'FREE_DELIVERY',
    discountInput: '50',
    minOrderRs: '250',
    maxDiscountRs: '150',
    vertical: 'ALL',
    pincode: '',
    fundedBy: 'PLATFORM' as 'PLATFORM' | 'SELLER',
    validFrom: '2026-11-01',
    validUntil: '2026-12-31',
    usageLimit: '300',
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredOffers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return offers.filter((o) => {
      const matchV = verticalFilter === 'ALL' || o.vertical === verticalFilter || o.vertical === 'ALL';
      const matchQ = !q || o.code.toLowerCase().includes(q) || o.title.toLowerCase().includes(q);
      return matchV && matchQ;
    });
  }, [offers, searchQuery, verticalFilter]);

  const openModal = (offer?: OfferCouponRecord) => {
    setFormError('');
    setSaveFailed(false);
    if (offer) {
      setEditingOffer(offer);
      setForm({
        code: offer.code,
        title: offer.title,
        discountType: offer.discountType,
        discountInput:
          offer.discountType === 'FLAT'
            ? String(offer.discountValue / 100)
            : String(offer.discountValue),
        minOrderRs: String(offer.minOrderPaise / 100),
        maxDiscountRs: offer.maxDiscountPaise ? String(offer.maxDiscountPaise / 100) : '',
        vertical: offer.vertical,
        pincode: offer.villageId === 'ALL' ? '' : offer.villageId,
        fundedBy: offer.fundedBy,
        validFrom: offer.validFrom,
        validUntil: offer.validUntil,
        usageLimit: String(offer.usageLimit),
      });
    } else {
      setEditingOffer(null);
      setForm({
        code: '',
        title: '',
        discountType: 'FLAT',
        discountInput: '50',
        minOrderRs: '250',
        maxDiscountRs: '150',
        vertical: 'ALL',
        pincode: '',
        fundedBy: 'PLATFORM',
        validFrom: new Date().toISOString().split('T')[0],
        validUntil: '2026-12-31',
        usageLimit: '250',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.title.trim()) {
      setFormError('Coupon code and title are required.');
      return;
    }
    const pincode = form.pincode.trim();
    if (pincode && !/^[1-9][0-9]{5}$/.test(pincode)) {
      setFormError('Enter a 6-digit pincode, or leave it empty for every pincode.');
      return;
    }
    const val = parseFloat(form.discountInput) || 0;
    if (form.discountType !== 'FREE_DELIVERY' && val <= 0) {
      setFormError('Discount value must be greater than zero.');
      return;
    }
    if (form.discountType === 'PERCENTAGE' && val > 80) {
      setFormError('Percentage discount cannot exceed 80%.');
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase().replace(/\s+/g, ''),
      title: form.title.trim(),
      discountType: form.discountType,
      discountValue:
        form.discountType === 'FLAT'
          ? Math.round(val * 100)
          : form.discountType === 'PERCENTAGE'
          ? Math.round(val)
          : 0,
      minOrderPaise: Math.round((parseFloat(form.minOrderRs) || 0) * 100),
      maxDiscountPaise:
        form.discountType === 'PERCENTAGE' && form.maxDiscountRs
          ? Math.round(parseFloat(form.maxDiscountRs) * 100)
          : undefined,
      vertical: form.vertical,
      villageId: pincode || 'ALL',
      fundedBy: form.fundedBy,
      validFrom: form.validFrom,
      validUntil: form.validUntil,
      usageLimit: Math.max(1, parseInt(form.usageLimit, 10) || 100),
      isActive: editingOffer ? editingOffer.isActive : true,
    };

    setFormError('');
    setSaveFailed(false);
    setSaving(true);
    const ok = editingOffer ? await updateOffer(editingOffer.id, payload) : await addOffer(payload);
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    showToast(`${editingOffer ? 'Updated' : 'Created'} coupon ${payload.code}`);
    setModalOpen(false);
  };

  const getPincodeLabel = (pincode: string) => (pincode === 'ALL' ? 'All pincodes' : `Pincode ${pincode}`);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink flex items-center gap-2">
            <Tag className="w-6 h-6 text-brand-ink" />
            Offers, Coupons & Promotions Master
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Create pincode-scoped or vertical-scoped promotional codes with platform or partner funding controls.
          </p>
        </div>

        {canManage && (
          <Button variant="primary" size="md" onClick={() => openModal()} leftIcon={<Plus className="w-4 h-4" />}>
            Create Coupon
          </Button>
        )}
      </div>

      {toastMsg && (
        <div className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-card rounded-2xl border border-line p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search coupon code or campaign title..."
            className="w-full h-10 pl-10 pr-4 text-sm bg-page border border-line rounded-xl focus:outline-none focus:border-brand focus:bg-card"
          />
        </div>
        <select
          value={verticalFilter}
          onChange={(e) => setVerticalFilter(e.target.value)}
          className="h-10 px-3 text-sm bg-page border border-line rounded-xl focus:outline-none focus:border-brand cursor-pointer sm:w-56"
        >
          <option value="ALL">All Verticals</option>
          {verticalConfigs.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
      </div>

      {/* Offers Table */}
      {filteredOffers.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-7 h-7" />}
          title="No coupons found"
          description="Launch flat discounts, percentage sales, or free delivery promos for chosen pincodes."
          actionText={canManage ? 'Create Coupon' : undefined}
          onAction={canManage ? () => openModal() : undefined}
        />
      ) : (
        <div className="bg-card rounded-2xl border border-line overflow-hidden shadow-xs">
          <div className="overflow-x-auto scroll-shadow-x">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-page border-b border-line text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <th className="py-3.5 px-5">Code & Campaign</th>
                  <th className="py-3.5 px-5">Benefit & Min Order</th>
                  <th className="py-3.5 px-5">Scope (Vertical / Pincode)</th>
                  <th className="py-3.5 px-5">Funding & Usage</th>
                  <th className="py-3.5 px-5">Validity & Status</th>
                  {canManage && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filteredOffers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-page transition-colors">
                    <td className="py-3.5 px-5">
                      <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-xl bg-brand-soft text-brand-ink border border-brand/20">
                        {offer.code}
                      </span>
                      <p className="font-semibold text-ink mt-1.5">{offer.title}</p>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 font-bold text-ink">
                        {offer.discountType === 'FLAT' && (
                          <>
                            <IndianRupee className="w-3.5 h-3.5 text-brand-ink" />
                            {formatPaiseToINR(offer.discountValue)} Flat Off
                          </>
                        )}
                        {offer.discountType === 'PERCENTAGE' && (
                          <>
                            <Percent className="w-3.5 h-3.5 text-brand-ink" />
                            {offer.discountValue}% Off
                            {offer.maxDiscountPaise && (
                              <span className="text-xs font-normal text-ink-muted">
                                (Up to {formatPaiseToINR(offer.maxDiscountPaise)})
                              </span>
                            )}
                          </>
                        )}
                        {offer.discountType === 'FREE_DELIVERY' && (
                          <>
                            <Truck className="w-3.5 h-3.5 text-brand-ink" /> Free Delivery
                          </>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Min order: {formatPaiseToINR(offer.minOrderPaise)}
                      </p>
                    </td>
                    <td className="py-3.5 px-5">
                      <VerticalBadge vertical={offer.vertical} />
                      <p className="text-xs text-ink-muted mt-1">{getPincodeLabel(offer.villageId)}</p>
                    </td>
                    <td className="py-3.5 px-5">
                      <Badge variant={offer.fundedBy === 'PLATFORM' ? 'info' : 'warning'} size="sm">
                        {offer.fundedBy === 'PLATFORM' ? 'Platform Funded' : 'Partner Funded'}
                      </Badge>
                      <p className="text-xs text-ink-muted mt-1">
                        Used: <strong>{offer.usedCount}</strong> / {offer.usageLimit}
                      </p>
                    </td>
                    <td className="py-3.5 px-5">
                      <Badge variant={offer.isActive ? 'success' : 'neutral'} dot>
                        {offer.isActive ? 'Active' : 'Paused'}
                      </Badge>
                      <p className="text-xs text-ink-muted mt-1">
                        {offer.validFrom} → {offer.validUntil}
                      </p>
                    </td>
                    {canManage && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => openModal(offer)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            isLoading={busyId === offer.id}
                            onClick={async () => {
                              setBusyId(offer.id);
                              await toggleOfferStatus(offer.id);
                              setBusyId(null);
                            }}
                          >
                            {offer.isActive ? 'Pause' : 'Activate'}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(offer)}>
                            <Trash2 className="w-3.5 h-3.5 text-error" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COUPON MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOffer ? 'Edit Promotional Coupon' : 'Create Promotional Coupon'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} isLoading={saving}>Save Coupon</Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError && <div className="p-3 rounded-xl bg-error-soft text-error text-xs font-semibold">{modalError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Coupon Code"
              required
              placeholder="e.g., GRAM50, FESTIVE10"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
            <Input
              label="Campaign Title"
              required
              placeholder="e.g., Welcome ₹50 Off"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Discount Type"
              value={form.discountType}
              options={[
                { label: 'Flat ₹ Discount', value: 'FLAT' },
                { label: 'Percentage % Off', value: 'PERCENTAGE' },
                { label: 'Free Delivery', value: 'FREE_DELIVERY' },
              ]}
              onChange={(e) => setForm({ ...form, discountType: e.target.value as 'FLAT' | 'PERCENTAGE' | 'FREE_DELIVERY' })}
            />
            {form.discountType !== 'FREE_DELIVERY' && (
              <Input
                label={form.discountType === 'FLAT' ? 'Discount Amount (₹)' : 'Discount (%)'}
                type="number"
                value={form.discountInput}
                onChange={(e) => setForm({ ...form, discountInput: e.target.value })}
              />
            )}
            <Input
              label="Minimum Order (₹)"
              type="number"
              value={form.minOrderRs}
              onChange={(e) => setForm({ ...form, minOrderRs: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Vertical Scope"
              value={form.vertical}
              options={[
                { label: 'All Verticals', value: 'ALL' },
                ...verticalConfigs.map((v) => ({ label: v.name, value: v.id })),
              ]}
              onChange={(e) => setForm({ ...form, vertical: e.target.value })}
            />
            <Input
              label="Pincode"
              inputMode="numeric"
              maxLength={6}
              placeholder="All pincodes"
              helperText="Leave empty for every pincode"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/[^0-9]/g, '') })}
            />
            <Select
              label="Funded By"
              value={form.fundedBy}
              options={[
                { label: 'Platform Marketing Budget', value: 'PLATFORM' },
                { label: 'Partner Sponsored', value: 'SELLER' },
              ]}
              onChange={(e) => setForm({ ...form, fundedBy: e.target.value as 'PLATFORM' | 'SELLER' })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Valid From"
              type="date"
              value={form.validFrom}
              onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
            />
            <Input
              label="Valid Until"
              type="date"
              value={form.validUntil}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
            />
            <Input
              label="Total Usage Limit"
              type="number"
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const target = deleteTarget;
          setDeleteTarget(null);
          if (target && (await deleteOffer(target.id))) showToast(`Deleted coupon ${target.code}`);
        }}
        title="Delete Coupon?"
        message={`Permanently remove coupon "${deleteTarget?.code}"?`}
        confirmText="Delete Coupon"
        isDestructive
      />
    </div>
  );
};
