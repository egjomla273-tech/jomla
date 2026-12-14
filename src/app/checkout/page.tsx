import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/checkout-view";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "إتمام الطلب",
  description:
    "كمّلي بيانات التوصيل وسجّلي طلبك وبعدها ابعتي الطلب للمتجر على واتساب.",
};

export default function CheckoutPage() {
  return (
    <>
      <StorePageHeader
        eyebrow="إتمام الطلب"
        title="خطوة أخيرة، وطلبك عندنا"
        description="اكتبي بيانات التوصيل واتأكدي من ملخص طلبك، وبعدها ابعتي الطلب للمتجر على واتساب."
        breadcrumbs={[
          { label: "سلة التسوق", href: "/cart" },
          { label: "إتمام الطلب" },
        ]}
        tone="white"
      />

      <Container className="py-10 md:py-14">
        <CheckoutView />
      </Container>
    </>
  );
}
