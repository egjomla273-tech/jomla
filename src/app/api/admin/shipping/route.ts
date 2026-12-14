import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  listAdminShippingZones,
  createShippingZone,
  updateShippingZone,
  deleteShippingZone,
  toggleShippingZone,
} from "@/server/admin-marketing";
import { AdminValidationError, AdminNotFoundError } from "@/server/admin-catalog";
import { requireApiAdmin, verifySameOrigin } from "@/server/admin-http";
import { shippingZoneInputSchema } from "@/server/validation";

export async function GET(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const db = await getDb();
    const zones = await listAdminShippingZones(db);
    return Response.json(zones);
  } catch (error) {
    console.error("Failed to list shipping zones", error);
    return Response.json(
      { error: "معرفناش نحمّل مناطق الشحن، حاولي تاني." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات مش صالحة" }, { status: 400 });
  }

  const parsed = shippingZoneInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "بيانات مش صالحة. راجعي الحقول المظللة.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    await createShippingZone(db, parsed.data);
    return Response.json(
      { success: true, message: "اتضافت منطقة الشحن بنجاح" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create shipping zone", error);
    if (error instanceof AdminValidationError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json(
      { error: "معرفناش نضيف منطقة الشحن، حاولي تاني." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return Response.json({ error: "معرف منطقة الشحن مطلوب" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات مش صالحة" }, { status: 400 });
  }

  const parsed = shippingZoneInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "بيانات مش صالحة. راجعي الحقول المظللة.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    await updateShippingZone(db, id, parsed.data);
    return Response.json(
      { success: true, message: "اتحدّثت منطقة الشحن بنجاح" },
    );
  } catch (error) {
    console.error("Failed to update shipping zone", error);
    if (error instanceof AdminValidationError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json(
      { error: "معرفناش نحدّث منطقة الشحن، حاولي تاني." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return Response.json({ error: "معرف منطقة الشحن مطلوب" }, { status: 400 });
  }

  try {
    const db = await getDb();
    await deleteShippingZone(db, id);
    return Response.json(
      { success: true, message: "اتحذفت منطقة الشحن بنجاح" },
    );
  } catch (error) {
    console.error("Failed to delete shipping zone", error);
    if (error instanceof AdminNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    return Response.json(
      { error: "معرفناش نحذف منطقة الشحن، جرّبي تاني بعد شوية." },
      { status: 500 },
    );
  }
}

// Toggle active/inactive status
export async function PATCH(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const isActive = url.searchParams.get("isActive");

  if (!id) {
    return Response.json({ error: "معرف منطقة الشحن مطلوب" }, { status: 400 });
  }

  if (isActive === null) {
    return Response.json({ error: "حالة التفعيل مطلوبة" }, { status: 400 });
  }

  try {
    const db = await getDb();
    await toggleShippingZone(db, id, isActive === "true");
    return Response.json(
      { success: true, message: "اتحدّثت حالة المنطقة بنجاح" },
    );
  } catch (error) {
    console.error("Failed to toggle shipping zone", error);
    if (error instanceof AdminValidationError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json(
      { error: "معرفناش نحدّث حالة المنطقة، حاولي تاني." },
      { status: 500 },
    );
  }
}