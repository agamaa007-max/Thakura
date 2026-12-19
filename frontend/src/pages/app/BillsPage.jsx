import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Receipt, Plus, Search, Download, Send, Trash2, Upload, ExternalLink, Edit2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { triggerBlobDownload } from '../../lib/api.js';
import { addDaysISO, calcLineTotals, formatCurrency, formatDate, todayISO } from '../../lib/formatters.js';
import { CURRENCIES } from '../../lib/constants.js';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  SkeletonRows,
} from '../../components/ui/index.jsx';

const emptyLine = () => ({ description: '', quantity: 1, unit_price: 0, tax_rate: 0 });

export default function BillsPage() {
  const { api, activeOrg, can } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = activeOrg?.default_currency || 'USD';

  const [bills, setBills] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    vendor_id: '',
    bill_number: '',
    issue_date: todayISO(),
    due_date: addDaysISO(30),
    currency,
    description: '',
    notes: '',
    discount_amount: 0,
    status: 'draft',
    items: [emptyLine()],
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ search, status, page: String(page), pageSize: '20' }).toString();
      const [billsRes, vendorsRes] = await Promise.all([
        api(`/bills?${qs}`),
        api('/vendors?status=active'),
      ]);
      setBills(billsRes.items || []);
      setTotal(billsRes.total || 0);
      setVendors(vendorsRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, search, status, page]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm({
      vendor_id: vendors[0]?.id || '',
      bill_number: `BILL-${Date.now().toString().slice(-6)}`,
      issue_date: todayISO(),
      due_date: addDaysISO(30),
      currency,
      description: '',
      notes: '',
      discount_amount: 0,
      status: 'draft',
      items: [emptyLine()],
    });
    setModalOpen(true);
  }, [vendors, currency]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && can.writeFinance && !loading) {
      openCreate();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, can.writeFinance, loading, openCreate]);

  const openEdit = async (billId) => {
    try {
      const res = await api(`/bills/${billId}`);
      const b = res.bill;
      setEditingId(b.id);
      setForm({
        vendor_id: b.vendor_id,
        bill_number: b.bill_number,
        issue_date: b.issue_date,
        due_date: b.due_date,
        currency: b.currency,
        description: b.description || '',
        notes: b.notes || '',
        discount_amount: b.discount_amount || 0,
        status: b.status,
        items: b.bill_items?.length ? b.bill_items.map((i) => ({
          description: i.description,
          quantity: i.quantity,
          unit_price: i.unit_price,
          tax_rate: i.tax_rate,
        })) : [emptyLine()],
      });
      setModalOpen(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.vendor_id) {
      toast.error('Please select a vendor (create one in Vendors first).');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api(`/bills/${editingId}`, { method: 'PUT', body: form });
        toast.success('Bill updated.');
      } else {
        await api('/bills', { method: 'POST', body: form });
        toast.success('Bill created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitForApproval = async (id) => {
    try {
      await api(`/bills/${id}/submit`, { method: 'POST' });
      toast.success('Bill submitted for approval.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpload = async (billId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api(`/bills/${billId}/document`, { method: 'POST', body: fd, isFormData: true });
      toast.success('Bill document attached securely.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openDocument = async (billId) => {
    try {
      const res = await api(`/bills/${billId}/document-url`);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await api('/bills/export');
      triggerBlobDownload(blob, 'thakura-bills.csv');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await api(`/bills/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Bill deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totals = calcLineTotals(form.items, form.discount_amount);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Payable — Bills"
        subtitle="Track vendor bills, attach documents, run approval workflows, and export payables."
        actions={
          <>
            <Button variant="secondary" onClick={handleExport}><Download className="w-4 h-4" /> Export CSV</Button>
            {can.writeFinance && (
              <Button variant="primary" onClick={openCreate}><Plus className="w-4 h-4" /> New Bill</Button>
            )}
          </>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-base pl-9" placeholder="Search by bill number or description..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input-base sm:w-52" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All Statuses</option>
          {['draft', 'pending_approval', 'approved', 'scheduled', 'partially_paid', 'paid', 'overdue', 'rejected', 'cancelled'].map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={6} cols={6} />
          ) : bills.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No bills found"
              description="Create a vendor bill to start tracking payables and approvals."
              action={can.writeFinance && <Button onClick={openCreate}><Plus className="w-4 h-4" /> New Bill</Button>}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold">Bill #</th>
                      <th className="text-left px-4 py-3 font-semibold">Vendor</th>
                      <th className="text-left px-4 py-3 font-semibold">Due Date</th>
                      <th className="text-right px-4 py-3 font-semibold">Total</th>
                      <th className="text-right px-4 py-3 font-semibold">Balance</th>
                      <th className="text-left px-4 py-3 font-semibold">Status</th>
                      <th className="text-right px-5 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-navy">{bill.bill_number}</td>
                        <td className="px-4 py-3.5 text-ink">{bill.vendors?.name || '—'}</td>
                        <td className="px-4 py-3.5 text-ink-muted">{formatDate(bill.due_date)}</td>
                        <td className="px-4 py-3.5 text-right tabular-nums">{formatCurrency(bill.total_amount, bill.currency)}</td>
                        <td className="px-4 py-3.5 text-right tabular-nums font-bold text-navy">{formatCurrency(bill.balance_due, bill.currency)}</td>
                        <td className="px-4 py-3.5"><Badge status={bill.status} /></td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end items-center gap-1">
                            {bill.document_path && (
                              <Button variant="ghost" size="sm" onClick={() => openDocument(bill.id)} title="View attached document">
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            )}
                            {can.writeFinance && (
                              <>
                                <label className="cursor-pointer inline-flex items-center justify-center rounded-lg p-1.5 text-ink-muted hover:bg-slate-100" title="Upload PDF/Image">
                                  <Upload className="w-4 h-4" />
                                  <input type="file" className="hidden" accept=".pdf,image/png,image/jpeg,image/webp" onChange={(e) => handleUpload(bill.id, e.target.files?.[0])} />
                                </label>
                                {['draft', 'rejected'].includes(bill.status) && (
                                  <Button variant="ghost" size="sm" onClick={() => submitForApproval(bill.id)} title="Submit for approval">
                                    <Send className="w-4 h-4 text-brand" />
                                  </Button>
                                )}
                                {!['paid', 'partially_paid'].includes(bill.status) && (
                                  <Button variant="ghost" size="sm" onClick={() => openEdit(bill.id)} title="Edit bill">
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                )}
                              </>
                            )}
                            {can.approve && !['paid', 'partially_paid'].includes(bill.status) && (
                              <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(bill)} title="Delete bill">
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {total > 20 && (
                <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-ink-muted">
                  <span>Showing {bills.length} of {total} bills</span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                    <Button variant="secondary" size="sm" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Bill' : 'Create Bill'} size="xl">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label-base">Vendor *</label>
              <select className="input-base" required value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}>
                <option value="">Select vendor...</option>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Bill Number *</label>
              <input className="input-base" required value={form.bill_number} onChange={(e) => setForm({ ...form, bill_number: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Currency</label>
              <select className="input-base" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Issue Date</label>
              <input type="date" className="input-base" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Due Date</label>
              <input type="date" className="input-base" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Initial Status</label>
              <select className="input-base" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="pending_approval">Submit for Approval</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label-base mb-0">Line Items</label>
              <Button variant="soft" size="sm" onClick={() => setForm({ ...form, items: [...form.items, emptyLine()] })}>
                <Plus className="w-3.5 h-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input className="input-base col-span-12 sm:col-span-5" placeholder="Description" required value={item.description} onChange={(e) => {
                    const next = [...form.items]; next[idx].description = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0.01" className="input-base col-span-4 sm:col-span-2" placeholder="Qty" value={item.quantity} onChange={(e) => {
                    const next = [...form.items]; next[idx].quantity = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0" className="input-base col-span-4 sm:col-span-2" placeholder="Price" value={item.unit_price} onChange={(e) => {
                    const next = [...form.items]; next[idx].unit_price = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0" max="100" className="input-base col-span-3 sm:col-span-2" placeholder="Tax %" value={item.tax_rate} onChange={(e) => {
                    const next = [...form.items]; next[idx].tax_rate = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <button type="button" className="col-span-1 text-red-500 hover:text-red-700 text-xs font-bold" onClick={() => form.items.length > 1 && setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>×</button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="label-base">Description / Notes</label>
              <textarea className="input-base" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="bg-surface rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(totals.subtotal, form.currency)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span className="tabular-nums">{formatCurrency(totals.taxAmount, form.currency)}</span></div>
              <div className="flex justify-between items-center gap-3">
                <span>Discount</span>
                <input type="number" step="0.01" min="0" className="input-base w-28 py-1 text-right" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} />
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-base text-navy">
                <span>Total</span><span className="tabular-nums">{formatCurrency(totals.total, form.currency)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Bill</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        danger
        title="Delete Bill"
        message={`Delete bill ${deleteTarget?.bill_number}? This action cannot be undone.`}
        confirmText="Delete"
      />
    </div>
  );
}
