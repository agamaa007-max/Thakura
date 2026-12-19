import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, FileDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { triggerBlobDownload } from '../../lib/api.js';
import { downloadReportPdf } from '../../lib/pdfGenerator.js';
import { formatStatusLabel } from '../../lib/formatters.js';
import { Button, EmptyState, ErrorState, PageHeader, SkeletonRows } from '../../components/ui/index.jsx';

const REPORT_TYPES = [
  { key: 'profit_and_loss', label: 'Profit & Loss Summary' },
  { key: 'cash_flow', label: 'Cash Flow Summary' },
  { key: 'revenue', label: 'Revenue Report' },
  { key: 'expenses', label: 'Expense Report' },
  { key: 'accounts_payable', label: 'Accounts Payable Report' },
  { key: 'accounts_receivable', label: 'Accounts Receivable Report' },
  { key: 'vendors', label: 'Vendor Report' },
  { key: 'customers', label: 'Customer Report' },
  { key: 'invoices', label: 'Invoice Report' },
  { key: 'payments', label: 'Payment Report' },
];

export default function ReportsPage() {
  const { api, activeOrg } = useAuth();
  const toast = useToast();

  const [type, setType] = useState('profit_and_loss');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const qs = params.toString();
      const res = await api(`/reports/${type}${qs ? `?${qs}` : ''}`);
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, type, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const qs = params.toString();
      const blob = await api(`/reports/${type}/export${qs ? `?${qs}` : ''}`);
      triggerBlobDownload(blob, `thakura-${type}.csv`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportPdf = () => {
    if (!report) return;
    downloadReportPdf(report, activeOrg?.name || 'Thakura Organization');
    toast.success('PDF report downloaded.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reports"
        subtitle="Real-time reports computed from organization records. Clearly distinguishes accrual-basis and cash-basis figures."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!report}><Download className="w-4 h-4" /> Export CSV</Button>
            <Button variant="navy" onClick={exportPdf} disabled={!report}><FileDown className="w-4 h-4" /> Export PDF</Button>
          </>
        }
      />

      <div className="card p-4 grid sm:grid-cols-4 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="label-base">Report Type</label>
          <select className="input-base" value={type} onChange={(e) => setType(e.target.value)}>
            {REPORT_TYPES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label-base">From Date</label>
          <input type="date" className="input-base" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label-base">To Date</label>
          <input type="date" className="input-base" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <div className="card"><SkeletonRows rows={6} cols={5} /></div>
      ) : report ? (
        <div className="space-y-5">
          <p className="text-xs text-ink-muted bg-white border border-slate-200 rounded-xl px-4 py-3">
            <strong>Accounting Basis Note:</strong> {report.basisNote}
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(report.summary || {}).map(([k, v]) => (
              <div key={k} className="card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{formatStatusLabel(k.replace(/([A-Z])/g, ' $1'))}</p>
                <p className="text-xl font-bold text-navy mt-1 tabular-nums">{String(v)}</p>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            {report.rows.length === 0 ? (
              <EmptyState icon={BarChart3} title="No data in selected period" description="Adjust your date range or create financial records to populate this report." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                    <tr>
                      {report.columns.map((c) => (
                        <th key={c.key} className="text-left px-4 py-3 font-semibold">{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        {report.columns.map((c) => (
                          <td key={c.key} className="px-4 py-3 tabular-nums text-ink">{row[c.key] ?? '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
