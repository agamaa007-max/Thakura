# Thakura — System Architecture

## 1. Overview
Thakura is a multi-tenant, AI-powered Financial Operations SaaS platform built with:
- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts, React Hook Form, Zod, jsPDF.
- **Backend**: Node.js + Express REST API (`/api/v1`) enforcing server-side validation, RBAC, rate limiting, audit logging, PDF/document extraction, and Gemini AI orchestration.
- **Database, Auth & Storage**: Supabase PostgreSQL with Row Level Security (RLS), Supabase Auth (JWT), and Supabase Storage private buckets (`documents`).
- **AI**: Google Gemini API called exclusively server-side via the backend. Never exposed to the browser.

## 2. Multi-Tenant Isolation Model
Every business entity belongs to an `organization_id`. Isolation is enforced at **two independent layers**:
1. **Database Layer (Supabase RLS)**: Every table has RLS enabled. Policies call `public.is_org_member(organization_id)` and `public.has_org_role(organization_id, allowed_roles)`. Even if an API bug occurred, PostgreSQL refuses cross-organization reads/writes.
2. **Backend API Layer (Express middleware)**: Requests must supply a valid Supabase Bearer JWT and an active `x-organization-id` header (or query/body parameter). `requireAuth` validates the token via Supabase Auth, and `requireOrgContext` verifies active membership in `organization_members` and attaches the verified `role` to `req.org`.

## 3. Roles & Permissions (RBAC)
Supported roles (stored in `roles` and referenced by `organization_members.role_key`):
| Role | Key | Summary |
|---|---|---|
| Super Admin | `super_admin` | Platform-level administration |
| Organization Owner | `owner` | Full org ownership, billing, members, destructive actions |
| Administrator | `admin` | Manage org settings, members, all financial modules |
| Finance Manager | `finance_manager` | Approve/reject bills & expenses, manage AP/AR/payments/reports |
| Accountant | `accountant` | Create/edit bills, invoices, expenses, vendors, customers, reports |
| Employee | `employee` | Submit expenses, view own records and permitted dashboards |
| Viewer | `viewer` | Read-only access to dashboards, reports, and financial records |

## 4. Module Flow
```mermaid
flowchart LR
  Browser["React + Vite SPA"] -->|Bearer JWT + x-organization-id| API["Node.js + Express API"]
  Browser -->|Auth Session Only| Auth["Supabase Auth"]
  API -->|Verify JWT| Auth
  API -->|Parameterized Queries| DB["Supabase PostgreSQL + RLS"]
  API -->|Signed URLs / Private Uploads| Storage["Supabase Storage"]
  API -->|Server-side Only| Gemini["Google Gemini API"]
  API -->|Optional SMTP| Email["Email Provider"]
```

## 5. Honest Integration Policy
When external credentials (`SUPABASE_URL`, `GEMINI_API_KEY`, `SMTP_HOST`, `STRIPE_SECRET_KEY`) are not configured:
- Health endpoint (`/api/v1/health`) accurately reports which services are `configured` vs `unconfigured`.
- Protected endpoints return HTTP `503` with `{ error: { code: "SERVICE_NOT_CONFIGURED", message, setupGuide } }`.
- UI surfaces honest configuration banners and never fabricates financial records, payments, emails, or AI insights.

## 6. Subscription & Billing Readiness
Plans defined in `subscriptions`: `free`, `starter`, `growth`, `business`.
Limits and feature flags are modeled per plan without claiming any payment occurred. Future Stripe integration uses verified webhook signatures and idempotency keys.

## 7. Security Risks & Mitigations
- **Cross-tenant data leak**: Mitigated via RLS + server-side `requireOrgContext`.
- **Privilege escalation**: Mitigated via `requireRole(...)` on every mutating route and DB checks on approval transitions.
- **Secret exposure**: `.env` gitignored; Gemini and service-role keys strictly in backend.
- **Malicious file uploads**: Extension + MIME allowlist + size limit + private storage bucket with signed URLs.
- **XSS / Injection**: React auto-escaping, Zod validation, Helmet headers, parameterized Supabase PostgREST queries.
- **Brute force / AI cost abuse**: Global rate limit + stricter AI rate limit.
- **Auditability**: `activity_logs` records all critical mutations with actor, org, entity, and timestamp.
