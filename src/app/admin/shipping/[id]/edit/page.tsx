import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ShippingZoneForm } from "@/components/admin/shipping/shipping-zone-form";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listAdminShippingZones } from "@/server/admin-marketing";

export const dynamic = "force-dynamic";

export default async function AdminShippingZoneEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const db = await getDb();
  const zones = await listAdminShippingZones(db);
  const zone = zones.find((item) => item.id === id);

  if (!zone) notFound();

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <ShippingZoneForm
          mode="edit"
          zoneId={zone.id}
          initial={{
            name: zone.name,
            governorates: zone.governorates ?? [],
            shippingFee: zone.shippingFee / 100,
            freeShippingThreshold:
              zone.freeShippingThreshold === null
                ? null
                : zone.freeShippingThreshold / 100,
            isActive: zone.isActive,
          }}
        />
      </Container>
    </div>
  );
}
