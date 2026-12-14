import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { CategoryEditor } from "@/components/admin/categories/category-editor";
import { requireAdmin } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إضافة فئة",
  robots: { index: false, follow: false },
};

export default async function NewAdminCategoryPage() {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <CategoryEditor mode="create" />
      </Container>
    </div>
  );
}
