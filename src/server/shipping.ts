import { asc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { shippingZones } from "@/server/db/schema";
import { fromPiastres, toPiastres } from "@/lib/utils";

export type ShippingZoneDto = {
  id: string;
  name: string;
  governorates: string[];
  shippingFee: number;
  freeShippingThreshold: number | null;
  isActive: boolean;
};

export async function listShippingZones(
  db: Database,
  options: { includeInactive?: boolean } = {},
): Promise<ShippingZoneDto[]> {
  const rows = await db
    .select()
    .from(shippingZones)
    .where(options.includeInactive ? undefined : eq(shippingZones.isActive, true))
    .orderBy(asc(shippingZones.name));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    governorates: row.governorates ?? [],
    shippingFee: fromPiastres(row.shippingFee),
    freeShippingThreshold:
      row.freeShippingThreshold === null
        ? null
        : fromPiastres(row.freeShippingThreshold),
    isActive: row.isActive,
  }));
}

export type ShippingQuote = {
  zoneId: string;
  zoneName: string;
  governorate: string;
  fee: number;
  freeShippingThreshold: number | null;
  freeShippingApplied: boolean;
};

export async function quoteShipping(
  db: Database,
  governorate: string,
  subtotalPiastres: number,
): Promise<ShippingQuote | null> {
  const zones = await db
    .select()
    .from(shippingZones)
    .where(eq(shippingZones.isActive, true));

  const zone = zones.find((item) =>
    (item.governorates ?? []).includes(governorate),
  );

  if (!zone) return null;

  const freeShippingApplied =
    zone.freeShippingThreshold !== null &&
    zone.freeShippingThreshold > 0 &&
    subtotalPiastres >= zone.freeShippingThreshold;

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    governorate,
    fee: freeShippingApplied ? 0 : zone.shippingFee,
    freeShippingThreshold: zone.freeShippingThreshold,
    freeShippingApplied,
  };
}

export async function getCartShippingDefaults(db: Database) {
  const zones = await listShippingZones(db);

  const fees = zones.map((zone) => zone.shippingFee);
  const thresholds = zones
    .map((zone) => zone.freeShippingThreshold)
    .filter((value): value is number => value !== null && value > 0);

  return {
    flatShippingFee: fees.length ? Math.min(...fees) : 0,
    freeShippingThreshold: thresholds.length ? Math.min(...thresholds) : 0,
    zones,
  };
}

export function shippingFeeToPiastres(value: number) {
  return toPiastres(value);
}
