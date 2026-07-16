---
name: HMS accounting design
description: Accounting uses a single table with entryType discriminator, not separate payables/receivables tables
---

The accounting module uses **one table**: `accountingTable` in `lib/db/src/schema/accounting.ts`.

- `entryType` column: `"payable"` | `"receivable"`
- `vendorId` is populated for payables; `patientId` for receivables
- Fields: `entryType`, `vendorId`, `patientId`, `amount`, `description`, `entryDate`, `status`

The API layer exposes them as separate endpoints (`/api/accounting/payables`, `/api/accounting/receivables`) by filtering on `entryType`.

**Why:** The schema was kept simple (single table) but the API presents two logical resources. The `/api/accounting/summary` route must be defined BEFORE `/api/accounting/payables` in Express to avoid route shadowing — already correct in the current code.

**How to apply:** When inserting accounting entries in seed or route code, always use `accountingTable` directly — there are no `payablesTable` or `receivablesTable` exports.
