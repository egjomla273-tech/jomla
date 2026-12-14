import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { StorePageHeader } from "@/components/store/store-page-header";
import { OrderTracker } from "@/components/orders/order-tracker";

export const metadata: Metadata = {
  title: "تتبع الطلب",
  description: "تابعي حالة طلبك خطوة بخطوة برقم الطلب ورقم الموبايل.",
};

export default function OrderTrackingPage() {
  return (
    <>
      <StorePageHeader
        eyebrow="تتبع الطلب"
        title="طلبك وصل لفين؟"
        description="اكتبي رقم الطلب ورقم الموبايل عشان تعرفي آخر تحديث على طلبك."
        breadcrumbs={[{ label: "تتبع الطلب" }]}
      />

      <Container className="py-10 md:py-14">
        <OrderTracker />
      </Container>
    </>
  );
}
