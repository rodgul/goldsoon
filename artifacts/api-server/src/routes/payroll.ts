import { Router, type IRouter } from "express";
import { db, payrollTable, employeesTable, activityLogTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListPayrollQueryParams, CreatePayrollBody, UpdatePayrollBody,
  GetPayrollParams, UpdatePayrollParams, DeletePayrollParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function fmtPayroll(p: typeof payrollTable.$inferSelect, employeeName?: string | null) {
  return {
    ...p,
    salary: parseFloat(p.salary),
    bonus: parseFloat(p.bonus),
    deductions: parseFloat(p.deductions),
    tax: parseFloat(p.tax),
    netSalary: parseFloat(p.netSalary),
    employeeName: employeeName ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/payroll", async (req, res): Promise<void> => {
  const qp = ListPayrollQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const conditions = [];
  if (params.employee_id) conditions.push(eq(payrollTable.employeeId, params.employee_id));
  if (params.month) conditions.push(eq(payrollTable.month, params.month));
  if (params.status) conditions.push(eq(payrollTable.status, params.status));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payrollTable)
    .where(whereClause);

  const rows = await db.select({
    payroll: payrollTable,
    employeeName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
  }).from(payrollTable)
    .leftJoin(employeesTable, eq(employeesTable.id, payrollTable.employeeId))
    .where(whereClause)
    .orderBy(sql`${payrollTable.createdAt} desc`);

  res.json({ data: rows.map(r => fmtPayroll(r.payroll, r.employeeName)), total: countRow?.count ?? 0 });
});

router.post("/payroll", async (req, res): Promise<void> => {
  const parsed = CreatePayrollBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const salary = parsed.data.salary;
  const bonus = parsed.data.bonus ?? 0;
  const deductions = parsed.data.deductions ?? 0;
  const tax = parsed.data.tax ?? 0;
  const netSalary = salary + bonus - deductions - tax;
  const receiptNumber = `PAY-${Date.now()}`;
  const [p] = await db.insert(payrollTable).values({
    ...parsed.data,
    salary: salary.toString(),
    bonus: bonus.toString(),
    deductions: deductions.toString(),
    tax: tax.toString(),
    netSalary: netSalary.toString(),
    receiptNumber,
    generatedDate: new Date().toISOString().split("T")[0],
  }).returning();
  await db.insert(activityLogTable).values({ type: "payroll", description: `Payroll generated for month ${p!.month}`, relatedId: p!.id });
  const [empRow] = await db.select().from(employeesTable).where(eq(employeesTable.id, p!.employeeId));
  res.status(201).json(fmtPayroll(p!, empRow ? `${empRow.firstName} ${empRow.lastName}` : null));
});

router.get("/payroll/:id", async (req, res): Promise<void> => {
  const params = GetPayrollParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [row] = await db.select({
    payroll: payrollTable,
    employeeName: sql<string | null>`concat(${employeesTable.firstName}, ' ', ${employeesTable.lastName})`,
  }).from(payrollTable).leftJoin(employeesTable, eq(employeesTable.id, payrollTable.employeeId))
    .where(eq(payrollTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Payroll record not found" }); return; }
  res.json(fmtPayroll(row.payroll, row.employeeName));
});

router.patch("/payroll/:id", async (req, res): Promise<void> => {
  const params = UpdatePayrollParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdatePayrollBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.bonus !== undefined) updateData.bonus = parsed.data.bonus.toString();
  if (parsed.data.deductions !== undefined) updateData.deductions = parsed.data.deductions.toString();
  if (parsed.data.tax !== undefined) updateData.tax = parsed.data.tax.toString();
  const [p] = await db.update(payrollTable).set(updateData).where(eq(payrollTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Payroll record not found" }); return; }
  res.json(fmtPayroll(p));
});

router.delete("/payroll/:id", async (req, res): Promise<void> => {
  const params = DeletePayrollParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [p] = await db.delete(payrollTable).where(eq(payrollTable.id, params.data.id)).returning();
  if (!p) { res.status(404).json({ error: "Payroll record not found" }); return; }
  res.sendStatus(204);
});

export default router;
