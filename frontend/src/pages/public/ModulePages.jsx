import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  FileText,
  BarChart3,
  Layers,
} from 'lucide-react';
import { Button } from '../../components/ui/index.jsx';

function FeaturePageTemplate({ badge, title, description, icon: Icon, highlights, workflows }) {
  return (
    <div>
      <section className="bg-surface bg-grid-warm border-b border-surface-border py-16 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand mb-5">
            <Icon className="w-4 h-4" /> {badge}
          </span>
          <h1 className="text-4xl font-extrabold text-navy tracking-tight">{title}</h1>
          <p className="mt-4 text-lg text-ink-muted max-w-3xl leading-relaxed">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup"><Button variant="primary" size="lg">Get Started <ArrowRight className="w-4 h-4" /></Button></Link>
            <Link to="/pricing"><Button variant="secondary" size="lg">View Pricing</Button></Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-navy mb-8">Core Capabilities</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {highlights.map(([hTitle, hDesc]) => (
              <div key={hTitle} className="card-interactive p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-navy">{hTitle}</h3>
                    <p className="text-sm text-ink-muted mt-1 leading-relaxed">{hDesc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {workflows && (
            <div className="mt-14 card p-7 bg-surface">
              <h2 className="text-xl font-bold text-navy mb-5">How the workflow runs</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {workflows.map(([step, detail], idx) => (
                  <div key={step} className="bg-white rounded-xl border border-slate-200 p-4">
                    <span className="inline-flex w-7 h-7 rounded-full bg-navy text-white text-xs font-bold items-center justify-center mb-3">
                      {idx + 1}
                    </span>
                    <h3 className="text-sm font-bold text-navy">{step}</h3>
                    <p className="text-xs text-ink-muted mt-1">{detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function ProductPage() {
  return (
    <FeaturePageTemplate
      badge="Platform Overview"
      icon={Layers}
      title="One unified operating system for business finance"
      description="Thakura connects payables, receivables, expenses, vendors, customers, approvals, and financial reporting inside a secure multi-tenant platform."
      highlights={[
        ['Accounts Payable & Receivable', 'Track incoming invoices and outgoing vendor bills with automatic tax, discount, and balance calculations.'],
        ['Approval Workflows & Audit Logs', 'Route bills and expenses to Finance Managers or Admins with mandatory rejection reasons and full timestamped history.'],
        ['Reporting & Exports', 'Run Profit & Loss, Cash Flow, AP/AR, Vendor, Customer, and Expense reports with CSV and PDF export.'],
        ['Multi-Tenant Security', 'Enforced at both PostgreSQL Row Level Security and Express API middleware layers.'],
      ]}
      workflows={[
        ['Create Organization', 'Configure currency, tax preferences, and invite your team.'],
        ['Record Operations', 'Manage bills, customer invoices, vendors, and expenses.'],
        ['Review & Approve', 'Authorized approvers verify spend before recording payments.'],
        ['Analyze & Report', 'Monitor real-time KPIs, cash flow charts, and financial reports.'],
      ]}
    />
  );
}

export function AccountsPayablePage() {
  return (
    <FeaturePageTemplate
      badge="Accounts Payable"
      icon={ArrowUpRight}
      title="Take control of every vendor bill and approval"
      description="Manage vendor bills end to end—from draft creation and private PDF storage to multi-role approvals, partial payment tracking, and CSV exports."
      highlights={[
        ['Bill Lifecycle Tracking', 'Draft, Pending Approval, Approved, Scheduled, Partially Paid, Paid, Overdue, Rejected, and Cancelled statuses.'],
        ['Private Document Attachments', 'Upload vendor PDFs or images into private Supabase Storage accessed solely through short-lived signed URLs.'],
        ['Vendor Management', 'Maintain vendor profiles, payment terms, masked tax IDs, outstanding balances, and bill histories.'],
        ['Server-Side Approval Rules', 'Only authorized Owner, Admin, or Finance Manager roles can approve or reject bills.'],
      ]}
      workflows={[
        ['Bill Intake', 'Create bill line items or extract fields via AI.'],
        ['Approval Routing', 'Submit bills into the pending approval queue.'],
        ['Decision & Audit', 'Approve or reject with logged user and timestamp.'],
        ['Payment Tracking', 'Record outgoing payments and track remaining balances.'],
      ]}
    />
  );
}

export function AccountsReceivablePage() {
  return (
    <FeaturePageTemplate
      badge="Accounts Receivable"
      icon={ArrowDownLeft}
      title="Professional invoicing and clear receivables tracking"
      description="Issue uniquely numbered customer invoices, generate branded PDFs in one click, send optional SMTP emails, and reconcile partial or full payments."
      highlights={[
        ['Branded PDF Generation', 'Download polished, Thakura-branded PDF invoices containing business details, line items, taxes, and payment instructions.'],
        ['Unique Sequence Generation', 'Atomic PostgreSQL invoice numbering prevents duplicate invoice numbers inside an organization.'],
        ['Customer Financial Summaries', 'See every customer’s total billed volume, outstanding balance, and complete invoice history.'],
        ['Payment Recording', 'Log incoming payments with idempotency keys, payment methods, and references.'],
      ]}
      workflows={[
        ['Draft Invoice', 'Select customer, line items, discounts, and due date.'],
        ['Generate & Send', 'Download PDF or email via your configured SMTP provider.'],
        ['Follow Up', 'Identify overdue balances and trigger payment reminders.'],
        ['Reconcile', 'Record partial or full payments to update balances automatically.'],
      ]}
    />
  );
}

export function ExpenseManagementPage() {
  return (
    <FeaturePageTemplate
      badge="Expense Management"
      icon={Wallet}
      title="Track business expenses and receipts without friction"
      description="Employees submit expenses with PDF or image receipts while finance teams categorize, review, approve, and export clean expense reports."
      highlights={[
        ['Default & Custom Categories', 'Ships with 10 standard categories plus custom category management per organization.'],
        ['Receipt Vault', 'Store PDF, PNG, JPEG, and WebP receipts securely with file type and size validation.'],
        ['Scoped Employee Access', 'Employees view and edit only their own drafts/submissions; finance roles oversee the organization.'],
        ['Instant CSV Exports', 'Download formula-injection-safe CSV reports ready for spreadsheet analysis.'],
      ]}
      workflows={[
        ['Capture Expense', 'Enter amount, tax, vendor, date, and category.'],
        ['Attach Receipt', 'Upload PDF or image receipt directly to private storage.'],
        ['Submit for Review', 'Notify approvers automatically inside Thakura.'],
        ['Report Spend', 'Monitor largest categories on the dashboard and reports.'],
      ]}
    />
  );
}

export function AiAutomationPage() {
  return (
    <FeaturePageTemplate
      badge="AI Automation"
      icon={Sparkles}
      title="Gemini-powered intelligence grounded in your real data"
      description="Extract structured invoice and receipt fields, auto-suggest expense categories, and ask natural-language questions backed strictly by your organization’s live database."
      highlights={[
        ['Invoice & Receipt Extraction', 'Upload PDFs or images to parse vendor names, dates, totals, taxes, and line items into structured JSON.'],
        ['Expense Categorization', 'Get smart category suggestions aligned to your organization’s configured expense categories.'],
        ['Financial Q&A Assistant', 'Ask about overdue invoices, unpaid bills, largest categories, or monthly spend using live org context.'],
        ['Safety Guardrails', 'API key stays strictly server-side. AI never approves payments, transfers money, or mutates records autonomously.'],
      ]}
      workflows={[
        ['Server-Side Auth', 'Request verifies JWT, organization membership, and rate limit.'],
        ['Live Context Snapshot', 'Backend pulls strictly your org’s permitted financial data.'],
        ['Gemini Analysis', 'Structured extraction or grounded financial explanation.'],
        ['Human Control', 'You review and decide before saving or taking action.'],
      ]}
    />
  );
}
