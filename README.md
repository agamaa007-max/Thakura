# Thakura — AI-Powered Financial Operations SaaS

> **Your Business Finances. One Intelligent Platform.**

Thakura unifies Accounts Payable (bills), Accounts Receivable (invoicing), Vendor & Customer Management, Business Expenses, Approval Workflows, Financial Reporting, Payment Tracking, and a server-side Gemini AI Financial Assistant into a multi-tenant SaaS platform.

## Tech Stack
- **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts, React Hook Form, Zod, jsPDF
- **Backend:** Node.js, Express.js REST API (`/api/v1`), Helmet, CORS, Rate Limiting, Zod, Multer, pdf-parse
- **Database / Auth / Storage:** Supabase PostgreSQL (with strict RLS), Supabase Auth, Supabase Storage (private bucket)
- **AI:** Google Gemini API (server-side only)
- **Testing:** Vitest, React Testing Library, Supertest, Playwright
- **Deployment Target:** Hostinger (Node.js-compatible Web App Hosting or KVM VPS) + Supabase

## Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` into:
- `backend/.env` (server secrets: Supabase service role, Gemini API key, optional SMTP)
- `frontend/.env` (public keys only: `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)

See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) for database setup.

### 3. Run Development Servers
```bash
npm run dev:backend   # Starts Express API on http://localhost:4000
npm run dev:frontend  # Starts Vite SPA on http://localhost:5173
```

### 4. Run Tests & Production Build
```bash
npm run test:backend
npm run test:frontend
npm run build
```

## Documentation
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/API.md](docs/API.md)
- [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)
- [docs/HOSTINGER_DEPLOYMENT.md](docs/HOSTINGER_DEPLOYMENT.md)
- [SECURITY.md](SECURITY.md)
- [PROJECT_STATUS.md](PROJECT_STATUS.md)
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md)
