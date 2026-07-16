import { Router, type IRouter } from "express";
import { db, medicinesTable, vendorsTable } from "@workspace/db";
import { eq, lte, and, sql } from "drizzle-orm";
import {
  ListMedicinesQueryParams, CreateMedicineBody, UpdateMedicineBody,
  GetMedicineParams, UpdateMedicineParams, DeleteMedicineParams,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

function fmtMedicine(m: typeof medicinesTable.$inferSelect, vendorName?: string | null) {
  const qty = Number(m.quantity);
  const minStock = Number(m.minimumStock);
  return {
    ...m,
    purchasePrice: parseFloat(m.purchasePrice),
    sellingPrice: parseFloat(m.sellingPrice),
    vendorName: vendorName ?? null,
    isLowStock: qty <= minStock,
    createdAt: m.createdAt.toISOString(),
  };
}

router.get("/medicines", async (req, res): Promise<void> => {
  const qp = ListMedicinesQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions = [];
  if (params.category) conditions.push(eq(medicinesTable.category, params.category));
  if (params.low_stock) conditions.push(lte(medicinesTable.quantity, medicinesTable.minimumStock));
  if (params.search) {
    const s = `%${params.search}%`;
    conditions.push(sql`${medicinesTable.name} ilike ${s}`);
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(medicinesTable)
    .where(whereClause);

  const rows = await db
    .select({ medicine: medicinesTable, vendorName: vendorsTable.company })
    .from(medicinesTable)
    .leftJoin(vendorsTable, eq(vendorsTable.id, medicinesTable.vendorId))
    .where(whereClause)
    .orderBy(medicinesTable.name);

  res.json({ data: rows.map(r => fmtMedicine(r.medicine, r.vendorName)), total: countRow?.count ?? 0 });
});

router.post("/medicines", async (req, res): Promise<void> => {
  const parsed = CreateMedicineBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [m] = await db.insert(medicinesTable).values({
    ...parsed.data,
    purchasePrice: parsed.data.purchasePrice.toString(),
    sellingPrice: parsed.data.sellingPrice.toString(),
  }).returning();
  void logActivity("medicine_created", `Medicine "${m!.name}" added to pharmacy`, m!.id, m!.name);
  res.status(201).json(fmtMedicine(m!));
});

router.get("/medicines/:id", async (req, res): Promise<void> => {
  const params = GetMedicineParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [row] = await db.select({ medicine: medicinesTable, vendorName: vendorsTable.company })
    .from(medicinesTable).leftJoin(vendorsTable, eq(vendorsTable.id, medicinesTable.vendorId))
    .where(eq(medicinesTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Medicine not found" }); return; }
  res.json(fmtMedicine(row.medicine, row.vendorName));
});

router.patch("/medicines/:id", async (req, res): Promise<void> => {
  const params = UpdateMedicineParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateMedicineBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.purchasePrice !== undefined) updateData.purchasePrice = parsed.data.purchasePrice.toString();
  if (parsed.data.sellingPrice !== undefined) updateData.sellingPrice = parsed.data.sellingPrice.toString();
  const [m] = await db.update(medicinesTable).set(updateData).where(eq(medicinesTable.id, params.data.id)).returning();
  if (!m) { res.status(404).json({ error: "Medicine not found" }); return; }
  void logActivity("medicine_updated", `Medicine "${m.name}" updated`, m.id, m.name);
  const [vRow] = m.vendorId ? await db.select().from(vendorsTable).where(eq(vendorsTable.id, m.vendorId)) : [null];
  res.json(fmtMedicine(m, vRow?.company));
});

router.delete("/medicines/:id", async (req, res): Promise<void> => {
  const params = DeleteMedicineParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [m] = await db.delete(medicinesTable).where(eq(medicinesTable.id, params.data.id)).returning();
  if (!m) { res.status(404).json({ error: "Medicine not found" }); return; }
  void logActivity("medicine_deleted", `Medicine "${m.name}" removed from pharmacy`, m.id, m.name);
  res.sendStatus(204);
});

export default router;
