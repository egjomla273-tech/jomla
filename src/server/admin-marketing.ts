import { desc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { coupons, shippingZones } from "@/server/db/schema";
import type { CouponInput, ShippingZoneInput } from "@/server/validation";
import { toPiastres } from "@/lib/utils";
import {
  AdminNotFoundError,
  AdminValidationError,
} from "@/server/admin-catalog";

export async function listAdminCoupons(db: Database) {
  return db.select().from(coupons).orderBy(desc(coupons.createdAt));
}

export async function getAdminCoupon(db: Database, id: string) {
  const [row] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.id, id))
    .limit(1);
  return row ?? null;
}

function couponValues(input: CouponInput) {
  return {
    code: input.code.trim().toUpperCase(),
    discountType: input.discountType,
    discountValue:
      input.discountType === "fixed"
        ? toPiastres(input.discountValue)
        : Math.round(input.discountValue),
    minimumOrderAmount: toPiastres(input.minimumOrderAmount),
    maximumDiscount:
      input.maximumDiscount !== null && input.maximumDiscount !== undefined
        ? toPiastres(input.maximumDiscount)
        : null,
    usageLimit: input.usageLimit ?? null,
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    isActive: input.isActive,
  };
}

export async function createCoupon(db: Database, input: CouponInput) {
  try {
    await db.insert(coupons).values(couponValues(input));
  } catch {
    throw new AdminValidationError("معرفناش نحفظ الكود — اتأكدي إنه مش مستخدم.");
  }
}

export async function updateCoupon(
  db: Database,
  id: string,
  input: CouponInput,
) {
  try {
    const updated = await db
      .update(coupons)
      .set({ ...couponValues(input), updatedAt: new Date() })
      .where(eq(coupons.id, id))
      .returning({ id: coupons.id });

    if (updated.length === 0) {
      throw new AdminNotFoundError("كود الخصم مش موجود.");
    }
  } catch (error) {
    if (error instanceof AdminNotFoundError) throw error;
    throw new AdminValidationError("معرفناش نحدّث الكود — اتأكدي إنه مش مستخدم.");
  }
}

export async function deleteCoupon(db: Database, id: string) {
  const deleted = await db
    .delete(coupons)
    .where(eq(coupons.id, id))
    .returning({ id: coupons.id });

  if (deleted.length === 0) {
    throw new AdminNotFoundError("كود الخصم مش موجود.");
  }
}

export async function toggleCoupon(
  db: Database,
  id: string,
  isActive: boolean,
) {
  const updated = await db
    .update(coupons)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(coupons.id, id))
    .returning({ id: coupons.id });

  if (updated.length === 0) {
    throw new AdminNotFoundError("كود الخصم مش موجود.");
  }
}

export async function listAdminShippingZones(
  db: Database,
  options: {
    search?: string;
    status?: "all" | "active" | "inactive";
  } = {},
) {
  const rows = await db
    .select()
    .from(shippingZones)
    .orderBy(shippingZones.name);

  const search = options.search?.trim();
  const status = options.status ?? "all";

  return rows.filter((row) => {
    if (status === "active" && !row.isActive) return false;
    if (status === "inactive" && row.isActive) return false;
    if (search) {
      const haystack = `${row.name} ${(row.governorates ?? []).join(" ")}`;
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

function isShippingConflict(error: unknown) {
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current; depth += 1) {
    const message =
      typeof current === "object" && current !== null && "message" in current
        ? String((current as { message?: unknown }).message ?? "")
        : String(current);

    if (
      message.includes("Shipping zone governorate conflict") ||
      message.includes("UNIQUE constraint")
    ) {
      return true;
    }

    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause?: unknown }).cause
        : null;
  }

  return false;
}

export async function createShippingZone(
  db: Database,
  input: ShippingZoneInput,
) {
  try {
    await db.insert(shippingZones).values({
      name: input.name,
      governorates: input.governorates,
      shippingFee: toPiastres(input.shippingFee),
      freeShippingThreshold:
        input.freeShippingThreshold !== null &&
        input.freeShippingThreshold !== undefined
          ? toPiastres(input.freeShippingThreshold)
          : null,
      isActive: input.isActive,
    });
  } catch (error) {
    if (isShippingConflict(error)) {
      throw new AdminValidationError(
        "تعارض في المحافظات: واحدة من المحافظات دي مرتبطة بمنطقة شحن تانية مفعّلة.",
      );
    }
    throw error;
  }
}

export async function updateShippingZone(
  db: Database,
  id: string,
  input: ShippingZoneInput,
) {
  try {
    const updated = await db
      .update(shippingZones)
      .set({
        name: input.name,
        governorates: input.governorates,
        shippingFee: toPiastres(input.shippingFee),
        freeShippingThreshold:
          input.freeShippingThreshold !== null &&
          input.freeShippingThreshold !== undefined
            ? toPiastres(input.freeShippingThreshold)
            : null,
        isActive: input.isActive,
        updatedAt: new Date(),
      })
      .where(eq(shippingZones.id, id))
      .returning({ id: shippingZones.id });

    if (updated.length === 0) {
      throw new AdminNotFoundError("منطقة الشحن مش موجودة.");
    }
  } catch (error) {
    if (error instanceof AdminNotFoundError) throw error;
    if (isShippingConflict(error)) {
      throw new AdminValidationError(
        "تعارض في المحافظات: واحدة من المحافظات دي مرتبطة بمنطقة شحن تانية مفعّلة.",
      );
    }
    throw error;
  }
}

export async function deleteShippingZone(db: Database, id: string) {
  const deleted = await db
    .delete(shippingZones)
    .where(eq(shippingZones.id, id))
    .returning({ id: shippingZones.id });

  if (deleted.length === 0) {
    throw new AdminNotFoundError("منطقة الشحن مش موجودة.");
  }
}

export async function toggleShippingZone(
  db: Database,
  id: string,
  isActive: boolean,
) {
  try {
    const updated = await db
      .update(shippingZones)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(shippingZones.id, id))
      .returning({ id: shippingZones.id });

    if (updated.length === 0) {
      throw new AdminNotFoundError("منطقة الشحن مش موجودة.");
    }
  } catch (error) {
    if (error instanceof AdminNotFoundError) throw error;
    if (isShippingConflict(error)) {
      throw new AdminValidationError(
        "تعارض في المحافظات: واحدة من المحافظات دي مرتبطة بمنطقة شحن تانية مفعّلة.",
      );
    }
    throw error;
  }
}
