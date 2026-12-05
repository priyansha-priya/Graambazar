import React, { useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { DeliveryPartnerInput, DeliveryPartnerRecord } from '../../types/admin';
import { KPICard } from '../../components/data-display/KPICard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

export const AdminDeliveryFleetView: React.FC = () => {
  const {
    deliveryPartners,
    addDeliveryPartner,
    updateDeliveryPartner,
    deleteDeliveryPartner,
    hasPermission,
    lastApiError,
  } = useAdmin();

  const canManage = hasPermission('DELIVERY_FLEET', 'manage');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryPartnerRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // The server's message is read live from context (adminRequest sets it on a refused save).
  const modalError = formError || (saveFailed ? lastApiError || 'Could not save. Please try again.' : '');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    pincode: '',
    city: '',
    state: '',
    vehicleType: 'BIKE' as DeliveryPartnerRecord['vehicleType'],
    vehicleNumber: '',
    kycVerified: true,
    status: 'AVAILABLE' as DeliveryPartnerRecord['status'],
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const openModal = (partner?: DeliveryPartnerRecord) => {
    if (partner) {
      setEditing(partner);
      setForm({
        name: partner.name,
        phone: partner.phone,
        pincode: partner.pincode ?? partner.villageId ?? '',
        city: partner.city ?? partner.villageName ?? '',
        state: partner.state ?? '',
        vehicleType: partner.vehicleType,
        vehicleNumber: partner.vehicleNumber || '',
        kycVerified: partner.kycVerified,
        status: partner.status,
      });
    } else {
      setEditing(null);
      setForm({
        name: '',
        phone: '',
        pincode: '',
        city: '',
        state: '',
        vehicleType: 'BIKE',
        vehicleNumber: '',
        kycVerified: true,
        status: 'AVAILABLE',
      });
    }
    setFormError('');
    setSaveFailed(false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    if (!/^[1-9][0-9]{5}$/.test(form.pincode.trim()) || !form.city.trim() || !form.state.trim()) {
      setFormError('Enter a six-digit pincode, the city and the state.');
      return;
    }
    const payload: DeliveryPartnerInput = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      pincode: form.pincode.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      vehicleType: form.vehicleType,
      // An empty string clears the number on edit (the server ignores undefined).
      vehicleNumber: form.vehicleNumber.trim(),
      kycVerified: form.kycVerified,
      status: form.status,
    };
    setFormError('');
    setSaving(true);
    const ok = editing ? await updateDeliveryPartner(editing.id, payload) : await addDeliveryPartner(payload);
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    showToast(editing ? `Updated delivery partner ${payload.name}.` : `Registered delivery partner ${payload.name}.`);
    setModalOpen(false);
  };

  const availableCount = deliveryPartners.filter((d) => d.status === 'AVAILABLE').length;
  const onDeliveryCount = deliveryPartners.filter((d) => d.status === 'ON_DELIVERY').length;
  const totalTrips = deliveryPartners.reduce((sum, d) => sum + d.completedDeliveries, 0);

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-black text-ink">Delivery Partners &amp; Fleet</h1>
            <Badge variant="primary">Hybrid Village Logistics</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Manage shared Tazgo village riders alongside partner-managed delivery for inter-village &amp; peak-hour fulfillment.
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => openModal()}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Add Delivery Partner
          </Button>
        )}
      </div>

      {toastMsg && (
        <div className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Registered Riders"
          value={deliveryPartners.length}
          helperText="Shared village fleet roster"
          icon={<Bike className="w-5 h-5" />}
          iconBgClass="bg-brand-soft text-brand-ink"
        />
        <KPICard
          title="Online & Available"
          value={availableCount}
          helperText="Ready for instant dispatch"
          icon={<CheckCircle2 className="w-5 h-5" />}
          iconBgClass="bg-info-soft text-info"
        />
        <KPICard
          title="Active On-Delivery"
          value={onDeliveryCount}
          helperText="En route to village landmarks"
          icon={<Truck className="w-5 h-5" />}
          iconBgClass="bg-warning-soft text-warning"
        />
        <KPICard
          title="Completed Deliveries"
          value={totalTrips}
          helperText="4.8 ★ avg rider rating"
          icon={<ShieldCheck className="w-5 h-5" />}
          iconBgClass="bg-purple-100 dark:bg-purple-500/15 text-violet-600 dark:text-violet-300"
        />
      </div>

      {/* Fleet Table */}
      <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-page text-ink-muted uppercase font-semibold border-b border-line">
              <tr>
                <th className="py-3.5 px-4">Partner Details</th>
                <th className="py-3.5 px-4">Base Village</th>
                <th className="py-3.5 px-4">Vehicle</th>
                <th className="py-3.5 px-4">KYC</th>
                <th className="py-3.5 px-4">Trips &amp; Rating</th>
                <th className="py-3.5 px-4">Status</th>
                {canManage && <th className="py-3.5 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {deliveryPartners.map((d) => (
                <tr key={d.id} className="hover:bg-page/80">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-ink">{d.name}</p>
                    <p className="text-[11px] text-ink-muted">{d.phone}</p>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-ink" />
                      {[d.city || d.villageName, d.pincode || d.villageId].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-ink">{d.vehicleType.replace('_', '-')}</p>
                    <p className="text-[11px] text-ink-muted font-mono">{d.vehicleNumber || 'Non-motorized'}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={d.kycVerified ? 'success' : 'warning'} size="sm">
                      {d.kycVerified ? 'Aadhaar Verified' : 'Pending KYC'}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-ink">{d.completedDeliveries}</span> trips &middot; ★ {d.rating}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge
                      variant={
                        d.status === 'AVAILABLE'
                          ? 'success'
                          : d.status === 'ON_DELIVERY'
                          ? 'info'
                          : d.status === 'OFFLINE'
                          ? 'neutral'
                          : 'error'
                      }
                      size="sm"
                      dot
                    >
                      {d.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  {canManage && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openModal(d)}>
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteId(d.id)}>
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Delivery Partner' : 'Register Delivery Partner'}
        size="md"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Rajesh Verma"
              required
            />
            <Input
              label="Mobile Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98388 XXXXX"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Pincode"
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/[^0-9]/g, '') })}
              placeholder="481776"
              required
            />
            <Input
              label="City / Town"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
            <Input
              label="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Vehicle Type"
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value as DeliveryPartnerRecord['vehicleType'] })}
              options={[
                { value: 'BIKE', label: 'Two-Wheeler Bike' },
                { value: 'E_RICKSHAW', label: 'Village E-Rickshaw (Bulk)' },
                { value: 'CYCLE', label: 'Bicycle (Local Short Drop)' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Vehicle Number (Optional)"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
              placeholder="UP-35-XX-0000"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Operational Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as DeliveryPartnerRecord['status'] })}
              options={[
                { value: 'AVAILABLE', label: 'Available' },
                { value: 'ON_DELIVERY', label: 'On Delivery' },
                { value: 'OFFLINE', label: 'Offline' },
                { value: 'SUSPENDED', label: 'Suspended' },
              ]}
            />
          </div>
          <label className="flex items-center justify-between p-3 rounded-xl bg-page border border-line text-xs cursor-pointer">
            <span className="font-semibold text-ink">Aadhaar &amp; Local Address KYC Verified</span>
            <input
              type="checkbox"
              checked={form.kycVerified}
              onChange={(e) => setForm({ ...form, kycVerified: e.target.checked })}
              className="w-4 h-4 accent-brand"
            />
          </label>
          {modalError && (
            <p role="alert" className="text-xs text-error-ink bg-error-soft border border-error-line rounded-xl px-3 py-2">
              {modalError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" size="sm" type="button" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={saving}>
              {editing ? 'Update Partner' : 'Register Partner'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            void deleteDeliveryPartner(deleteId).then((ok) =>
              showToast(ok ? 'Removed delivery partner from fleet.' : 'Could not remove the partner (see the message above).')
            );
          }
          setDeleteId(null);
        }}
        title="Remove Delivery Partner?"
        message="This removes the rider from the active Tazgo village fleet directory."
        confirmText="Remove"
        isDestructive
      />
    </div>
  );
};
