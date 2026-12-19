import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './contexts/ToastContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';

import PublicLayout from './layouts/PublicLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import AppLayout from './layouts/AppLayout.jsx';

import HomePage from './pages/public/HomePage.jsx';
import {
  AccountsPayablePage,
  AccountsReceivablePage,
  ExpenseManagementPage,
  ProductPage,
} from './pages/public/ModulePages.jsx';
import PricingPage from './pages/public/PricingPage.jsx';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  SecurityPage,
  TermsOfServicePage,
} from './pages/public/CompanyPages.jsx';

import {
  ForgotPasswordPage,
  LoginPage,
  OnboardingPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages.jsx';

import DashboardPage from './pages/app/DashboardPage.jsx';
import BillsPage from './pages/app/BillsPage.jsx';
import InvoicesPage from './pages/app/InvoicesPage.jsx';
import { CustomersPage, VendorsPage } from './pages/app/PartiesPage.jsx';
import ExpensesPage from './pages/app/ExpensesPage.jsx';
import PaymentsPage from './pages/app/PaymentsPage.jsx';
import ApprovalsPage from './pages/app/ApprovalsPage.jsx';
import ReportsPage from './pages/app/ReportsPage.jsx';
import NotificationsPage from './pages/app/NotificationsPage.jsx';
import SettingsPage from './pages/app/SettingsPage.jsx';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Marketing Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/product" element={<ProductPage />} />
              <Route path="/accounts-payable" element={<AccountsPayablePage />} />
              <Route path="/accounts-receivable" element={<AccountsReceivablePage />} />
              <Route path="/expense-management" element={<ExpenseManagementPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/security" element={<SecurityPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsOfServicePage />} />
            </Route>

            {/* Authentication */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute requireOrg={false}>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Authenticated SaaS Workspace */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="accounts-payable" element={<BillsPage />} />
              <Route path="accounts-receivable" element={<InvoicesPage />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="bills" element={<BillsPage />} />
              <Route path="vendors" element={<VendorsPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="approvals" element={<ApprovalsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
