import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { getCurrentAdmin, requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listCategories } from "@/server/catalog";
import { getAdminProductDetail } from "@/server/admin-catalog";

export const dynamic = "force-dynamic";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: EditProductPageProps): Promise<Metadata> {
  // Do not expose product data to unauthenticated visitors through the page
  // title; the page itself redirects to login.
  const admin = await getCurrentAdmin();
  if (!admin) return { title: "تعديل منتج" };

  const { id } = await params;
  const db = await getDb();
  const product = await getAdminProductDetail(db, id);

  if (!product) return { title: "المنتج غير موجود" };

  return { title: `تعديل ${product.name}` };
}

export default async function EditAdminProductPage({
  params,
}: EditProductPageProps) {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  const [product, categories] = await Promise.all([
    getAdminProductDetail(db, id),
    listCategories(db, { includeInactive: true }),
  ]);

  if (!product) notFound();

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <ProductEditor
          mode="edit"
          product={product}
          categories={categories.map((category) => ({
            id: category.id,
            name: category.name,
            isActive: category.isActive,
          }))}
        />
      </Container>
    </div>
  );
}
