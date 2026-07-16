import type { NextFunction, Request, Response } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export type Role = "admin" | "doctor" | "patient";

function getRoleFromAuth(req: Request): Role | undefined {
  const auth = getAuth(req);
  const role = (auth?.sessionClaims?.publicMetadata as { role?: string } | undefined)?.role;
  return role === "admin" || role === "doctor" || role === "patient" ? role : undefined;
}

/**
 * Requires the caller to be signed in and hold one of the given roles.
 * Role is read from Clerk's `publicMetadata.role` session claim, which is
 * only ever written server-side (see setUserRole below) — never trust a
 * role value from the request body/query.
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const auth = getAuth(req);
    if (!auth?.userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const role = getRoleFromAuth(req);
    if (!role || !roles.includes(role)) {
      res.status(403).json({ error: "Forbidden: insufficient role" });
      return;
    }
    (req as Request & { role: Role }).role = role;
    next();
  };
}

/**
 * Requires the caller to be signed in (any role). Used for routes that
 * need an authenticated user but don't require a specific role yet
 * (e.g. the doctor registration endpoint, called before a role is set).
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

/**
 * For doctor-only routes: blocks access until an Admin has approved the
 * doctor's account (employees.approvalStatus === "approved"). Must run
 * after requireRole("doctor").
 */
export async function requireApproved(req: Request, res: Response, next: NextFunction): Promise<void> {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.clerkUserId, auth.userId));
  if (!employee || employee.approvalStatus !== "approved") {
    res.status(403).json({ error: "Account pending approval" });
    return;
  }
  next();
}

/**
 * Writes role to Clerk publicMetadata from the backend only. Client code
 * must never be able to set its own role.
 */
export async function setUserRole(clerkUserId: string, role: Role): Promise<void> {
  await clerkClient.users.updateUserMetadata(clerkUserId, {
    publicMetadata: { role },
  });
}
