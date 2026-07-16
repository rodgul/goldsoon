import { pgTable, serial, text, integer, numeric, date, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const accountingTable = pgTable("accounting", {
  id: serial("id").primaryKey(),
  entryType: text("entry_type").notNull(), // "payable" | "receivable"
  vendorId: integer("vendor_id"),
  patientId: integer("patient_id"),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  description: text("description").notNull(),
  entryDate: date("entry_date", { mode: "string" }).notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [
  index("accounting_patient_id_idx").on(t.patientId),
]);

export const insertAccountingSchema = createInsertSchema(accountingTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAccounting = z.infer<typeof insertAccountingSchema>;
export type AccountingEntry = typeof accountingTable.$inferSelect;
