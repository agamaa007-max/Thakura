import React from 'react';
import { AlertCircle, Loader2, X, Inbox, Settings } from 'lucide-react';
import { STATUS_VARIANTS } from '../../lib/constants.js';
import { formatStatusLabel } from '../../lib/formatters.js';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand-dark focus:ring-brand/30 shadow-pop-brand hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]',
    navy: 'bg-navy text-white hover:bg-navy-700 focus:ring-navy/30 shadow-pop-navy hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]',
    gold: 'bg-gold text-white hover:bg-amber-700 focus:ring-gold/30 shadow-pop-gold hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]',
    secondary: 'bg-white text-ink border border-surface-border hover:border-navy/30 hover:bg-slate-50 shadow-sm hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus:ring-slate-300',
    ghost: 'bg-transparent text-ink-muted hover:bg-navy/5 hover:text-navy active:scale-[0.97]',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-300 shadow-sm hover:-translate-y-0.5 active:scale-[0.97]',
    soft: 'bg-brand-soft text-brand hover:bg-emerald-100 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-sm',
  };

  return (
    <button
      type={type}
      disabled={loading || props.disabled}
      className={`group inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 ease-out focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ status, children, variant }) {
  const resolved = variant || STATUS_VARIANTS[status] || 'neutral';
  const styles = {
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    danger: 'bg-red-50 text-red-700 ring-red-200',
    warning: 'bg-amber-50 text-amber-700 ring-amber-200',
    info: 'bg-sky-50 text-sky-700 ring-sky-200',
    neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${styles[resolved]}`}>
      {children || formatStatusLabel(status)}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-ink-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, helper, icon: Icon, tone = 'navy' }) {
  const tones = {
    navy: 'bg-navy-50 text-navy',
    green: 'bg-brand-soft text-brand',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
          <p className="text-2xl font-bold text-ink mt-1.5 tabular-nums truncate">{value}</p>
          {helper && <p className="text-xs text-ink-subtle mt-1">{helper}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tones[tone]}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function SkeletonRows({ rows = 5, cols = 4 }) {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-4 bg-slate-200 rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="text-sm text-ink-muted mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="card p-6 border-red-200 bg-red-50/40">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="text-sm text-red-700 mt-1">{message}</p>
          {onRetry && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfigurationNotice({ title, message, envVars = [] }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <div className="flex items-start gap-3">
        <Settings className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-amber-800">{message}</p>
          {envVars.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {envVars.map((v) => (
                <code key={v} className="rounded bg-amber-100 px-2 py-0.5 text-xs font-mono text-amber-900">
                  {v}
                </code>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'lg' }) {
  if (!open) return null;
  const maxW = size === 'sm' ? 'max-w-md' : size === 'md' ? 'max-w-xl' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/50 backdrop-blur-[1px]">
      <div className={`w-full ${maxW} max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-elevated overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-navy">{title}</h2>
            {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', loading = false, danger = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-ink-muted">{message}</p>
      <div className="flex justify-end gap-2.5 mt-6">
        <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
