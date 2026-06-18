# KzoHubQR

KzoHubQR is a QR attendance system for Kyzylorda Hub.

The app is a static frontend plus Node.js Vercel Functions API. The production database is Supabase.

## Roles

- Super admin: head office account. Adds hubs and director accounts.
- Hub director: local admin account scoped to Kyzylorda Hub. Adds and manages employees for that hub.
- Employee: scans the common QR to check in and check out.

The QR code is common. Location binding is handled by the hub settings: each hub stores its own coordinates and allowed radius, and scans are checked against those coordinates.

## Stack

- Frontend: static HTML/CSS/JavaScript
- API: Node.js Vercel Functions in `api/`
- Database: Supabase tables in the public schema
- Deployment: Vercel

## Supabase Setup

Open Supabase SQL Editor and run:

1. `supabase/schema.sql`
2. Optional demo data: `supabase/seed_demo.sql`

The Node API expects these tables:

- `hubs`
- `users`
- `employees`
- `attendance_logs`
- `gate_qrs`

There are no lessons, students, or schedules in the current model.

## Environment Variables

Set these in Vercel Project Settings -> Environment Variables:

```text
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
```

Optional admin API protection:

```text
KZOHUB_REQUIRE_ADMIN_API_KEY=1
KZOHUB_ADMIN_API_KEY=change-this-key
```

If admin API protection is enabled, set the same key in the browser:

```js
localStorage.setItem("kzohub_admin_api_key", "change-this-key");
```

## Demo Accounts

- Super admin: `superadmin` / `superadmin123`
- Kyzylorda director: `kyzylorda-director` / `kyzylorda123`

## API

- `GET /api/health`
- `GET /api/users`
- `GET /api/employees`
- `GET /api/logs`
- `POST /api/auth/employee`
- `GET /api/gate-qr`
- `POST /api/attendance/scan`
- `GET /api/employees/:public_id/logs`

## Local Development

```powershell
npm install
npm run dev:vercel
```

Then open:

```text
http://localhost:5173
```
