import { Router, type IRouter } from "express";
import { db, employeesTable, departmentsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListEmployeesQueryParams, CreateEmployeeBody, UpdateEmployeeBody,
  GetEmployeeParams, UpdateEmployeeParams, DeleteEmployeeParams,
} from "@workspace/api-zod";
import { logActivity } from "../lib/activityLog";

const router: IRouter = Router();

function fmtEmployee(e: typeof employeesTable.$inferSelect, deptName?: string | null) {
  return {
    ...e,
    salary: e.salary ? parseFloat(e.salary) : null,
    departmentName: deptName ?? null,
    createdAt: e.createdAt.toISOString(),
    joiningDate: e.joiningDate,
  };
}

router.get("/employees", async (req, res): Promise<void> => {
  const qp = ListEmployeesQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions = [];
  if (params.department_id) conditions.push(eq(employeesTable.departmentId, params.department_id));
  if (params.is_doctor !== undefined) conditions.push(eq(employeesTable.isDoctor, params.is_doctor));
  if (params.search) {
    const s = `%${params.search}%`;
    conditions.push(sql`(${employeesTable.firstName} ilike ${s} OR ${employeesTable.lastName} ilike ${s} OR ${employeesTable.designation} ilike ${s})`);
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(employeesTable)
    .where(whereClause);

  const rows = await db
    .select({
      employee: employeesTable,
      departmentName: departmentsTable.name,
    })
    .from(employeesTable)
    .leftJoin(departmentsTable, eq(departmentsTable.id, employeesTable.departmentId))
    .where(whereClause)
    .orderBy(employeesTable.firstName);

  res.json({ data: rows.map(r => fmtEmployee(r.employee, r.departmentName)), total: countRow?.count ?? 0 });
});

router.post("/employees", async (req, res): Promise<void> => {
  const parsed = CreateEmployeeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [e] = await db.insert(employeesTable).values({ ...parsed.data, salary: parsed.data.salary?.toString() }).returning();
  void logActivity("employee_created", `Employee ${e!.firstName} ${e!.lastName} added`, e!.id, `${e!.firstName} ${e!.lastName}`);
  res.status(201).json(fmtEmployee(e!));
});

router.get("/employees/:id", async (req, res): Promise<void> => {
  const params = GetEmployeeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [row] = await db.select({ employee: employeesTable, departmentName: departmentsTable.name })
    .from(employeesTable).leftJoin(departmentsTable, eq(departmentsTable.id, employeesTable.departmentId))
    .where(eq(employeesTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Employee not found" }); return; }
  res.json(fmtEmployee(row.employee, row.departmentName));
});

router.patch("/employees/:id", async (req, res): Promise<void> => {
  const params = UpdateEmployeeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateEmployeeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.salary !== undefined) updateData.salary = parsed.data.salary.toString();
  const [e] = await db.update(employeesTable).set(updateData).where(eq(employeesTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Employee not found" }); return; }
  void logActivity("employee_updated", `Employee ${e.firstName} ${e.lastName} updated`, e.id, `${e.firstName} ${e.lastName}`);
  const [deptRow] = e.departmentId
    ? await db.select().from(departmentsTable).where(eq(departmentsTable.id, e.departmentId))
    : [null];
  res.json(fmtEmployee(e, deptRow?.name));
});

router.delete("/employees/:id", async (req, res): Promise<void> => {
  const params = DeleteEmployeeParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [e] = await db.delete(employeesTable).where(eq(employeesTable.id, params.data.id)).returning();
  if (!e) { res.status(404).json({ error: "Employee not found" }); return; }
  void logActivity("employee_deleted", `Employee ${e.firstName} ${e.lastName} deleted`, e.id, `${e.firstName} ${e.lastName}`);
  res.sendStatus(204);
});

export default router;
