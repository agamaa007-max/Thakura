import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  Receipt,
  Building2,
  Users,
  Wallet,
  CreditCard,
  CheckSquare,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { ROLE_LABELS } from '../lib/constants.js';

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/accounts-payable', label: 'Accounts Payable', icon: ArrowUpRight },
  { to: '/app/accounts-receivable', label: 'Accounts Receivable', icon: ArrowDownLeft },
  { to: '/app/invoices', label: 'Invoices', icon: FileText },
  { to: '/app/bills', label: 'Bills', icon: Receipt },
  { to: '/app/vendors', label: 'Vendors', icon: Building2 },
  { to: '/app/customers', label: 'Customers', icon: Users },
  { to: '/app/expenses', label: 'Expenses', icon: Wallet },
  { to: '/app/payments', label: 'Payments', icon: CreditCard },
  { to: '/app/approvals', label: 'Approvals', icon: CheckSquare },
  { to: '/app/reports', label: 'Reports', icon: BarChart3 },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const {
    user,
    profile,
    organizations,
    activeOrg,
    role,
    selectOrganization,
    signOut,
    api,
  } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!activeOrg?.id) return;
    let cancelled = false;
    api('/notifications')
      .then((res) => {
        if (!cancelled) setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeOrg?.id, api]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const renderNav = (onClick) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
              isActive
                ? 'bg-brand text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{label}</span>
          {label === 'Notifications' && unreadCount > 0 && (
            <span className="ml-auto inline-flex items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-navy text-white z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <NavLink to="/app"><BrandLogo dark /></NavLink>
        </div>

        {/* Organization switcher */}
        <div className="px-3 pt-4 pb-2 border-b border-white/10">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2">
            Organization
          </label>
          <div className="relative mt-1.5">
            <select
              value={activeOrg?.id || ''}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  navigate('/onboarding');
                } else {
                  selectOrganization(e.target.value);
                }
              }}
              className="w-full appearance-none rounded-lg bg-white/10 text-white text-sm font-medium pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-brand"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id} className="text-ink bg-white">
                  {org.name}
                </option>
              ))}
              <option value="__new__" className="text-brand bg-white">
                + Create Organization
              </option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-300 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          {role && (
            <p className="text-[11px] text-emerald-300 px-2 mt-1.5 truncate">
              Role: {ROLE_LABELS[role] || role}
            </p>
          )}
        </div>

        {renderNav()}

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-brand-soft text-brand font-bold text-xs flex items-center justify-center shrink-0">
              {(profile?.full_name || user?.email || 'U').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-900/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] flex flex-col bg-navy text-white h-full shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <BrandLogo dark />
              <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10" aria-label="Close sidebar">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav(() => setSidebarOpen(false))}
            <div className="p-3 border-t border-white/10">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                <LogOut className="w-4 h-4" /> Log out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-navy hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy truncate">
                {activeOrg?.name || 'Thakura Workspace'}
              </p>
              <p className="text-[11px] text-ink-muted hidden sm:block">
                Currency: {activeOrg?.default_currency || 'USD'} · {ROLE_LABELS[role] || 'Member'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/app/invoices?new=1')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-brand-soft text-brand px-3 py-1.5 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              <Plus className="w-3.5 h-3.5" /> New Invoice
            </button>
            <button
              onClick={() => navigate('/app/bills?new=1')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-navy-50 text-navy px-3 py-1.5 text-xs font-semibold hover:bg-slate-200 transition"
            >
              <Plus className="w-3.5 h-3.5" /> New Bill
            </button>
            <button
              onClick={() => navigate('/app/notifications')}
              className="relative p-2 rounded-lg text-ink-muted hover:bg-slate-100 hover:text-navy"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
