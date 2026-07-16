import { Router, type IRouter } from "express";
import { db, inventoryTable, vendorsTable, departmentsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListInventoryQueryParams, CreateInventoryItemBody, UpdateInventoryItemBody,
  GetInventoryItemParams, UpdateInventoryItemParams, DeleteInventoryItemParams,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

function fmtRow(r: { item: typeof inventoryTable.$inferSelect; vendorName: string | null; departmentName: string | null }) {
  return { ...r.item, vendorName: r.vendorName, departmentName: r.departmentName, createdAt: r.item.createdAt.toISOString() };
}

router.get("/inventory", async (req, res): Promise<void> => {
  const qp = ListInventoryQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.department_id) conditions.push(eq(inventoryTable.departmentId, params.department_id));
  if (params.category) conditions.push(eq(inventoryTable.category, params.category));
  if (params.search) conditions.push(sql`${inventoryTable.name} ilike ${`%${params.search}%`}`);

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(inventoryTable)
    .where(whereClause);

  const rows = await db.select({
    item: inventoryTable, vendorName: vendorsTable.company, departmentName: departmentsTable.name,
  }).from(inventoryTable)
    .leftJoin(vendorsTable, eq(vendorsTable.id, inventoryTable.vendorId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, inventoryTable.departmentId))
    .where(whereClause).orderBy(inventoryTable.name);

  res.json({ data: rows.map(fmtRow), total: countRow?.count ?? 0 });
});

router.post("/inventory", async (req, res): Promise<void> => {
  const parsed = CreateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [item] = await db.insert(inventoryTable).values(parsed.data).returning();
  void logActivity("inventory_created", `Inventory item "${item!.name}" added`, item!.id, item!.name);
  res.status(201).json({ ...item, vendorName: null, departmentName: null, createdAt: item!.createdAt.toISOString() });
});

router.get("/inventory/:id", async (req, res): Promise<void> => {
  const params = GetInventoryItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [row] = await db.select({ item: inventoryTable, vendorName: vendorsTable.company, departmentName: departmentsTable.name })
    .from(inventoryTable).leftJoin(vendorsTable, eq(vendorsTable.id, inventoryTable.vendorId))
    .leftJoin(departmentsTable, eq(departmentsTable.id, inventoryTable.departmentId))
    .where(eq(inventoryTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Item not found" }); return; }
  res.json(fmtRow(row));
});

router.patch("/inventory/:id", async (req, res): Promise<void> => {
  const params = UpdateInventoryItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [item] = await db.update(inventoryTable).set(parsed.data).where(eq(inventoryTable.id, params.data.id)).returning();
  if (!item) { res.status(404).json({ error: "Item not found" }); return; }
  void logActivity("inventory_updated", `Inventory item "${item.name}" updated`, item.id, item.name);
  res.json({ ...item, vendorName: null, departmentName: null, createdAt: item.createdAt.toISOString() });
});

router.delete("/inventory/:id", async (req, res): Promise<void> => {
  const params = DeleteInventoryItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [item] = await db.delete(inventoryTable).where(eq(inventoryTable.id, params.data.id)).returning();
  if (!item) { res.status(404).json({ error: "Item not found" }); return; }
  void logActivity("inventory_deleted", `Inventory item "${item.name}" deleted`, item.id, item.name);
  res.sendStatus(204);
});

export default router;
