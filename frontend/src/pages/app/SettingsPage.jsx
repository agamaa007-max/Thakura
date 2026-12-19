import React, { useCallback, useEffect, useState } from 'react';
import { User, Building2, Users, CreditCard, Shield, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { CURRENCIES, PRICING_PLANS, ROLE_LABELS } from '../../lib/constants.js';
import { formatDate } from '../../lib/formatters.js';
import { Badge, Button, ConfigurationNotice, ErrorState, PageHeader } from '../../components/ui/index.jsx';

export default function SettingsPage() {
  const { api, activeOrg, profile, refreshAccount, can } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('profile');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', job_title: '', timezone: 'UTC' });
  const [orgForm, setOrgForm] = useState({});
  const [prefsForm, setPrefsForm] = useState({});
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('accountant');
  const [subData, setSubData] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        job_title: profile.job_title || '',
        timezone: profile.timezone || 'UTC',
      });
    }
  }, [profile]);

  const loadSettings = useCallback(async () => {
    if (!activeOrg?.id) return;
    setError('');
    try {
      const [sRes, mRes, subRes] = await Promise.all([
        api('/settings'),
        api(`/organizations/${activeOrg.id}/members`),
        api('/settings/subscription'),
      ]);
      setOrgForm(sRes.organization || {});
      setPrefsForm(sRes.settings || {});
      setMembers(mRes.members || []);
      setInvitations(mRes.invitations || []);
      setSubData(subRes);
      if (can.writeFinance) {
        const logRes = await api('/settings/activity-logs').catch(() => ({ items: [] }));
        setLogs(logRes.items || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [api, activeOrg?.id, can.writeFinance]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/me', { method: 'PUT', body: profileForm });
      await refreshAccount();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveOrgSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/settings', {
        method: 'PUT',
        body: {
          organization: {
            name: orgForm.name,
            legal_name: orgForm.legal_name,
            industry: orgForm.industry,
            tax_id: orgForm.tax_id,
            email: orgForm.email,
            phone: orgForm.phone,
            website: orgForm.website,
            address_line1: orgForm.address_line1,
            city: orgForm.city,
            state: orgForm.state,
            postal_code: orgForm.postal_code,
            country: orgForm.country,
            default_currency: orgForm.default_currency,
          },
          settings: {
            date_format: prefsForm.date_format,
            default_tax_rate: Number(prefsForm.default_tax_rate || 0),
            tax_label: prefsForm.tax_label || 'Tax',
            invoice_prefix: prefsForm.invoice_prefix || 'INV-',
            payment_instructions: prefsForm.payment_instructions || '',
            notify_invoice_overdue: Boolean(prefsForm.notify_invoice_overdue),
            notify_bill_approval: Boolean(prefsForm.notify_bill_approval),
            notify_expense_submitted: Boolean(prefsForm.notify_expense_submitted),
            notify_payment_received: Boolean(prefsForm.notify_payment_received),
          },
        },
      });
      await refreshAccount();
      toast.success('Organization settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      const res = await api(`/organizations/${activeOrg.id}/invitations`, {
        method: 'POST',
        body: { email: inviteEmail.trim(), role_key: inviteRole },
      });
      setInviteEmail('');
      if (res.emailDelivery?.sent) toast.success('Invitation sent via email.');
      else toast.warning('Invitation recorded in database. SMTP email not configured.', 'Email Not Sent');
      loadSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeMember = async (memberId) => {
    try {
      await api(`/organizations/${activeOrg.id}/members/${memberId}`, { method: 'DELETE' });
      toast.success('Member removed.');
      loadSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    ['profile', 'Profile', User],
    ['organization', 'Organization & Tax', Building2],
    ['team', 'Team & Roles', Users],
    ['billing', 'Subscription', CreditCard],
    ['security', 'Audit & Security', Shield],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your profile, organization details, currencies, team roles, and subscription." />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map(([key, label, Icon]) => (
          <Button key={key} variant={tab === key ? 'navy' : 'secondary'} size="sm" onClick={() => setTab(key)}>
            <Icon className="w-4 h-4" /> {label}
          </Button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={loadSettings} />}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="card p-6 max-w-2xl space-y-4">
          <h2 className="text-lg font-bold text-navy">Personal Profile</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-base">Full Name</label>
              <input className="input-base" value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Phone</label>
              <input className="input-base" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Job Title</label>
              <input className="input-base" value={profileForm.job_title} onChange={(e) => setProfileForm({ ...profileForm, job_title: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Timezone</label>
              <input className="input-base" value={profileForm.timezone} onChange={(e) => setProfileForm({ ...profileForm, timezone: e.target.value })} />
            </div>
          </div>
          <Button type="submit" loading={saving}>Save Profile</Button>
        </form>
      )}

      {tab === 'organization' && (
        <form onSubmit={saveOrgSettings} className="card p-6 max-w-3xl space-y-5">
          <h2 className="text-lg font-bold text-navy">Organization Profile &amp; Preferences</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-base">Organization Name</label>
              <input className="input-base" disabled={!can.manageOrg} value={orgForm.name || ''} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Tax ID</label>
              <input className="input-base" disabled={!can.manageOrg} value={orgForm.tax_id || ''} onChange={(e) => setOrgForm({ ...orgForm, tax_id: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Default Currency</label>
              <select className="input-base" disabled={!can.manageOrg} value={orgForm.default_currency || 'USD'} onChange={(e) => setOrgForm({ ...orgForm, default_currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Date Format</label>
              <select className="input-base" disabled={!can.manageOrg} value={prefsForm.date_format || 'YYYY-MM-DD'} onChange={(e) => setPrefsForm({ ...prefsForm, date_format: e.target.value })}>
                {['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY', 'MMM D, YYYY'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Invoice Prefix</label>
              <input className="input-base" disabled={!can.manageOrg} value={prefsForm.invoice_prefix || 'INV-'} onChange={(e) => setPrefsForm({ ...prefsForm, invoice_prefix: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Default Tax Rate (%)</label>
              <input type="number" step="0.01" min="0" max="100" className="input-base" disabled={!can.manageOrg} value={prefsForm.default_tax_rate ?? 0} onChange={(e) => setPrefsForm({ ...prefsForm, default_tax_rate: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Default Invoice Payment Instructions</label>
              <textarea className="input-base" rows={3} disabled={!can.manageOrg} value={prefsForm.payment_instructions || ''} onChange={(e) => setPrefsForm({ ...prefsForm, payment_instructions: e.target.value })} />
            </div>
          </div>
          {can.manageOrg ? (
            <Button type="submit" loading={saving}>Save Organization Settings</Button>
          ) : (
            <p className="text-xs text-ink-muted">Only Organization Owners and Administrators can update organization settings.</p>
          )}
        </form>
      )}

      {tab === 'team' && (
        <div className="space-y-5">
          {can.manageOrg && (
            <form onSubmit={sendInvite} className="card p-5 flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <label className="label-base">Invite Team Member Email</label>
                <input type="email" required className="input-base" placeholder="colleague@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
              </div>
              <div className="w-full sm:w-48">
                <label className="label-base">Role</label>
                <select className="input-base" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  {['admin', 'finance_manager', 'accountant', 'employee', 'viewer'].map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
              <Button type="submit"><Plus className="w-4 h-4" /> Invite</Button>
            </form>
          )}
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-navy text-sm">Active Members ({members.length})</div>
            <div className="divide-y divide-slate-100">
              {members.map((m) => (
                <div key={m.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-navy">{m.profiles?.full_name || m.profiles?.email || 'Member'}</p>
                    <p className="text-xs text-ink-muted">{m.profiles?.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info">{ROLE_LABELS[m.role_key] || m.role_key}</Badge>
                    {can.manageOrg && m.role_key !== 'owner' && (
                      <Button variant="ghost" size="sm" onClick={() => removeMember(m.id)} title="Remove member">
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {invitations.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-navy mb-2">Pending Invitations ({invitations.length})</h3>
              <div className="space-y-2">
                {invitations.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between text-sm bg-surface rounded-lg px-3.5 py-2">
                    <span>{inv.email}</span>
                    <Badge status="pending">{ROLE_LABELS[inv.role_key] || inv.role_key}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'billing' && (
        <div className="space-y-5">
          {subData && !subData.billingProviderConfigured && (
            <ConfigurationNotice
              title="Subscription Billing Provider Not Connected"
              message="No payment processor is currently configured, so upgrades cannot be charged or marked paid. Configure STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in backend/.env to enable live billing."
              envVars={['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']}
            />
          )}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="card p-5">
              <p className="text-xs uppercase font-semibold text-ink-muted">Current Plan</p>
              <p className="text-2xl font-bold text-navy capitalize mt-1">{subData?.subscription?.plan_key || 'free'}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs uppercase font-semibold text-ink-muted">Invoices This Month</p>
              <p className="text-2xl font-bold text-brand mt-1 tabular-nums">{subData?.usage?.invoicesThisMonth ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs uppercase font-semibold text-ink-muted">Active Team Members</p>
              <p className="text-2xl font-bold text-navy mt-1 tabular-nums">{subData?.usage?.activeMembers ?? members.length}</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PRICING_PLANS.map((plan) => {
              const isCurrent = (subData?.subscription?.plan_key || 'free') === plan.key;
              return (
                <div key={plan.key} className={`card p-5 ${isCurrent ? 'border-2 border-brand' : ''}`}>
                  <h3 className="font-bold text-navy">{plan.name}</h3>
                  <p className="text-2xl font-extrabold text-navy mt-2 tabular-nums">${plan.priceMonthly}<span className="text-xs font-normal text-ink-muted">/mo</span></p>
                  <p className="text-xs text-ink-muted mt-1">{plan.tagline}</p>
                  <div className="mt-4">
                    {isCurrent ? (
                      <Badge variant="success">Current Plan</Badge>
                    ) : (
                      <Button variant="secondary" size="sm" disabled className="w-full">
                        Billing Not Configured
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-navy">Organization Audit Logs</h2>
            <p className="text-xs text-ink-muted mt-0.5">Recent recorded mutations inside this organization workspace.</p>
          </div>
          {logs.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">No audit log entries visible for your role.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="px-5 py-3 flex items-center justify-between text-xs gap-3">
                  <div>
                    <span className="font-semibold text-navy">{log.action}</span>
                    <span className="text-ink-muted ml-2">({log.entity_type})</span>
                  </div>
                  <span className="text-ink-subtle whitespace-nowrap">{formatDate(log.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
