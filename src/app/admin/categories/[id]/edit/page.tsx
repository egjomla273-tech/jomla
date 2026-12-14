import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { CategoryEditor } from "@/components/admin/categories/category-editor";
import { getCurrentAdmin, requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { getAdminCategoryDetail } from "@/server/admin-catalog";

export const dynamic = "force-dynamic";

type EditCategoryPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: EditCategoryPageProps): Promise<Metadata> {
  // Do not expose category data to unauthenticated visitors through the page
  // title; the page itself redirects to login.
  const admin = await getCurrentAdmin();
  if (!admin) return { title: "تعديل فئة" };

  const { id } = await params;
  const db = await getDb();
  const category = await getAdminCategoryDetail(db, id);

  if (!category) return { title: "الفئة غير موجودة" };

  return { title: `تعديل ${category.name}` };
}

export default async function EditAdminCategoryPage({
  params,
}: EditCategoryPageProps) {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  const category = await getAdminCategoryDetail(db, id);

  if (!category) notFound();

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <CategoryEditor mode="edit" category={category} />
      </Container>
    </div>
  );
}
