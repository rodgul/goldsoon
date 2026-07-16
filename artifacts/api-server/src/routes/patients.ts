import { Router, type IRouter } from "express";
import { db, patientsTable, employeesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListPatientsQueryParams, CreatePatientBody, UpdatePatientBody,
  GetPatientParams, UpdatePatientParams, DeletePatientParams,
  DischargePatientParams, DischargePatientBody,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

function fmtPatient(p: typeof patientsTable.$inferSelect, doctorName?: string | null) {
  return { ...p, assignedDoctorName: doctorName ?? null, createdAt: p.createdAt.toISOString() };
}

async function getWithDoctor(id: number) {
  const [row] = await db
    .select({ patient: patientsTable, doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})` })
    .from(patientsTable)
    .leftJoin(employeesTable, eq(employeesTable.id, patientsTable.assignedDoctorId))
    .where(eq(patientsTable.id, id));
  return row ?? null;
}

router.get("/patients", async (req, res): Promise<void> => {
  const qp = ListPatientsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions = [];
  if (params.status) conditions.push(eq(patientsTable.status, params.status));
  if (params.patient_type) conditions.push(eq(patientsTable.patientType, params.patient_type));
  if (params.search) {
    const s = `%${params.search}%`;
    conditions.push(sql`(${patientsTable.firstName} ilike ${s} OR ${patientsTable.lastName} ilike ${s} OR ${patientsTable.phone} ilike ${s})`);
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(whereClause);

  const rows = await db
    .select({ patient: patientsTable, doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})` })
    .from(patientsTable)
    .leftJoin(employeesTable, eq(employeesTable.id, patientsTable.assignedDoctorId))
    .where(whereClause)
    .orderBy(sql`${patientsTable.createdAt} desc`);

  res.json({ data: rows.map(r => fmtPatient(r.patient, r.doctorName)), total: countRow?.count ?? 0 });
});

router.post("/patients", async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [p] = await db.insert(patientsTable).values(parsed.data).returning();
  void logActivity("new_patient", `New patient registered: ${p!.firstName} ${p!.lastName}`, p!.id, `${p!.firstName} ${p!.lastName}`);
  res.status(201).json(fmtPatient(p!));
});

router.get("/patients/:id", async (req, res): Promise<void> => {
  const params = GetPatientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const row = await getWithDoctor(params.data.id);
  if (!row) { res.status(404).json({ error: "Patient not found" }); return; }
  res.json(fmtPatient(row.patient, row.doctorName));
});

router.patch("/patients/:id", async (req, res): Promise<void> => {
  const params = UpdatePatientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [p] = await db.update(patientsTable).set(parsed.data).where(eq(patientsTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Patient not found" }); return; }
  void logActivity("patient_updated", `Patient ${p.firstName} ${p.lastName} updated`, p.id, `${p.firstName} ${p.lastName}`);
  const row = await getWithDoctor(p.id);
  res.json(fmtPatient(row!.patient, row!.doctorName));
});

router.delete("/patients/:id", async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [p] = await db.delete(patientsTable).where(eq(patientsTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Patient not found" }); return; }
  void logActivity("patient_deleted", `Patient ${p.firstName} ${p.lastName} deleted`, p.id, `${p.firstName} ${p.lastName}`);
  res.sendStatus(204);
});

router.patch("/patients/:id/discharge", async (req, res): Promise<void> => {
  const params = DischargePatientParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = DischargePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [p] = await db.update(patientsTable)
    .set({ status: "discharged", dischargeDate: parsed.data.dischargeDate, notes: parsed.data.notes ?? undefined })
    .where(eq(patientsTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Patient not found" }); return; }
  void logActivity("patient_discharged", `Patient ${p.firstName} ${p.lastName} discharged`, p.id, `${p.firstName} ${p.lastName}`);
  const row = await getWithDoctor(p.id);
  res.json(fmtPatient(row!.patient, row!.doctorName));
});

export default router;
