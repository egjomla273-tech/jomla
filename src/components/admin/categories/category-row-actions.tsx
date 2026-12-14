"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Store,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAdminToast } from "@/components/admin/toast";
import type { AdminCategoryListItem } from "@/server/admin-catalog";

type BusyAction = "status" | "delete" | null;

async function readError(response: Response) {
  const data = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return data?.error ?? "معرفناش نكمّل العملية.";
}

export function CategoryRowActions({
  category,
}: {
  category: AdminCategoryListItem;
}) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [busy, setBusy] = useState<BusyAction>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const blocked = category.productCount > 0;

  async function toggleStatus() {
    setBusy("status");
    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !category.isActive }),
        },
      );

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      notify(
        category.isActive
          ? "اتخفت الفئة من المتجر."
          : "اتفعّلت الفئة.",
        "success",
      );
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("delete");
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      setDeleteOpen(false);
      notify("اتحذفت الفئة.", "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        asChild
        variant="outline"
        size="iconSm"
        title="تعديل الفئة"
      >
        <Link
          href={`/admin/categories/${category.id}/edit`}
          aria-label={`تعديل ${category.name}`}
        >
          <Pencil aria-hidden="true" />
        </Link>
      </Button>

      {category.isActive ? (
        <Button
          asChild
          variant="ghost"
          size="iconSm"
          title="عرض في المتجر"
        >
          <Link
            href={`/categories/${category.slug}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`عرض ${category.name} في المتجر`}
          >
            <Store aria-hidden="true" />
          </Link>
        </Button>
      ) : null}

      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        onClick={toggleStatus}
        disabled={busy !== null}
        title={category.isActive ? "إلغاء تفعيل الفئة" : "تفعيل الفئة"}
        aria-label={
          category.isActive
            ? `إلغاء تفعيل ${category.name}`
            : `تفعيل ${category.name}`
        }
      >
        {busy === "status" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : category.isActive ? (
          <EyeOff aria-hidden="true" />
        ) : (
          <Eye aria-hidden="true" />
        )}
      </Button>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            title="حذف الفئة"
            aria-label={`حذف ${category.name}`}
            className="text-[#a2434f] hover:bg-[#a2434f]/10"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-md">
          <DialogTitle className="text-lg font-bold text-plum">
            حذف الفئة
          </DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-relaxed text-muted">
            {blocked
              ? `مش هتقدري تحذفي «${category.name}» لأن فيها ${category.productCount} منتج. الحذف مش بيمسح المنتجات تلقائي عشان نحافظ على بيانات المتجر.`
              : `«${category.name}» هتتحذف نهائي. الفئة دي مفيش فيها منتجات، وبيانات الطلبات القديمة مش هتتأثر.`}
          </DialogDescription>

          {blocked ? (
            <div className="mt-4 rounded-2xl border border-pink-deep/60 bg-pink/40 px-4 py-3 text-xs leading-relaxed text-plum">
              انقلي المنتجات لفئة تانية الأول من صفحة المنتجات، وبعدين ارجعي
              احذفي الفئة.
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={busy === "delete"}
            >
              إلغاء
            </Button>
            {blocked ? (
              <Button asChild>
                <Link
                  href={`/admin/products?categoryId=${encodeURIComponent(category.id)}`}
                >
                  عرض المنتجات المرتبطة
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                onClick={remove}
                disabled={busy === "delete"}
                className="bg-[#a2434f] text-white hover:bg-[#8d3843]"
              >
                {busy === "delete" ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 aria-hidden="true" />
                )}
                حذف نهائي
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
