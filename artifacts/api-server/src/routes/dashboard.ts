import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  patientsTable, employeesTable, medicinesTable, labReportsTable,
  surgeriesTable, payrollTable, vendorsTable, assetsTable, activityLogTable,
} from "@workspace/db";
import { count, eq, lte, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const [
    [patientRow],
    [inpatientRow],
    [outpatientRow],
    [doctorRow],
    [employeeRow],
    [medicineRow],
    [lowStockRow],
    [todayLabRow],
    [surgeryRow],
    [payrollRow],
    [vendorRow],
    [assetRow],
  ] = await Promise.all([
    db.select({ count: count() }).from(patientsTable),
    db.select({ count: count() }).from(patientsTable).where(eq(patientsTable.patientType, "inpatient")),
    db.select({ count: count() }).from(patientsTable).where(eq(patientsTable.patientType, "outpatient")),
    db.select({ count: count() }).from(employeesTable).where(eq(employeesTable.isDoctor, true)),
    db.select({ count: count() }).from(employeesTable),
    db.select({ count: count() }).from(medicinesTable),
    db.select({ count: count() }).from(medicinesTable).where(lte(medicinesTable.quantity, medicinesTable.minimumStock)),
    db.select({ count: count() }).from(labReportsTable),
    db.select({ count: count() }).from(surgeriesTable).where(eq(surgeriesTable.status, "scheduled")),
    db.select({ count: count() }).from(payrollTable).where(eq(payrollTable.status, "pending")),
    db.select({ count: count() }).from(vendorsTable),
    db.select({ count: count() }).from(assetsTable),
  ]);

  res.json({
    totalPatients: patientRow?.count ?? 0,
    inpatients: inpatientRow?.count ?? 0,
    outpatients: outpatientRow?.count ?? 0,
    totalDoctors: doctorRow?.count ?? 0,
    totalEmployees: employeeRow?.count ?? 0,
    totalMedicines: medicineRow?.count ?? 0,
    lowStockMedicines: lowStockRow?.count ?? 0,
    todayLabReports: todayLabRow?.count ?? 0,
    scheduledSurgeries: surgeryRow?.count ?? 0,
    pendingPayroll: payrollRow?.count ?? 0,
    totalVendors: vendorRow?.count ?? 0,
    totalAssets: assetRow?.count ?? 0,
  });
});

router.get("/dashboard/activity", async (req, res): Promise<void> => {
  const activities = await db
    .select()
    .from(activityLogTable)
    .orderBy(sql`${activityLogTable.createdAt} desc`)
    .limit(20);

  res.json(activities.map(a => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  })));
});

export default router;
