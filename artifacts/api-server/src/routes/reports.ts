import { Router, type IRouter } from "express";
import { db, patientsTable, accountingTable, payrollTable } from "@workspace/db";
import { eq, gte, lte, and, sql, count } from "drizzle-orm";
import {
  GetPatientReportQueryParams, GetFinancialReportQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports/patients", async (req, res): Promise<void> => {
  const qp = GetPatientReportQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions = [];
  if (params.start_date) conditions.push(gte(sql`${patientsTable.createdAt}::date`, params.start_date));
  if (params.end_date) conditions.push(lte(sql`${patientsTable.createdAt}::date`, params.end_date));

  const [totalRow] = await db.select({ count: count() }).from(patientsTable).where(conditions.length ? and(...conditions) : undefined);
  const [dischargedRow] = await db.select({ count: count() }).from(patientsTable).where(
    conditions.length ? and(...conditions, eq(patientsTable.status, "discharged")) : eq(patientsTable.status, "discharged")
  );
  const [inpatRow] = await db.select({ count: count() }).from(patientsTable).where(
    conditions.length ? and(...conditions, eq(patientsTable.patientType, "inpatient")) : eq(patientsTable.patientType, "inpatient")
  );
  const [outpatRow] = await db.select({ count: count() }).from(patientsTable).where(
    conditions.length ? and(...conditions, eq(patientsTable.patientType, "outpatient")) : eq(patientsTable.patientType, "outpatient")
  );

  const byBloodGroup = await db.select({
    bloodGroup: patientsTable.bloodGroup,
    count: count(),
  }).from(patientsTable).where(conditions.length ? and(...conditions) : undefined).groupBy(patientsTable.bloodGroup);

  const byGender = await db.select({
    gender: patientsTable.gender,
    count: count(),
  }).from(patientsTable).where(conditions.length ? and(...conditions) : undefined).groupBy(patientsTable.gender);

  res.json({
    totalAdmitted: totalRow?.count ?? 0,
    totalDischarged: dischargedRow?.count ?? 0,
    inpatients: inpatRow?.count ?? 0,
    outpatients: outpatRow?.count ?? 0,
    byBloodGroup: byBloodGroup.map(r => ({ bloodGroup: r.bloodGroup ?? "Unknown", count: r.count })),
    byGender: byGender.map(r => ({ gender: r.gender ?? "Unknown", count: r.count })),
  });
});

router.get("/reports/financial", async (req, res): Promise<void> => {
  const qp = GetFinancialReportQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions = [];
  if (params.start_date) conditions.push(gte(accountingTable.entryDate, params.start_date));
  if (params.end_date) conditions.push(lte(accountingTable.entryDate, params.end_date));

  const entries = await db.select().from(accountingTable).where(conditions.length ? and(...conditions) : undefined);
  const payables = entries.filter(e => e.entryType === "payable");
  const receivables = entries.filter(e => e.entryType === "receivable");

  const payrollRecords = await db.select().from(payrollTable);
  const payrollExpenses = payrollRecords.reduce((a, p) => a + parseFloat(p.netSalary), 0);
  const totalRevenue = receivables.reduce((a, r) => a + parseFloat(r.amount), 0);
  const totalExpenses = payables.reduce((a, p) => a + parseFloat(p.amount), 0) + payrollExpenses;

  // Build monthly breakdown from last 6 months
  const byMonthMap: Record<string, { revenue: number; expenses: number }> = {};
  for (const e of entries) {
    const mo = e.entryDate.substring(0, 7); // "YYYY-MM"
    if (!byMonthMap[mo]) byMonthMap[mo] = { revenue: 0, expenses: 0 };
    if (e.entryType === "receivable") byMonthMap[mo].revenue += parseFloat(e.amount);
    else byMonthMap[mo].expenses += parseFloat(e.amount);
  }
  const byMonth = Object.entries(byMonthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({ month, ...data }));

  res.json({ totalRevenue, totalExpenses, netIncome: totalRevenue - totalExpenses, payrollExpenses, byMonth });
});

export default router;
