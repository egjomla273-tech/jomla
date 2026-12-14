import { connection } from "next/server";
import { BestSellersSection } from "@/components/home/best-sellers-section";
import { CategoriesSection } from "@/components/home/categories-section";
import { GallerySection } from "@/components/home/gallery-section";
import { HeroSection } from "@/components/home/hero-section";
import { NewArrivalsSection } from "@/components/home/new-arrivals-section";
import { PromoSection } from "@/components/home/promo-section";
import { getDb } from "@/server/db";
import { getHomeCatalog } from "@/server/catalog";

export default async function HomePage() {
  await connection();
  const db = await getDb();
  const { categories, newArrivals, bestSellers } = await getHomeCatalog(db);

  return (
    <>
      <HeroSection newArrivals={newArrivals} />
      <CategoriesSection categories={categories} />
      <NewArrivalsSection products={newArrivals} />
      <PromoSection />
      <BestSellersSection products={bestSellers} />
      <GallerySection />
    </>
  );
}
