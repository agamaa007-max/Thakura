# Security Policy — Thakura

## Security Architecture
1. **Authentication**: Handled by Supabase Auth (bcrypt/scrypt hashing, signed JWTs, email verification, password recovery). Passwords are never stored in application tables.
2. **Multi-Tenant Isolation**: Every table enforces Supabase Row Level Security (RLS) via `is_org_member(organization_id)` and `has_org_role(organization_id, roles)`.
3. **Server-Side Authorization**: Express API validates the Bearer JWT on every protected route, verifies active org membership in PostgreSQL, and enforces RBAC role checks before mutating any record.
4. **Secret Management**: `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `SMTP_PASS`, and `STRIPE_WEBHOOK_SECRET` live strictly in backend environment variables. `.env` files are excluded in `.gitignore`.
5. **Input Validation & Output Encoding**: Zod validates all API payloads and forms. React escapes rendered content by default. Helmet sets hardened HTTP headers.
6. **File Upload Security**: Private `documents` bucket (never public), strict MIME/extension allowlist (PDF, PNG, JPEG, WebP), 10MB cap, and short-lived signed URLs for downloads.
7. **Rate Limiting & Abuse Protection**: Express rate limits applied globally, stricter limits on contact form and AI endpoints.
8. **Audit Logging**: Financial mutations (bills, invoices, expenses, payments, approvals, members, settings) are logged to `activity_logs`.
9. **AI Safety**: Gemini API is server-side only, grounded strictly in the caller's authorized organization data, and never autonomously executes payments or mutates financial records.
10. **Payments Safety**: Manual payment recording does not move money or pretend to integrate with banks. Future Stripe integration requires webhook signature verification and idempotency keys.

## Reporting a Vulnerability
Do not open public issues for security vulnerabilities. Contact the security team directly via the configured contact channel listed on your deployment's Security page.
