import { connection } from "next/server";
import { getDb } from "@/server/db";
import { listCategories, listProducts } from "@/server/catalog";
import { getStorefrontSettings } from "@/server/settings";
import { getCartShippingDefaults } from "@/server/shipping";

export async function GET() {
  await connection();

  const db = await getDb();
  const [products, categories, settings, shipping] = await Promise.all([
    listProducts(db, { limit: 500 }),
    listCategories(db),
    getStorefrontSettings(db),
    getCartShippingDefaults(db),
  ]);

  return Response.json(
    {
      products,
      categories,
      settings: {
        ...settings,
        flatShippingFee: shipping.flatShippingFee,
        freeShippingThreshold: shipping.freeShippingThreshold,
      },
      shippingZones: shipping.zones,
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
