import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  X,
  RotateCcw,
  GripHorizontal,
  Sparkles,
  FileText,
  Receipt,
  BarChart3,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  MessageSquareQuote,
} from 'lucide-react';
import { Link } from 'react-router-dom';

/* -----------------------------------------------------------
   1. Scroll Reveal
----------------------------------------------------------- */
export function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* -----------------------------------------------------------
   2. Pointer-Reactive Spotlight Card
----------------------------------------------------------- */
export function SpotlightCard({ children, className = '' }) {
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`spotlight-card card-interactive ${className}`}
    >
      {children}
    </div>
  );
}

/* -----------------------------------------------------------
   3. Truly Draggable / Moveable Floating Card
----------------------------------------------------------- */
export function DraggableCard({ children, className = '', resetSignal = 0 }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    if (resetSignal > 0) setPos({ x: 0, y: 0 });
  }, [resetSignal]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = Math.max(-180, Math.min(180, e.clientX - dragRef.current.startX));
    const dy = Math.max(-120, Math.min(120, e.clientY - dragRef.current.startY));
    setPos({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });
  };

  const onPointerUp = () => setDragging(false);

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${dragging ? 1.04 : 1})`,
      }}
      className={`draggable-chip ${dragging ? 'z-30 shadow-elevated ring-2 ring-brand/40' : 'z-20'} ${className}`}
      title="Drag to move"
    >
      {children}
    </div>
  );
}

/* -----------------------------------------------------------
   4. Interactive Command Center Preview (Homepage Hero)
----------------------------------------------------------- */
const INITIAL_QUEUE = [
  { id: 'b1', ref: 'BILL-2041', label: 'Cloud Infrastructure Hosting', dept: 'Engineering', amount: 1840, status: 'pending' },
  { id: 'b2', ref: 'BILL-2042', label: 'Quarterly Legal Advisory', dept: 'Operations', amount: 2400, status: 'pending' },
  { id: 'e1', ref: 'EXP-0912', label: 'Client Workshop Travel', dept: 'Sales', amount: 685, status: 'pending' },
];

const CHART_MONTHS = [
  { m: 'Jul', rev: 48, exp: 31 },
  { m: 'Aug', rev: 62, exp: 38 },
  { m: 'Sep', rev: 56, exp: 34 },
  { m: 'Oct', rev: 79, exp: 44 },
  { m: 'Nov', rev: 72, exp: 41 },
  { m: 'Dec', rev: 91, exp: 49 },
];

const AI_PRESETS = [
  {
    q: 'Which items need approval today?',
    a: '3 illustrative workflow items sit in your queue totaling $4,925. Engineering & Operations bills represent 86% of the pending amount.',
  },
  {
    q: 'How is our burn ratio trending?',
    a: 'Across the 6-month preview, revenue bars outpace expense bars every month with the widest spread in Dec (+42 index points).',
  },
];

export function InteractiveCommandCenter() {
  const [tab, setTab] = useState('overview');
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [hoverIdx, setHoverIdx] = useState(5);
  const [aiPick, setAiPick] = useState(0);
  const [resetTick, setResetTick] = useState(0);

  const pendingItems = queue.filter((i) => i.status === 'pending');
  const pendingCount = pendingItems.length;
  const pendingTotal = pendingItems.reduce((s, i) => s + i.amount, 0);
  const approvedSum = queue.filter((i) => i.status === 'approved').reduce((s, i) => s + i.amount, 0);

  const aiPresetsLive = [
    {
      q: 'Which items need approval today?',
      a: pendingCount > 0
        ? `${pendingCount} illustrative workflow item${pendingCount === 1 ? '' : 's'} remain${pendingCount === 1 ? 's' : ''} in your queue totaling $${pendingTotal.toLocaleString()} (${pendingItems.map((i) => i.ref).join(', ')}). Approve or reject items in the Approvals tab to watch this answer update.`
        : `All illustrative queue items have been reviewed! Approved total: $${approvedSum.toLocaleString()}. Click Reset to replay the workflow.`,
    },
    AI_PRESETS[1],
  ];

  const decide = (id, status) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  const resetAll = () => {
    setQueue(INITIAL_QUEUE);
    setResetTick((n) => n + 1);
  };

  const tabs = [
    { key: 'overview', label: 'Overview', icon: BarChart3 },
    { key: 'approvals', label: `Approvals${pendingCount > 0 ? ` (${pendingCount})` : ''}`, icon: Receipt },
    { key: 'invoices', label: 'Invoices', icon: FileText },
  ];

  const activeBar = CHART_MONTHS[hoverIdx];

  return (
    <div className="relative max-w-5xl mx-auto">
      {/* Moveable Floating Callout 1 */}
      <DraggableCard
        resetSignal={resetTick}
        className="hidden xl:flex items-center gap-2.5 absolute -left-16 -top-8 bg-white/95 backdrop-blur border border-surface-border rounded-2xl px-4 py-2.5 shadow-elevated animate-float-slow"
      >
        <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
        <div className="w-8 h-8 rounded-xl bg-brand-soft text-brand flex items-center justify-center">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-[11px] font-bold text-navy leading-none">Drag me around</p>
          <p className="text-[10px] text-ink-muted mt-1">{pendingCount} pending · ${approvedSum.toLocaleString()} ok</p>
        </div>
      </DraggableCard>

      {/* Moveable Floating Callout 2 */}
      <DraggableCard
        resetSignal={resetTick}
        className="hidden xl:flex items-center gap-2.5 absolute -right-12 -bottom-6 bg-navy text-white border border-white/15 rounded-2xl px-4 py-2.5 shadow-elevated animate-float-delayed"
      >
        <GripHorizontal className="w-3.5 h-3.5 text-slate-400" />
        <div className="w-8 h-8 rounded-xl bg-gold/20 text-amber-300 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="text-left">
          <p className="text-[11px] font-bold leading-none">RLS Multi-Tenant</p>
          <p className="text-[10px] text-slate-300 mt-1">7-Role RBAC Security</p>
        </div>
      </DraggableCard>

      <div className="rounded-2xl border border-navy/15 bg-white shadow-elevated overflow-hidden">
        {/* Window Chrome */}
        <div className="bg-navy px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
            <span className="ml-2 text-xs font-semibold text-slate-200 truncate">
              Thakura Interactive Preview
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition active:scale-95"
              title="Reset interactive preview"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
            <span className="hidden sm:inline-block text-[11px] font-semibold text-amber-200 bg-amber-500/20 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
              Click tabs &amp; approve items
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 bg-surface grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Interactive Tab Rail */}
          <div className="md:col-span-3 flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {tabs.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-navy text-white shadow-pop-navy'
                      : 'bg-white text-ink-muted border border-surface-border hover:border-brand/40 hover:text-navy'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-brand'}`} />
                  <span>{label}</span>
                </button>
              );
            })}
            <div className="hidden md:block mt-auto pt-4">
              <div className="rounded-xl bg-brand-soft border border-brand/20 p-3 text-left">
                <p className="text-[11px] font-bold text-brand">Try this ↓</p>
                <p className="text-[11px] text-ink-muted mt-1 leading-snug">
                  Switch to <strong>Approvals</strong> and click Approve or Reject to see live state updates.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Pane */}
          <div className="md:col-span-9 min-h-[270px] flex flex-col gap-4">
            {tab === 'overview' && (
              <div className="space-y-4 animate-pop-in">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    ['Pending Queue', `${pendingCount} items`, pendingCount > 0 ? 'text-gold' : 'text-brand'],
                    ['Approved (Demo)', `$${approvedSum.toLocaleString()}`, 'text-brand'],
                    ['Revenue Index', `${activeBar.rev}k`, 'text-navy'],
                    ['Expense Index', `${activeBar.exp}k`, 'text-ink'],
                  ].map(([lbl, val, cls]) => (
                    <div key={lbl} className="bg-white rounded-xl border border-surface-border p-3.5 hover:-translate-y-0.5 transition">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle">{lbl}</p>
                      <p className={`text-lg font-extrabold mt-1 tabular-nums ${cls}`}>{val}</p>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7 bg-white rounded-xl border border-surface-border p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-bold text-navy">Revenue vs Expenses ({activeBar.m})</p>
                      <span className="text-[11px] font-semibold text-brand tabular-nums">
                        Spread: +{activeBar.rev - activeBar.exp} pts
                      </span>
                    </div>
                    <div className="flex items-end gap-2.5 h-32 pt-2">
                      {CHART_MONTHS.map((bar, idx) => {
                        const selected = idx === hoverIdx;
                        return (
                          <button
                            key={bar.m}
                            type="button"
                            onMouseEnter={() => setHoverIdx(idx)}
                            onClick={() => setHoverIdx(idx)}
                            className={`flex-1 h-full flex flex-col justify-end items-center gap-1 rounded-lg px-0.5 pb-0.5 transition ${
                              selected ? 'bg-brand-soft/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="w-full flex-1 flex items-end gap-1">
                              <div
                                className="flex-1 bg-brand rounded-t-md transition-all duration-300"
                                style={{ height: `${bar.rev}%` }}
                              />
                              <div
                                className={`flex-1 rounded-t-md transition-all duration-300 ${
                                  selected ? 'bg-gold' : 'bg-navy/30'
                                }`}
                                style={{ height: `${bar.exp}%` }}
                              />
                            </div>
                            <span className={`text-[10px] font-semibold ${selected ? 'text-navy' : 'text-ink-subtle'}`}>
                              {bar.m}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-5 bg-white rounded-xl border border-surface-border p-4 flex flex-col justify-between gap-2.5">
                    <p className="text-xs font-bold text-navy">Quick Approve Preview</p>
                    <div className="space-y-2 flex-1">
                      {queue.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 text-xs rounded-lg bg-surface px-2.5 py-2">
                          <span className="font-semibold text-ink truncate">{item.ref}</span>
                          {item.status === 'pending' ? (
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => decide(item.id, 'approved')}
                                className="w-6 h-6 rounded-md bg-brand text-white hover:bg-brand-dark flex items-center justify-center transition active:scale-90"
                                aria-label={`Approve ${item.ref}`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => decide(item.id, 'rejected')}
                                className="w-6 h-6 rounded-md bg-white border border-slate-300 text-red-600 hover:bg-red-50 flex items-center justify-center transition active:scale-90"
                                aria-label={`Reject ${item.ref}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                item.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {item.status}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'approvals' && (
              <div className="bg-white rounded-xl border border-surface-border overflow-hidden animate-pop-in">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <p className="text-xs font-bold text-navy">Interactive Approval Queue</p>
                  <span className="text-xs font-semibold text-gold">{pendingCount} awaiting decision</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {queue.map((item) => (
                    <div key={item.id} className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-navy">{item.ref} · {item.label}</p>
                        <p className="text-xs text-ink-muted">{item.dept} · ${item.amount.toLocaleString()}</p>
                      </div>
                      {item.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => decide(item.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand text-white px-3 py-1.5 text-xs font-semibold shadow-pop-brand hover:-translate-y-0.5 active:scale-95 transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => decide(item.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 text-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-50 active:scale-95 transition"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                            item.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'invoices' && (
              <div className="bg-white rounded-xl border border-surface-border p-4 space-y-3 animate-pop-in">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-navy">Branded PDF Invoice Pipeline</p>
                  <span className="text-[11px] font-semibold text-brand">Auto-numbered</span>
                </div>
                {[
                  ['INV-1042', 'Monthly Retainer — Design', 'Issued', 'bg-sky-50 text-sky-700'],
                  ['INV-1043', 'Implementation Milestone 2', 'Partially Paid', 'bg-amber-50 text-amber-800'],
                  ['INV-1044', 'Annual Advisory Renewal', 'Paid', 'bg-emerald-50 text-emerald-700'],
                ].map(([num, desc, st, cls]) => (
                  <div key={num} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3 text-xs">
                    <div>
                      <p className="font-bold text-navy">{num}</p>
                      <p className="text-ink-muted">{desc}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full font-bold ${cls}`}>{st}</span>
                  </div>
                ))}
                <p className="text-[11px] text-ink-subtle pt-1">
                  Live accounts download real jsPDF invoices directly from your organization’s PostgreSQL records.
                </p>
              </div>
            )}

            {tab === 'ai' && (
              <div className="bg-white rounded-xl border border-surface-border p-4 space-y-3 animate-pop-in">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand" />
                  <p className="text-xs font-bold text-navy">Server-Side Gemini Financial Q&amp;A</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {aiPresetsLive.map((p, idx) => (
                    <button
                      key={p.q}
                      type="button"
                      onClick={() => setAiPick(idx)}
                      className={`text-xs font-semibold rounded-full px-3.5 py-1.5 transition active:scale-95 ${
                        aiPick === idx
                          ? 'bg-navy text-white shadow-pop-navy'
                          : 'bg-surface text-navy hover:bg-brand-soft hover:text-brand'
                      }`}
                    >
                      {p.q}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-brand-soft/60 border border-brand/20 p-4 text-sm text-navy leading-relaxed">
                  {aiPresetsLive[aiPick].a}
                </div>
                <p className="text-[11px] text-ink-subtle">
                  Illustrative Q&amp;A preview. Live mode queries Gemini server-side using strictly your org’s authorized records.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-ink-subtle mt-3">
        Interactive sandbox preview — zero real funds move and no data is written. Live workspaces read strictly from your Supabase PostgreSQL database.
      </p>
    </div>
  );
}

/* -----------------------------------------------------------
   5. Interactive ROI / Hours-Saved Estimator
----------------------------------------------------------- */
export function RoiEstimator() {
  const [bills, setBills] = useState(85);
  const [invoices, setInvoices] = useState(60);
  const [team, setTeam] = useState(5);

  const minutesSavedPerMonth = bills * 9 + invoices * 7 + team * 45;
  const hoursSavedMonth = Math.round(minutesSavedPerMonth / 60);
  const hoursSavedYear = hoursSavedMonth * 12;

  return (
    <div className="card p-6 sm:p-8 bg-white border-navy/10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
            <Clock className="w-3.5 h-3.5" /> Interactive Workflow Estimator
          </span>
          <h3 className="text-2xl font-extrabold text-navy mt-1">How much admin time can your team reclaim?</h3>
        </div>
        <span className="text-[11px] font-medium text-ink-subtle bg-surface border border-surface-border px-3 py-1 rounded-full">
          Illustrative estimate
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-ink">Vendor bills per month</span>
              <span className="text-brand tabular-nums font-bold">{bills} bills</span>
            </div>
            <input
              type="range"
              min="10"
              max="500"
              step="5"
              value={bills}
              onChange={(e) => setBills(Number(e.target.value))}
              className="thakura-slider"
              aria-label="Vendor bills per month"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-ink">Customer invoices per month</span>
              <span className="text-brand tabular-nums font-bold">{invoices} invoices</span>
            </div>
            <input
              type="range"
              min="10"
              max="400"
              step="5"
              value={invoices}
              onChange={(e) => setInvoices(Number(e.target.value))}
              className="thakura-slider"
              aria-label="Customer invoices per month"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-ink">Approvers &amp; finance collaborators</span>
              <span className="text-brand tabular-nums font-bold">{team} people</span>
            </div>
            <input
              type="range"
              min="1"
              max="30"
              step="1"
              value={team}
              onChange={(e) => setTeam(Number(e.target.value))}
              className="thakura-slider"
              aria-label="Team collaborators"
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-navy text-white p-6 space-y-4 bg-grid-dark">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Estimated Monthly Savings</p>
            <p className="text-4xl font-extrabold mt-1 tabular-nums">{hoursSavedMonth} hrs</p>
          </div>
          <div className="pt-4 border-t border-white/15 flex items-end justify-between">
            <div>
              <p className="text-xs text-slate-300">Yearly reclaimed focus</p>
              <p className="text-xl font-bold text-amber-300 tabular-nums">{hoursSavedYear} hrs / yr</p>
            </div>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand hover:bg-brand-light px-4 py-2 text-xs font-bold text-white shadow-pop-brand transition hover:-translate-y-0.5 active:scale-95"
            >
              Try Free <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Assumes typical reduction of manual bill entry, email follow-ups, and spreadsheet reconciliation. Actual results vary.
          </p>
        </div>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   6. Interactive Role-Permission Switcher
----------------------------------------------------------- */
const ROLE_DATA = {
  super_admin: {
    label: 'Super Admin',
    summary: 'Platform-level oversight across governance, compliance policies, and organization administration.',
    perms: ['Platform Administration', 'Cross-Org Governance', 'Audit Trail Oversight', 'Security Policy Control', 'Role Assignment Rules', 'Full Module Access'],
  },
  owner: {
    label: 'Owner',
    summary: 'Full organization control including team management, subscription settings, and financial workflows.',
    perms: ['Manage Billing & Plan', 'Invite & Remove Members', 'Approve Bills & Expenses', 'Create Invoices & Bills', 'View Full Audit Logs', 'Export CSV & PDF'],
  },
  admin: {
    label: 'Admin',
    summary: 'Configures organization profile, currency, tax settings, invitations, and operational access.',
    perms: ['Manage Org Settings', 'Invite Team Members', 'Configure Tax & Currency', 'Approve Bills & Expenses', 'Manage All Modules', 'Review Audit Logs'],
  },
  finance_manager: {
    label: 'Finance Manager',
    summary: 'Oversees payables, receivables, approvals, reconciliation, and executive financial reporting.',
    perms: ['Approve / Reject Bills', 'Approve / Reject Expenses', 'Reconcile Payments', 'Manage Vendors & Customers', 'Run All 10 Reports', 'Export CSV & PDF'],
  },
  accountant: {
    label: 'Accountant',
    summary: 'Runs day-to-day bookkeeping entries without destructive org-level or unauthorized approval privileges.',
    perms: ['Create & Edit Bills', 'Generate PDF Invoices', 'Record Manual Payments', 'Manage Custom Categories', 'Export Financial CSVs', 'View Activity Logs'],
  },
  employee: {
    label: 'Employee',
    summary: 'Scoped access to submit personal expense claims and upload receipts without seeing company-wide books.',
    perms: ['Submit Own Expenses', 'Upload PDF / Image Receipts', 'Track Approval Status', 'Receive In-App Alerts', 'Masked Vendor Tax IDs', 'No Bill Approval Rights'],
  },
  viewer: {
    label: 'Viewer',
    summary: 'Read-only visibility for advisors, auditors, or leadership who review reports without modifying records.',
    perms: ['View Live Dashboard', 'Read Reports & Charts', 'Download Exports', 'Masked Sensitive Tax IDs', 'Read-Only Invoices & Bills', 'Zero Mutation Access'],
  },
};

export function RoleMatrixShowcase() {
  const [selected, setSelected] = useState('finance_manager');
  const active = ROLE_DATA[selected];

  return (
    <div className="card p-6 sm:p-7 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand" />
          <h3 className="text-lg font-bold text-navy">Explore 7-Role RBAC Permissions</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(ROLE_DATA).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                selected === key
                  ? 'bg-navy text-white shadow-pop-navy -translate-y-0.5'
                  : 'bg-surface text-ink-muted hover:bg-brand-soft hover:text-brand'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div key={selected} className="animate-pop-in space-y-4">
        <p className="text-sm text-ink-muted leading-relaxed">{active.summary}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {active.perms.map((p) => (
            <div key={p} className="flex items-center gap-2 rounded-xl bg-surface border border-surface-border px-3.5 py-2.5 text-xs font-semibold text-navy">
              <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   7. Honest Operator Workflow Spotlights (No Fake Reviews)
----------------------------------------------------------- */
const OPERATOR_PROFILES = [
  {
    role: 'Startup Finance Lead',
    focus: 'Replacing approval chaos in chat threads',
    challenge: 'Bills arrive by email, approvals hide inside Slack, and month-end reconciliation turns into manual spreadsheet hunting.',
    solution: 'Centralized AP queue with private PDF storage, mandatory rejection reasons, and instant audit history inside Thakura.',
    metric: '1 single queue',
    metricLabel: 'for bills, receipts & sign-offs',
  },
  {
    role: 'Creative & Tech Agency Founder',
    focus: 'Issuing polished invoices & tracking partial payments',
    challenge: 'Delayed client payments hurt cash planning when draft invoices, revisions, and payment references live across different tools.',
    solution: 'Atomic invoice numbering, branded jsPDF downloads, balance-due tracking, and overdue alerts tied to each customer profile.',
    metric: '100% live math',
    metricLabel: 'from database line items',
  },
  {
    role: 'Accounting Firm & Fractional CFO',
    focus: 'Managing multi-tenant client discipline',
    challenge: 'Sharing spreadsheets across teams risks exposing sensitive vendor tax IDs or letting unauthorized users modify posted entries.',
    solution: 'Isolated organizations protected by PostgreSQL Row Level Security, 7 RBAC roles, and formula-injection-safe CSV exports.',
    metric: '2 layers',
    metricLabel: 'of tenant isolation (DB + API)',
  },
];

export function OperatorSpotlight() {
  const [idx, setIdx] = useState(0);
  const current = OPERATOR_PROFILES[idx];

  const prev = () => setIdx((i) => (i - 1 + OPERATOR_PROFILES.length) % OPERATOR_PROFILES.length);
  const next = () => setIdx((i) => (i + 1) % OPERATOR_PROFILES.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <MessageSquareQuote className="w-4 h-4" /> Real Operator Workflows
          </span>
          <h2 className="text-3xl font-extrabold text-navy mt-1.5 tracking-tight">
            Built for how finance teams actually work
          </h2>
          <p className="text-sm text-ink-muted mt-2 max-w-2xl">
            We don’t publish fabricated customer reviews. Explore real operator scenarios Thakura is architected to solve — and if you’re piloting Thakura, we’d love to feature your verified story.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous operator scenario"
            className="w-10 h-10 rounded-xl bg-white border border-surface-border hover:border-navy/40 flex items-center justify-center text-navy shadow-sm transition hover:-translate-y-0.5 active:scale-95"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next operator scenario"
            className="w-10 h-10 rounded-xl bg-navy text-white hover:bg-navy-700 flex items-center justify-center shadow-pop-navy transition hover:-translate-y-0.5 active:scale-95"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div key={idx} className="card p-6 sm:p-8 bg-white grid lg:grid-cols-12 gap-6 items-center animate-pop-in">
        <div className="lg:col-span-8 space-y-4">
          <span className="inline-block rounded-full bg-gold-soft text-gold px-3 py-1 text-xs font-bold">
            {current.role}
          </span>
          <h3 className="text-2xl font-bold text-navy">{current.focus}</h3>
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl bg-surface p-4 border border-surface-border">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle mb-1">The Friction</p>
              <p className="text-sm text-ink-muted leading-relaxed">{current.challenge}</p>
            </div>
            <div className="rounded-xl bg-brand-soft/65 p-4 border border-brand/20">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand mb-1">With Thakura</p>
              <p className="text-sm text-navy leading-relaxed">{current.solution}</p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 rounded-2xl bg-navy text-white p-6 flex flex-col justify-between gap-4 bg-grid-dark">
          <div>
            <p className="text-3xl font-extrabold text-amber-300">{current.metric}</p>
            <p className="text-sm text-slate-300 mt-1">{current.metricLabel}</p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center justify-between gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-semibold text-white transition active:scale-95"
          >
            <span>Share a verified pilot story</span>
            <ArrowRight className="w-4 h-4 text-emerald-300" />
          </Link>
        </div>
      </div>

      <div className="flex justify-center gap-2">
        {OPERATOR_PROFILES.map((p, i) => (
          <button
            key={p.role}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`View ${p.role}`}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === idx ? 'w-8 bg-brand' : 'w-2 bg-slate-300 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
