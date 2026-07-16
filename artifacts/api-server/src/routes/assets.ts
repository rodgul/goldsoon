import { Router, type IRouter } from "express";
import { db, assetsTable, vendorsTable, departmentsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListAssetsQueryParams, CreateAssetBody, UpdateAssetBody,
  GetAssetParams, UpdateAssetParams, DeleteAssetParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function fmtRow(r: { asset: typeof assetsTable.$inferSelect; vendorName: string | null; departmentName: string | null }) {
  return { ...r.asset, vendorName: r.vendorName, departmentName: r.departmentName, createdAt: r.asset.createdAt.toISOString() };
}

router.get("/assets", async (req, res): Promise<void> => {
  const qp = ListAssetsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.department_id) conditions.push(eq(assetsTable.departmentId, params.department_id));
  if (params.status) conditions.push(eq(assetsTable.status, params.status));
  if (params.search) conditions.push(sql`${assetsTable.name} ilike ${`%${params.search}%`}`);

  const rows = await db.select({ asset: assetsTable, vendorName: vendorsTable.company, departmentName: departmentsTable.name })
    .from(assetsTable)
    .leftJoin(vendorsTable, eq(vendorsTable.id, assetsTable.vendorId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, assetsTable.departmentId))
    .where(conditions.length ? and(...conditions) : undefined).orderBy(assetsTable.name);
  res.json(rows.map(fmtRow));
});

router.post("/assets", async (req, res): Promise<void> => {
  const parsed = CreateAssetBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [a] = await db.insert(assetsTable).values(parsed.data).returning();
  res.status(201).json({ ...a, vendorName: null, departmentName: null, createdAt: a!.createdAt.toISOString() });
});

router.get("/assets/:id", async (req, res): Promise<void> => {
  const params = GetAssetParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [row] = await db.select({ asset: assetsTable, vendorName: vendorsTable.company, departmentName: departmentsTable.name })
    .from(assetsTable).leftJoin(vendorsTable, eq(vendorsTable.id, assetsTable.vendorId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, assetsTable.departmentId))
    .where(eq(assetsTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Asset not found" }); return; }
  res.json(fmtRow(row));
});

router.patch("/assets/:id", async (req, res): Promise<void> => {
  const params = UpdateAssetParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateAssetBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [a] = await db.update(assetsTable).set(parsed.data).where(eq(assetsTable.id, params.data.id)).returning();
  if (!a) { res.status(404).json({ error: "Asset not found" }); return; }
  res.json({ ...a, vendorName: null, departmentName: null, createdAt: a.createdAt.toISOString() });
});

router.delete("/assets/:id", async (req, res): Promise<void> => {
  const params = DeleteAssetParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [a] = await db.delete(assetsTable).where(eq(assetsTable.id, params.data.id)).returning();
  if (!a) { res.status(404).json({ error: "Asset not found" }); return; }
  res.sendStatus(204);
});

export default router;
