import { and, eq, inArray } from "drizzle-orm";
import { businessOwners, businesses, reservations } from "../drizzle/schema";
import {
  businessServiceConfigSchema,
  extractTableId,
  parseServiceConfig,
  type BusinessServiceConfig,
} from "../shared/businessServices";
import { getDb } from "./db";
import { getPracticalData, setPracticalData } from "./moderation";

const configKey = (businessId: number) => `biz-services:${businessId}`;

export async function getBusinessServiceConfig(businessId: number) {
  const db = await getDb();
  let category: string | null = null;
  if (db) {
    const row = (await db.select({ category: businesses.category }).from(businesses).where(eq(businesses.id, businessId)).limit(1))[0];
    category = row?.category ?? null;
  }
  const saved = await getPracticalData<unknown>(configKey(businessId), null);
  return {
    config: parseServiceConfig(saved, category),
    hasCustomConfig: saved !== null,
  };
}

export async function canManageBusinessServices(user: { id: number; role: string }, businessId: number) {
  if (user.role === "admin" || user.role === "moderator") return true;
  const db = await getDb();
  if (!db) return false;
  const owner = (
    await db
      .select({ businessId: businessOwners.businessId })
      .from(businessOwners)
      .where(and(eq(businessOwners.businessId, businessId), eq(businessOwners.userId, user.id)))
      .limit(1)
  )[0];
  return Boolean(owner);
}

export async function saveBusinessServiceConfig(businessId: number, input: BusinessServiceConfig, updatedBy: number) {
  const valid = businessServiceConfigSchema.parse(input);
  const deduped: BusinessServiceConfig = {
    ...valid,
    enabledServices: Array.from(new Set(valid.enabledServices)),
  };
  await setPracticalData(configKey(businessId), deduped, updatedBy);
  return { config: deduped, hasCustomConfig: true };
}

export async function getBookedTablesForSlot(businessId: number, reservationDate: string, reservationTime: string) {
  const db = await getDb();
  if (!db) return [] as string[];
  const rows = await db
    .select({ customerNotes: reservations.customerNotes })
    .from(reservations)
    .where(
      and(
        eq(reservations.businessId, businessId),
        eq(reservations.reservationDate, reservationDate),
        eq(reservations.reservationTime, reservationTime),
        inArray(reservations.status, ["pending", "confirmed"]),
      ),
    );
  return Array.from(
    new Set(rows.map(r => extractTableId(r.customerNotes)).filter((id): id is string => Boolean(id))),
  );
}
