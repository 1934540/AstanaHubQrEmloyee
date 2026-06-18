# Supabase Database

Create tables manually in Supabase SQL Editor:

1. Run `schema.sql`
2. Optionally run `seed_demo.sql`

## Tables by App Function

| App function | Supabase table |
| --- | --- |
| Kyzylorda Hub | `hubs` |
| Login accounts and roles | `users` |
| Employee profiles | `employees` |
| Gate QR codes | `gate_qrs` |
| Check-in/check-out journal | `attendance_logs` |

## Users

`users` is the app-level users table. It is separate from Supabase Auth's internal `auth.users`.

- Employee account: `users.role = 'employee'` and `users.employee_id` links to `employees.id`.
- Hub director account: `users.role = 'hub_admin'` and `users.hub_id` / `users.organization` scopes the director.
- Super admin account: `users.role = 'super_admin'`.

The current frontend keeps local admin login settings for speed of the first rollout. The database schema is ready for server-side hub scoping.
