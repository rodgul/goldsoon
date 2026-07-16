import { Router, type IRouter } from "express";
import { db, accountingTable, vendorsTable, patientsTable } from "@workspace/db";
import { eq, and, sql, sum } from "drizzle-orm";
import {
  ListPayablesQueryParams, ListReceivablesQueryParams,
  CreatePayableBody, UpdatePayableBody,
  CreateReceivableBody, UpdateReceivableBody,
  UpdatePayableParams, DeletePayableParams,
  UpdateReceivableParams, DeleteReceivableParams,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

function fmtEntry(r: { entry: typeof accountingTable.$inferSelect; vendorName: string | null; patientName: string | null }) {
  return { ...r.entry, amount: parseFloat(r.entry.amount), vendorName: r.vendorName, patientName: r.patientName, createdAt: r.entry.createdAt.toISOString() };
}

async function listByType(type: string, status?: string) {
  const conditions = [eq(accountingTable.entryType, type)];
  if (status) conditions.push(eq(accountingTable.status, status));
  return db.select({
    entry: accountingTable,
    vendorName: vendorsTable.company,
    patientName: sql<string | null>`concat(${patientsTable.firstName}, ' ', ${patientsTable.lastName})`,
  }).from(accountingTable)
    .leftJoin(vendorsTable, eq(vendorsTable.id, accountingTable.vendorId))
    .leftJoin(patientsTable, eq(patientsTable.id, accountingTable.patientId))
    .where(and(...conditions)).orderBy(sql`${accountingTable.createdAt} desc`);
}

router.get("/accounting/summary", async (_req, res): Promise<void> => {
  const all = await db.select({ entry: accountingTable }).from(accountingTable);
  const payables = all.filter(r => r.entry.entryType === "payable");
  const receivables = all.filter(r => r.entry.entryType === "receivable");
  const sum = (arr: typeof payables) => arr.reduce((a, r) => a + parseFloat(r.entry.amount), 0);
  res.json({
    totalPayables: sum(payables),
    totalReceivables: sum(receivables),
    paidPayables: sum(payables.filter(r => r.entry.status === "paid")),
    paidReceivables: sum(receivables.filter(r => r.entry.status === "paid")),
    pendingPayables: sum(payables.filter(r => r.entry.status === "pending")),
    pendingReceivables: sum(receivables.filter(r => r.entry.status === "pending")),
  });
});

router.get("/accounting/payables", async (req, res): Promise<void> => {
  const qp = ListPayablesQueryParams.safeParse(req.query);
  const rows = await listByType("payable", qp.success ? qp.data.status : undefined);
  res.json({ data: rows.map(fmtEntry), total: rows.length });
});

router.post("/accounting/payables", async (req, res): Promise<void> => {
  const parsed = CreatePayableBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [e] = await db.insert(accountingTable).values({ ...parsed.data, entryType: "payable", amount: parsed.data.amount.toString() }).returning();
  void logActivity("payable_created", `Payable entry of ${parsed.data.amount} created`, e!.id);
  res.status(201).json({ ...e, amount: parseFloat(e!.amount), vendorName: null, patientName: null, createdAt: e!.createdAt.toISOString() });
});

router.patch("/accounting/payables/:id", async (req, res): Promise<void> => {
  const params = UpdatePayableParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePayableBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.amount !== undefined) updateData.amount = parsed.data.amount.toString();
  const [e] = await db.update(accountingTable).set(updateData).where(eq(accountingTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Entry not found" }); return; }
  void logActivity("payable_updated", `Payable entry #${e.id} updated`, e.id);
  res.json({ ...e, amount: parseFloat(e.amount), vendorName: null, patientName: null, createdAt: e.createdAt.toISOString() });
});

router.delete("/accounting/payables/:id", async (req, res): Promise<void> => {
  const params = DeletePayableParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [e] = await db.delete(accountingTable).where(eq(accountingTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Entry not found" }); return; }
  void logActivity("payable_deleted", `Payable entry #${e.id} deleted`, e.id);
  res.sendStatus(204);
});

router.get("/accounting/receivables", async (req, res): Promise<void> => {
  const qp = ListReceivablesQueryParams.safeParse(req.query);
  const rows = await listByType("receivable", qp.success ? qp.data.status : undefined);
  res.json({ data: rows.map(fmtEntry), total: rows.length });
});

router.post("/accounting/receivables", async (req, res): Promise<void> => {
  const parsed = CreateReceivableBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [e] = await db.insert(accountingTable).values({ ...parsed.data, entryType: "receivable", amount: parsed.data.amount.toString() }).returning();
  void logActivity("receivable_created", `Receivable entry of ${parsed.data.amount} created`, e!.id);
  res.status(201).json({ ...e, amount: parseFloat(e!.amount), vendorName: null, patientName: null, createdAt: e!.createdAt.toISOString() });
});

router.patch("/accounting/receivables/:id", async (req, res): Promise<void> => {
  const params = UpdateReceivableParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateReceivableBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.amount !== undefined) updateData.amount = parsed.data.amount.toString();
  const [e] = await db.update(accountingTable).set(updateData).where(eq(accountingTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Entry not found" }); return; }
  void logActivity("receivable_updated", `Receivable entry #${e.id} updated`, e.id);
  res.json({ ...e, amount: parseFloat(e.amount), vendorName: null, patientName: null, createdAt: e.createdAt.toISOString() });
});

router.delete("/accounting/receivables/:id", async (req, res): Promise<void> => {
  const params = DeleteReceivableParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [e] = await db.delete(accountingTable).where(eq(accountingTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Entry not found" }); return; }
  void logActivity("receivable_deleted", `Receivable entry #${e.id} deleted`, e.id);
  res.sendStatus(204);
});

export default router;
