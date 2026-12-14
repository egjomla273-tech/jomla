import Link from "next/link";
import { FolderPlus } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export default async function NewAdminProductPage() {
  await requireAdmin();
  const db = await getDb();
  const categories = await listCategories(db, { includeInactive: true });

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        {categories.length === 0 ? (
          <div className="flex flex-col items-center rounded-[1.75rem] border border-line bg-white/70 px-6 py-14 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-pink/70 text-plum">
              <FolderPlus className="size-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-xl font-bold text-plum">
              ضيفي فئة الأول
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
              كل منتج لازم ينتمي لفئة. لسه مفيش فئات مسجّلة في قاعدة البيانات،
              فضيفي فئة واحدة على الأقل قبل ما تضيفي منتجات.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/admin/products">الرجوع للمنتجات</Link>
              </Button>
              <Button asChild>
                <Link href="/admin/categories/new">إضافة فئة جديدة</Link>
              </Button>
            </div>
          </div>
        ) : (
          <ProductEditor
            mode="create"
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
              isActive: category.isActive,
            }))}
          />
        )}
      </Container>
    </div>
  );
}
