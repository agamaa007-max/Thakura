import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Users, Plus, Search, Archive, RotateCcw, Edit2, Eye } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { CURRENCIES } from '../../lib/constants.js';
import { formatCurrency, formatDate } from '../../lib/formatters.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  SkeletonRows,
} from '../../components/ui/index.jsx';

const emptyForm = (isCustomer, currency = 'USD') => ({
  name: '',
  contact_name: '',
  email: '',
  phone: '',
  tax_id: '',
  payment_terms_days: 30,
  currency,
  notes: '',
  ...(isCustomer
    ? { billing_address_line1: '', billing_city: '', billing_state: '', billing_postal_code: '', billing_country: '' }
    : { website: '', address_line1: '', city: '', state: '', postal_code: '', country: '' }),
});

function PartyManager({ mode }) {
  const isCustomer = mode === 'customer';
  const endpoint = isCustomer ? '/customers' : '/vendors';
  const label = isCustomer ? 'Customer' : 'Vendor';
  const plural = isCustomer ? 'Customers' : 'Vendors';
  const Icon = isCustomer ? Users : Building2;

  const { api, activeOrg, can } = useAuth();
  const toast = useToast();
  const currency = activeOrg?.default_currency || 'USD';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm(isCustomer, currency));
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ status: statusFilter, search }).toString();
      const res = await api(`${endpoint}?${qs}`);
      setItems(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, endpoint, statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(isCustomer, currency));
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ ...emptyForm(isCustomer, currency), ...item, tax_id: item.tax_id === '••••••' ? '' : (item.tax_id || '') });
    setModalOpen(true);
  };

  const openDetail = async (item) => {
    try {
      const res = await api(`${endpoint}/${item.id}`);
      setDetail(res);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error(`${label} name is required.`);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`${endpoint}/${editing.id}`, { method: 'PUT', body: form });
        toast.success(`${label} updated.`);
      } else {
        await api(endpoint, { method: 'POST', body: form });
        toast.success(`${label} created.`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (item) => {
    const next = item.status === 'active' ? 'archived' : 'active';
    try {
      await api(`${endpoint}/${item.id}/archive`, { method: 'PATCH', body: { status: next } });
      toast.success(`${item.name} marked ${next}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={plural}
        subtitle={`Manage ${plural.toLowerCase()}, contact information, payment terms, and outstanding balances.`}
        actions={
          can.writeFinance && (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="w-4 h-4" /> Add {label}
            </Button>
          )
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input-base pl-9"
            placeholder={`Search ${plural.toLowerCase()} by name, email, or contact...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input-base sm:w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} cols={5} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Icon}
              title={`No ${plural.toLowerCase()} found`}
              description={`Add your first ${label.toLowerCase()} to start tracking ${isCustomer ? 'invoices and receivables' : 'bills and payables'}.`}
              action={can.writeFinance && <Button onClick={openCreate}><Plus className="w-4 h-4" /> Add {label}</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">{label}</th>
                    <th className="text-left px-4 py-3 font-semibold">Contact</th>
                    <th className="text-right px-4 py-3 font-semibold">{isCustomer ? 'Total Billed' : 'Total Volume'}</th>
                    <th className="text-right px-4 py-3 font-semibold">Outstanding</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy">{item.name}</p>
                        <p className="text-xs text-ink-muted">{item.email || 'No email'} · Net {item.payment_terms_days}</p>
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted">
                        <p>{item.contact_name || '—'}</p>
                        <p className="text-xs">{item.phone || ''}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-medium">{formatCurrency(item.total_amount, item.currency)}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-bold text-navy">{formatCurrency(item.outstanding_balance, item.currency)}</td>
                      <td className="px-4 py-3.5"><Badge status={item.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openDetail(item)} title="View profile"><Eye className="w-4 h-4" /></Button>
                          {can.writeFinance && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => openEdit(item)} title="Edit"><Edit2 className="w-4 h-4" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => toggleArchive(item)} title={item.status === 'active' ? 'Archive' : 'Restore'}>
                                {item.status === 'active' ? <Archive className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`${editing ? 'Edit' : 'Add'} ${label}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-base">{label} Name *</label>
              <input className="input-base" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Contact Name</label>
              <input className="input-base" value={form.contact_name || ''} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Email</label>
              <input type="email" className="input-base" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Phone</label>
              <input className="input-base" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Tax ID (Optional)</label>
              <input className="input-base" value={form.tax_id || ''} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Payment Terms (Days)</label>
              <input type="number" min="0" max="365" className="input-base" value={form.payment_terms_days} onChange={(e) => setForm({ ...form, payment_terms_days: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label-base">Currency</label>
              <select className="input-base" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Address Line 1</label>
              <input
                className="input-base"
                value={isCustomer ? (form.billing_address_line1 || '') : (form.address_line1 || '')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [isCustomer ? 'billing_address_line1' : 'address_line1']: e.target.value,
                  })
                }
              />
            </div>
            <div>
              <label className="label-base">City</label>
              <input
                className="input-base"
                value={isCustomer ? (form.billing_city || '') : (form.city || '')}
                onChange={(e) => setForm({ ...form, [isCustomer ? 'billing_city' : 'city']: e.target.value })}
              />
            </div>
            <div>
              <label className="label-base">Country</label>
              <input
                className="input-base"
                value={isCustomer ? (form.billing_country || '') : (form.country || '')}
                onChange={(e) => setForm({ ...form, [isCustomer ? 'billing_country' : 'country']: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Notes</label>
              <textarea className="input-base" rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save {label}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.item?.name || label} subtitle={`${label} Financial Profile`} size="xl">
        {detail && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-3 gap-3 text-sm bg-surface rounded-xl p-4">
              <div><p className="text-xs text-ink-muted">Email</p><p className="font-medium">{detail.item.email || '—'}</p></div>
              <div><p className="text-xs text-ink-muted">Phone</p><p className="font-medium">{detail.item.phone || '—'}</p></div>
              <div><p className="text-xs text-ink-muted">Tax ID</p><p className="font-medium">{detail.item.tax_id || '—'}</p></div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-navy mb-2">{isCustomer ? 'Invoices' : 'Bills'} ({detail.documents.length})</h3>
              {detail.documents.length === 0 ? (
                <p className="text-sm text-ink-muted">No linked documents yet.</p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-ink-muted">
                      <tr>
                        <th className="text-left px-4 py-2.5">Number</th>
                        <th className="text-left px-4 py-2.5">Due Date</th>
                        <th className="text-right px-4 py-2.5">Total</th>
                        <th className="text-right px-4 py-2.5">Balance</th>
                        <th className="text-left px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.documents.map((doc) => (
                        <tr key={doc.id}>
                          <td className="px-4 py-2.5 font-medium">{doc.invoice_number || doc.bill_number}</td>
                          <td className="px-4 py-2.5 text-ink-muted">{formatDate(doc.due_date)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(doc.total_amount, doc.currency)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(doc.balance_due, doc.currency)}</td>
                          <td className="px-4 py-2.5"><Badge status={doc.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function VendorsPage() {
  return <PartyManager mode="vendor" />;
}

export function CustomersPage() {
  return <PartyManager mode="customer" />;
}
