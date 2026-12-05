/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Plus,
  CheckCircle2,
  Edit3,
  Lock,
  KeyRound,
} from 'lucide-react';
import { useAdmin } from '../../contexts/AdminContext';
import { AdminAreaScope, AdminModuleKey, AdminRole, AdminUser } from '../../types/admin';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_OPS: 'Operations Admin',
  ADMIN_FINANCE: 'Finance & Settlement Admin',
  ADMIN_SUPPORT: 'Support & Disputes Admin',
};

const MODULE_LABELS: { key: AdminModuleKey; label: string }[] = [
  { key: 'DASHBOARD', label: 'Dashboard & Overview' },
  { key: 'ANALYTICS', label: 'Reports & Business Analytics' },
  { key: 'VERTICALS', label: 'Vertical Master' },
  { key: 'MASTER_CATEGORIES', label: 'Masters → Category & Subcategory' },
  { key: 'MASTER_BRANDS', label: 'Masters → Brand' },
  { key: 'MASTER_UNITS', label: 'Masters → Unit & Measurement' },
  { key: 'MASTER_ATTRIBUTES', label: 'Masters → Product Attributes' },
  { key: 'MASTER_VARIANTS', label: 'Masters → Variants & Sizes' },
  { key: 'MASTER_ADDONS', label: 'Masters → Add-ons & Customization' },
  { key: 'MASTER_PACKAGING', label: 'Masters → Packaging' },
  { key: 'MASTER_AVAILABILITY', label: 'Masters → Availability & Stock Config' },
  { key: 'PRODUCTS', label: 'Universal Products & Moderation' },
  { key: 'APPLICATIONS', label: 'Partner Applications & KYC' },
  { key: 'SELLERS', label: 'Partner Directory & Stores' },
  { key: 'SAFETY_QUALITY', label: 'Partner Safety, Quality & Assessments' },
  { key: 'CUSTOMERS', label: 'Customers Directory & Controls' },
  { key: 'SELLER_COVERAGE', label: 'Partner Delivery Coverage' },
  { key: 'ORDERS', label: 'Order Management' },
  { key: 'DELIVERY_FLEET', label: 'Delivery Partners & Fleet' },
  { key: 'OFFERS', label: 'Offers & Coupons' },
  { key: 'CMS_BANNERS', label: 'Home Banners, Featured Shops & CMS' },
  { key: 'REVIEWS', label: 'Reviews & Ratings Moderation' },
  { key: 'BROADCASTS', label: 'Notifications & Village Broadcasts' },
  { key: 'PAYOUTS', label: 'Payments, Refunds & Partner Payouts' },
  { key: 'FEE_RULES', label: 'Commission & Fee Rules' },
  { key: 'POLICIES_TAX', label: 'Tax / GST & Cancellation Policies' },
  { key: 'UDHARI', label: 'Udhari Oversight' },
  { key: 'SUPPORT', label: 'Support & Disputes' },
  { key: 'ROLES', label: 'Admin Users & Roles' },
  { key: 'SETTINGS', label: 'Platform Settings' },
  { key: 'AUDIT_LOGS', label: 'Audit Logs' },
];

/** "Madhya Pradesh / Mandla" lines → area scopes; a line with only a state covers the whole state. */
function parseAreas(text: string): AdminAreaScope[] {
  return text
    .split('\n')
    .map((line) => line.split('/').map((part) => part.trim()))
    .filter(([state]) => Boolean(state))
    .map(([state, city]) => (city ? { state, city } : { state }));
}

const formatAreas = (areas: AdminUser['assignedAreas']) =>
  !areas || areas === 'ALL'
    ? 'All areas'
    : areas.length === 0
    ? 'No areas'
    : areas.map((a) => (a.city ? `${a.city}, ${a.state}` : a.state)).join(' · ');

export const AdminRolesView: React.FC = () => {
  const {
    adminUsers,
    currentAdmin,
    addAdminUser,
    updateAdminUser,
    rolePermissions,
    updateRolePermission,
    lastApiError,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState<'USERS' | 'MATRIX'>('USERS');
  const [selectedRole, setSelectedRole] = useState<AdminRole>('ADMIN_OPS');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'ADMIN_OPS' as AdminRole,
    status: 'ACTIVE' as 'ACTIVE' | 'SUSPENDED',
    allAreas: true,
    areasText: '',
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // The server's message is read live (adminRequest stores it when a save is refused).
  const modalError = formError || (saveFailed ? lastApiError || 'Could not save. Please try again.' : '');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const openModal = (user?: AdminUser) => {
    setFormError('');
    setSaveFailed(false);
    if (user) {
      setEditingUser(user);
      setForm({
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status || 'ACTIVE',
        allAreas: !user.assignedAreas || user.assignedAreas === 'ALL',
        areasText: Array.isArray(user.assignedAreas)
          ? user.assignedAreas.map((a) => (a.city ? `${a.state} / ${a.city}` : a.state)).join('\n')
          : '',
      });
    } else {
      setEditingUser(null);
      setForm({
        name: '',
        email: '',
        phone: '',
        role: 'ADMIN_OPS',
        status: 'ACTIVE',
        allAreas: true,
        areasText: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setFormError('Full name is required.');
      return;
    }
    // Email and phone belong to the linked account: needed only when granting access to a new admin.
    if (!editingUser && (!form.email.trim() || !form.phone.trim())) {
      setFormError('Email and phone number are required.');
      return;
    }
    const areas = parseAreas(form.areasText);
    if (!form.allAreas && areas.length === 0) {
      setFormError('Add at least one state (one per line, optionally "State / City"), or choose all areas.');
      return;
    }
    const assignedAreas: AdminUser['assignedAreas'] = form.allAreas ? 'ALL' : areas;
    setFormError('');
    setSaveFailed(false);
    setSaving(true);
    const ok = editingUser
      ? await updateAdminUser(editingUser.id, {
          name: form.name.trim(),
          role: form.role,
          status: form.status,
          assignedAreas,
        })
      : await addAdminUser({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          role: form.role,
          status: form.status,
          assignedAreas,
        });
    setSaving(false);
    if (!ok) {
      setSaveFailed(true);
      return;
    }
    showToast(editingUser ? `Updated admin profile for ${form.name}` : `Added admin account for ${form.name}`);
    setModalOpen(false);
  };

  const getRoleBadgeVariant = (role: AdminRole) => {
    if (role === 'SUPER_ADMIN') return 'success';
    if (role === 'ADMIN_OPS') return 'info';
    if (role === 'ADMIN_FINANCE') return 'warning';
    return 'neutral';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-brand-ink" />
            Admin Users & Role Permissions (RBAC)
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Manage platform operator accounts, village scopes, and module-level View / Manage / Approve / Export privileges.
          </p>
        </div>

        <Button variant="primary" size="md" onClick={() => openModal()} leftIcon={<Plus className="w-4 h-4" />}>
          Add Admin User
        </Button>
      </div>

      {toastMsg && (
        <div className="bg-success-soft border border-success-line text-success-ink px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Active Operator Banner */}
      <div className="bg-card rounded-2xl border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-soft text-brand-ink font-bold flex items-center justify-center text-sm">
            {currentAdmin.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-xs text-ink-muted font-medium">Currently Logged In As</p>
            <p className="text-sm font-bold text-ink">
              {currentAdmin.name}{' '}
              <span className="ml-1.5">
                <Badge variant={getRoleBadgeVariant(currentAdmin.role)} size="sm">
                  {ROLE_LABELS[currentAdmin.role]}
                </Badge>
              </span>
            </p>
          </div>
        </div>
        <p className="text-xs text-ink-muted max-w-md">
          Tip: Click <strong>Impersonate / Switch</strong> on any active admin below to test live RBAC sidebar filtering and action controls.
        </p>
      </div>

      <div className="bg-card rounded-2xl border border-line p-4 shadow-xs">
        <Tabs
          variant="underline"
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as 'USERS' | 'MATRIX')}
          tabs={[
            { id: 'USERS', label: 'Admin Profiles', icon: <Users className="w-4 h-4" />, count: adminUsers.length },
            { id: 'MATRIX', label: 'Role Permission Matrix', icon: <KeyRound className="w-4 h-4" /> },
          ]}
        />
      </div>

      {activeTab === 'USERS' && (
        <div className="bg-card rounded-2xl border border-line overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-page border-b border-line text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <th className="py-3.5 px-5">Admin Profile</th>
                  <th className="py-3.5 px-5">Assigned Role</th>
                  <th className="py-3.5 px-5">Area Scope</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {adminUsers.map((user) => {
                  const isCurrent = user.id === currentAdmin.id;
                  const scopeLabel = formatAreas(user.assignedAreas);
                  return (
                    <tr key={user.id} className="hover:bg-page transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-surface-muted text-ink font-bold flex items-center justify-center text-xs">
                            {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-ink flex items-center gap-2">
                              {user.name}
                              {isCurrent && <Badge variant="success" size="sm">Active Session</Badge>}
                            </p>
                            <p className="text-xs text-ink-muted">{user.email} • {user.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant={getRoleBadgeVariant(user.role)}>{ROLE_LABELS[user.role]}</Badge>
                      </td>
                      <td className="py-3.5 px-5 text-xs font-medium text-ink-muted">{scopeLabel}</td>
                      <td className="py-3.5 px-5">
                        <Badge variant={(user.status || 'ACTIVE') === 'ACTIVE' ? 'success' : 'error'} dot>
                          {user.status || 'ACTIVE'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => openModal(user)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'MATRIX' && (
        <div className="bg-card rounded-2xl border border-line p-5 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['SUPER_ADMIN', 'ADMIN_OPS', 'ADMIN_FINANCE', 'ADMIN_SUPPORT'] as AdminRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    selectedRole === role
                      ? 'bg-brand text-white shadow-xs'
                      : 'bg-surface-muted text-ink-muted hover:bg-line'
                  }`}
                >
                  {ROLE_LABELS[role]}
                </button>
              ))}
            </div>
            {selectedRole === 'SUPER_ADMIN' && (
              <span className="text-xs font-semibold text-brand-ink bg-brand-soft px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Super Admin has immutable full access
              </span>
            )}
          </div>

          <div className="overflow-x-auto border border-line rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-page border-b border-line text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <th className="py-3 px-4">Admin Module</th>
                  <th className="py-3 px-4 text-center">View</th>
                  <th className="py-3 px-4 text-center">Create / Edit</th>
                  <th className="py-3 px-4 text-center">Approve / Refund</th>
                  <th className="py-3 px-4 text-center">Export CSV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {MODULE_LABELS.map((mod) => {
                  const perms = rolePermissions[selectedRole][mod.key];
                  const isSuper = selectedRole === 'SUPER_ADMIN';
                  return (
                    <tr key={mod.key} className="hover:bg-page">
                      <td className="py-3 px-4 font-semibold text-ink">{mod.label}</td>
                      {(['view', 'manage', 'approve', 'export'] as const).map((permKey) => (
                        <td key={permKey} className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            disabled={isSuper}
                            checked={Boolean(perms?.[permKey])}
                            onChange={(e) => updateRolePermission(selectedRole, mod.key, permKey, e.target.checked)}
                            className="w-4 h-4 accent-brand cursor-pointer disabled:cursor-not-allowed"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT ADMIN MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Edit Admin Profile' : 'Create Admin Account'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => void handleSave()} isLoading={saving}>Save Account</Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError && (
            <div role="alert" className="p-3 rounded-xl bg-error-soft text-error-ink text-xs font-semibold">{modalError}</div>
          )}
          {!editingUser && (
            <p className="text-xs text-ink-muted">
              The person must already have a Tazgo account with this email; admin access is added to that account.
            </p>
          )}
          <Input
            label="Full Name"
            required
            placeholder="e.g., Meena Verma"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Work Email"
              required
              type="email"
              placeholder="name@tazgo.local"
              value={form.email}
              disabled={Boolean(editingUser)}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Phone Number"
              required
              placeholder="+91 98111 22244"
              value={form.phone}
              disabled={Boolean(editingUser)}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.allAreas}
                onChange={(e) => setForm({ ...form, allAreas: e.target.checked })}
                className="w-4 h-4 accent-brand"
              />
              Works in all areas
            </label>
            {!form.allAreas && (
              <div>
                <label htmlFor="admin-areas" className="block text-xs font-semibold text-ink mb-1.5">
                  States and cities (one per line)
                </label>
                <textarea
                  id="admin-areas"
                  rows={3}
                  value={form.areasText}
                  onChange={(e) => setForm({ ...form, areasText: e.target.value })}
                  placeholder={'Madhya Pradesh / Mandla\nUttar Pradesh'}
                  className="w-full rounded-xl border border-line bg-page px-3 py-2 text-sm text-ink placeholder-ink-subtle focus:outline-none focus:border-brand"
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Role"
              value={form.role}
              options={(Object.keys(ROLE_LABELS) as AdminRole[]).map((r) => ({
                label: ROLE_LABELS[r],
                value: r,
              }))}
              onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })}
            />
            <Select
              label="Account Status"
              value={form.status}
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Suspended', value: 'SUSPENDED' },
              ]}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'ACTIVE' | 'SUSPENDED' })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
