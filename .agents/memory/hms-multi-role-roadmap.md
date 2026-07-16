---
name: HMS multi-role roadmap decisions
description: Architecture decisions for the Admin/Doctor/Patient multi-portal initiative in Nexus HMS — read before touching auth, roles, or building any of the three portals.
---

The full phased plan lives in `replit.md` under "Role-Based Multi-Portal Roadmap" — that is the source of truth for scope/status per phase. This file only records the *decisions* behind it, in case `replit.md` is ever summarized or trimmed.

- **Build order is fixed: Admin → Doctor → Patient.** Admin must exist first (only role that can approve doctors); Admin+Doctor must exist before Patient appointments/messaging have a doctor to route to.
- **One Clerk tenant, not three.** Role lives in `publicMetadata.role`, written only from backend code — never trust a client-supplied role.
- **Doctor signup is self-serve but gated**: `employees.approvalStatus` (`pending`/`approved`/`rejected`) blocks `/api/doctor/*` access until an Admin approves, even if the UI is bypassed. Patient signup is immediate/self-serve. Admin is never self-serve — bootstrap manually, then admins create other admins.
- **Linkage**: `patients` and `employees` tables get a `clerkUserId` column to tie a hospital record to a login. Admin accounts don't need a hospital-domain row.
- **Why:** keeps role isolation enforceable server-side (via `requireRole`/`requireApproved` middleware) rather than relying on frontend hiding, and avoids duplicating Clerk tenants/billing.
- **How to apply:** before building any phase, re-read the corresponding phase section in `replit.md` for exact schema/route/page scope and acceptance criteria — do not re-derive it from scratch.
