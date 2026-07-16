/**
 * Vitest global test setup.
 *
 * We mock @clerk/express so Express routes can be tested without a live Clerk
 * service. Each test case calls `setTestAuth(userId, role)` to configure what
 * `getAuth(req)` returns for that test, then calls `clearTestAuth()` after.
 *
 * The Clerk proxy middleware is a no-op passthrough in tests so the app boots.
 */
import { vi, afterEach } from "vitest";

// ─── Shared mutable auth state ─────────────────────────────────────────────
// vi.hoisted runs before vi.mock factories, so this value is available inside.
const mockAuth = vi.hoisted(() => ({
  userId: null as string | null,
  role: null as string | null,
}));

// ─── Mock @clerk/express ───────────────────────────────────────────────────
vi.mock("@clerk/express", () => ({
  clerkMiddleware:
    () =>
    (_req: unknown, _res: unknown, next: () => void) =>
      next(),
  getAuth: () => ({
    userId: mockAuth.userId,
    sessionClaims: mockAuth.userId
      ? { publicMetadata: { role: mockAuth.role } }
      : null,
  }),
  createClerkClient: () => ({
    users: {
      banUser: vi.fn(),
      unbanUser: vi.fn(),
      updateUserMetadata: vi.fn().mockResolvedValue({}),
      getUserList: vi.fn().mockResolvedValue({ data: [] }),
    },
  }),
  // clerkClient used directly in adminAccounts.ts and auth.ts (setUserRole)
  clerkClient: {
    users: {
      banUser: vi.fn(),
      unbanUser: vi.fn(),
      updateUserMetadata: vi.fn().mockResolvedValue({}),
      getUserList: vi.fn().mockResolvedValue({ data: [] }),
    },
  },
}));

// ─── Mock @clerk/shared/keys ───────────────────────────────────────────────
vi.mock("@clerk/shared/keys", () => ({
  publishableKeyFromHost: () => "pk_test_mock_key",
}));

// ─── Helpers exported to test files ───────────────────────────────────────
export function setTestAuth(userId: string, role: string) {
  mockAuth.userId = userId;
  mockAuth.role = role;
}

export function clearTestAuth() {
  mockAuth.userId = null;
  mockAuth.role = null;
}

afterEach(() => {
  clearTestAuth();
});
