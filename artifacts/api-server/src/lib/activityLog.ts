/**
 * Centralised activity-log helper.
 * Failures are swallowed so a logging error never breaks the main request.
 */
import { db, activityLogTable } from "@workspace/db";
import { logger } from "./logger";

export async function logActivity(
  type: string,
  description: string,
  relatedId?: number,
  relatedName?: string,
): Promise<void> {
  try {
    await db.insert(activityLogTable).values({
      type,
      description,
      relatedId: relatedId ?? null,
      relatedName: relatedName ?? null,
    });
  } catch (err) {
    logger.warn({ err }, "logActivity failed (non-critical)");
  }
}
