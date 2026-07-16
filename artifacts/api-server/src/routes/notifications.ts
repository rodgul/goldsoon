import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  ListNotificationsQueryParams, MarkNotificationReadParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function fmt(n: typeof notificationsTable.$inferSelect) {
  return { ...n, createdAt: n.createdAt.toISOString() };
}

router.get("/notifications", async (req, res): Promise<void> => {
  const qp = ListNotificationsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};
  const rows = await db.select().from(notificationsTable)
    .where(params.unread_only ? eq(notificationsTable.isRead, false) : undefined)
    .orderBy(sql`${notificationsTable.createdAt} desc`).limit(50);
  res.json(rows.map(fmt));
});

router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const params = MarkNotificationReadParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [n] = await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, params.data.id)).returning();
  if (!n) { res.status(404).json({ error: "Notification not found" }); return; }
  res.json(fmt(n));
});

router.patch("/notifications/read-all", async (_req, res): Promise<void> => {
  await db.update(notificationsTable).set({ isRead: true });
  res.sendStatus(204);
});

export default router;
