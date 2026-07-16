---
name: HMS doctor portal auth pattern
description: Key gotchas discovered while building the Phase 2 doctor portal — auth, deps, and React Query options
---

## Browser auth via Clerk cookies — no token getter needed

The HMS frontend is a same-origin browser app. Clerk session cookies are sent automatically with every fetch. `setAuthTokenGetter` is NOT used and NOT needed in the web app (`lib/api-client-react/src/custom-fetch.ts` has the hook but it is left at null). The backend `clerkMiddleware()` reads the session from the cookie.

**Why:** `setAuthTokenGetter` is documented for Expo/React Native mobile apps that lack cookie storage. In the web app, calling it would be redundant noise.

## `zod` must be listed in `artifacts/api-server/package.json`

The api-server esbuild bundle fails with "Could not resolve zod" if zod is only available as a transitive dep. Add it explicitly:

```bash
cd artifacts/api-server && pnpm add zod
```

**Why:** esbuild bundles from node_modules; transitive-only packages aren't always resolvable in the bundle graph.

## React Query v5: `UseQueryOptions` requires `queryKey`

Orval-generated hooks have signature `options?: { query?: UseQueryOptions<…>, … }`. Passing `{ query: { enabled: false } }` fails TypeScript because `UseQueryOptions` in RQ v5 requires `queryKey`.

**How to apply:** Do NOT use `{ query: { enabled: … } }` directly. Either:
1. Skip `enabled` and let the component's early-return guard prevent data usage (preferred — simpler)
2. Pass `{ query: { enabled: …, queryKey: getXxxQueryKey(…) } }` explicitly

The Orval-generated `getXxxQueryOptions()` helper internally falls back to the generated query key, but TypeScript doesn't know that from the call site.
