import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck, BarChart3, Lock } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-surface">
      <div className="hidden lg:flex flex-col justify-between bg-navy p-12 text-white">
        <Link to="/">
          <BrandLogo dark size="lg" />
        </Link>
        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Your Business Finances. One Intelligent Platform.
          </h1>
          <p className="text-slate-300 leading-relaxed">
            Control accounts payable, accounts receivable, expenses, approvals, and financial insights in one secure multi-tenant workspace.
          </p>
          <div className="space-y-3 pt-2">
            {[
              [ShieldCheck, 'Multi-tenant isolation enforced with PostgreSQL RLS'],
              [Lock, 'Role-based approvals and complete audit trails'],
              [BarChart3, 'Live financial reports, PDF invoices & CSV exports'],
            ].map(([Icon, text]) => (
              <div key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-emerald-300" />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} Thakura • Secure Financial Operations
        </p>
      </div>

      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Link to="/"><BrandLogo size="lg" /></Link>
          </div>
          <div className="card p-7 sm:p-8">
            <Outlet />
          </div>
          <p className="text-center text-xs text-ink-muted mt-6">
            <Link to="/" className="hover:text-navy underline underline-offset-2">Back to website</Link>
            {' · '}
            <Link to="/security" className="hover:text-navy underline underline-offset-2">Security</Link>
            {' · '}
            <Link to="/privacy" className="hover:text-navy underline underline-offset-2">Privacy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
