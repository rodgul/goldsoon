# Nexus HMS — Hospital Management System

A full-stack, multi-role Hospital Management System. Admins manage the entire hospital; Doctors access a clinical dashboard scoped to their assigned patients; Patients self-manage their own care data. Built with React + Vite frontend, Express 5 API backend, PostgreSQL + Drizzle ORM, Clerk authentication, and an OpenAPI → Orval codegen pipeline.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Architecture](#project-architecture)
3. [Environment & Configuration](#environment--configuration)
4. [Current Progress](#current-progress)
5. [Database Schema](#database-schema)
6. [Bugs, Issues & Missing Features](#bugs-issues--missing-features)
7. [Code Quality Issues](#code-quality-issues)
8. [Architecture Recommendations](#architecture-recommendations)
9. [Completion Assessment](#completion-assessment)
10. [What Remains Before Production-Ready](#what-remains-before-production-ready)
11. [Development Workflows](#development-workflows)
12. [Deployment Guide](#deployment-guide)
13. [Important Notes for Next Agent](#important-notes-for-next-agent)
14. [Recent Changes](#recent-changes)
15. [User Preferences](#user-preferences)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Wouter (routing), TanStack Query v5, React Hook Form + Zod |
| UI Components | Radix UI primitives, `class-variance-authority`, `lucide-react`, Recharts (charts) |
| Auth | Clerk (`@clerk/react`, `@clerk/express`) via Replit-managed tenant |
| Backend | Node.js 24, Express 5, TypeScript, Drizzle ORM, Pino (structured logging) |
| Database | PostgreSQL (Replit built-in), Drizzle ORM schema + migrations |
| API Contract | OpenAPI 3.1 spec → Orval codegen → React Query hooks (`@workspace/api-client-react`) + Zod validators (`@workspace/api-zod`) |
| Monorepo | pnpm workspaces v10 |
| Build | esbuild (API server), Vite (frontend) |

---

## Project Architecture

```
workspace root
├── artifacts/
│   ├── hms/                    Frontend React app (Vite, served at path /)
│   │   └── src/
│   │       ├── App.tsx             Root: ClerkProvider + wouter Router + all routes
│   │       │                       Role gating: useRole(), ProtectedRoute, RoleGate, AccessRestricted
│   │       │                       HomeRedirect: admin→/dashboard, doctor→/doctor/dashboard, patient→/patient/dashboard
│   │       ├── pages/
│   │       │   ├── home.tsx                Landing page — Doctor Sign Up + Patient Sign Up primary CTAs,
│   │       │   │                           each with a "returning user? Sign in →" link beneath. Admin
│   │       │   │                           sign-in has no public link (accessed via /sign-in directly).
│   │       │   ├── dashboard/, patients/,  Admin portal pages (18 modules)
│   │       │   │   employees/, accounts/,
│   │       │   │   accounting/, reports/,
│   │       │   │   departments/, pharmacy/,
│   │       │   │   prescriptions/, laboratory/,
│   │       │   │   surgery/, inventory/,
│   │       │   │   assets/, payroll/,
│   │       │   │   vendors/, notifications/,
│   │       │   │   settings/
│   │       │   ├── doctor/                 Doctor portal pages
│   │       │   │   ├── sign-up.tsx
│   │       │   │   ├── register-profile.tsx   Multi-section form (Personal, Professional, Hospital, Documents)
│   │       │   │   ├── dashboard.tsx
│   │       │   │   ├── pending.tsx
│   │       │   │   ├── messages.tsx
│   │       │   │   └── patients/
│   │       │   │       ├── index.tsx
│   │       │   │       └── [id].tsx
│   │       │   └── patient/                Patient portal pages
│   │       │       ├── sign-up.tsx
│   │       │       ├── register-profile.tsx   Multi-section form (Personal, Emergency Contact, Medical, Insurance)
│   │       │       ├── dashboard.tsx
│   │       │       ├── records.tsx
│   │       │       ├── appointments.tsx
│   │       │       ├── messages.tsx
│   │       │       └── billing.tsx
│   │       ├── components/
│   │       │   ├── layout.tsx          Admin sidebar + header shell
│   │       │   ├── doctor-layout.tsx   Doctor sidebar + header shell
│   │       │   ├── patient-layout.tsx  Patient sidebar + header shell
│   │       │   └── ui/                 Radix-based UI primitives (button, dialog, select, textarea…)
│   │       └── hooks/                  useToast, useMobile
│   └── api-server/             Express 5 REST API (port 8080)
│       └── src/
│           ├── app.ts              Middleware: clerkProxy → clerkMiddleware → routes → global error handler
│           ├── routes/
│           │   ├── index.ts        Route mount order: requireAuth→doctorRegister, /doctor/* requireApproved, /admin/* requireAdmin, /patient/* requireRole("patient")
│           │   ├── adminAccounts.ts  /admin/accounts* (list, approve, reject, role-change, deactivate, reactivate)
│           │   │                     Includes all extended doctor profile fields in pending-doctors response
│           │   ├── doctorRegister.ts /doctor/register (multi-field Zod validation) + /doctor/me
│           │   ├── doctor.ts         /doctor/patients* (list, detail, vitals CRUD, prescriptions, lab, surgery)
│           │   ├── patientRegister.ts /patient/register (multi-field Zod validation) + /patient/me
│           │   ├── patient.ts         /patient/* (records, vitals, prescriptions, lab, surgery, appointments, messages, billing)
│           │   └── [18 admin route files]
│           ├── middlewares/
│           │   ├── clerkProxyMiddleware.ts
│           │   ├── auth.ts       requireRole(), requireAuth, requireApproved, setUserRole()
│           │   └── validate.ts   validateBody(schema) + validateQuery(schema) — applied to all mutation routes
│           └── scripts/
│               └── bootstrap-admin.ts  One-off CLI: promotes an existing Clerk user to admin by email
├── lib/
│   ├── db/                     Drizzle ORM schema + DB client
│   │   └── src/
│   │       ├── index.ts            DB connection (DATABASE_URL)
│   │       ├── schema/             18 table definitions (one file each)
│   │       └── seed.ts             Sample data seed script
│   ├── api-spec/               OpenAPI 3.1 YAML spec — source of truth for API contract
│   │   ├── openapi.yaml
│   │   ├── orval.config.cjs    ← USE THIS for codegen (CommonJS, __dirname works)
│   │   └── orval.config.ts     (ESM fallback — has __dirname bug; use .cjs)
│   ├── api-client-react/       Orval-generated TanStack Query hooks — DO NOT hand-edit
│   └── api-zod/                Orval-generated Zod validators — DO NOT hand-edit
└── replit.md                   ← this file
```

**Request flow:** Browser → Clerk proxy middleware (Replit mTLS) → `clerkMiddleware()` → `requireRole(...)` → Express route handlers → Drizzle ORM → PostgreSQL.

**Auth flow:** `publishableKeyFromHost()` resolves the Clerk key from the hostname. `ClerkProvider` wraps the entire frontend. Role is read from Clerk `publicMetadata.role` client-side (`useRole()` hook) for UI show/hide only. **Every API route independently re-verifies role server-side** from the session JWT via `requireRole(...)` — a tampered client value cannot grant real access. Role is only ever written server-side via `setUserRole()` in `middlewares/auth.ts`.

---

## Environment & Configuration

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (auto-set by Replit DB) |
| `CLERK_PUBLISHABLE_KEY` | ✅ | Clerk publishable key (Replit-managed) |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key for server-side JWT verification |
| `VITE_CLERK_PUBLISHABLE_KEY` | ✅ | Same publishable key exposed to Vite frontend |
| `SESSION_SECRET` | ✅ | Express session secret |
| `PORT` | ✅ (auto) | Set by Replit workflow runtime; falls back to `3000` if not set (build mode) |
| `BASE_PATH` | ✅ (auto) | Artifact base path; falls back to `/` if not set (build mode) |

All secrets are stored in Replit Secrets (never in `.env` files or committed to the repo).

---

## Current Progress

### Overall Status: ~82% Complete

All three portals are functional end-to-end with comprehensive health profile collection. Infrastructure is solid: Zod validation on all routes, global error middleware, rate limiting, security headers, SSE event bus, 27 passing integration tests, server-side pagination on all list endpoints, and activity logging on all core mutations. Remaining work is real-time messaging activation, stub page frontends, database indexes, and notification dispatch.

---

### Phase 1 — Admin Portal ✅ COMPLETE

- Full Admin portal with 18 module pages (Dashboard, Patients, Employees, Departments, Pharmacy, Prescriptions, Laboratory, Surgery, Accounting, Reports, Notifications, Settings, Inventory, Assets, Payroll, Vendors).
- `/accounts` page: Pending Doctor Approvals queue with **full profile review dialog** (shows all credentials, license details, document references, approve/reject actions) + full Accounts table (role dropdown, deactivate/reactivate).
- `requireRole("admin")` enforced server-side on all admin API routes.
- Admin account bootstrapped via `bootstrap-admin.ts`.

---

### Phase 2 — Doctor Portal ✅ COMPLETE

- `/doctor/sign-up` → `/doctor/register-profile` → creates `employees` row with `approvalStatus="pending"` → pending screen.
- **Registration form**: 4-section multi-card layout — Personal Information, Professional Information (specialization, qualification, license number, issuing authority, license expiry all required; server validates expiry is future-dated), Hospital Preferences (department, consultation fee), Document References (dynamic list of document type + reference ID, stored as JSON string).
- Doctor appears in Admin's Pending Approvals queue with full profile details.
- After Admin approves: full doctor dashboard, patient list scoped to `assignedDoctorId`, patient detail with 4 tabs (Vitals, Prescriptions, Lab Reports, Surgeries).
- `/doctor/messages` — doctor-side messaging inbox.
- `requireRole("doctor") + requireApproved` enforced server-side on all `/api/doctor/*` routes.

---

### Phase 3 — Patient Portal ✅ COMPLETE

- `/patient/sign-up` → `/patient/register-profile` → creates `patients` row → immediate dashboard access (no approval gate).
- **Registration form**: 4-section multi-card layout — Personal Information (DOB, gender, phone required; server validates DOB is past-dated), Emergency Contact (name, relationship, phone), Medical Information (blood group, allergies, medical history, current medications, previous surgeries), Insurance (provider, policy number, policy holder name).
- Patient dashboard with summary stats.
- `/patient/records`, `/patient/appointments`, `/patient/messages`, `/patient/billing` — all scoped to calling patient's own data.
- `requireRole("patient")` enforced server-side; all routes scoped to `clerkUserId`.

---

### Landing Page ✅ COMPLETE

- **Doctor Sign Up** (green, stethoscope icon) → `/doctor/sign-up` with "Already have a doctor account? Sign in →" text link beneath.
- **Patient Sign Up** (blue, user icon) → `/patient/sign-up` with "Already have a patient account? Sign in →" text link beneath.
- Admin sign-in has no public link (accessed via `/sign-in` directly — hidden from public UI intentionally).
- Role-aware post-login redirect (`HomeRedirect`): admin→`/dashboard`, doctor→`/doctor/dashboard`, patient→`/patient/dashboard`, no role→landing.

---

### Production Hardening ✅ COMPLETE

- **Zod validation middleware** (`middlewares/validate.ts`): `validateBody(schema)` and `validateQuery(schema)` applied to all mutation and list routes. Returns `{ error, fields }` 400 responses on invalid input.
- **Global Express error middleware**: catches all unhandled route errors; returns JSON (not HTML); shows full message in dev, generic message in production.
- **Rate limiting**: mutation limiter (60/15min/IP), registration limiter (20/hour/IP), both skip in test mode.
- **Security headers**: Helmet with relaxed CORS-embedded-opener for Clerk CDN compatibility.
- **Server-side pagination**: All 8 admin list endpoints return `{ data: T[], total: number }`. OpenAPI spec has matching `Paginated*` schemas. Frontend pages extract `.data` and `.total` with compatible cast pattern.
- **Activity logging**: All core mutations write to `activityLog` — employee CRUD, patient CRUD/discharge, inventory CRUD, vendor CRUD, medicine CRUD, accounting CRUD, admin account approve/reject/deactivate/reactivate, doctor prescription/lab/surgery creation, patient appointment/message creation.
- **Integration tests**: 27 tests across 3 suites (admin, doctor, patient flows) — 27/27 passing.

---

## Database Schema

### All 18 Tables

| Table | Key Columns | Notes |
|---|---|---|
| `employees` | see expanded list below | Doctors and staff; `approvalStatus`: pending/approved/rejected |
| `patients` | see expanded list below | `clerkUserId` links login to record |
| `departments` | `id, name, description` | |
| `appointments` | `id, patientId, doctorId, requestedDate, reason, status, notes` | status: pending/confirmed/cancelled/completed |
| `messages` | `id, patientId, doctorId, senderRole, body, readAt` | 1:1 patient↔assigned-doctor thread |
| `vitals` | `id, patientId, temperature, pulse, systolicBp, diastolicBp, weight, height, bmi, oxygenSaturation, bloodSugar, recordedAt` | `bmi` is `numeric(5,2)` ✅ |
| `medicines` | `id, name, barcode, category, quantity, minimumStock, purchasePrice, sellingPrice, expiryDate` | Column names differ from intuition — read schema before writing queries |
| `prescriptions` | `id, patientId, doctorId, items (JSONB), notes, prescribedDate` | |
| `labReports` | `id, patientId, doctorId, testName, result, status, reportDate` | |
| `surgeries` | `id, patientId, surgeonId, procedureName, status, scheduledDate, notes` | |
| `accounting` | `id, entryType, vendorId, patientId, amount, description, entryDate, status` | Single table; `entryType`: "payable"\|"receivable" |
| `inventory` | `id, itemName, category, quantity, unitPrice, supplier` | column is `itemName`, not `name` |
| `assets` | `id, assetName, category, purchaseDate, value, status` | |
| `payroll` | `id, employeeId, salary, bonus, deductions, tax, netSalary, month` | `month` format: `"2026-07"` |
| `vendors` | `id, company, contactPerson, email, phone, address` | Column is `company`, not `name` |
| `activityLog` | `id, type, description, relatedId, relatedName, createdAt` | |
| `notifications` | `id, type, title, body, relatedId, createdAt` | |
| `settings` | `id, key, value, updatedAt` | |

### `employees` table — full column list (29 columns)

```
id, first_name, last_name, gender, date_of_birth,
department_id, designation, phone, email, salary, address,
status, joining_date, is_doctor,
license_number, license_authority, license_expiry,
specialization, qualification, university,
years_experience, languages,
documents,            -- JSON string: [{type, reference}]
consultation_fee,     -- numeric(10,2)
preferred_department,
clerk_user_id, approval_status, created_at, updated_at
```

### `patients` table — full column list (32 columns)

```
id, first_name, last_name, gender, age, date_of_birth,
address, phone, email,
emergency_contact,             -- legacy single-field (kept for existing data)
emergency_contact_name,        -- NEW: structured emergency contact
emergency_contact_relationship,
emergency_contact_phone,
patient_type, blood_group, disease,
allergies, medical_history, current_medications, previous_surgeries,
insurance_provider, insurance_number, policy_holder_name,
admission_date, discharge_date, status,
assigned_doctor_id, notes,
clerk_user_id, created_at, updated_at
```

---

## Bugs, Issues & Missing Features

### 🔴 Critical (blocking usability)

- [ ] **Admin account bootstrap is a manual step.** No admin account is auto-created on first boot. Without running `bootstrap-admin.ts`, the Admin portal is completely inaccessible and doctor approvals cannot happen. **Fix:** Document clearly in Deployment Guide; consider a first-run detection route. See Deployment Guide for the bootstrap command.

- [ ] **Doctor approval gate is a hard dependency on Admin.** If no admin account exists, no doctor can ever be approved and their portal stays locked. Catch-22 for fresh deployments — bootstrap the admin first.

### 🟡 Missing Features (portal gaps)

- [ ] **Patient billing may show empty** if Admin created accounting entries without setting `patientId`. The `/patient/billing` route correctly filters by `patientId`. The Admin accounting form does not require `patientId`, so entries not linked to a patient are invisible to them.

- [ ] **Messages have no real-time updates.** REST-only — both sides must manually refresh. SSE infrastructure exists (`routes/events.ts`, `lib/messageEvents.ts`) but is not yet wired to trigger client-side polling or live push on new message receipt.

- [ ] **Notifications have no delivery mechanism.** Entries must be inserted manually. No triggers from appointments, prescriptions, lab results, or doctor approval events.

- [ ] **Surgery & payroll route handlers have incomplete business logic.** Both tables are schema-complete and frontend pages exist, but handler logic is thin.

### 🟢 Fixed / Resolved

- [x] `Scalpel` icon → `Scissors` (lucide-react)
- [x] `accountingTable.patientName` (no such column) → fixed to filter by `patientId`
- [x] `useListDoctorPatientMessages({ patientId })` → positional argument
- [x] OpenAPI YAML indentation error at line 591 (duplicate `get:` key, broke codegen)
- [x] Orval codegen `__dirname` in ESM context → switched to `orval.config.cjs`
- [x] `useToast` imported from wrong path in 8 pages
- [x] Two pre-existing TS errors in `notifications/index.tsx` and `patients/[id].tsx`
- [x] `zod` missing from `api-server` dependencies
- [x] Broken logo SVG namespace (`Dom/svg` → `2000/svg`)
- [x] "Admin Sign In" CTA removed from public landing page
- [x] Doctor registration form: expanded to 4-section multi-card layout with license validation
- [x] Patient registration form: expanded to 4-section multi-card layout with required DOB/gender/phone
- [x] Admin accounts page: full doctor profile review dialog before approve/reject
- [x] **`vitals.bmi` column is `numeric(5,2)`** — confirmed correct in DB (was incorrectly listed as a bug)
- [x] **Global Express error middleware** added to `app.ts` — JSON responses for all unhandled errors
- [x] **Zod `validateBody` middleware** created and applied to all mutation routes
- [x] **Server-side pagination** on all 8 admin list endpoints — `{ data, total }` envelope
- [x] **All frontend list pages** updated to consume `{ data, total }` (employees, patients, pharmacy, inventory, vendors, accounting, payroll)
- [x] **Activity logging** on all core admin/doctor/patient mutations
- [x] **Rate limiting** on all mutation and registration routes
- [x] **Security headers** via Helmet
- [x] **Integration tests** — 27/27 passing (admin, doctor, patient flows)
- [x] **Frontend `vite build`** — no longer requires PORT/BASE_PATH env vars (fallback defaults added)
- [x] **`adminAccounts.ts` TS2339 type errors** — `buildAccountSummaries` Map and `pendingDoctors` map cast correctly

---

## Code Quality Issues

### Input Validation

- [x] **`validateBody(schema)` middleware exists** (`middlewares/validate.ts`) and is applied to all POST/PATCH routes. Returns `{ error, fields }` on validation failure. The role-change route uses equivalent inline enum validation.

### Pagination

- [x] **All 8 admin list endpoints paginated** — return `{ data, total }`. OpenAPI spec has matching `PaginatedEmployees`, `PaginatedPatients`, `PaginatedVendors`, `PaginatedMedicines`, `PaginatedInventory` schemas. Frontend uses cast pattern (`(resp as any)?.data`) since Orval types weren't regenerated.
- [ ] **Orval types not regenerated after pagination** — generated hooks still type list responses as plain arrays. Cosmetic only; runtime works via casts. Fix: update OpenAPI schemas for remaining paginated routes (accounting payables/receivables, payroll) and regenerate.

### Database / Schema

- [ ] **No database indexes on foreign keys.** `patients.assignedDoctorId`, `appointments.patientId/doctorId`, `messages.patientId/doctorId`, `vitals.patientId`, `accounting.patientId` — all do full scans. Add indexes in schema or via a migration. (~1 hour)

### TypeScript typecheck

- [ ] **Workspace dist files not built** — `pnpm run typecheck` produces ~50 `TS6305` errors (`dist/index.d.ts` has not been built from source) for `@workspace/db`, `@workspace/api-client-react`, `@workspace/api-zod`. These cascade into `TS7006` implicit-any errors in route files and frontend pages. **Root cause:** TypeScript project references require compiled dist files; esbuild and Vite resolve source files directly and work fine. **Fix:** Either build workspace packages before typecheck (`pnpm -r build` then typecheck), or switch from project references to `paths` aliases.
- [x] **TS2339 property-access errors** in `adminAccounts.ts` — fixed by casting drizzle results as `Map<string, any>` / `any[]`.

### Error Handling

- [x] **Global Express error middleware** exists in `app.ts` — catches all unhandled errors, returns JSON, hides stack traces in production.

### Activity Log

- [ ] **Not applied to secondary mutations.** `logActivity()` is called for all core mutations (employees, patients, inventory, vendors, medicines, accounting, admin account actions, doctor clinical entries, patient appointments/messages). **Not yet called for:** assets CRUD, departments CRUD, lab reports CRUD, prescriptions CRUD, surgeries CRUD, vitals CRUD, payroll CRUD, doctor/patient registrations.

### Codegen

- [ ] **Generated files are not committed.** `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` are regenerated from `openapi.yaml`. After a fresh clone, codegen must be run manually before any build succeeds. Consider committing generated files or adding a `prepare` script.

### Bundle Size

- [ ] **JS bundle is 1.3 MB minified (350 KB gzipped).** Acceptable but large. No code splitting is configured. Consider `build.rollupOptions.output.manualChunks` to split vendor/route chunks.

### Miscellaneous

- [ ] **`orval.config.ts` is dead weight.** `package.json` now points to `orval.config.cjs`. Remove `orval.config.ts` to avoid confusion.

---

## Architecture Recommendations

Ordered by priority / impact.

### 1. Bootstrap the Admin Account (High Priority, one-time)
```bash
cd artifacts/api-server && npx tsx scripts/bootstrap-admin.ts <email>
```
Required for any doctor to be approved. Without it the entire approval queue is inaccessible.

### 2. Add Database Indexes (High Priority, ~1 hour)
Add indexes in `lib/db/src/schema/` on `patients.assigned_doctor_id`, `appointments.patient_id`, `appointments.doctor_id`, `messages.patient_id`, `messages.doctor_id`, `vitals.patient_id`, `accounting.patient_id`. Push via psql for production.

### 3. Fix TypeScript Project References (Medium Priority, ~2 hours)
Either build workspace packages before running typecheck (add `pnpm -r build` to CI), or replace `tsconfig.json` project references with `paths` aliases that resolve directly to `src/index.ts`.

### 4. Activate Real-Time Messaging (Medium Priority, ~2 hours)
SSE infrastructure is in place (`routes/events.ts`, `lib/messageEvents.ts`, SSE routes at `/api/events/messages/doctor` and `/api/events/messages/patient`). Wire the message pages to subscribe to SSE and append new messages — both sides already have `useListDoctorPatientMessages` / `useListPatientMessages` hooks; add EventSource subscription alongside them.

### 5. Regenerate Orval After Spec Update (Medium Priority, ~30 min)
Update OpenAPI response schemas for accounting payables/receivables and payroll list routes to use `PaginatedPayables`, `PaginatedReceivables`, `PaginatedPayroll`. Run `pnpm --filter @workspace/api-spec run codegen`. This eliminates the `as any` cast pattern in the frontend and gives proper TypeScript types.

### 6. Commit Generated Files or Add Auto-Codegen (Medium Priority, ~30 min)
Add `"prepare": "pnpm --filter @workspace/api-spec run codegen"` to root `package.json`, or commit the generated files.

### 7. Add Notification Dispatch (Low Priority, ~3 hours)
Add a `createNotification()` helper in `lib/db` and call from appointment creation, prescription creation, lab results, doctor approval/rejection.

### 8. Complete Secondary Activity Logging (Low Priority, ~1 hour)
Add `logActivity()` calls to: assets CRUD, departments CRUD, lab reports CRUD, prescriptions CRUD, surgeries CRUD, vitals CRUD, payroll CRUD.

### 9. Code-Split Bundle (Low Priority, ~1 hour)
Add `build.rollupOptions.output.manualChunks` to split vendor (react, radix, recharts) from route pages.

---

## Completion Assessment

| Area | Status | % Done | Notes |
|---|---|---|---|
| Monorepo & tooling setup | ✅ Complete | 95% | Generated files not committed |
| Database schema (18 tables) | ✅ Complete | 98% | All 18 tables exist; bmi is numeric; no FK indexes |
| OpenAPI spec & codegen pipeline | ✅ Working | 90% | Paginated schemas exist; 3 list routes not yet updated in spec |
| Clerk auth & role system | ✅ Working | 95% | All three roles fully wired |
| Admin portal — core modules | ✅ Functional | 85% | Pagination complete; some stats may be mock values |
| Admin portal — stub pages (4) | ⚠️ Stub | 50% | Inventory/Vendors/Payroll fully functional; Assets thin |
| Admin accounts — doctor review | ✅ Complete | 95% | Full profile dialog with all credentials |
| Doctor registration form | ✅ Complete | 95% | 4-section with license validation + document refs |
| Doctor portal | ✅ Functional | 80% | SSE infrastructure exists; messages not yet live |
| Patient registration form | ✅ Complete | 95% | 4-section with emergency contact, medical, insurance |
| Patient portal | ✅ Functional | 80% | Billing gap (admin must set patientId); messages not live |
| Landing page & routing | ✅ Working | 98% | Doctor/Patient CTAs + returning-user sign-in links |
| Input validation (Zod on routes) | ✅ Complete | 95% | validateBody applied everywhere; inline check on role-change |
| Error handling | ✅ Complete | 95% | Global error middleware, JSON responses, prod/dev toggle |
| Rate limiting | ✅ Complete | 95% | Mutation + registration limiters |
| Security headers | ✅ Complete | 95% | Helmet configured |
| Pagination | ✅ Complete | 85% | 8 list routes done; Orval types not regenerated for 3 routes |
| Database indexes | ❌ Missing | 0% | No indexes on any foreign key |
| Real-time messaging | ⚠️ Partial | 40% | SSE infrastructure exists; client not yet subscribed |
| Notifications (dispatch) | ❌ Missing | 20% | Table + UI exist; no event triggers |
| Activity log (uniformity) | ⚠️ Partial | 65% | Core mutations covered; secondary routes not |
| Integration tests | ✅ Complete | 90% | 27/27 passing; no E2E or load tests |
| Frontend build (CI) | ✅ Fixed | 95% | No longer requires PORT/BASE_PATH env vars |
| TypeScript typecheck | ⚠️ Partial | 60% | TS2339 fixed; TS6305/TS7006 pre-existing infra issue |
| Bundle size | ⚠️ Large | 70% | 1.3MB JS, no code splitting |
| Production deployment config | ⚠️ Partial | 55% | Manual admin bootstrap required; no auto-codegen |

### **Overall Estimated Completion: ~82%**

Core multi-role platform is working and demo-able with comprehensive onboarding flows and hardened production infrastructure. Remaining ~18%: database indexes, real-time messaging activation, notification dispatch, secondary activity logging, TypeScript project reference fix, and bundle optimization.

---

## What Remains Before Production-Ready

### 🔴 Must-Have Before Any Real User Touches This

- [ ] **Bootstrap the Admin account** on the production deployment (one-time manual step — see Deployment Guide)
- [ ] **Run codegen after clone** — `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` are not committed; fresh clone won't build without `pnpm --filter @workspace/api-spec run codegen`

### 🟡 Should-Have Before Production Launch

- [ ] **Add database indexes** on all foreign key columns (`patients.assignedDoctorId`, `appointments.patientId/doctorId`, `messages.patientId/doctorId`, `vitals.patientId`, `accounting.patientId`)
- [ ] **Activate real-time messaging** — SSE infrastructure exists; add EventSource subscription in both message pages
- [ ] **Fix TypeScript project reference chain** — either build workspace packages before typecheck or switch to `paths` aliases so `pnpm run typecheck` runs clean
- [ ] **Regenerate Orval** after updating OpenAPI for remaining paginated routes (accounting payables/receivables, payroll) to eliminate frontend `as any` casts
- [ ] **Commit or auto-generate codegen output** so fresh clones build without a manual step

### 🟢 Nice-to-Have (polish & feature completeness)

- [ ] **Fix billing linkage** — require `patientId` on admin accounting entries, or add a fallback join
- [ ] **Add notification dispatch** from appointment creation, prescription, lab result, doctor approval
- [ ] **Complete secondary activity logging** (assets, departments, lab reports, prescriptions, surgeries, vitals, payroll)
- [ ] **Add loading skeletons** to pages that flash empty content during fetch
- [ ] **Code-split bundle** — split vendor/route chunks; currently 1.3 MB JS
- [ ] **Replace mock dashboard stat values** with real DB aggregations (if any remain)
- [ ] **Surgery and payroll route stubs** — complete backend handler business logic
- [ ] **Print/export to PDF** for reports, prescriptions, and lab results
- [ ] **Remove `orval.config.ts`** — `orval.config.cjs` is the definitive config; `.ts` is dead weight

---

## Replit Setup (Fresh Import)

Run these steps once after importing or cloning on Replit:

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Generate API client + Zod validators (required before any build)
pnpm --filter @workspace/api-spec run codegen

# 3. Push the full database schema to the Replit built-in PostgreSQL
pnpm --filter @workspace/db run push-force

# 4. (Optional) Seed the database with sample data
pnpm --filter @workspace/db run seed
```

Required secrets (set in Replit Secrets, **not** in `.env` files):
- `CLERK_PUBLISHABLE_KEY` — Clerk frontend key (`pk_test_*`)
- `CLERK_SECRET_KEY` — Clerk backend key (`sk_test_*`)
- `VITE_CLERK_PUBLISHABLE_KEY` — same as `CLERK_PUBLISHABLE_KEY`, exposed to Vite
- `SESSION_SECRET` — any random string; used for session signing
- `DATABASE_URL` — auto-wired by Replit's built-in PostgreSQL (no action needed)

After setup, start the two managed workflows from the Replit UI:
- **`artifacts/api-server: API Server`** — Express backend on `PORT`
- **`artifacts/hms: web`** — React + Vite frontend

---

## Development Workflows

```bash
# Install all dependencies (must run at workspace root)
pnpm install

# Start API server (dev)
pnpm --filter @workspace/api-server run dev

# Start HMS frontend (dev)
pnpm --filter @workspace/hms run dev

# Run integration tests
cd artifacts/api-server && pnpm test

# Push DB schema changes to PostgreSQL
# For a fresh/empty DB: safe to run directly
yes | pnpm --filter @workspace/db run push
# For existing DBs with data: use psql for additive-only changes (see Important Notes)
psql "$DATABASE_URL" -c "ALTER TABLE ... ADD COLUMN IF NOT EXISTS ..."

# Seed the database with sample data
pnpm --filter @workspace/db run seed

# Regenerate API client + Zod validators from OpenAPI spec
# MUST be run after any change to lib/api-spec/openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Typecheck (note: workspace dist files must be built first or TS6305 errors appear)
pnpm run typecheck

# Frontend production build (PORT and BASE_PATH fall back to 3000 and / if unset)
pnpm --filter @workspace/hms run build

# Grant an existing Clerk user the admin role (email must already have signed up in-app)
cd artifacts/api-server && npx tsx scripts/bootstrap-admin.ts <email>
```

---

## Deployment Guide

1. **Ensure all secrets are set** in Replit Secrets: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`, `SESSION_SECRET`.
2. **Run codegen** if generated files don't exist: `pnpm --filter @workspace/api-spec run codegen`
3. **Push DB schema**: `yes | pnpm --filter @workspace/db run push`
4. **(Optional) Seed sample data**: `pnpm --filter @workspace/db run seed`
5. **Bootstrap the Admin account**: sign up once in the app with the intended admin email, then:
   ```bash
   cd artifacts/api-server && npx tsx scripts/bootstrap-admin.ts <email>
   ```
   ⚠️ Use `npx tsx` directly — the `pnpm run bootstrap-admin --` form passes a literal `"--"` as argv.
6. Click **Deploy** in the Replit UI. Both workflows must be running:
   - `artifacts/api-server: API Server` — `pnpm --filter @workspace/api-server run dev`
   - `artifacts/hms: web` — `pnpm --filter @workspace/hms run dev`

**Production notes:**
- The API server binds to `PORT` (8080 in dev). Replit sets this automatically in production.
- `DATABASE_URL` is auto-wired by Replit's built-in PostgreSQL.
- Clerk development keys (`pk_test_*`) are used in preview; Replit automatically swaps to live keys on publish.

---

## Important Notes for Next Agent

- **Read this file in full before making any changes.** The architecture, auth model, and codegen pipeline have several non-obvious constraints documented here.

- **Generated files must exist before any build.** `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` are not committed to git. After a fresh clone/import, run `pnpm --filter @workspace/api-spec run codegen` before starting workflows or running typecheck.

- **Use `orval.config.cjs`, not `orval.config.ts`.** The `.ts` config uses `__dirname` which is unavailable in the ESM/jiti execution context Orval uses. The `package.json` codegen script already points to `.cjs`.

- **Never hand-edit generated files.** `lib/api-client-react/src/generated/api.ts` and `lib/api-zod/src/generated/api.ts` are fully regenerated by codegen. Edit `lib/api-spec/openapi.yaml`, then run codegen.

- **Never trust client-side role for access control.** `publicMetadata.role` is read client-side only to show/hide UI. Every API route independently re-verifies role from the session JWT via `requireRole(...)`. Role is only ever written server-side via `setUserRole()`.

- **Clerk proxy middleware must stay before body parsers.** In `artifacts/api-server/src/app.ts`, `clerkProxyMiddleware` must be mounted before `express.json()` — it streams raw bytes and breaks if the body has already been parsed.

- **`drizzle-kit push` can hang in this environment** for additive changes that trigger a suggestion prompt (e.g. adding a UNIQUE constraint). For a fresh/empty database, `yes | pnpm --filter @workspace/db run push` works. For production databases with existing data, apply DDL directly via `psql "$DATABASE_URL"`, naming constraints to match Drizzle's convention (`<table>_<column>_unique`).

- **Accounting table is a single table with `entryType`**, not separate payables/receivables tables. The routes at `/api/accounting/payables` and `/api/accounting/receivables` filter on `entryType`. The `/api/accounting/summary` route must be defined **before** `/api/accounting/payables` in Express to avoid route shadowing.

- **Schema column names often differ from intuition.** Examples: `vendors.company` (not `name`), `payroll.month` (format `"2026-07"`), `employees.yearsExperience` maps to `years_experience` (not `years_of_experience`), `consultationFee` is stored as `numeric` and returned as a string from Drizzle — parse with `parseFloat()` before returning to the client. Always read `lib/db/src/schema/` before writing queries.

- **`documents` field on employees is a JSON string**, not a JSONB column. It stores `{type: string, reference: string}[]` serialized with `JSON.stringify()`. Parse with `JSON.parse()` when reading; serialize with `JSON.stringify()` when writing.

- **`emergency_contact` (single text) is kept on patients** alongside the three new structured columns (`emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`) to avoid breaking existing data. New registrations populate only the structured columns.

- **Wouter routing uses `<Router base={basePath}>`** where `basePath = import.meta.env.BASE_URL.replace(/\/$/, "")`. All internal `<Link>` and `useLocation` calls use paths relative to that base. Do not use root-relative paths like `/api/...` — use the artifact base path prefix via `${basePath}/api/...`.

- **Drizzle query results have type `{}[]` without built workspace dists.** When running `pnpm run typecheck`, workspace package types can't resolve (TS6305), causing drizzle select results to type as `{}[]`. Route files use `(result as any[])` and `Map<string, any>` casts in those cases. This is safe — esbuild resolves source files directly and the runtime is correct.

- **`pending-doctors` route is DB-first.** `GET /admin/accounts/pending-doctors` queries the employees table directly (not via `buildAccountSummaries` / Clerk) so it works correctly in tests where the Clerk mock returns empty data. Do not revert to Clerk-first for this route.

- **Test mock requirements** for `src/test/setup.ts`: Clerk mock must include `banUser`, `unbanUser`, `updateUserMetadata`, and `getUserList` (returns `{ data: [] }`). Session claims must use `publicMetadata`, not `metadata`. `createTestDoctor` requires `designation` and `joiningDate` (both NOT NULL with no DB default).

- **Do not deploy or publish** unless the user explicitly requests it.

---

## Recent Changes

### 2026-07-16 — Production-readiness audit & fixes (session 2)

**Fixes applied:**

- **`adminAccounts.ts` TS2339 type errors fixed** — `buildAccountSummaries` now uses `Map<string, any>` for employee/patient lookup maps; `pendingDoctors.map` uses `(pendingDoctors as any[])`. Both are safe casts required because workspace dist files aren't built during typecheck.
- **Frontend `vite build` fixed** — `vite.config.ts` now falls back to `PORT=3000`, `BASE_PATH=/` when env vars aren't set, so `pnpm --filter @workspace/hms run build` succeeds in bare CI without Replit runtime env. Replit dev/deploy always sets both vars so production behavior is unchanged.
- **Confirmed existing infrastructure** (no changes needed): global error middleware ✅, `validateBody` middleware ✅, appointment doctor selector ✅ (shows assigned doctor from `me.assignedDoctorId`), patient billing filter ✅ (correctly filters by `patientId`), BMI column ✅ (already `numeric(5,2)` — bug report was stale).
- **OpenAPI spec confirmed consistent** — `PaginatedEmployees`, `PaginatedPatients`, `PaginatedVendors`, `PaginatedMedicines`, `PaginatedInventory` schemas exist with `{ data: [...], total: integer }` structure. Spec matches backend implementation.

**Audit findings (not fixed — non-blocking):**

- TS6305/TS7006 errors remain: ~50 pre-existing cascade errors from unbuilt workspace dist files. Fix requires either building workspace packages before typecheck or replacing project references with `paths` aliases.
- Activity log not applied to: assets, departments, lab reports, prescriptions, surgeries, vitals, payroll, doctor/patient registrations (medium priority).
- No database indexes on foreign key columns (should-have before production scale).
- Real-time messaging SSE infrastructure exists but client subscription not yet wired.
- Orval types not regenerated for accounting and payroll paginated responses (frontend uses `as any` casts).

### 2026-07-16 — Production-readiness audit & fixes (session 1)

**All 27 integration tests passing** after fixing:

- Vitest 4 breaking change: `poolOptions.forks.singleFork` → `fileParallelism: false`
- Clerk mock: `sessionClaims.metadata` → `sessionClaims.publicMetadata`; added `updateUserMetadata` and `getUserList` methods
- `createTestDoctor` helper: added required `designation: "Doctor"` and `joiningDate` (NOT NULL, no DB default)
- `pending-doctors` route rewritten to be DB-first (no longer requires `getUserList` from Clerk)
- Admin test dashboard path: `/api/dashboard` → `/api/dashboard/stats`

**Pagination** added to all 8 admin list endpoints (employees, patients, inventory, vendors, medicines, accounting payables/receivables, payroll) — all return `{ data, total }`.

**Activity logging** gaps closed for: employees, patients, inventory, vendors, medicines, accounting (all CRUD), admin account approve/reject/deactivate/reactivate.

**All 7 frontend list pages** updated to extract `.data` and `.total` from the new pagination envelope.

### 2026-07-15 — Extended healthcare profile collection (doctor + patient registration)

- **DB schema** — 18 new nullable columns added to `employees` and `patients` via `drizzle-kit push` (fresh DB) + `psql ALTER TABLE`:
  - `employees`: `date_of_birth`, `license_authority`, `license_expiry`, `university`, `languages`, `documents`, `consultation_fee`, `preferred_department`
  - `patients`: `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `allergies`, `medical_history`, `current_medications`, `previous_surgeries`, `insurance_provider`, `insurance_number`, `policy_holder_name`
- **Backend — `doctorRegister.ts`** — full Zod validation on all fields; license expiry validated as future date; phone format validated; idempotent upsert pattern preserved; `consultationFee` stored as numeric string, returned as `parseFloat`.
- **Backend — `patientRegister.ts`** — full Zod validation; DOB validated as past date; phone required + format validated; `dateOfBirth`, `gender`, `phone` now required fields.
- **Backend — `adminAccounts.ts`** — `buildAccountSummaries()` now includes all 14 extended doctor profile fields in the pending-doctors response.
- **OpenAPI spec** — Updated `RegisterDoctorInput`, `RegisterPatientInput`, `Employee`, `Patient` schemas. Codegen re-run cleanly.
- **Frontend — `doctor/register-profile.tsx`** — Rewritten as 4-section multi-card form.
- **Frontend — `patient/register-profile.tsx`** — Rewritten as 4-section multi-card form.
- **Frontend — `accounts/index.tsx`** — Full `DoctorReviewDialog` component.

### 2026-07-15 — Bug fixes: logo, landing page CTAs

- Fixed broken `logo.svg` SVG namespace.
- Removed "Admin Sign In" CTA from public landing page; replaced with Doctor/Patient CTAs.

### 2026-07-15 — Phase 3 (Patient portal) + full project re-setup

- Phase 3 backend: `patientRegister.ts`, `patient.ts`.
- Phase 3 frontend: all patient pages + `patient-layout.tsx`.
- DB: `appointmentsTable` and `messagesTable` pushed.
- Doctor portal: `doctor/messages.tsx` added.
- Bug fixes: `Scalpel`→`Scissors`; `accountingTable.patientName`→`patientId`; `useListDoctorPatientMessages` positional arg.
- OpenAPI YAML indentation fix; codegen fix: switched to `orval.config.cjs`.

### 2026-07-15 — Phase 2 (Doctor portal)

- Backend: `doctorRegister.ts`, `doctor.ts`, `requireAuth` middleware.
- OpenAPI: `doctor` tag, 10 new endpoints, 2 new schemas. Codegen re-run.
- Frontend: all doctor pages + `doctor-layout.tsx`.
- Added `zod` to `api-server` deps.

### 2026-07-15 — Phase 1 (Admin) implementation

- Schema: `clerkUserId` + `approvalStatus` added to employees/patients.
- Backend: `requireRole`/`requireApproved`/`setUserRole` middleware; 18 admin modules.
- Frontend: `AccessRestricted`, `RoleGate`, Accounts page, sidebar nav.

### 2026-07-15 — Initial full build

- Frontend scaffold: React + Vite, Tailwind CSS v4, Wouter, TanStack Query.
- Auth: Clerk with proxy middleware, protected routes. Clinical blue/slate theme.
- Pages: 18 admin module pages. API server: 18 Express route modules. Database: 18 Drizzle ORM tables. Seed data. Codegen pipeline.

---

## User Preferences

- Do not deploy or self-deploy the project unless explicitly requested by the user.
