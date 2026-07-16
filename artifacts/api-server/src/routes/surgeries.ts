import { Router, type IRouter } from "express";
import { db, surgeriesTable, patientsTable, employeesTable, departmentsTable, activityLogTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListSurgeriesQueryParams, CreateSurgeryBody, UpdateSurgeryBody,
  GetSurgeryParams, UpdateSurgeryParams, DeleteSurgeryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getWithRelations(id: number) {
  const [row] = await db.select({
    surgery: surgeriesTable,
    patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
    surgeonName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    departmentName: departmentsTable.name,
  }).from(surgeriesTable)
    .leftJoin(patientsTable, eq(patientsTable.id, surgeriesTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, surgeriesTable.surgeonId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, surgeriesTable.departmentId))
    .where(eq(surgeriesTable.id, id));
  return row ?? null;
}

function fmtRow(row: { surgery: typeof surgeriesTable.$inferSelect; patientName: string | null; surgeonName: string | null; departmentName: string | null }) {
  return { ...row.surgery, patientName: row.patientName, surgeonName: row.surgeonName, departmentName: row.departmentName, createdAt: row.surgery.createdAt.toISOString() };
}

router.get("/surgeries", async (req, res): Promise<void> => {
  const qp = ListSurgeriesQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.patient_id) conditions.push(eq(surgeriesTable.patientId, params.patient_id));
  if (params.status) conditions.push(eq(surgeriesTable.status, params.status));

  const rows = await db.select({
    surgery: surgeriesTable,
    patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
    surgeonName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    departmentName: departmentsTable.name,
  }).from(surgeriesTable)
    .leftJoin(patientsTable, eq(patientsTable.id, surgeriesTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, surgeriesTable.surgeonId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, surgeriesTable.departmentId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sql`${surgeriesTable.scheduledDate} desc`);

  res.json(rows.map(fmtRow));
});

router.post("/surgeries", async (req, res): Promise<void> => {
  const parsed = CreateSurgeryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [s] = await db.insert(surgeriesTable).values(parsed.data).returning();
  await db.insert(activityLogTable).values({ type: "surgery", description: `Surgery scheduled`, relatedId: s!.id });
  const row = await getWithRelations(s!.id);
  res.status(201).json(fmtRow(row!));
});

router.get("/surgeries/:id", async (req, res): Promise<void> => {
  const params = GetSurgeryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const row = await getWithRelations(params.data.id);
  if (!row) { res.status(404).json({ error: "Surgery not found" }); return; }
  res.json(fmtRow(row));
});

router.patch("/surgeries/:id", async (req, res): Promise<void> => {
  const params = UpdateSurgeryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateSurgeryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [s] = await db.update(surgeriesTable).set(parsed.data).where(eq(surgeriesTable.id, params.data.id)).returning();
  if (!s) { res.status(404).json({ error: "Surgery not found" }); return; }
  const row = await getWithRelations(s.id);
  res.json(fmtRow(row!));
});

router.delete("/surgeries/:id", async (req, res): Promise<void> => {
  const params = DeleteSurgeryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [s] = await db.delete(surgeriesTable).where(eq(surgeriesTable.id, params.data.id)).returning();
  if (!s) { res.status(404).json({ error: "Surgery not found" }); return; }
  res.sendStatus(204);
});

export default router;
