import { Container } from "@/components/ui/container";
import { ShippingZoneForm } from "@/components/admin/shipping/shipping-zone-form";
import { requireAdmin } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminShippingZoneNewPage() {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <ShippingZoneForm
          mode="create"
          initial={{
            name: "",
            governorates: [],
            shippingFee: 0,
            freeShippingThreshold: null,
            isActive: true,
          }}
        />
      </Container>
    </div>
  );
}
