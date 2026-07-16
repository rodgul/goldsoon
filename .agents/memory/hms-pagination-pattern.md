---
name: HMS pagination pattern
description: How list endpoints and frontend pages handle pagination
---

# Backend pagination format

All list routes now return `{ data: T[], total: number }` instead of plain arrays.
Count is fetched via a separate `sql<number>\`count(*)::int\`` query without LIMIT/OFFSET.
Frontend currently fetches all data (no limit/offset params sent), does client-side slicing.

**Routes updated (all return `{ data, total }`):**
- GET /employees
- GET /patients (admin)
- GET /inventory
- GET /vendors
- GET /medicines
- GET /accounting/payables
- GET /accounting/receivables
- GET /payroll

# Frontend pattern for consuming paginated responses

Since Orval-generated hook types still say `T[]` (not `{ data: T[], total: number }`),
frontend pages use a cast pattern to extract the array:

```tsx
const { data: employeesResp } = useListEmployees({ ... });
const employees = (employeesResp as any)?.data ?? (Array.isArray(employeesResp) ? employeesResp : []);
const employeesTotal = (employeesResp as any)?.total ?? employees.length;
const pagedEmployees = employees.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
```

The Pagination component receives `total={employeesTotal}` (from server) instead of `total={employees?.length ?? 0}`.

**Why:** Changing the OpenAPI spec and regenerating Orval was avoided to keep scope small.
The cast pattern handles backward compatibility and will work when Orval is eventually regenerated.

# Pages updated for paginated responses

- src/pages/employees/index.tsx — employees → employeesResp + employeeList extract
- src/pages/patients/index.tsx — patients → patientsResp + extract
- src/pages/pharmacy/index.tsx — medicines + vendors both extracted
- src/pages/accounting/index.tsx — payables + receivables + patients extracted
- src/pages/payroll/index.tsx — payroll + employees both extracted
- src/pages/inventory/index.tsx — items + vendors both extracted
- src/pages/vendors/index.tsx — vendors → allVendors extract, then filter + slice

# Activity logging coverage

`logActivity()` from lib/activityLog.ts is now called on all mutations in:
employees.ts (create/update/delete), patients.ts (create/update/delete/discharge),
inventory.ts (create/update/delete), vendors.ts (create/update/delete),
medicines.ts (create/update/delete), accounting.ts (create/update/delete payables/receivables).
payroll.ts was already covered via direct activityLogTable insert.
