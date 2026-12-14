import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "سلة التسوق",
  description: "راجعي قطعك وعدّلي الكميات قبل ما تكمّلي الطلب.",
};

export default function CartPage() {
  return (
    <>
      <StorePageHeader
        eyebrow="سلة التسوق"
        title="خطوة واحدة وطلبك جاهز"
        description="راجعي القطع، عدّلي الكميات، وكمّلي براحتك — الدفع عند الاستلام متاح."
        breadcrumbs={[{ label: "سلة التسوق" }]}
      />

      <Container className="py-10 md:py-14">
        <CartView />
      </Container>
    </>
  );
}
