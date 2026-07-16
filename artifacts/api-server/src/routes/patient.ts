/**
 * Patient portal routes — all protected by requireRole("patient")
 * (enforced in routes/index.ts). Mounted at /patient in the main router.
 *
 * All data is scoped to the calling patient's own record, resolved
 * server-side from clerkUserId. The patient's ID is never trusted from the client.
 */
import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import {
  db,
  patientsTable,
  employeesTable,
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

async function getPatientRecord(clerkUserId: string) {
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.clerkUserId, clerkUserId));
  return patient ?? null;
}

function fmtPatient(p: typeof patientsTable.$inferSelect, doctorName?: string | null) {
  return { ...p, assignedDoctorName: doctorName ?? null, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() };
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

function fmtAppointment(a: typeof appointmentsTable.$inferSelect, doctorName?: string | null, patientName?: string | null) {
  return {
    ...a,
    doctorName: doctorName ?? null,
    patientName: patientName ?? null,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

function fmtMessage(m: typeof messagesTable.$inferSelect) {
  return {
    ...m,
    createdAt: m.createdAt.toISOString(),
    readAt: m.readAt ? m.readAt.toISOString() : null,
  };
}

// ─── My Record ───────────────────────────────────────────────────────────────

router.get("/records", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  let doctorName: string | null = null;
  if (patient.assignedDoctorId) {
    const [doc] = await db.select().from(employeesTable).where(eq(employeesTable.id, patient.assignedDoctorId));
    if (doc) doctorName = `${doc.firstName} ${doc.lastName}`;
  }

  res.json(fmtPatient(patient, doctorName));
});

// ─── Vitals ───────────────────────────────────────────────────────────────────

router.get("/vitals", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const vitals = await db
    .select()
    .from(vitalsTable)
    .where(eq(vitalsTable.patientId, patient.id))
    .orderBy(desc(vitalsTable.recordedAt));

  res.json(vitals.map(fmtVital));
});

// ─── Prescriptions ────────────────────────────────────────────────────────────

router.get("/prescriptions", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const rows = await db
    .select({
      prescription: prescriptionsTable,
      doctorName: sql<string | null>`concat(emp.first_name, ' ', emp.last_name)`,
    })
    .from(prescriptionsTable)
    .leftJoin(sql`${employeesTable} emp`, sql`emp.id = ${prescriptionsTable.doctorId}`)
    .where(eq(prescriptionsTable.patientId, patient.id))
    .orderBy(desc(prescriptionsTable.createdAt));

  res.json(rows.map((r) => ({
    ...r.prescription,
    doctorName: r.doctorName ?? null,
    createdAt: r.prescription.createdAt.toISOString(),
    updatedAt: r.prescription.updatedAt.toISOString(),
  })));
});

// ─── Lab Reports ──────────────────────────────────────────────────────────────

router.get("/lab-reports", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const rows = await db
    .select({
      report: labReportsTable,
      doctorName: sql<string | null>`concat(emp.first_name, ' ', emp.last_name)`,
    })
    .from(labReportsTable)
    .leftJoin(sql`${employeesTable} emp`, sql`emp.id = ${labReportsTable.doctorId}`)
    .where(eq(labReportsTable.patientId, patient.id))
    .orderBy(desc(labReportsTable.createdAt));

  res.json(rows.map((r) => ({
    ...r.report,
    doctorName: r.doctorName ?? null,
    createdAt: r.report.createdAt.toISOString(),
    updatedAt: r.report.updatedAt.toISOString(),
  })));
});

// ─── Surgeries ────────────────────────────────────────────────────────────────

router.get("/surgeries", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const surgeries = await db
    .select()
    .from(surgeriesTable)
    .where(eq(surgeriesTable.patientId, patient.id))
    .orderBy(desc(surgeriesTable.createdAt));

  res.json(surgeries.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  })));
});

// ─── Billing ──────────────────────────────────────────────────────────────────

router.get("/billing", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  // Look up billing entries linked to this patient's record ID
  const { accountingTable } = await import("@workspace/db");

  const entries = await db
    .select()
    .from(accountingTable)
    .where(eq(accountingTable.patientId, patient.id))
    .orderBy(desc(accountingTable.createdAt));

  res.json(entries.map((e) => ({
    ...e,
    amount: parseFloat(e.amount),
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  })));
});

// ─── Appointments ─────────────────────────────────────────────────────────────

router.get("/appointments", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const rows = await db
    .select({
      appointment: appointmentsTable,
      doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    })
    .from(appointmentsTable)
    .leftJoin(employeesTable, eq(employeesTable.id, appointmentsTable.doctorId))
    .where(eq(appointmentsTable.patientId, patient.id))
    .orderBy(desc(appointmentsTable.createdAt));

  res.json(rows.map((r) => fmtAppointment(r.appointment, r.doctorName)));
});

const CreateAppointmentBody = z.object({
  requestedDate: z.string().min(1),
  reason: z.string().optional(),
});

router.post("/appointments", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  if (!patient.assignedDoctorId) {
    res.status(400).json({ error: "No assigned doctor. Please contact the hospital to be assigned a doctor first." });
    return;
  }

  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [appointment] = await db
    .insert(appointmentsTable)
    .values({
      patientId: patient.id,
      doctorId: patient.assignedDoctorId,
      requestedDate: parsed.data.requestedDate,
      reason: parsed.data.reason,
      status: "pending",
    })
    .returning();

  void createNotification(
    "appointment_created",
    "New Appointment Request",
    `${patient.firstName} ${patient.lastName} requested an appointment for ${parsed.data.requestedDate}.`,
    appointment!.id,
  );
  void logActivity(
    "appointment_created",
    `${patient.firstName} ${patient.lastName} requested an appointment for ${parsed.data.requestedDate}`,
    appointment!.id,
    `${patient.firstName} ${patient.lastName}`,
  );

  res.status(201).json(fmtAppointment(appointment!));
});

router.patch("/appointments/:id/cancel", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  const id = parseInt(req.params.id!, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const [existing] = await db
    .select()
    .from(appointmentsTable)
    .where(and(eq(appointmentsTable.id, id), eq(appointmentsTable.patientId, patient.id)));

  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }
  if (existing.status === "completed") { res.status(400).json({ error: "Cannot cancel a completed appointment" }); return; }

  const [updated] = await db
    .update(appointmentsTable)
    .set({ status: "cancelled" })
    .where(eq(appointmentsTable.id, id))
    .returning();

  void logActivity(
    "appointment_cancelled",
    `Patient ${patient.firstName} ${patient.lastName} cancelled appointment #${id}`,
    id,
  );

  res.json(fmtAppointment(updated!));
});

// ─── Messages ─────────────────────────────────────────────────────────────────

router.get("/messages", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  if (!patient.assignedDoctorId) {
    res.json([]);
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.patientId, patient.id),
        eq(messagesTable.doctorId, patient.assignedDoctorId),
      ),
    )
    .orderBy(messagesTable.createdAt);

  // Mark unread messages (sent by doctor) as read
  await db
    .update(messagesTable)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messagesTable.patientId, patient.id),
        eq(messagesTable.doctorId, patient.assignedDoctorId),
        eq(messagesTable.senderRole, "doctor"),
        sql`${messagesTable.readAt} IS NULL`,
      ),
    );

  res.json(messages.map(fmtMessage));
});

const SendMessageBody = z.object({ body: z.string().min(1) });

router.post("/messages", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const patient = await getPatientRecord(auth.userId!);
  if (!patient) { res.status(404).json({ error: "Patient profile not found" }); return; }

  if (!patient.assignedDoctorId) {
    res.status(400).json({ error: "No assigned doctor. Contact the hospital to be assigned a doctor first." });
    return;
  }

  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [message] = await db
    .insert(messagesTable)
    .values({
      patientId: patient.id,
      doctorId: patient.assignedDoctorId,
      senderRole: "patient",
      body: parsed.data.body,
    })
    .returning();

  emitNewMessage({
    patientId: patient.id,
    doctorId: patient.assignedDoctorId,
    message: {
      id: message!.id,
      senderRole: "patient",
      body: message!.body,
      createdAt: message!.createdAt.toISOString(),
    },
  });
  void logActivity(
    "message_sent",
    `Patient ${patient.firstName} ${patient.lastName} sent a message to their doctor`,
    patient.id,
    `${patient.firstName} ${patient.lastName}`,
  );

  res.status(201).json(fmtMessage(message!));
});

export default router;
