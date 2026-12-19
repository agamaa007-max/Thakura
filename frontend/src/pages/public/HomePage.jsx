import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Users,
  BarChart3,
  Lock,
  ChevronDown,
  Globe,
  FileText,
  Receipt,
} from 'lucide-react';
import { Button } from '../../components/ui/index.jsx';
import { PRICING_PLANS } from '../../lib/constants.js';
import {
  InteractiveCommandCenter,
  OperatorSpotlight,
  Reveal,
  RoiEstimator,
  RoleMatrixShowcase,
  SpotlightCard,
} from '../../components/interactive/MotionKit.jsx';

const FAQS = [
  {
    q: 'How does Thakura isolate my company financial data?',
    a: 'Every organization runs in a strict multi-tenant architecture backed by PostgreSQL Row Level Security (RLS) policies and server-side role verification on every API request.',
  },
  {
    q: 'Does Thakura replace my certified accountant or move money directly?',
    a: 'No. Thakura manages financial operations workflows—bills, invoices, expenses, approvals, payment tracking, and AI-assisted analysis. It does not pretend to execute bank transfers or provide certified accounting advice.',
  },
  {
    q: 'How does Thakura handle approvals and auditability?',
    a: 'Bills and expenses route through role-based approval queues. Authorized Owners, Admins, and Finance Managers can approve or reject with mandatory rejection reasons and full timestamped audit history.',
  },
  {
    q: 'Can multiple team members collaborate with different permissions?',
    a: 'Yes. Thakura supports seven distinct roles: Super Admin, Organization Owner, Administrator, Finance Manager, Accountant, Employee, and Viewer.',
  },
  {
    q: 'Can I deploy Thakura with multiple currencies?',
    a: 'Yes. Organizations configure their default currency and date format, and individual invoices, bills, vendors, and customers support multi-currency fields.',
  },
];

const TICKER_ITEMS = [
  'Accounts Payable',
  'PDF Invoicing',
  'Multi-Currency (USD · EUR · GBP · INR · CAD · AUD)',
  'PostgreSQL RLS Isolation',
  '7-Role Approvals',
  'Private Receipt Vault',
  'Payment Reconciliation',
  'Audit Logs',
  'CSV & PDF Exports',
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section — Warm Editorial Surface + Interactive Command Center */}
      <section className="relative bg-surface bg-grid-warm border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="text-center max-w-3xl mx-auto animate-pop-in">
            <span className="inline-flex items-center gap-2 rounded-full bg-white border border-surface-border shadow-sm px-4 py-1.5 text-xs font-bold text-navy mb-6">
              <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
              Financial Operations SaaS Platform
              <span className="text-gold font-extrabold">· Multi-Tenant</span>
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold text-navy tracking-[-0.03em] leading-[1.06]">
              Your Business Finances.{' '}
              <span className="text-brand relative inline-block">
                One Intelligent Platform.
                <svg
                  className="absolute -bottom-2 left-0 w-full h-3 text-gold/70"
                  viewBox="0 0 300 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 9.5C74 2.5 224 2.5 298 8.5"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-7 text-lg text-ink-muted leading-relaxed max-w-2xl mx-auto">
              Unite Accounts Payable, customer invoicing, receipt tracking, multi-role approvals, and real-time financial reporting inside one calm, tactile workspace designed for serious finance teams.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link to="/signup" className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="w-full sm:w-auto px-8 py-3.5 text-[15px]">
                  Get Started <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/product" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto px-8 py-3.5 text-[15px]">
                  Explore Platform
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-2.5 text-xs font-semibold text-ink-muted">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-brand" /> Row-level multi-tenant security</span>
              <span className="inline-flex items-center gap-1.5"><Globe className="w-4 h-4 text-gold" /> Multi-currency ready</span>
              <span className="inline-flex items-center gap-1.5"><Lock className="w-4 h-4 text-navy" /> Role-based approval audit trail</span>
            </div>
          </div>

          {/* Interactive Moveable Command Center */}
          <div className="mt-14 px-1">
            <InteractiveCommandCenter />
          </div>
        </div>
      </section>

      {/* Smooth Pausable Marquee Strip */}
      <div className="bg-navy text-white border-b border-white/10 py-3.5 overflow-hidden marquee-track">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-200">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={`${item}-${i}`} className="inline-flex items-center gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Bento Core Features Grid with Spotlight Hover */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-wider text-gold">Platform Architecture</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-tight mt-1.5">
                  Every workflow your finance desk touches
                </h2>
              </div>
              <Link to="/product">
                <Button variant="soft" size="sm">View full platform <ArrowRight className="w-4 h-4" /></Button>
              </Link>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: ArrowUpRight, title: 'Accounts Payable', desc: 'Capture vendor bills, attach private PDFs, enforce approval thresholds, and monitor unpaid balances.', to: '/accounts-payable', chip: 'AP Workflow' },
              { icon: ArrowDownLeft, title: 'Accounts Receivable', desc: 'Auto-numbered customer invoices, branded jsPDF downloads, partial payment logs, and overdue reminders.', to: '/accounts-receivable', chip: 'AR & PDF' },
              { icon: Wallet, title: 'Expense Management', desc: 'Employee submissions with receipt vaults, custom categories, tax fields, and safe CSV exports.', to: '/expense-management', chip: 'Receipts' },
              { icon: Users, title: 'Vendors & Customers', desc: 'Centralized profiles, payment terms, role-masked tax IDs, and live rolled-up balances.', to: '/product', chip: 'Directory' },
              { icon: BarChart3, title: 'Financial Reporting', desc: '10 live reports distinguishing accrual and cash basis with CSV and PDF export.', to: '/product', chip: '10 Reports' },
              { icon: ShieldCheck, title: 'Approvals & Audit Trail', desc: 'Multi-role bill and expense approvals with mandatory rejection reasons and full activity logs.', to: '/security', chip: 'RBAC' },
            ].map(({ icon: Icon, title, desc, to, chip }, idx) => (
              <Reveal key={title} delay={idx * 60}>
                <Link to={to} className="block h-full">
                  <SpotlightCard className="p-6 h-full flex flex-col group">
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="rounded-full bg-surface border border-surface-border px-2.5 py-0.5 text-[11px] font-bold text-ink-muted">
                        {chip}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-navy group-hover:text-brand transition">{title}</h3>
                    <p className="text-sm text-ink-muted mt-2 leading-relaxed flex-1">{desc}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
                      Explore module <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </SpotlightCard>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive ROI / Time-Saved Calculator */}
      <section className="py-16 bg-surface bg-grid-warm border-y border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <RoiEstimator />
          </Reveal>
        </div>
      </section>

      {/* Interactive Role-Permission Switcher + Operator Workflow Spotlight */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          <Reveal>
            <RoleMatrixShowcase />
          </Reveal>

          <Reveal>
            <OperatorSpotlight />
          </Reveal>
        </div>
      </section>

      {/* Deep Midnight Security & AI Feature Band */}
      <section className="py-20 bg-navy text-white bg-grid-dark relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center relative">
          <Reveal>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="w-4 h-4" /> Security &amp; Governance by Design
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 leading-tight tracking-tight">
              Built like real fintech infrastructure, not a prototype
            </h2>
            <p className="text-slate-300 mt-4 leading-relaxed">
              Every query is tenant-scoped via PostgreSQL Row Level Security, validated server-side with Zod, logged to an audit trail, and guarded against unauthorized approvals. Private documents stay locked behind signed URLs.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup"><Button variant="gold" size="lg">Get Started <ArrowRight className="w-4 h-4" /></Button></Link>
              <Link to="/security"><Button variant="secondary" size="lg">Security Architecture</Button></Link>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              [ShieldCheck, 'PostgreSQL RLS', 'Strict database-level multi-tenant data isolation'],
              [Users, '7 RBAC Roles', 'Granular permissions across owners, finance & staff'],
              [Receipt, 'Private Vault', 'Short-lived signed URLs for bills and receipts'],
              [FileText, 'Safe Exports', 'Formula-injection-neutralized CSV & crisp jsPDF'],
            ].map(([Icon, title, desc], i) => (
              <Reveal key={title} delay={i * 75}>
                <div className="rounded-2xl bg-white/10 border border-white/10 p-5 hover:bg-white/[0.14] hover:-translate-y-1 transition duration-300">
                  <Icon className="w-5 h-5 text-emerald-300 mb-3" />
                  <h3 className="font-bold text-white">{title}</h3>
                  <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 bg-surface border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-brand">Transparent Plans</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-navy mt-1.5 tracking-tight">Start free, grow with confidence</h2>
              <p className="text-ink-muted mt-3">No hidden fees. Subscription checkout activates only after configuring your payment provider.</p>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PRICING_PLANS.map((plan, idx) => (
              <Reveal key={plan.key} delay={idx * 65}>
                <SpotlightCard className={`p-6 h-full flex flex-col ${plan.popular ? 'border-2 border-brand ring-4 ring-brand/10' : ''}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-navy">{plan.name}</h3>
                    {plan.popular && <span className="text-[11px] font-bold bg-gold-soft text-gold px-2.5 py-0.5 rounded-full">Popular</span>}
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{plan.tagline}</p>
                  <p className="text-3xl font-extrabold text-navy mt-5 tabular-nums">
                    ${plan.priceMonthly}<span className="text-sm font-medium text-ink-muted">/mo</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-ink-muted flex-1">
                    {plan.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/signup" className="mt-6">
                    <Button variant={plan.popular ? 'primary' : 'secondary'} className="w-full">Get Started</Button>
                  </Link>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/pricing" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
              Compare all features &amp; annual discount <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-navy text-center mb-10 tracking-tight">Frequently asked questions</h2>
          </Reveal>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-navy hover:bg-surface transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-5 h-5 text-brand shrink-0 transition-transform duration-300 ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 text-sm text-ink-muted leading-relaxed border-t border-slate-100 pt-3 animate-pop-in">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Bold CTA */}
      <section className="py-20 bg-brand text-white bg-grid-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Reveal>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Bring clarity to every payable, receivable, and expense
            </h2>
            <p className="mt-4 text-emerald-100 text-lg max-w-2xl mx-auto">
              Create your isolated workspace in minutes and invite your finance team with granular role permissions.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <Link to="/signup"><Button variant="gold" size="lg" className="px-8">Get Started Free <ArrowRight className="w-4 h-4" /></Button></Link>
              <Link to="/contact"><Button variant="secondary" size="lg" className="px-8">Contact Team</Button></Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
