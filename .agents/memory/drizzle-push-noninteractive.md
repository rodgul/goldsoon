---
name: drizzle-kit push non-interactive TTY prompt
description: drizzle-kit push can hang/error in non-interactive shells when it wants to confirm a unique/not-null constraint, even with --force
---

`drizzle-kit push` throws "Interactive prompts require a TTY terminal" for certain "suggestion" prompts (e.g. adding a UNIQUE constraint to a column with existing rows) even when run with `--force` or with stdin piped — `--force` only skips destructive-statement confirmations, not this class of suggestion prompt.

**Why:** These specific prompts aren't the same code path as the destructive-change confirmations `--force` bypasses, so no CLI flag or piped stdin unblocks them in this environment.

**How to apply:** When `drizzle-kit push` fails this way for an additive column/constraint change, apply the equivalent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...` via `psql "$DATABASE_URL"` directly instead. If adding a UNIQUE constraint, name it explicitly to match drizzle's expected convention (`<table>_<column>_unique`) — Postgres auto-generates `<table>_<column>_key` when the constraint comes from `ADD COLUMN ... UNIQUE`, and drizzle-kit will keep re-detecting a "missing" constraint (and re-hitting the same prompt) until the name matches. Rename with `ALTER TABLE ... RENAME CONSTRAINT ... TO ...` after adding. Once names match, a follow-up `drizzle-kit push` reports "No changes detected".
