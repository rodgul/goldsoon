/**
 * Centralised notification helper.
 * Failures are swallowed so a notification error never breaks the main request.
 */
import { db, notificationsTable } from "@workspace/db";
import { logger } from "./logger";

export async function createNotification(
  type: string,
  title: string,
  message: string,
  relatedId?: number,
): Promise<void> {
  try {
    await db.insert(notificationsTable).values({
      type,
      title,
      message,
      isRead: false,
      relatedId: relatedId ?? null,
    });
  } catch (err) {
    logger.warn({ err }, "createNotification failed (non-critical)");
  }
}
