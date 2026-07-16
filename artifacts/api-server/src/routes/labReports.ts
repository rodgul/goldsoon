import { Router, type IRouter } from "express";
import { db, labReportsTable, patientsTable, employeesTable, activityLogTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListLabReportsQueryParams, CreateLabReportBody, UpdateLabReportBody,
  GetLabReportParams, UpdateLabReportParams, DeleteLabReportParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getWithRelations(id: number) {
  const [row] = await db.select({
    report: labReportsTable,
    patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
    doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
  }).from(labReportsTable)
    .leftJoin(patientsTable, eq(patientsTable.id, labReportsTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, labReportsTable.doctorId))
    .where(eq(labReportsTable.id, id));
  return row ?? null;
}

function fmtRow(row: { report: typeof labReportsTable.$inferSelect; patientName: string | null; doctorName: string | null }) {
  return { ...row.report, patientName: row.patientName, doctorName: row.doctorName, createdAt: row.report.createdAt.toISOString() };
}

router.get("/lab-reports", async (req, res): Promise<void> => {
  const qp = ListLabReportsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.patient_id) conditions.push(eq(labReportsTable.patientId, params.patient_id));
  if (params.status) conditions.push(eq(labReportsTable.status, params.status));

  const rows = await db.select({
    report: labReportsTable,
    patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
    doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
  }).from(labReportsTable)
    .leftJoin(patientsTable, eq(patientsTable.id, labReportsTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, labReportsTable.doctorId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sql`${labReportsTable.createdAt} desc`);

  res.json(rows.map(fmtRow));
});

router.post("/lab-reports", async (req, res): Promise<void> => {
  const parsed = CreateLabReportBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [r] = await db.insert(labReportsTable).values(parsed.data).returning();
  await db.insert(activityLogTable).values({ type: "lab_report", description: `Lab report created: ${r!.testType}`, relatedId: r!.id });
  const row = await getWithRelations(r!.id);
  res.status(201).json(fmtRow(row!));
});

router.get("/lab-reports/:id", async (req, res): Promise<void> => {
  const params = GetLabReportParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const row = await getWithRelations(params.data.id);
  if (!row) { res.status(404).json({ error: "Lab report not found" }); return; }
  res.json(fmtRow(row));
});

router.patch("/lab-reports/:id", async (req, res): Promise<void> => {
  const params = UpdateLabReportParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateLabReportBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [r] = await db.update(labReportsTable).set(parsed.data).where(eq(labReportsTable.id, params.data.id)).returning();
  if (!r) { res.status(404).json({ error: "Lab report not found" }); return; }
  const row = await getWithRelations(r.id);
  res.json(fmtRow(row!));
});

router.delete("/lab-reports/:id", async (req, res): Promise<void> => {
  const params = DeleteLabReportParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [r] = await db.delete(labReportsTable).where(eq(labReportsTable.id, params.data.id)).returning();
  if (!r) { res.status(404).json({ error: "Lab report not found" }); return; }
  res.sendStatus(204);
});

export default router;
