/**
 * Doctor portal routes — all protected by requireRole("doctor") + requireApproved
 * (enforced in routes/index.ts, not here). Mounted at /doctor in the main router.
 *
 * All patient data is scoped to patients where assignedDoctorId = calling
 * doctor's employee ID, resolved server-side from clerkUserId. The doctor's
 * employeeId is never trusted from the client.
 */
import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import {
  db,
  employeesTable,
  patientsTable,
  vitalsTable,
  prescriptionsTable,
  labReportsTable,
  surgeriesTable,
  appointmentsTable,
  messagesTable,
} from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { z } from "zod";
import { createNotification } from "../lib/notifications";
import { logActivity } from "../lib/activityLog";
import { emitNewMessage } from "../lib/messageEvents";

const router: IRouter = Router();

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Resolve the calling doctor's employee record from their Clerk user ID. */
async function getDoctorEmployee(clerkUserId: string) {
  const [employee] = await db
    .select()
    .from(employeesTable)
    .where(and(eq(employeesTable.clerkUserId, clerkUserId), eq(employeesTable.isDoctor, true)));
  return employee ?? null;
}

function fmtPatient(p: typeof patientsTable.$inferSelect, doctorName?: string | null) {
  return { ...p, assignedDoctorName: doctorName ?? null, createdAt: p.createdAt.toISOString() };
}

function fmtVital(v: typeof vitalsTable.$inferSelect) {
  return {
    ...v,
    temperature: v.temperature ? parseFloat(v.temperature) : null,
    weight: v.weight ? parseFloat(v.weight) : null,
    height: v.height ? parseFloat(v.height) : null,
    bmi: v.bmi ? parseFloat(v.bmi) : null,
    oxygenSaturation: v.oxygenSaturation ? parseFloat(v.oxygenSaturation) : null,
    bloodSugar: v.bloodSugar ? parseFloat(v.bloodSugar) : null,
    recordedAt: v.recordedAt.toISOString(),
    createdAt: v.createdAt.toISOString(),
  };
}

function fmtPrescription(
  p: typeof prescriptionsTable.$inferSelect,
  patientName?: string | null,
  doctorName?: string | null,
) {
  return {
    ...p,
    patientName: patientName ?? null,
    doctorName: doctorName ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function fmtLabReport(
  r: typeof labReportsTable.$inferSelect,
  patientName?: string | null,
  doctorName?: string | null,
) {
  return {
    ...r,
    patientName: patientName ?? null,
    doctorName: doctorName ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function fmtSurgery(
  s: typeof surgeriesTable.$inferSelect,
  patientName?: string | null,
  surgeonName?: string | null,
  departmentName?: string | null,
) {
  return {
    ...s,
    patientName: patientName ?? null,
    surgeonName: surgeonName ?? null,
    departmentName: departmentName ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

// ─── Patient list ─────────────────────────────────────────────────────────────

router.get("/patients", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const search = typeof req.query.search === "string" ? req.query.search : undefined;

  const conditions: ReturnType<typeof eq>[] = [eq(patientsTable.assignedDoctorId, doctor.id)];
  if (search) {
    const s = `%${search}%`;
    conditions.push(
      sql`(${patientsTable.firstName} ilike ${s} OR ${patientsTable.lastName} ilike ${s} OR ${patientsTable.phone} ilike ${s})` as ReturnType<typeof eq>,
    );
  }

  const rows = await db
    .select({
      patient: patientsTable,
      doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    })
    .from(patientsTable)
    .leftJoin(employeesTable, eq(employeesTable.id, patientsTable.assignedDoctorId))
    .where(and(...conditions))
    .orderBy(sql`${patientsTable.createdAt} desc`);

  res.json(rows.map((r) => fmtPatient(r.patient, r.doctorName)));
});

// ─── Single patient ───────────────────────────────────────────────────────────

router.get("/patients/:patientId", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [row] = await db
    .select({
      patient: patientsTable,
      doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    })
    .from(patientsTable)
    .leftJoin(employeesTable, eq(employeesTable.id, patientsTable.assignedDoctorId))
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));

  if (!row) { res.status(404).json({ error: "Patient not found or not assigned to you" }); return; }
  res.json(fmtPatient(row.patient, row.doctorName));
});

// ─── Vitals ───────────────────────────────────────────────────────────────────

router.get("/patients/:patientId/vitals", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  // Ownership check
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const vitals = await db
    .select()
    .from(vitalsTable)
    .where(eq(vitalsTable.patientId, patientId))
    .orderBy(sql`${vitalsTable.recordedAt} desc`);

  res.json(vitals.map(fmtVital));
});

const CreateVitalBodySchema = z.object({
  temperature: z.coerce.number().optional(),
  pulse: z.coerce.number().int().optional(),
  systolicBp: z.coerce.number().int().optional(),
  diastolicBp: z.coerce.number().int().optional(),
  respiration: z.coerce.number().int().optional(),
  weight: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  oxygenSaturation: z.coerce.number().optional(),
  bloodSugar: z.coerce.number().optional(),
  recordedBy: z.string().optional(),
  recordedAt: z.string(),
});

router.post("/patients/:patientId/vitals", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const parsed = CreateVitalBodySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const d = parsed.data;
  let bmi: string | undefined;
  if (d.weight && d.height) {
    const h = d.height / 100;
    bmi = (d.weight / (h * h)).toFixed(2);
  }

  const [vital] = await db
    .insert(vitalsTable)
    .values({
      patientId,
      temperature: d.temperature?.toString(),
      pulse: d.pulse,
      systolicBp: d.systolicBp,
      diastolicBp: d.diastolicBp,
      respiration: d.respiration,
      weight: d.weight?.toString(),
      height: d.height?.toString(),
      oxygenSaturation: d.oxygenSaturation?.toString(),
      bloodSugar: d.bloodSugar?.toString(),
      bmi,
      recordedBy: d.recordedBy ?? `Dr. ${doctor.firstName} ${doctor.lastName}`,
      recordedAt: d.recordedAt ? new Date(d.recordedAt) : new Date(),
    })
    .returning();

  void logActivity(
    "vitals_recorded",
    `Dr. ${doctor.lastName} recorded vitals for patient #${patientId}`,
    patientId,
  );

  res.status(201).json(fmtVital(vital!));
});

// ─── Prescriptions ────────────────────────────────────────────────────────────

router.get("/patients/:patientId/prescriptions", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const rows = await db
    .select({
      prescription: prescriptionsTable,
      patientName: sql<string | null>`concat(pt.first_name, ' ', pt.last_name)`,
      doctorName: sql<string | null>`concat(emp.first_name, ' ', emp.last_name)`,
    })
    .from(prescriptionsTable)
    .leftJoin(
      sql`${patientsTable} pt`,
      sql`pt.id = ${prescriptionsTable.patientId}`,
    )
    .leftJoin(
      sql`${employeesTable} emp`,
      sql`emp.id = ${prescriptionsTable.doctorId}`,
    )
    .where(eq(prescriptionsTable.patientId, patientId))
    .orderBy(sql`${prescriptionsTable.createdAt} desc`);

  res.json(rows.map((r) => fmtPrescription(r.prescription, r.patientName, r.doctorName)));
});

const CreatePrescriptionBodySchema = z.object({
  prescribedDate: z.string(),
  notes: z.string().optional(),
  status: z.string().optional().default("active"),
  items: z.array(
    z.object({
      medicineId: z.number(),
      medicineName: z.string(),
      dosage: z.string(),
      frequency: z.string(),
      duration: z.string(),
      instructions: z.string().optional(),
    }),
  ),
});

router.post("/patients/:patientId/prescriptions", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const parsed = CreatePrescriptionBodySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [prescription] = await db
    .insert(prescriptionsTable)
    .values({
      patientId,
      doctorId: doctor.id,
      prescribedDate: parsed.data.prescribedDate,
      notes: parsed.data.notes,
      status: parsed.data.status ?? "active",
      items: parsed.data.items,
    })
    .returning();

  void createNotification(
    "prescription_created",
    "New Prescription",
    `Dr. ${doctor.firstName} ${doctor.lastName} created a prescription for ${patient.firstName} ${patient.lastName}.`,
    prescription!.id,
  );
  void logActivity(
    "prescription_created",
    `Prescription created for ${patient.firstName} ${patient.lastName} by Dr. ${doctor.lastName}`,
    patientId,
    `${patient.firstName} ${patient.lastName}`,
  );

  res.status(201).json(fmtPrescription(prescription!, patient.firstName + " " + patient.lastName, doctor.firstName + " " + doctor.lastName));
});

// ─── Lab Reports ──────────────────────────────────────────────────────────────

router.get("/patients/:patientId/lab-reports", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const rows = await db
    .select({
      report: labReportsTable,
      patientName: sql<string | null>`concat(pt.first_name, ' ', pt.last_name)`,
      doctorName: sql<string | null>`concat(emp.first_name, ' ', emp.last_name)`,
    })
    .from(labReportsTable)
    .leftJoin(sql`${patientsTable} pt`, sql`pt.id = ${labReportsTable.patientId}`)
    .leftJoin(sql`${employeesTable} emp`, sql`emp.id = ${labReportsTable.doctorId}`)
    .where(eq(labReportsTable.patientId, patientId))
    .orderBy(sql`${labReportsTable.createdAt} desc`);

  res.json(rows.map((r) => fmtLabReport(r.report, r.patientName, r.doctorName)));
});

// ─── Surgeries ────────────────────────────────────────────────────────────────

router.get("/patients/:patientId/surgeries", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const rows = await db
    .select({ surgery: surgeriesTable })
    .from(surgeriesTable)
    .where(eq(surgeriesTable.patientId, patientId))
    .orderBy(sql`${surgeriesTable.createdAt} desc`);

  res.json(rows.map((r) => fmtSurgery(r.surgery)));
});

// ─── Appointments (doctor-side) ───────────────────────────────────────────────

router.get("/appointments", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const rows = await db
    .select({
      appointment: appointmentsTable,
      patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
    })
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(patientsTable.id, appointmentsTable.patientId))
    .where(eq(appointmentsTable.doctorId, doctor.id))
    .orderBy(desc(appointmentsTable.createdAt));

  res.json(rows.map((r) => ({
    ...r.appointment,
    patientName: r.patientName ?? null,
    doctorName: `${doctor.firstName} ${doctor.lastName}`,
    createdAt: r.appointment.createdAt.toISOString(),
    updatedAt: r.appointment.updatedAt.toISOString(),
  })));
});

const UpdateAppointmentBody = z.object({
  status: z.enum(["confirmed", "completed", "cancelled"]),
  notes: z.string().optional(),
});

router.patch("/appointments/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const id = parseInt(req.params.id!, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const [existing] = await db
    .select()
    .from(appointmentsTable)
    .where(and(eq(appointmentsTable.id, id), eq(appointmentsTable.doctorId, doctor.id)));

  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }

  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db
    .update(appointmentsTable)
    .set({ status: parsed.data.status, notes: parsed.data.notes ?? existing.notes })
    .where(eq(appointmentsTable.id, id))
    .returning();

  const [patRow] = await db.select().from(patientsTable).where(eq(patientsTable.id, updated!.patientId));

  void createNotification(
    `appointment_${parsed.data.status}`,
    `Appointment ${parsed.data.status.charAt(0).toUpperCase() + parsed.data.status.slice(1)}`,
    `Dr. ${doctor.firstName} ${doctor.lastName} ${parsed.data.status} an appointment${patRow ? ` with ${patRow.firstName} ${patRow.lastName}` : ""}.`,
    updated!.id,
  );
  void logActivity(
    `appointment_${parsed.data.status}`,
    `Appointment #${id} ${parsed.data.status} by Dr. ${doctor.lastName}`,
    id,
  );

  res.json({
    ...updated!,
    patientName: patRow ? `${patRow.firstName} ${patRow.lastName}` : null,
    doctorName: `${doctor.firstName} ${doctor.lastName}`,
    createdAt: updated!.createdAt.toISOString(),
    updatedAt: updated!.updatedAt.toISOString(),
  });
});

// ─── Messages (doctor-side) ───────────────────────────────────────────────────

router.get("/patients/:patientId/messages", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  // Ownership check
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(and(eq(messagesTable.patientId, patientId), eq(messagesTable.doctorId, doctor.id)))
    .orderBy(messagesTable.createdAt);

  // Mark patient messages as read
  await db
    .update(messagesTable)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messagesTable.patientId, patientId),
        eq(messagesTable.doctorId, doctor.id),
        eq(messagesTable.senderRole, "patient"),
        sql`${messagesTable.readAt} IS NULL`,
      ),
    );

  res.json(messages.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
    readAt: m.readAt ? m.readAt.toISOString() : null,
  })));
});

const DoctorSendMessageBody = z.object({ body: z.string().min(1) });

router.post("/patients/:patientId/messages", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const doctor = await getDoctorEmployee(auth.userId!);
  if (!doctor) { res.status(404).json({ error: "Doctor profile not found" }); return; }

  const patientId = parseInt(req.params.patientId!, 10);
  if (isNaN(patientId)) { res.status(400).json({ error: "Invalid patient ID" }); return; }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(and(eq(patientsTable.id, patientId), eq(patientsTable.assignedDoctorId, doctor.id)));
  if (!patient) { res.status(403).json({ error: "Patient not assigned to you" }); return; }

  const parsed = DoctorSendMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [message] = await db
    .insert(messagesTable)
    .values({
      patientId,
      doctorId: doctor.id,
      senderRole: "doctor",
      body: parsed.data.body,
    })
    .returning();

  emitNewMessage({
    patientId,
    doctorId: doctor.id,
    message: {
      id: message!.id,
      senderRole: "doctor",
      body: message!.body,
      createdAt: message!.createdAt.toISOString(),
    },
  });
  void logActivity(
    "message_sent",
    `Dr. ${doctor.lastName} sent a message to patient #${patientId}`,
    patientId,
  );

  res.status(201).json({
    ...message!,
    createdAt: message!.createdAt.toISOString(),
    readAt: null,
  });
});

export default router;
