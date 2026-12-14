import type { Metadata } from "next";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";
import { WishlistView } from "@/components/wishlist/wishlist-view";

export const metadata: Metadata = {
  title: "المفضلة",
  description: "كل القطع اللي وقعتي في حبها محفوظة في مكان واحد.",
};

export default function WishlistPage() {
  return (
    <>
      <StorePageHeader
        eyebrow="المفضلة"
        title="قطع مستحيل تنسيها"
        description="كل اللي ضغطتي على قلبه محفوظ هنا — ضيفيه للسلة وقت ما تحبي."
        breadcrumbs={[{ label: "المفضلة" }]}
        tone="pink"
      />

      <Container className="py-10 md:py-14">
        <WishlistView />
      </Container>
    </>
  );
}
