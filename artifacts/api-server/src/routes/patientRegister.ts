/**
 * Patient registration and self-profile routes.
 * - POST /patient/register  — called after Clerk signup; creates the patients row
 *   and sets role=patient. No approval gate — patients get immediate access.
 * - GET  /patient/me        — returns the calling patient's own record.
 */
import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, patientsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { setUserRole } from "../middlewares/auth";

const router: IRouter = Router();

const today = () => new Date().toISOString().split("T")[0]!;

const RegisterPatientBody = z.object({
  // Personal (required)
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((v) => new Date(v) < new Date(), {
      message: "Date of birth cannot be a future date",
    }),
  gender: z.string().min(1, "Gender is required"),
  phone: z
    .string()
    .min(1, "Phone number is required")
    .refine((v) => /^[+\d\s\-().]{7,20}$/.test(v), {
      message: "Phone number format is invalid",
    }),

  // Personal (optional)
  address: z.string().optional(),

  // Emergency contact
  emergencyContactName: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyContactPhone: z
    .string()
    .optional()
    .refine((v) => !v || /^[+\d\s\-().]{7,20}$/.test(v), {
      message: "Emergency contact phone format is invalid",
    }),

  // Medical
  bloodGroup: z.string().optional(),
  allergies: z.string().optional(),
  medicalHistory: z.string().optional(),
  currentMedications: z.string().optional(),
  previousSurgeries: z.string().optional(),

  // Insurance
  insuranceProvider: z.string().optional(),
  insuranceNumber: z.string().optional(),
  policyHolderName: z.string().optional(),
});

function fmtPatient(p: typeof patientsTable.$inferSelect) {
  return {
    ...p,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

/**
 * POST /patient/register
 * Creates a patients row linked to the calling Clerk user, sets role=patient.
 * Idempotent: if a row already exists for this clerkUserId, updates it.
 */
router.post("/patient/register", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = RegisterPatientBody.safeParse(req.body);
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
    emergencyContactName, emergencyContactRelationship, emergencyContactPhone,
    bloodGroup, allergies, medicalHistory, currentMedications, previousSurgeries,
    insuranceProvider, insuranceNumber, policyHolderName,
  } = parsed.data;

  const profileFields = {
    firstName, lastName,
    dateOfBirth: dateOfBirth ?? null,
    gender: gender ?? null,
    phone: phone ?? null,
    address: address ?? null,
    emergencyContactName: emergencyContactName ?? null,
    emergencyContactRelationship: emergencyContactRelationship ?? null,
    emergencyContactPhone: emergencyContactPhone ?? null,
    bloodGroup: bloodGroup ?? null,
    allergies: allergies ?? null,
    medicalHistory: medicalHistory ?? null,
    currentMedications: currentMedications ?? null,
    previousSurgeries: previousSurgeries ?? null,
    insuranceProvider: insuranceProvider ?? null,
    insuranceNumber: insuranceNumber ?? null,
    policyHolderName: policyHolderName ?? null,
  };

  const [existing] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.clerkUserId, auth.userId));

  let patient: typeof patientsTable.$inferSelect;

  if (existing) {
    const [updated] = await db
      .update(patientsTable)
      .set(profileFields)
      .where(eq(patientsTable.clerkUserId, auth.userId))
      .returning();
    patient = updated!;
  } else {
    const [created] = await db
      .insert(patientsTable)
      .values({
        ...profileFields,
        clerkUserId: auth.userId,
        admissionDate: today(),
        patientType: "outpatient",
        status: "active",
      })
      .returning();
    patient = created!;
  }

  await setUserRole(auth.userId, "patient");

  res.status(existing ? 200 : 201).json(fmtPatient(patient));
});

/**
 * GET /patient/me
 * Returns the calling patient's own record.
 */
router.get("/patient/me", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.clerkUserId, auth.userId));

  if (!patient) {
    res.status(404).json({ error: "Patient profile not found. Please complete registration." });
    return;
  }

  res.json(fmtPatient(patient));
});

export default router;
