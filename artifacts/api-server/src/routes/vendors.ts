import { Router, type IRouter } from "express";
import { db, vendorsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  CreateVendorBody, UpdateVendorBody,
  GetVendorParams, UpdateVendorParams, DeleteVendorParams,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

const fmt = (v: typeof vendorsTable.$inferSelect) => ({ ...v, createdAt: v.createdAt.toISOString() });

router.get("/vendors", async (_req, res): Promise<void> => {
  const [countRow] = await db.select({ count: sql<number>`count(*)::int` }).from(vendorsTable);
  const rows = await db.select().from(vendorsTable).orderBy(vendorsTable.company);
  res.json({ data: rows.map(fmt), total: countRow?.count ?? 0 });
});

router.post("/vendors", async (req, res): Promise<void> => {
  const parsed = CreateVendorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [v] = await db.insert(vendorsTable).values(parsed.data).returning();
  void logActivity("vendor_created", `Vendor "${v!.company}" added`, v!.id, v!.company);
  res.status(201).json(fmt(v!));
});

router.get("/vendors/:id", async (req, res): Promise<void> => {
  const params = GetVendorParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [v] = await db.select().from(vendorsTable).where(eq(vendorsTable.id, params.data.id));
  if (!v) { res.status(404).json({ error: "Vendor not found" }); return; }
  res.json(fmt(v));
});

router.patch("/vendors/:id", async (req, res): Promise<void> => {
  const params = UpdateVendorParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateVendorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [v] = await db.update(vendorsTable).set(parsed.data).where(eq(vendorsTable.id, params.data.id)).returning();
  if (!v) { res.status(404).json({ error: "Vendor not found" }); return; }
  void logActivity("vendor_updated", `Vendor "${v.company}" updated`, v.id, v.company);
  res.json(fmt(v));
});

router.delete("/vendors/:id", async (req, res): Promise<void> => {
  const params = DeleteVendorParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [v] = await db.delete(vendorsTable).where(eq(vendorsTable.id, params.data.id)).returning();
  if (!v) { res.status(404).json({ error: "Vendor not found" }); return; }
  void logActivity("vendor_deleted", `Vendor "${v.company}" deleted`, v.id, v.company);
  res.sendStatus(204);
});

export default router;
