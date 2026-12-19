import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Plus, Search, Download, Mail, BellRing, Trash2, Edit2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { triggerBlobDownload } from '../../lib/api.js';
import { downloadInvoicePdf } from '../../lib/pdfGenerator.js';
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

export default function InvoicesPage() {
  const { api, activeOrg, can } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = activeOrg?.default_currency || 'USD';

  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    customer_id: '',
    invoice_number: '',
    issue_date: todayISO(),
    due_date: addDaysISO(30),
    currency,
    reference: '',
    notes: '',
    payment_instructions: '',
    discount_amount: 0,
    status: 'draft',
    items: [emptyLine()],
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ search, status }).toString();
      const [invRes, custRes] = await Promise.all([
        api(`/invoices?${qs}`),
        api('/customers?status=active'),
      ]);
      setInvoices(invRes.items || []);
      setCustomers(custRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, search, status]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm({
      customer_id: customers[0]?.id || '',
      invoice_number: '',
      issue_date: todayISO(),
      due_date: addDaysISO(30),
      currency,
      reference: '',
      notes: '',
      payment_instructions: '',
      discount_amount: 0,
      status: 'draft',
      items: [emptyLine()],
    });
    setModalOpen(true);
  }, [customers, currency]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && can.writeFinance && !loading) {
      openCreate();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, can.writeFinance, loading, openCreate]);

  const openEdit = async (id) => {
    try {
      const res = await api(`/invoices/${id}`);
      const inv = res.invoice;
      setEditingId(inv.id);
      setForm({
        customer_id: inv.customer_id,
        invoice_number: inv.invoice_number,
        issue_date: inv.issue_date,
        due_date: inv.due_date,
        currency: inv.currency,
        reference: inv.reference || '',
        notes: inv.notes || '',
        payment_instructions: inv.payment_instructions || '',
        discount_amount: inv.discount_amount || 0,
        status: inv.status,
        items: inv.invoice_items?.length ? inv.invoice_items.map((i) => ({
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
    if (!form.customer_id) {
      toast.error('Please select a customer (add one in Customers first).');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.invoice_number.trim()) delete payload.invoice_number;
      if (editingId) {
        await api(`/invoices/${editingId}`, { method: 'PUT', body: payload });
        toast.success('Invoice updated.');
      } else {
        await api('/invoices', { method: 'POST', body: payload });
        toast.success('Invoice created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePdf = async (id) => {
    try {
      const res = await api(`/invoices/${id}`);
      downloadInvoicePdf(res.invoice, res.organization || activeOrg || {});
      toast.success('Invoice PDF downloaded.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSend = async (id) => {
    try {
      const res = await api(`/invoices/${id}/send`, { method: 'POST', body: {} });
      if (res.emailDelivery?.sent) toast.success(res.message);
      else toast.warning(res.message, 'SMTP Not Configured');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemind = async (id) => {
    try {
      const res = await api(`/invoices/${id}/remind`, { method: 'POST' });
      if (res.emailDelivery?.sent) toast.success(res.message);
      else toast.warning(res.message, 'SMTP Not Configured');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await api('/invoices/export');
      triggerBlobDownload(blob, 'thakura-invoices.csv');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await api(`/invoices/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Draft invoice deleted.');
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
        title="Accounts Receivable — Invoices"
        subtitle="Create branded customer invoices, download PDFs, track payments, and send reminders."
        actions={
          <>
            <Button variant="secondary" onClick={handleExport}><Download className="w-4 h-4" /> Export CSV</Button>
            {can.writeFinance && (
              <Button variant="primary" onClick={openCreate}><Plus className="w-4 h-4" /> Create Invoice</Button>
            )}
          </>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-base pl-9" placeholder="Search by invoice number or reference..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-base sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          {['draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'cancelled'].map((s) => (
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
          ) : invoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No invoices found"
              description="Create your first customer invoice to start tracking accounts receivable."
              action={can.writeFinance && <Button onClick={openCreate}><Plus className="w-4 h-4" /> Create Invoice</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Invoice #</th>
                    <th className="text-left px-4 py-3 font-semibold">Customer</th>
                    <th className="text-left px-4 py-3 font-semibold">Due Date</th>
                    <th className="text-right px-4 py-3 font-semibold">Total</th>
                    <th className="text-right px-4 py-3 font-semibold">Balance</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-navy">{inv.invoice_number}</td>
                      <td className="px-4 py-3.5 text-ink">{inv.customers?.name || '—'}</td>
                      <td className="px-4 py-3.5 text-ink-muted">{formatDate(inv.due_date)}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums">{formatCurrency(inv.total_amount, inv.currency)}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-bold text-brand">{formatCurrency(inv.balance_due, inv.currency)}</td>
                      <td className="px-4 py-3.5"><Badge status={inv.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handlePdf(inv.id)} title="Download PDF">
                            <Download className="w-4 h-4 text-navy" />
                          </Button>
                          {can.writeFinance && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => handleSend(inv.id)} title="Email invoice">
                                <Mail className="w-4 h-4 text-brand" />
                              </Button>
                              {['sent', 'partially_paid', 'overdue'].includes(inv.status) && (
                                <Button variant="ghost" size="sm" onClick={() => handleRemind(inv.id)} title="Send payment reminder">
                                  <BellRing className="w-4 h-4 text-amber-600" />
                                </Button>
                              )}
                              {!['paid', 'partially_paid'].includes(inv.status) && (
                                <Button variant="ghost" size="sm" onClick={() => openEdit(inv.id)} title="Edit invoice">
                                  <Edit2 className="w-4 h-4" />
                                </Button>
                              )}
                              {inv.status === 'draft' && (
                                <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(inv)} title="Delete draft">
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </Button>
                              )}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Invoice' : 'Create Customer Invoice'} size="xl">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label-base">Customer *</label>
              <select className="input-base" required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Invoice # (Auto if blank)</label>
              <input className="input-base" placeholder="Auto-generated" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} />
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
              <label className="label-base">Status</label>
              <select className="input-base" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label-base mb-0">Invoice Line Items</label>
              <Button variant="soft" size="sm" onClick={() => setForm({ ...form, items: [...form.items, emptyLine()] })}>
                <Plus className="w-3.5 h-3.5" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input className="input-base col-span-12 sm:col-span-5" placeholder="Item description" required value={item.description} onChange={(e) => {
                    const next = [...form.items]; next[idx].description = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0.01" className="input-base col-span-4 sm:col-span-2" placeholder="Qty" value={item.quantity} onChange={(e) => {
                    const next = [...form.items]; next[idx].quantity = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0" className="input-base col-span-4 sm:col-span-2" placeholder="Unit Price" value={item.unit_price} onChange={(e) => {
                    const next = [...form.items]; next[idx].unit_price = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <input type="number" step="0.01" min="0" max="100" className="input-base col-span-3 sm:col-span-2" placeholder="Tax %" value={item.tax_rate} onChange={(e) => {
                    const next = [...form.items]; next[idx].tax_rate = e.target.value; setForm({ ...form, items: next });
                  }} />
                  <button type="button" className="col-span-1 text-red-500 hover:text-red-700 font-bold" onClick={() => form.items.length > 1 && setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>×</button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <div>
                <label className="label-base">Payment Instructions</label>
                <textarea className="input-base" rows={2} placeholder="Bank transfer details or reference instructions..." value={form.payment_instructions} onChange={(e) => setForm({ ...form, payment_instructions: e.target.value })} />
              </div>
              <div>
                <label className="label-base">Notes</label>
                <textarea className="input-base" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="bg-surface rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(totals.subtotal, form.currency)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span className="tabular-nums">{formatCurrency(totals.taxAmount, form.currency)}</span></div>
              <div className="flex justify-between items-center gap-3">
                <span>Discount</span>
                <input type="number" step="0.01" min="0" className="input-base w-28 py-1 text-right" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} />
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-base text-navy">
                <span>Grand Total</span><span className="tabular-nums text-brand">{formatCurrency(totals.total, form.currency)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Invoice</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        danger
        title="Delete Draft Invoice"
        message={`Delete draft invoice ${deleteTarget?.invoice_number}?`}
        confirmText="Delete"
      />
    </div>
  );
}
