---
name: HMS test mock requirements
description: What the Clerk mock in src/test/setup.ts must include for tests to pass
---

# Clerk mock requirements (src/test/setup.ts)

The mock must include ALL Clerk user methods used by any route, otherwise routes throw 500.

**Required mock shape:**
```js
clerkClient: {
  users: {
    banUser: vi.fn(),
    unbanUser: vi.fn(),
    updateUserMetadata: vi.fn().mockResolvedValue({}),  // used by setUserRole() in auth.ts
    getUserList: vi.fn().mockResolvedValue({ data: [] }),  // used by /admin/accounts
  },
},
```

**Session claims must use `publicMetadata` not `metadata`:**
```js
sessionClaims: { publicMetadata: { role: mockAuth.role } }
// NOT: sessionClaims: { metadata: { role: mockAuth.role } }
```
auth.ts reads `auth?.sessionClaims?.publicMetadata?.role`.

**Why:** Any missing Clerk user method causes a 500 on the routes that call it. Wrong sessionClaims key makes all role-based routes return 403 instead of their intended status.

# createTestDoctor helper requirements

`designation` and `joiningDate` are NOT NULL in the employees table with no default. Must supply them:
```js
designation: "Doctor",
joiningDate: TEST_PAST_DATE,  // "1990-06-15"
```

# pending-doctors route must be DB-first

`GET /admin/accounts/pending-doctors` was originally Clerk-first (called getUserList then filtered).
This broke in tests because mock getUserList returns empty, so doctors never appeared.
**Fix:** Query employees table directly for `isDoctor=true, approvalStatus="pending"`.
Clerk data (email, firstName) is optional supplemental — not needed for tests or core flow.

# Vitest config

Pool config changed in Vitest 4: `poolOptions.forks.singleFork` removed.
Use `fileParallelism: false` at the test config level instead.
