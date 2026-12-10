import React, { useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Edit3,
  Link2,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useAdminFleet } from './queries/useAdminOps';
import { DeliveryPartnerInput, DeliveryPartnerRecord } from '../../types/admin';
import { KPICard } from '../../components/data-display/KPICard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { PageHeader } from '../../components/layout/PageHeader';
import { TopNotice } from '../../components/feedback/TopNotice';

/** "4 min ago" style age of the rider's last location. */
function lastSeen(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.round(hours / 24)} days ago`;
}

export const AdminDeliveryFleetView: React.FC = () => {
  const {
    hasPermission,
    lastApiError,
  } = useAdmin();
  const { deliveryPartners, addDeliveryPartner, updateDeliveryPartner, deleteDeliveryPartner, linkRiderAccount } = useAdminFleet();
  const [linking, setLinking] = useState<DeliveryPartnerRecord | null>(null);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkFailed, setLinkFailed] = useState(false);
  const [linkSaving, setLinkSaving] = useState(false);

  const canManage = hasPermission('DELIVERY_FLEET', 'manage');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryPartnerRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // The server's message is read live from context (the hook reports it on a refused save).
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

  const openLink = (partner: DeliveryPartnerRecord) => {
    setLinking(partner);
    setLinkEmail('');
    setLinkFailed(false);
  };

  /** Links with the typed email, or unlinks with null. */
  const saveLink = async (email: string | null) => {
    if (!linking) return;
    setLinkFailed(false);
    setLinkSaving(true);
    const ok = await linkRiderAccount(linking.id, email);
    setLinkSaving(false);
    if (!ok) {
      setLinkFailed(true);
      return;
    }
    showToast(email ? `${linking.name} can now sign in to the Rider app.` : `${linking.name} is unlinked from the Rider app.`);
    setLinking(null);
  };

  const availableCount = deliveryPartners.filter((d) => d.status === 'AVAILABLE').length;
  const onDeliveryCount = deliveryPartners.filter((d) => d.status === 'ON_DELIVERY').length;
  const totalTrips = deliveryPartners.reduce((sum, d) => sum + d.completedDeliveries, 0);

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <PageHeader
        title="Delivery fleet"
        description="Tazgo riders and partner-managed delivery for nearby and peak-hour orders."
        actions={
          <>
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
          </>
        }
      />

      {toastMsg && <TopNotice message={toastMsg} onDone={() => setToastMsg(null)} />}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Registered Riders"
          value={deliveryPartners.length}
          helperText="Shared delivery fleet roster"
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
          helperText="En route to delivery addresses"
          icon={<Truck className="w-5 h-5" />}
          iconBgClass="bg-warning-soft text-warning"
        />
        <KPICard
          title="Completed Deliveries"
          value={totalTrips}
          helperText="4.8 ★ avg rider rating"
          icon={<ShieldCheck className="w-5 h-5" />}
          iconBgClass="bg-surface-muted text-ink-muted"
        />
      </div>

      {/* Fleet Table */}
      <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
        <div className="overflow-x-auto scroll-shadow-x">
          <table className="w-full text-xs text-left">
            <thead className="bg-page text-ink-muted uppercase font-semibold border-b border-line">
              <tr>
                <th className="py-3.5 px-4">Partner Details</th>
                <th className="py-3.5 px-4">Base City / Pincode</th>
                <th className="py-3.5 px-4">Vehicle</th>
                <th className="py-3.5 px-4">KYC</th>
                <th className="py-3.5 px-4">Rider app</th>
                <th className="py-3.5 px-4">Trips &amp; Rating</th>
                <th className="py-3.5 px-4">Status</th>
                {canManage && <th className="py-3.5 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {deliveryPartners.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="py-10 px-4 text-center text-ink-muted">
                    No riders yet.{canManage ? ' Add one, then link the account they use in the Rider app.' : ''}
                  </td>
                </tr>
              )}
              {deliveryPartners.map((d) => (
                <tr key={d.id} className="hover:bg-page/80">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-ink">{d.name}</p>
                    <p className="text-xs text-ink-muted">{d.phone}</p>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-ink" />
                      {[d.city || d.villageName, d.pincode || d.villageId].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-ink">{d.vehicleType.replace('_', '-')}</p>
                    <p className="text-xs text-ink-muted font-mono">{d.vehicleNumber || 'Non-motorized'}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={d.kycVerified ? 'success' : 'warning'} size="sm">
                      {d.kycVerified ? 'Aadhaar Verified' : 'Pending KYC'}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={d.appAccountLinked ? 'success' : 'neutral'} size="sm">
                      {d.appAccountLinked ? 'Linked' : 'Not linked'}
                    </Badge>
                    {d.locationUpdatedAt && d.latitude != null && d.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${d.latitude},${d.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 flex items-center gap-1 text-xs text-info underline"
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        Seen {lastSeen(d.locationUpdatedAt)}
                      </a>
                    )}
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
                        <Button variant="ghost" size="sm" onClick={() => openLink(d)} aria-label={`Rider app account for ${d.name}`}>
                          <Link2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openModal(d)} aria-label={`Edit ${d.name}`}>
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteId(d.id)} aria-label={`Remove ${d.name}`}>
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
                { value: 'E_RICKSHAW', label: 'E-Rickshaw (Bulk)' },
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
            <Button variant="primary" size="sm" type="submit" isLoading={saving}>
              {editing ? 'Update Partner' : 'Register Partner'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(linking)} onClose={() => setLinking(null)} title="Rider app account" size="sm">
        {linking && (
          <form
            className="space-y-4 text-left"
            onSubmit={(e) => {
              e.preventDefault();
              if (linkEmail.trim()) void saveLink(linkEmail.trim());
            }}
          >
            <p className="text-xs text-ink-muted">
              {linking.appAccountLinked
                ? `${linking.name} signs in to the Rider app with a linked account. Link another email to switch it, or unlink.`
                : `${linking.name} signs up in the Rider app first. Then enter the email they used.`}
            </p>
            <Input
              label="Account email"
              type="email"
              autoComplete="off"
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
              placeholder="rider@example.com"
              required
            />
            {linkFailed && (
              <p role="alert" className="text-xs text-error-ink bg-error-soft border border-error-line rounded-xl px-3 py-2">
                {lastApiError || 'Could not save. Please try again.'}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              {linking.appAccountLinked && (
                <Button variant="ghost" size="sm" type="button" disabled={linkSaving} onClick={() => void saveLink(null)}>
                  Unlink
                </Button>
              )}
              <Button variant="primary" size="sm" type="submit" isLoading={linkSaving}>
                Link account
              </Button>
            </div>
          </form>
        )}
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
        message="This removes the rider from the active Tazgo delivery fleet directory."
        confirmText="Remove"
        isDestructive
      />
    </div>
  );
};
