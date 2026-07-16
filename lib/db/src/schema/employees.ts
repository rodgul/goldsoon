import { pgTable, serial, text, integer, numeric, boolean, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const employeesTable = pgTable("employees", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender"),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  departmentId: integer("department_id"),
  designation: text("designation").notNull(),
  phone: text("phone"),
  email: text("email"),
  salary: numeric("salary", { precision: 12, scale: 2 }),
  address: text("address"),
  status: text("status").notNull().default("active"),
  joiningDate: date("joining_date", { mode: "string" }).notNull(),
  isDoctor: boolean("is_doctor").notNull().default(false),
  licenseNumber: text("license_number"),
  licenseAuthority: text("license_authority"),
  licenseExpiry: date("license_expiry", { mode: "string" }),
  specialization: text("specialization"),
  qualification: text("qualification"),
  university: text("university"),
  yearsExperience: integer("years_experience"),
  languages: text("languages"),
  documents: text("documents"),
  consultationFee: numeric("consultation_fee", { precision: 10, scale: 2 }),
  preferredDepartment: text("preferred_department"),
  clerkUserId: text("clerk_user_id").unique(),
  approvalStatus: text("approval_status").notNull().default("approved"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertEmployeeSchema = createInsertSchema(employeesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Employee = typeof employeesTable.$inferSelect;
