/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  ShieldAlert,
  Phone,
  Truck,
  Store,
  AlertTriangle,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useEngagement } from './queries/useEngagement';
import { useCatalogMasters } from './queries/useCatalogMasters';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { VerticalBadge } from './components/VerticalBadge';
import { PageHeader } from '../../components/layout/PageHeader';

export const AdminSettingsView: React.FC = () => {
  const {
    resetAdminData,
    hasPermission,
  } = useAdmin();
  const { platformSettings, updatePlatformSettings, isLoaded } = useEngagement();
  const { verticalConfigs } = useCatalogMasters();

  const canManage = hasPermission('SETTINGS', 'manage');
  const [form, setForm] = useState(platformSettings);
  // The form starts from the defaults when the data is not loaded yet: take the real settings once they arrive
  // (only on that first load, so a cache update never overwrites what the admin is typing).
  useEffect(() => {
    if (isLoaded) setForm(platformSettings);
  }, [isLoaded]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleSave = () => {
    updatePlatformSettings(form);
    showToast('Platform settings saved and logged to audit trail.');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Platform settings"
        description="Marketplace name, support helplines, delivery times and maintenance mode."
        actions={
          <>
            {canManage && (
              <div className="flex items-center gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setResetConfirmOpen(true)}
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  Reset Demo Data
                </Button>
                <Button variant="primary" size="sm" onClick={handleSave} disabled={!isLoaded} leftIcon={<Save className="w-4 h-4" />}>
                  Save Settings
                </Button>
              </div>
            )}
          </>
        }
      />

      {toastMsg && (
        <div className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Marketplace Identity & Helplines */}
        <div className="bg-card rounded-2xl border border-line p-6 space-y-4 shadow-xs">
          <h3 className="text-base font-bold text-ink flex items-center gap-2 border-b border-line pb-3">
            <Phone className="w-4 h-4 text-brand-ink" />
            Marketplace Branding & Support Desk
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Platform Name"
              disabled={!canManage}
              value={form.platformName}
              onChange={(e) => setForm({ ...form, platformName: e.target.value })}
            />
            <Input
              label="Tagline"
              disabled={!canManage}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Customer Helpline Phone"
              disabled={!canManage}
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
            />
            <Input
              label="WhatsApp Support Number"
              disabled={!canManage}
              value={form.whatsappSupport}
              onChange={(e) => setForm({ ...form, whatsappSupport: e.target.value })}
            />
          </div>
          <Input
            label="Support Email"
            type="email"
            disabled={!canManage}
            value={form.supportEmail}
            placeholder="support@tazgo.in"
            onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
          />
        </div>

        {/* Fulfillment & SLA Controls */}
        <div className="bg-card rounded-2xl border border-line p-6 space-y-4 shadow-xs">
          <h3 className="text-base font-bold text-ink flex items-center gap-2 border-b border-line pb-3">
            <Truck className="w-4 h-4 text-brand-ink" />
            Fulfillment Defaults & Operational SLAs
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Auto-Cancel Unaccepted Orders (mins)"
              type="number"
              disabled={!canManage}
              value={String(form.autoCancelUnacceptedMins)}
              onChange={(e) =>
                setForm({ ...form, autoCancelUnacceptedMins: Math.max(5, parseInt(e.target.value, 10) || 15) })
              }
            />
            <Input
              label="Food Prep SLA Alert Threshold (mins)"
              type="number"
              disabled={!canManage}
              value={String(form.foodPrepSlaMins)}
              onChange={(e) =>
                setForm({ ...form, foodPrepSlaMins: Math.max(10, parseInt(e.target.value, 10) || 35) })
              }
            />
          </div>
          <div className="space-y-2.5 pt-1">
            <label className="flex items-center justify-between p-3 rounded-xl bg-page border border-line cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Partner-Managed Home Delivery</p>
                <p className="text-xs text-ink-muted">Enable home delivery option by default for newly approved stores</p>
              </div>
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.defaultDeliveryEnabled}
                onChange={(e) => setForm({ ...form, defaultDeliveryEnabled: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-page border border-line cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Store Pickup Mode</p>
                <p className="text-xs text-ink-muted">Allow buyers to pick up orders directly from local shop counters</p>
              </div>
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.defaultPickupEnabled}
                onChange={(e) => setForm({ ...form, defaultPickupEnabled: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-page border border-line cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Multi-Vertical Partner Support</p>
                <p className="text-xs text-ink-muted">Allow a local shop to list across multiple verticals (e.g. Hardware + Electronics)</p>
              </div>
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.allowMultiVerticalSellers}
                onChange={(e) => setForm({ ...form, allowMultiVerticalSellers: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
            </label>
          </div>
        </div>

        {/* Vertical KYC Policy Matrix (Read Summary) */}
        <div className="bg-card rounded-2xl border border-line p-6 space-y-4 shadow-xs">
          <h3 className="text-base font-bold text-ink flex items-center gap-2 border-b border-line pb-3">
            <Store className="w-4 h-4 text-brand-ink" />
            Active Vertical Compliance & KYC Rules
          </h3>
          <div className="space-y-2.5">
            {verticalConfigs.map((v) => (
              <div
                key={v.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-page border border-line"
              >
                <div className="flex items-center gap-2">
                  <VerticalBadge vertical={v.id} />
                  <span className="text-xs font-semibold text-ink-muted">{v.fulfillmentWorkflow}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {v.requiredKycDocs.map((doc) => (
                    <Badge key={doc} variant="neutral" size="sm">
                      {doc}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance & Emergency Controls */}
        <div className="bg-card rounded-2xl border border-line p-6 space-y-4 shadow-xs">
          <h3 className="text-base font-bold text-ink flex items-center gap-2 border-b border-line pb-3">
            <ShieldAlert className="w-4 h-4 text-warning" />
            Maintenance Mode & System Safety
          </h3>
          <label className="flex items-center justify-between p-4 rounded-xl bg-warning-soft border border-warning-line cursor-pointer">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-warning-ink">Enable Marketplace Maintenance Banner</p>
                <p className="text-xs text-warning mt-0.5">
                  Temporarily pauses new buyer checkout while keeping Admin Panel accessible.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!canManage}
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              className="w-5 h-5 accent-warning"
            />
          </label>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-ink block mb-1.5">
              Maintenance Notice Message
            </label>
            <textarea
              rows={3}
              disabled={!canManage}
              value={form.maintenanceMessage}
              onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })}
              className="w-full p-3 text-base sm:text-sm border border-line rounded-xl focus:outline-none focus:border-brand disabled:bg-page"
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetAdminData();
          setResetConfirmOpen(false);
          showToast('All Admin master data has been restored to default seed state.');
        }}
        title="Reset All Admin Demo Data?"
        message="This will clear local changes across all 13 Admin Masters and restore the initial multi-vertical marketplace seed dataset."
        confirmText="Reset Data"
        isDestructive
      />
    </div>
  );
};
