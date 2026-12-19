import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { formatCurrency, formatDate, formatStatusLabel } from '../../lib/formatters.js';
import { Badge, Button, EmptyState, ErrorState, PageHeader, SkeletonRows, StatCard } from '../../components/ui/index.jsx';

const PIE_COLORS = ['#176B52', '#142D4E', '#3B82F6', '#F59E0B', '#EF4444', '#64748B'];

export default function DashboardPage() {
  const { api, activeOrg } = useAuth();
  const currency = activeOrg?.default_currency || 'USD';
  const [data, setData] = useState(null);
  const [months, setMonths] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api(`/dashboard/summary?months=${months}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, months]);

  useEffect(() => {
    if (activeOrg?.id) load();
  }, [activeOrg?.id, load]);

  if (error) {
    return (
      <div>
        <PageHeader title="Financial Overview" subtitle="Live metrics calculated from your organization database." />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Overview"
        subtitle={`Real-time summary for ${activeOrg?.name || 'your organization'} (${currency})`}
        actions={
          <>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="input-base w-auto py-2"
              aria-label="Date range"
            >
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
            </select>
            <Link to="/app/invoices?new=1"><Button variant="primary"><Plus className="w-4 h-4" /> Create Invoice</Button></Link>
            <Link to="/app/bills?new=1"><Button variant="navy"><Plus className="w-4 h-4" /> Add Bill</Button></Link>
          </>
        }
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-5 h-28 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Total Revenue" value={formatCurrency(kpis.totalRevenue, currency)} helper="Issued & active invoices" icon={TrendingUp} tone="green" />
            <StatCard label="Total Expenses" value={formatCurrency(kpis.totalExpenses, currency)} helper="Bills & direct expenses" icon={TrendingDown} tone="red" />
            <StatCard label="Accounts Receivable" value={formatCurrency(kpis.accountsReceivable, currency)} helper={`${kpis.outstandingInvoicesCount || 0} outstanding invoices`} icon={ArrowDownLeft} tone="green" />
            <StatCard label="Accounts Payable" value={formatCurrency(kpis.accountsPayable, currency)} helper={`${kpis.pendingBillsCount || 0} pending bills`} icon={ArrowUpRight} tone="amber" />
            <StatCard label="Outstanding Invoices" value={String(kpis.outstandingInvoicesCount || 0)} helper={`${kpis.overdueInvoicesCount || 0} overdue`} icon={FileText} tone={kpis.overdueInvoicesCount > 0 ? 'red' : 'navy'} />
            <StatCard label="Pending Bills" value={String(kpis.pendingBillsCount || 0)} helper="Awaiting approval or payment" icon={Receipt} tone="amber" />
            <StatCard label="Paid Bills" value={String(kpis.paidBillsCount || 0)} helper="Fully settled bills" icon={CheckCircle2} tone="green" />
            <StatCard
              label="Net Recorded Cash Flow"
              value={kpis.hasReliableCashData ? formatCurrency(kpis.netRecordedCashFlow, currency) : 'No cash data'}
              helper={kpis.hasReliableCashData ? 'From recorded payments' : 'Record payments to track cash flow'}
              icon={Wallet}
              tone="navy"
            />
          </div>

          {/* Charts Grid */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h2 className="text-base font-bold text-navy mb-4">Revenue vs Expenses</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.revenueVsExpenses || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5E6C84' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#5E6C84' }} />
                    <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="#176B52" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#142D4E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-base font-bold text-navy mb-4">Monthly Cash Flow (Recorded Payments)</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.monthlyCashFlow || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5E6C84' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#5E6C84' }} />
                    <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                    <Legend />
                    <Line type="monotone" dataKey="cashIn" name="Cash In" stroke="#176B52" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="cashOut" name="Cash Out" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-base font-bold text-navy mb-4">Invoice Status Distribution</h2>
              {(charts.invoiceStatus || []).length === 0 ? (
                <EmptyState title="No invoices yet" description="Create your first invoice to view status distribution." />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.invoiceStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                        {charts.invoiceStatus.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(val, name) => [val, formatStatusLabel(name)]} />
                      <Legend formatter={(v) => formatStatusLabel(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card p-5">
              <h2 className="text-base font-bold text-navy mb-4">Expense Categories</h2>
              {(charts.expenseCategories || []).length === 0 ? (
                <EmptyState title="No expenses recorded" description="Record business expenses to analyze spend by category." />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.expenseCategories.slice(0, 7)} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" tick={{ fontSize: 12, fill: '#5E6C84' }} />
                      <YAxis type="category" dataKey="category" width={100} tick={{ fontSize: 11, fill: '#5E6C84' }} />
                      <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                      <Bar dataKey="amount" fill="#176B52" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Payment Trends */}
          <div className="card p-5">
            <h2 className="text-base font-bold text-navy mb-4">Payment Trends</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.paymentTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5E6C84' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#5E6C84' }} />
                  <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                  <Legend />
                  <Bar dataKey="incoming" name="Incoming" fill="#176B52" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outgoing" name="Outgoing" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Action Lists */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">Pending Approvals</h2>
                <Link to="/app/approvals" className="text-xs font-semibold text-brand hover:underline">View all</Link>
              </div>
              {(data?.pendingApprovals || []).length === 0 ? (
                <EmptyState title="Queue is clear" description="No bills or expenses awaiting approval." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.pendingApprovals.map((item) => (
                    <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{item.summary}</p>
                        <p className="text-xs text-ink-muted capitalize">{item.entity_type} · {formatDate(item.created_at)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-navy tabular-nums">{formatCurrency(item.amount, item.currency)}</p>
                        <Badge status="pending_approval" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" /> Overdue Invoices
                </h2>
                <Link to="/app/invoices?status=overdue" className="text-xs font-semibold text-brand hover:underline">View invoices</Link>
              </div>
              {(data?.overdueInvoices || []).length === 0 ? (
                <EmptyState title="No overdue invoices" description="All active customer invoices are within their due dates." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.overdueInvoices.map((inv) => (
                    <div key={inv.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">{inv.invoice_number} — {inv.customers?.name}</p>
                        <p className="text-xs text-red-600">Due {formatDate(inv.due_date)}</p>
                      </div>
                      <p className="text-sm font-bold text-red-600 tabular-nums">{formatCurrency(inv.balance_due, inv.currency)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">Recent Recorded Transactions</h2>
                <Link to="/app/payments" className="text-xs font-semibold text-brand hover:underline">Payments</Link>
              </div>
              {(data?.recentTransactions || []).length === 0 ? (
                <EmptyState title="No recorded payments" description="Record incoming or outgoing payments to see transaction history." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentTransactions.map((tx) => (
                    <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink capitalize">{tx.direction} payment ({formatStatusLabel(tx.method)})</p>
                        <p className="text-xs text-ink-muted">{formatDate(tx.payment_date)} {tx.reference ? `· Ref: ${tx.reference}` : ''}</p>
                      </div>
                      <span className={`text-sm font-bold tabular-nums ${tx.direction === 'incoming' ? 'text-brand' : 'text-red-600'}`}>
                        {tx.direction === 'incoming' ? '+' : '-'}{formatCurrency(tx.amount, tx.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">Upcoming Bills &amp; Activity</h2>
                <Link to="/app/bills" className="text-xs font-semibold text-brand hover:underline">View bills</Link>
              </div>
              {(data?.upcomingBills || []).length === 0 && (data?.recentActivity || []).length === 0 ? (
                <EmptyState title="No recent activity" description="Activity logs and upcoming bills will appear as your team uses Thakura." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {(data?.upcomingBills || []).slice(0, 4).map((bill) => (
                    <div key={bill.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">{bill.bill_number} · {bill.vendors?.name}</p>
                        <p className="text-xs text-ink-muted">Due {formatDate(bill.due_date)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-navy tabular-nums">{formatCurrency(bill.balance_due, bill.currency)}</p>
                        <Badge status={bill.status} />
                      </div>
                    </div>
                  ))}
                  {(data?.recentActivity || []).slice(0, 4).map((act) => (
                    <div key={act.id} className="px-5 py-2.5 flex items-center justify-between text-xs text-ink-muted">
                      <span className="font-medium text-ink">{act.action.replace('.', ' · ')}</span>
                      <span>{formatDate(act.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
