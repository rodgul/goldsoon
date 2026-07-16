import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

function fmt(s: typeof settingsTable.$inferSelect) {
  return { ...s, updatedAt: s.updatedAt.toISOString() };
}

async function ensureSettings() {
  const existing = await db.select().from(settingsTable).limit(1);
  if (existing.length > 0) return existing[0]!;
  const [created] = await db.insert(settingsTable).values({}).returning();
  return created!;
}

router.get("/settings", async (_req, res): Promise<void> => {
  const s = await ensureSettings();
  res.json(fmt(s));
});

router.patch("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const s = await ensureSettings();
  const [updated] = await db.update(settingsTable).set(parsed.data).returning();
  res.json(fmt(updated!));
});

export default router;
