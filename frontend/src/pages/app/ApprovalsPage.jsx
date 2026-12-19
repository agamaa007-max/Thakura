import React, { useCallback, useEffect, useState } from 'react';
import { CheckSquare, Check, X, History } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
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

export default function ApprovalsPage() {
  const { api, can } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('pending');
  const [approvals, setApprovals] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'history') {
        const res = await api('/approvals/history');
        setHistory(res.items || []);
      } else {
        const res = await api(`/approvals?status=${tab}`);
        setApprovals(res.items || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (item) => {
    setProcessing(true);
    try {
      await api(`/approvals/${item.id}/approve`, { method: 'POST', body: {} });
      toast.success(`Approved ${item.summary}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please provide a rejection reason.');
      return;
    }
    setProcessing(true);
    try {
      await api(`/approvals/${rejectTarget.id}/reject`, { method: 'POST', body: { reason } });
      toast.success('Request rejected with reason logged.');
      setRejectTarget(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Workflows"
        subtitle="Review submitted vendor bills and employee expenses with complete audit history."
      />

      <div className="flex flex-wrap gap-2">
        {[
          ['pending', 'Pending'],
          ['approved', 'Approved'],
          ['rejected', 'Rejected'],
          ['history', 'Audit History'],
        ].map(([key, label]) => (
          <Button
            key={key}
            variant={tab === key ? 'navy' : 'secondary'}
            size="sm"
            onClick={() => setTab(key)}
          >
            {key === 'history' && <History className="w-3.5 h-3.5" />}
            {label}
          </Button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} cols={4} />
          ) : tab === 'history' ? (
            history.length === 0 ? (
              <EmptyState icon={History} title="No approval history yet" description="Actions taken on bills and expenses will be recorded here." />
            ) : (
              <div className="divide-y divide-slate-100">
                {history.map((h) => (
                  <div key={h.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy capitalize">
                        {h.entity_type} · {h.action}
                      </p>
                      {h.comment && <p className="text-xs text-ink-muted mt-0.5">Note: {h.comment}</p>}
                    </div>
                    <span className="text-xs text-ink-subtle">{formatDate(h.created_at)}</span>
                  </div>
                ))}
              </div>
            )
          ) : approvals.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={`No ${tab} approvals`}
              description="Submitted bills and expenses awaiting review will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Request</th>
                    <th className="text-left px-4 py-3 font-semibold">Type</th>
                    <th className="text-right px-4 py-3 font-semibold">Amount</th>
                    <th className="text-left px-4 py-3 font-semibold">Submitted</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {approvals.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-navy">{item.summary}</p>
                        {item.decision_reason && <p className="text-xs text-red-600 mt-0.5">Reason: {item.decision_reason}</p>}
                      </td>
                      <td className="px-4 py-3.5 capitalize text-ink-muted">{item.entity_type}</td>
                      <td className="px-4 py-3.5 text-right tabular-nums font-bold">{formatCurrency(item.amount, item.currency)}</td>
                      <td className="px-4 py-3.5 text-ink-muted">{formatDate(item.created_at)}</td>
                      <td className="px-4 py-3.5"><Badge status={item.status} /></td>
                      <td className="px-5 py-3.5">
                        {item.status === 'pending' && can.approve ? (
                          <div className="flex justify-end gap-2">
                            <Button variant="soft" size="sm" loading={processing} onClick={() => handleApprove(item)}>
                              <Check className="w-3.5 h-3.5" /> Approve
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => { setRejectTarget(item); setReason(''); }}>
                              <X className="w-3.5 h-3.5 text-red-600" /> Reject
                            </Button>
                          </div>
                        ) : (
                          <p className="text-right text-xs text-ink-subtle">—</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Approval Request" size="sm">
        <form onSubmit={handleReject} className="space-y-4">
          <p className="text-sm text-ink-muted">Provide a clear reason for rejecting <strong>{rejectTarget?.summary}</strong>.</p>
          <textarea className="input-base" rows={3} required placeholder="Reason for rejection..." value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={processing}>Reject Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
