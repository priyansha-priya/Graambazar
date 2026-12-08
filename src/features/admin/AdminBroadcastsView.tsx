import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import {
  Bell,
  CheckCircle2,
  Megaphone,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { useEngagement } from './queries/useEngagement';
import { BroadcastMessageRecord } from '../../types/admin';
import { KPICard } from '../../components/data-display/KPICard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';

const AUDIENCE_LABELS: Record<BroadcastMessageRecord['audience'], string> = {
  ALL_CUSTOMERS: 'All customers',
  ALL_SELLERS: 'All Partners',
  AREA_CUSTOMERS: 'Customers in a pincode',
  AREA_SELLERS: 'Partners in a pincode',
};
const CHANNEL_LABELS: Record<BroadcastMessageRecord['channel'], string> = {
  APP_PUSH: 'App push',
  WHATSAPP: 'WhatsApp',
  SMS: 'SMS',
  ALL: 'All channels',
};
const CONFIRM_AUDIENCE: Record<BroadcastMessageRecord['audience'], string> = {
  ALL_CUSTOMERS: 'all customers',
  ALL_SELLERS: 'all Partners',
  AREA_CUSTOMERS: 'customers in pincode',
  AREA_SELLERS: 'Partners in pincode',
};
const pushesOn = (channel: BroadcastMessageRecord['channel']) => channel === 'APP_PUSH' || channel === 'ALL';
const isArea = (audience: BroadcastMessageRecord['audience']) => audience === 'AREA_CUSTOMERS' || audience === 'AREA_SELLERS';
const EMPTY_FORM = {
  title: '',
  message: '',
  channel: 'APP_PUSH' as BroadcastMessageRecord['channel'],
  audience: 'ALL_CUSTOMERS' as BroadcastMessageRecord['audience'],
  targetPincode: '',
  priority: 'NORMAL' as BroadcastMessageRecord['priority'],
  status: 'SENT' as 'SENT' | 'SCHEDULED',
  scheduledFor: '',
};

export const AdminBroadcastsView: React.FC = () => {
  const { hasPermission } = useAdmin();
  const { broadcasts, sendBroadcast, deleteBroadcast } = useEngagement();
  const queryClient = useQueryClient();
  const canManage = hasPermission('BROADCASTS', 'manage');
  const [confirmSend, setConfirmSend] = useState(false);
  const [sending, setSending] = useState(false);

  const [composeOpen, setComposeOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const pincodeValid = !isArea(form.audience) || /^[1-9]\d{5}$/.test(form.targetPincode);
  const willPush = form.status === 'SENT' && pushesOn(form.channel);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const save = async () => {
    if (sending) return;
    setSending(true);
    try {
      const saved = await sendBroadcast({
        title: form.title.trim(),
        message: form.message.trim(),
        channel: form.channel,
        audience: form.audience,
        targetVillage: isArea(form.audience) ? form.targetPincode : 'ALL',
        targetPincode: isArea(form.audience) ? form.targetPincode : undefined,
        priority: form.priority,
        estimatedReach: 0,
        status: form.status,
        scheduledFor: form.status === 'SCHEDULED' && form.scheduledFor ? new Date(form.scheduledFor).toISOString() : undefined,
      });
      if (!saved) return;
      setConfirmSend(false);
      setComposeOpen(false);
      setForm(EMPTY_FORM);
      if (willPush) {
        showToast('Sending now. Reach and delivered counts update in a few seconds.');
        // The server sends in the background, then writes the real counts: load them again.
        for (const delay of [5000, 15000]) {
          window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: queryKeys.adminEngagement }), delay);
        }
      } else {
        showToast(form.status === 'SCHEDULED' ? 'Scheduled broadcast saved.' : 'Broadcast saved.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim() || !pincodeValid) return;
    if (form.status === 'SCHEDULED' && !form.scheduledFor) return;
    // A push reaches real phones at once: ask first.
    if (willPush) setConfirmSend(true);
    else void save();
  };

  const totalDelivered = broadcasts.reduce((sum, b) => sum + b.deliveredCount, 0);

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header */}
      <div className="bg-card rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-black text-ink">Broadcasts &amp; Notifications</h1>
            <Badge variant="primary">App push</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            App push reaches customers and Partners who turned on notifications. WhatsApp, SMS and scheduled sending are not connected yet.
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setComposeOpen(true)}
            leftIcon={<Send className="w-3.5 h-3.5" />}
          >
            Compose Broadcast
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Total Campaigns"
          value={broadcasts.length}
          helperText="Sent & scheduled records"
          icon={<Megaphone className="w-5 h-5" />}
          iconBgClass="bg-brand-soft text-brand-ink"
        />
        <KPICard
          title="Messages Delivered"
          value={totalDelivered.toLocaleString('en-IN')}
          helperText="Reported by the server"
          icon={<Users className="w-5 h-5" />}
          iconBgClass="bg-info-soft text-info"
        />
        <KPICard
          title="Scheduled Upcoming"
          value={broadcasts.filter((b) => b.status === 'SCHEDULED').length}
          helperText="Scheduled records"
          icon={<Bell className="w-5 h-5" />}
          iconBgClass="bg-warning-soft text-warning"
        />
      </div>

      {/* Broadcast History */}
      <div className="bg-card rounded-2xl border border-line shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-page text-ink-muted uppercase font-semibold border-b border-line">
              <tr>
                <th className="py-3.5 px-4">Announcement</th>
                <th className="py-3.5 px-4">Channel &amp; Audience</th>
                <th className="py-3.5 px-4">Target Location</th>
                <th className="py-3.5 px-4">Reach / Delivered</th>
                <th className="py-3.5 px-4">Status</th>
                {canManage && <th className="py-3.5 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {broadcasts.map((b) => (
                <tr key={b.id} className="hover:bg-page/80">
                  <td className="py-3.5 px-4 max-w-md">
                    <p className="font-bold text-ink">{b.title}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5 line-clamp-2">{b.message}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-ink">{CHANNEL_LABELS[b.channel] ?? b.channel}</p>
                    <p className="text-xs text-ink-muted">{AUDIENCE_LABELS[b.audience] ?? b.audience}</p>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-ink">{b.targetVillage === 'ALL' ? 'All locations' : b.targetVillage}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-ink">
                      {b.deliveredCount} / {b.estimatedReach}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge
                      variant={b.status === 'SENT' ? 'success' : 'warning'}
                      size="sm"
                      dot
                    >
                    {b.status === 'SENT' ? (pushesOn(b.channel) ? 'SENT' : 'RECORDED') : b.status}
                    </Badge>
                  </td>
                  {canManage && (
                    <td className="py-3.5 px-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDeleteId(b.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-error" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {broadcasts.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="px-4 py-10 text-center text-sm text-ink-muted">
                    No broadcast records are available from the server yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compose Broadcast Modal */}
      <Modal
        isOpen={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="New broadcast"
        description="App push goes at once to everyone in the audience who turned on notifications. WhatsApp and SMS are not connected yet; scheduled broadcasts are saved only."
        size="md"
      >
        <form onSubmit={handleDispatch} className="space-y-4 text-left">
          <Input
            label="Headline"
            placeholder="e.g. Heavy Rain Alert: Slight Delivery Delays in Rampur"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-ink block mb-1.5">
              Message Content *
            </label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write a clear notice for customers or partners..."
              className="w-full p-3 text-xs border border-line rounded-xl focus:outline-none focus:border-brand"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Channel"
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value as BroadcastMessageRecord['channel'] })}
              options={[
                { value: 'APP_PUSH', label: 'App push' },
                { value: 'WHATSAPP', label: 'WhatsApp (not connected)' },
                { value: 'SMS', label: 'SMS (not connected)' },
                { value: 'ALL', label: 'All channels (push only for now)' },
              ]}
            />
            <Select
              label="Target Audience"
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value as BroadcastMessageRecord['audience'] })}
              options={(Object.keys(AUDIENCE_LABELS) as BroadcastMessageRecord['audience'][]).map((value) => ({ value, label: AUDIENCE_LABELS[value] }))}
            />
          </div>
          {isArea(form.audience) && (
            <Input
              label="Pincode"
              inputMode="numeric"
              maxLength={6}
              placeholder="411021"
              value={form.targetPincode}
              onChange={(e) => setForm({ ...form, targetPincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
              helperText={form.audience === 'AREA_CUSTOMERS' ? 'Customers with a saved address in this pincode.' : 'Partners whose store is in, or delivers to, this pincode.'}
              error={form.targetPincode && !pincodeValid ? 'Enter a 6-digit pincode.' : undefined}
              required
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="When"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'SENT' | 'SCHEDULED' })}
              options={[
                { value: 'SENT', label: pushesOn(form.channel) ? 'Send now' : 'Save now' },
                { value: 'SCHEDULED', label: 'Schedule (saved only)' },
              ]}
            />
            {form.status === 'SCHEDULED' && (
              <Input
                label="Send at"
                type="datetime-local"
                value={form.scheduledFor}
                onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
                required
              />
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" size="sm" type="button" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={sending || !pincodeValid} leftIcon={<Send className="w-3.5 h-3.5" />}>
              {willPush ? 'Send broadcast' : form.status === 'SCHEDULED' ? 'Save scheduled' : 'Save broadcast'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmSend}
        onClose={() => setConfirmSend(false)}
        onConfirm={() => void save()}
        title="Send this notification now?"
        message={`"${form.title.trim()}" goes to ${CONFIRM_AUDIENCE[form.audience]}${isArea(form.audience) ? ` ${form.targetPincode}` : ''} who turned on notifications. It can’t be taken back.`}
        confirmText="Send now"
        isLoading={sending}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            if (await deleteBroadcast(deleteId)) {
              showToast('Removed broadcast record.');
              setDeleteId(null);
            }
          }
        }}
        title="Delete Broadcast Record?"
        message="This removes the announcement from your broadcast history log."
        confirmText="Delete"
        isDestructive
      />
    </div>
  );
};
