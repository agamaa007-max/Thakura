import React, { useCallback, useEffect, useState } from 'react';
import { Wallet, Plus, Search, Download, Upload, Send, Trash2, Tag, ExternalLink } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { triggerBlobDownload } from '../../lib/api.js';
import { formatCurrency, formatDate, todayISO } from '../../lib/formatters.js';
import { CURRENCIES, EXPENSE_CATEGORIES_DEFAULT } from '../../lib/constants.js';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  SkeletonRows,
} from '../../components/ui/index.jsx';

export default function ExpensesPage() {
  const { api, activeOrg, can } = useAuth();
  const toast = useToast();
  const currency = activeOrg?.default_currency || 'USD';

  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    description: '',
    vendor_name: '',
    category_name: 'Other',
    expense_date: todayISO(),
    currency,
    amount: '',
    tax_amount: 0,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ search, category: categoryFilter }).toString();
      const [expRes, catRes] = await Promise.all([
        api(`/expenses?${qs}`),
        api('/expenses/categories'),
      ]);
      setExpenses(expRes.items || []);
      setCategories(catRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, search, categoryFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const categoryNames = categories.length ? categories.map((c) => c.name) : EXPENSE_CATEGORIES_DEFAULT;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/expenses', {
        method: 'POST',
        body: { ...form, amount: Number(form.amount), tax_amount: Number(form.tax_amount || 0) },
      });
      toast.success('Expense recorded.');
      setModalOpen(false);
      setForm({ description: '', vendor_name: '', category_name: 'Other', expense_date: todayISO(), currency, amount: '', tax_amount: 0, notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReceiptUpload = async (id, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api(`/expenses/${id}/receipt`, { method: 'POST', body: fd, isFormData: true });
      toast.success('Receipt uploaded.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openReceipt = async (id) => {
    try {
      const res = await api(`/expenses/${id}/receipt-url`);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submitExpense = async (id) => {
    try {
      await api(`/expenses/${id}/submit`, { method: 'POST' });
      toast.success('Expense submitted for approval.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteExpense = async (id) => {
    try {
      await api(`/expenses/${id}`, { method: 'DELETE' });
      toast.success('Expense deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api('/expenses/categories', { method: 'POST', body: { name: newCatName.trim() } });
      setNewCatName('');
      toast.success('Category added.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await api('/expenses/export');
      triggerBlobDownload(blob, 'thakura-expenses.csv');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Management"
        subtitle="Record business expenses, attach receipts, categorize spend, and submit for approval."
        actions={
          <>
            {can.writeFinance && <Button variant="secondary" onClick={() => setCatModalOpen(true)}><Tag className="w-4 h-4" /> Categories</Button>}
            <Button variant="secondary" onClick={handleExport}><Download className="w-4 h-4" /> Export CSV</Button>
            {can.submitExpense && <Button variant="primary" onClick={() => setModalOpen(true)}><Plus className="w-4 h-4" /> Record Expense</Button>}
          </>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-base pl-9" placeholder="Search description or vendor..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-base sm:w-52" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {categoryNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} cols={6} />
          ) : expenses.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No expenses recorded"
              description="Log employee or operating expenses with receipt uploads."
              action={can.submitExpense && <Button onClick={() => setModalOpen(true)}><Plus className="w-4 h-4" /> Record Expense</Button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Date</th>
                    <th className="text-left px-4 py-3 font-semibold">Description</th>
                    <th className="text-left px-4 py-3 font-semibold">Category</th>
                    <th className="text-right px-4 py-3 font-semibold">Total</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">{formatDate(exp.expense_date)}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-navy">{exp.description}</p>
                        <p className="text-xs text-ink-muted">{exp.vendor_name || '—'}</p>
                      </td>
                      <td className="px-4 py-3.5"><Badge variant="neutral">{exp.category_name}</Badge></td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-bold text-ink">{formatCurrency(exp.total_amount, exp.currency)}</td>
                      <td className="px-4 py-3.5"><Badge status={exp.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end items-center gap-1">
                          {exp.receipt_path && (
                            <Button variant="ghost" size="sm" onClick={() => openReceipt(exp.id)} title="View receipt">
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                          {can.submitExpense && (
                            <>
                              <label className="cursor-pointer p-1.5 rounded-lg text-ink-muted hover:bg-slate-100" title="Upload receipt">
                                <Upload className="w-4 h-4" />
                                <input type="file" className="hidden" accept=".pdf,image/png,image/jpeg,image/webp" onChange={(e) => handleReceiptUpload(exp.id, e.target.files?.[0])} />
                              </label>
                              {['draft', 'rejected'].includes(exp.status) && (
                                <Button variant="ghost" size="sm" onClick={() => submitExpense(exp.id)} title="Submit for approval">
                                  <Send className="w-4 h-4 text-brand" />
                                </Button>
                              )}
                              <Button variant="ghost" size="sm" onClick={() => deleteExpense(exp.id)} title="Delete expense">
                                <Trash2 className="w-4 h-4 text-red-600" />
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-base">Description *</label>
              <input className="input-base" required placeholder="Cloud hosting subscription" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Vendor / Merchant</label>
              <input className="input-base" placeholder="Hostinger, AWS, Delta..." value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Date</label>
              <input type="date" className="input-base" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Amount *</label>
              <input type="number" step="0.01" min="0.01" required className="input-base" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Tax Amount</label>
              <input type="number" step="0.01" min="0" className="input-base" value={form.tax_amount} onChange={(e) => setForm({ ...form, tax_amount: e.target.value })} />
            </div>
            <div>
              <label className="label-base">Currency</label>
              <select className="input-base" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Category</label>
              <select className="input-base" value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })}>
                {categoryNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label-base">Notes</label>
              <textarea className="input-base" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Expense</Button>
          </div>
        </form>
      </Modal>

      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Expense Categories" size="sm">
        <form onSubmit={addCategory} className="flex gap-2 mb-4">
          <input className="input-base" placeholder="New custom category..." value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
          <Button type="submit">Add</Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categoryNames.map((name) => (
            <Badge key={name} variant="neutral">{name}</Badge>
          ))}
        </div>
      </Modal>
    </div>
  );
}
