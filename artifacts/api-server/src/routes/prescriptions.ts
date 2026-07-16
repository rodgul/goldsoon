import { Router, type IRouter } from "express";
import { db, prescriptionsTable, patientsTable, employeesTable, activityLogTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListPrescriptionsQueryParams, CreatePrescriptionBody, UpdatePrescriptionBody,
  GetPrescriptionParams, UpdatePrescriptionParams, DeletePrescriptionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getWithRelations(id: number) {
  const [row] = await db
    .select({
      prescription: prescriptionsTable,
      patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    })
    .from(prescriptionsTable)
    .leftJoin(patientsTable, eq(patientsTable.id, prescriptionsTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, prescriptionsTable.doctorId))
    .where(eq(prescriptionsTable.id, id));
  return row ?? null;
}

function fmtRow(row: { prescription: typeof prescriptionsTable.$inferSelect; patientName: string | null; doctorName: string | null }) {
  return {
    ...row.prescription,
    patientName: row.patientName,
    doctorName: row.doctorName,
    items: Array.isArray(row.prescription.items) ? row.prescription.items : [],
    createdAt: row.prescription.createdAt.toISOString(),
  };
}

router.get("/prescriptions", async (req, res): Promise<void> => {
  const qp = ListPrescriptionsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.patient_id) conditions.push(eq(prescriptionsTable.patientId, params.patient_id));
  if (params.doctor_id) conditions.push(eq(prescriptionsTable.doctorId, params.doctor_id));

  const rows = await db
    .select({
      prescription: prescriptionsTable,
      patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
      doctorName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
    })
    .from(prescriptionsTable)
    .leftJoin(patientsTable, eq(patientsTable.id, prescriptionsTable.patientId))
    .leftJoin(employeesTable, eq(employeesTable.id, prescriptionsTable.doctorId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sql`${prescriptionsTable.createdAt} desc`);

  res.json(rows.map(fmtRow));
});

router.post("/prescriptions", async (req, res): Promise<void> => {
  const parsed = CreatePrescriptionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [p] = await db.insert(prescriptionsTable).values({
    ...parsed.data,
    items: parsed.data.items as unknown as typeof prescriptionsTable.$inferSelect["items"],
  }).returning();
  await db.insert(activityLogTable).values({ type: "prescription", description: "Prescription created", relatedId: p!.id });
  const row = await getWithRelations(p!.id);
  res.status(201).json(fmtRow(row!));
});

router.get("/prescriptions/:id", async (req, res): Promise<void> => {
  const params = GetPrescriptionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const row = await getWithRelations(params.data.id);
  if (!row) { res.status(404).json({ error: "Prescription not found" }); return; }
  res.json(fmtRow(row));
});

router.patch("/prescriptions/:id", async (req, res): Promise<void> => {
  const params = UpdatePrescriptionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePrescriptionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  const [p] = await db.update(prescriptionsTable).set(updateData).where(eq(prescriptionsTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Prescription not found" }); return; }
  const row = await getWithRelations(p.id);
  res.json(fmtRow(row!));
});

router.delete("/prescriptions/:id", async (req, res): Promise<void> => {
  const params = DeletePrescriptionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [p] = await db.delete(prescriptionsTable).where(eq(prescriptionsTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Prescription not found" }); return; }
  res.sendStatus(204);
});

export default router;
