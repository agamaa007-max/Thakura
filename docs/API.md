# Thakura REST API Documentation

Base URL: `/api/v1`

## Authentication & Tenant Context
All protected endpoints require:
- `Authorization: Bearer <supabase_access_token>`
- `x-organization-id: <organization_uuid>` (for org-scoped endpoints)

## Standard Error Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable summary",
    "details": []
  }
}
```
When an external integration is unconfigured:
- HTTP `503` with `code: "SERVICE_NOT_CONFIGURED"` and a `setupGuide` hint.

## Endpoints

### System
- `GET /health` — Service & integration readiness check (public)
- `POST /contact` — Submit public marketing contact inquiry (public, rate-limited)

### Auth & Organizations
- `GET /me` — Current user profile + organization memberships
- `PUT /me` — Update current user profile
- `GET /organizations` — List user's organizations
- `POST /organizations` — Create a new organization (creator becomes `owner`)
- `GET /organizations/:id/members` — List members & pending invitations
- `POST /organizations/:id/invitations` — Invite member by email (owner/admin)
- `PATCH /organizations/:id/members/:memberId` — Update member role/status (owner/admin)
- `DELETE /organizations/:id/members/:memberId` — Remove member (owner/admin)

### Dashboard
- `GET /dashboard/summary?months=6` — Live KPIs, Revenue vs Expenses, Cash Flow, Invoice Status, Expense Categories, Payment Trends, pending approvals, overdue invoices, recent activity

### Vendors & Customers
- `GET /vendors`, `POST /vendors`, `GET /vendors/:id`, `PUT /vendors/:id`, `PATCH /vendors/:id/archive`
- `GET /customers`, `POST /customers`, `GET /customers/:id`, `PUT /customers/:id`, `PATCH /customers/:id/archive`

### Accounts Payable (Bills)
- `GET /bills`, `POST /bills`, `GET /bills/:id`, `PUT /bills/:id`, `DELETE /bills/:id`
- `POST /bills/:id/submit` — Submit bill for approval
- `POST /bills/:id/document` — Upload PDF/image document (multipart/form-data, max 10MB)
- `GET /bills/:id/document-url` — Short-lived signed URL for private document
- `GET /bills/export` — Export bills CSV

### Accounts Receivable (Invoices)
- `GET /invoices`, `POST /invoices`, `GET /invoices/:id`, `PUT /invoices/:id`, `DELETE /invoices/:id` (draft only)
- `POST /invoices/:id/send` — Mark sent and send email if SMTP configured
- `POST /invoices/:id/remind` — Send payment reminder if SMTP configured
- `GET /invoices/export` — Export invoices CSV

### Expenses & Categories
- `GET /expenses`, `POST /expenses`, `PUT /expenses/:id`, `DELETE /expenses/:id`
- `POST /expenses/:id/submit` — Submit expense for approval
- `POST /expenses/:id/receipt` — Upload receipt PDF/image
- `GET /expenses/:id/receipt-url` — Short-lived signed URL
- `GET /expenses/export` — Export expenses CSV
- `GET /expense-categories`, `POST /expense-categories`, `DELETE /expense-categories/:id`

### Payments
- `GET /payments`, `POST /payments` (idempotency supported), `PATCH /payments/:id/reconcile`

### Approvals
- `GET /approvals?status=pending`
- `POST /approvals/:id/approve` (owner/admin/finance_manager)
- `POST /approvals/:id/reject` (owner/admin/finance_manager, requires reason)
- `GET /approvals/history`

### AI Financial Assistant (Gemini — server-side only)
- `GET /ai/status` — Check Gemini configuration status
- `POST /ai/chat` — Natural-language Q&A grounded strictly in caller's org data
- `POST /ai/extract-document` — Extract invoice/bill/receipt fields from uploaded file or pasted text
- `POST /ai/categorize-expense` — Suggest expense category from description & vendor

### Reports
- `GET /reports/:type?from=YYYY-MM-DD&to=YYYY-MM-DD`
  Types: `profit_and_loss`, `revenue`, `expenses`, `accounts_payable`, `accounts_receivable`, `vendors`, `customers`, `invoices`, `payments`, `cash_flow`
- `GET /reports/:type/export?from=...&to=...` — Download CSV

### Notifications & Settings
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`
- `GET /settings`, `PUT /settings` (org profile + preferences), `GET /settings/activity-logs`, `GET /settings/subscription`
