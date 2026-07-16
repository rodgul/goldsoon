---
name: HMS SSE messaging pattern
description: How real-time messaging is wired between doctor/patient portals via SSE
---

## Pattern

An in-memory `EventEmitter` bus lives in `artifacts/api-server/src/lib/messageEvents.ts`.
Channel key format: `messages:${patientId}:${doctorId}` (via `messageChannel()`).

Two SSE endpoints in `artifacts/api-server/src/routes/events.ts`:
- `GET /events/messages/doctor?patientId=X` — doctor watching a thread (resolves doctor via Clerk auth)
- `GET /events/messages/patient` — patient watching their own thread (resolves via Clerk auth)

Both are mounted with `requireAuth` only (not admin-only) in `routes/index.ts` before the `requireRole("admin")` block.

After every message INSERT in `doctor.ts` and `patient.ts`, call `emitNewMessage({ patientId, doctorId, message })`.

Frontend: `EventSource` in `useEffect`, on `message` event call `queryClient.invalidateQueries({ queryKey: getListDoctorPatientMessagesQueryKey(patientId) })` or `getListPatientMessagesQueryKey()`.

**Why:** SSE keeps the long-poll connection open and pushes events; the frontend then re-fetches via React Query (no manual state merging needed).

**How to apply:** Any new real-time feature follows the same bus → SSE → invalidateQueries path.
