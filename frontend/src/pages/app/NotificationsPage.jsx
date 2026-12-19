import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { formatDate } from '../../lib/formatters.js';
import { Button, EmptyState, ErrorState, PageHeader, SkeletonRows } from '../../components/ui/index.jsx';

export default function NotificationsPage() {
  const { api } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api('/notifications');
      setItems(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api(`/notifications/${id}/read`, { method: 'PATCH' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await api('/notifications/read-all', { method: 'POST' });
      toast.success('All notifications marked as read.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" onClick={markAllRead}>
              <CheckCheck className="w-4 h-4" /> Mark all as read
            </Button>
          )
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} cols={3} />
          ) : items.length === 0 ? (
            <EmptyState icon={Bell} title="No notifications yet" description="Approvals, invoices, payments, and important activity will appear here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((n) => (
                <div key={n.id} className={`px-5 py-4 flex items-start justify-between gap-4 ${!n.is_read ? 'bg-brand-soft/30' : ''}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-brand shrink-0" />}
                      <p className="text-sm font-semibold text-navy">{n.title}</p>
                    </div>
                    <p className="text-sm text-ink-muted mt-0.5">{n.message}</p>
                    <p className="text-xs text-ink-subtle mt-1">{formatDate(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
