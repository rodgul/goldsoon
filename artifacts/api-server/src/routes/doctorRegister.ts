/**
 * Doctor registration and profile routes.
 * - POST /doctor/register  — called after Clerk signup to create the employees row
 *   and set role=doctor in Clerk. Requires a valid session but no specific role
 *   (the user won't have one yet when they hit this endpoint).
 * - GET /doctor/me — returns the calling doctor's own employee record + approval
 *   status. Requires role=doctor but NOT requireApproved (so pending doctors can
 *   poll their own status).
 */
import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { setUserRole } from "../middlewares/auth";

const router: IRouter = Router();

const today = () => new Date().toISOString().split("T")[0]!;

const RegisterDoctorBody = z.object({
  // Personal
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  phone: z
    .string()
    .optional()
    .refine((v) => !v || /^[+\d\s\-().]{7,20}$/.test(v), {
      message: "Phone number format is invalid",
    }),
  address: z.string().optional(),

  // Professional
  specialization: z.string().min(1, "Specialization is required"),
  qualification: z.string().min(1, "Qualification is required"),
  licenseNumber: z.string().min(1, "Medical license number is required"),
  licenseAuthority: z.string().min(1, "License issuing authority is required"),
  licenseExpiry: z
    .string()
    .min(1, "License expiry date is required")
    .refine((v) => new Date(v) > new Date(), {
      message: "License expiry date must be in the future",
    }),
  university: z.string().optional(),
  yearsExperience: z.coerce.number().int().min(0).max(60).optional(),
  languages: z.string().optional(),

  // Hospital
  departmentId: z.coerce.number().int().positive().optional(),
  preferredDepartment: z.string().optional(),
  consultationFee: z.coerce.number().min(0).optional(),

  // Documents — stored as a JSON string of { type, reference } objects
  documents: z.string().optional(),
});

function fmtEmployee(e: typeof employeesTable.$inferSelect) {
  return {
    ...e,
    salary: e.salary ? parseFloat(e.salary) : null,
    consultationFee: e.consultationFee ? parseFloat(e.consultationFee) : null,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

/**
 * POST /doctor/register
 * Creates an employees row (approvalStatus=pending, isDoctor=true) linked to
 * the calling Clerk user, and sets publicMetadata.role = "doctor". Idempotent:
 * if an employees row already exists for this clerkUserId, updates it and
 * re-sets the role.
 */
router.post("/doctor/register", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = RegisterDoctorBody.safeParse(req.body);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    res.status(400).json({
      error: firstError?.message ?? "Validation failed",
      details: parsed.error.errors,
    });
    return;
  }

  const {
    firstName, lastName, dateOfBirth, gender, phone, address,
    specialization, qualification, licenseNumber, licenseAuthority, licenseExpiry,
    university, yearsExperience, languages,
    departmentId, preferredDepartment, consultationFee,
    documents,
  } = parsed.data;

  // Check for existing row (idempotent)
  const [existing] = await db
    .select()
    .from(employeesTable)
    .where(eq(employeesTable.clerkUserId, auth.userId));

  let employee: typeof employeesTable.$inferSelect;

  const profileFields = {
    firstName, lastName,
    dateOfBirth: dateOfBirth ?? null,
    gender: gender ?? null,
    phone: phone ?? null,
    address: address ?? null,
    specialization,
    qualification,
    licenseNumber,
    licenseAuthority: licenseAuthority ?? null,
    licenseExpiry: licenseExpiry ?? null,
    university: university ?? null,
    yearsExperience: yearsExperience ?? null,
    languages: languages ?? null,
    departmentId: departmentId ?? null,
    preferredDepartment: preferredDepartment ?? null,
    consultationFee: consultationFee != null ? String(consultationFee) : null,
    documents: documents ?? null,
    isDoctor: true as const,
  };

  if (existing) {
    const [updated] = await db
      .update(employeesTable)
      .set({
        ...profileFields,
        approvalStatus: existing.approvalStatus === "rejected" ? "pending" : existing.approvalStatus,
      })
      .where(eq(employeesTable.clerkUserId, auth.userId))
      .returning();
    employee = updated!;
  } else {
    const [created] = await db
      .insert(employeesTable)
      .values({
        ...profileFields,
        designation: "Doctor",
        clerkUserId: auth.userId,
        approvalStatus: "pending",
        joiningDate: today(),
        status: "active",
      })
      .returning();
    employee = created!;
  }

  // Always (re-)set the Clerk role to "doctor"
  await setUserRole(auth.userId, "doctor");

  res.status(existing ? 200 : 201).json(fmtEmployee(employee));
});

/**
 * GET /doctor/me
 * Returns the calling doctor's own employee record. Intentionally does NOT
 * require requireApproved so pending doctors can check their own status.
 */
router.get("/doctor/me", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [employee] = await db
    .select()
    .from(employeesTable)
    .where(eq(employeesTable.clerkUserId, auth.userId));

  if (!employee) {
    res.status(404).json({ error: "Doctor profile not found. Please complete registration." });
    return;
  }

  res.json(fmtEmployee(employee));
});

export default router;
