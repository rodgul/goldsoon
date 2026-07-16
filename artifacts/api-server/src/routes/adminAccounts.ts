import { Router, type IRouter } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { db, employeesTable, patientsTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { setUserRole, type Role } from "../middlewares/auth";
import { createNotification } from "../lib/notifications";

const router: IRouter = Router();

type AccountSummary = {
  clerkUserId: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: Role | null;
  banned: boolean;
  createdAt: string;
  employeeId: number | null;
  patientId: number | null;
  isDoctor: boolean | null;
  approvalStatus: string | null;
  // Extended doctor profile fields for the approval review panel
  specialization: string | null;
  qualification: string | null;
  licenseNumber: string | null;
  licenseAuthority: string | null;
  licenseExpiry: string | null;
  university: string | null;
  yearsExperience: number | null;
  languages: string | null;
  documents: string | null;
  consultationFee: number | null;
  preferredDepartment: string | null;
  phone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  gender: string | null;
};

async function buildAccountSummaries(): Promise<AccountSummary[]> {
  const [{ data: clerkUsers }, employees, patients] = await Promise.all([
    clerkClient.users.getUserList({ limit: 500 }),
    db.select().from(employeesTable),
    db.select().from(patientsTable),
  ]);

  // Cast to any[] — drizzle infer types can't resolve without built workspace dists;
  // runtime is correct (esbuild resolves source directly).
  const employeeByClerkId = new Map<string, any>(
    (employees as any[]).filter((e) => e.clerkUserId).map((e) => [e.clerkUserId as string, e]),
  );
  const patientByClerkId = new Map<string, any>(
    (patients as any[]).filter((p) => p.clerkUserId).map((p) => [p.clerkUserId as string, p]),
  );

  return clerkUsers.map((u) => {
    const role = (u.publicMetadata as { role?: string } | undefined)?.role;
    const employee = employeeByClerkId.get(u.id);
    const patient = patientByClerkId.get(u.id);
    return {
      clerkUserId: u.id,
      email: u.emailAddresses[0]?.emailAddress ?? null,
      firstName: u.firstName,
      lastName: u.lastName,
      role: role === "admin" || role === "doctor" || role === "patient" ? role : null,
      banned: u.banned,
      createdAt: new Date(u.createdAt).toISOString(),
      employeeId: employee?.id ?? null,
      patientId: patient?.id ?? null,
      isDoctor: employee?.isDoctor ?? null,
      approvalStatus: employee?.approvalStatus ?? null,
      specialization: employee?.specialization ?? null,
      qualification: employee?.qualification ?? null,
      licenseNumber: employee?.licenseNumber ?? null,
      licenseAuthority: employee?.licenseAuthority ?? null,
      licenseExpiry: employee?.licenseExpiry ?? null,
      university: employee?.university ?? null,
      yearsExperience: employee?.yearsExperience ?? null,
      languages: employee?.languages ?? null,
      documents: employee?.documents ?? null,
      consultationFee: employee?.consultationFee ? parseFloat(employee.consultationFee) : null,
      preferredDepartment: employee?.preferredDepartment ?? null,
      phone: employee?.phone ?? null,
      address: employee?.address ?? null,
      dateOfBirth: employee?.dateOfBirth ?? null,
      gender: employee?.gender ?? null,
    };
  });
}

router.get("/admin/accounts", async (_req, res): Promise<void> => {
  const accounts = await buildAccountSummaries();
  res.json(accounts);
});

router.get("/admin/accounts/pending-doctors", async (_req, res): Promise<void> => {
  // DB-first: query pending doctors directly so tests don't require Clerk API
  const pendingDoctors = await db
    .select()
    .from(employeesTable)
    .where(and(eq(employeesTable.isDoctor, true), eq(employeesTable.approvalStatus, "pending")));

  // Cast to any[] — drizzle types aren't resolvable without built workspace dists;
  // runtime is correct (esbuild resolves source directly).
  const accounts = (pendingDoctors as any[]).map((e) => ({
    clerkUserId: e.clerkUserId ?? "",
    email: null as string | null,
    firstName: e.firstName,
    lastName: e.lastName,
    role: "doctor" as const,
    banned: false,
    createdAt: e.createdAt.toISOString(),
    employeeId: e.id,
    patientId: null as number | null,
    isDoctor: true,
    approvalStatus: e.approvalStatus,
    specialization: e.specialization,
    qualification: e.qualification,
    licenseNumber: e.licenseNumber,
    licenseAuthority: e.licenseAuthority,
    licenseExpiry: e.licenseExpiry,
    university: e.university,
    yearsExperience: e.yearsExperience,
    languages: e.languages,
    documents: e.documents,
    consultationFee: e.consultationFee ? parseFloat(e.consultationFee) : null,
    preferredDepartment: e.preferredDepartment,
    phone: e.phone,
    address: e.address,
    dateOfBirth: e.dateOfBirth,
    gender: e.gender,
  }));

  res.json(accounts);
});

router.post("/admin/accounts/:clerkUserId/approve", async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const [employee] = await db
    .update(employeesTable)
    .set({ approvalStatus: "approved" })
    .where(eq(employeesTable.clerkUserId, clerkUserId))
    .returning();
  if (!employee) { res.status(404).json({ error: "No doctor account found for this user" }); return; }
  await db.insert(activityLogTable).values({
    type: "account_approved",
    description: `Doctor account approved: ${employee.firstName} ${employee.lastName}`,
    relatedId: employee.id,
    relatedName: `${employee.firstName} ${employee.lastName}`,
  });
  void createNotification(
    "doctor_approved",
    "Doctor Approved",
    `Dr. ${employee.firstName} ${employee.lastName} has been approved and can now access the doctor portal.`,
    employee.id,
  );
  res.json({ ok: true });
});

router.post("/admin/accounts/:clerkUserId/reject", async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const [employee] = await db
    .update(employeesTable)
    .set({ approvalStatus: "rejected" })
    .where(eq(employeesTable.clerkUserId, clerkUserId))
    .returning();
  if (!employee) { res.status(404).json({ error: "No doctor account found for this user" }); return; }
  await db.insert(activityLogTable).values({
    type: "account_rejected",
    description: `Doctor account rejected: ${employee.firstName} ${employee.lastName}`,
    relatedId: employee.id,
    relatedName: `${employee.firstName} ${employee.lastName}`,
  });
  void createNotification(
    "doctor_rejected",
    "Doctor Application Rejected",
    `The application for Dr. ${employee.firstName} ${employee.lastName} was rejected.`,
    employee.id,
  );
  res.json({ ok: true });
});

router.patch("/admin/accounts/:clerkUserId/role", async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const role = req.body?.role;
  if (role !== "admin" && role !== "doctor" && role !== "patient") {
    res.status(400).json({ error: "role must be one of admin, doctor, patient" });
    return;
  }
  await setUserRole(clerkUserId, role);
  await db.insert(activityLogTable).values({
    type: "account_role_changed",
    description: `Account role changed to ${role} for Clerk user ${clerkUserId}`,
  });
  res.json({ ok: true });
});

router.post("/admin/accounts/:clerkUserId/deactivate", async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const auth = getAuth(req);
  if (auth?.userId === clerkUserId) {
    res.status(400).json({ error: "You cannot deactivate your own account" });
    return;
  }
  await clerkClient.users.banUser(clerkUserId);
  await db.insert(activityLogTable).values({
    type: "account_deactivated",
    description: `Account deactivated for Clerk user ${clerkUserId}`,
  });
  res.json({ ok: true });
});

router.post("/admin/accounts/:clerkUserId/reactivate", async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  await clerkClient.users.unbanUser(clerkUserId);
  await db.insert(activityLogTable).values({
    type: "account_reactivated",
    description: `Account reactivated for Clerk user ${clerkUserId}`,
  });
  res.json({ ok: true });
});

export default router;
