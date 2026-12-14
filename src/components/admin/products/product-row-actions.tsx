"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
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
import type { AdminProductListItem } from "@/server/admin-catalog";

type BusyAction = "status" | "duplicate" | "delete" | null;

async function readError(response: Response) {
  const data = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return data?.error ?? "معرفناش نكمّل العملية.";
}

export function ProductRowActions({ product }: { product: AdminProductListItem }) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [busy, setBusy] = useState<BusyAction>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function toggleStatus() {
    setBusy("status");
    try {
      const response = await fetch(
        `/api/admin/products/${product.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !product.isActive }),
        },
      );

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      notify(
        product.isActive ? "اتخفى المنتج من المتجر." : "اتنشر المنتج.",
        "success",
      );
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function duplicate() {
    setBusy("duplicate");
    try {
      const response = await fetch(
        `/api/admin/products/${product.id}/duplicate`,
        { method: "POST" },
      );

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      notify("اتعملت نسخة من المنتج.", "success");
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
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      setDeleteOpen(false);
      notify("اتحذف المنتج.", "success");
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
        title="تعديل المنتج"
      >
        <Link
          href={`/admin/products/${product.id}/edit`}
          aria-label={`تعديل ${product.name}`}
        >
          <Pencil aria-hidden="true" />
        </Link>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        onClick={toggleStatus}
        disabled={busy !== null}
        title={product.isActive ? "إلغاء النشر" : "نشر المنتج"}
        aria-label={
          product.isActive
            ? `إلغاء نشر ${product.name}`
            : `نشر ${product.name}`
        }
      >
        {busy === "status" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : product.isActive ? (
          <EyeOff aria-hidden="true" />
        ) : (
          <Eye aria-hidden="true" />
        )}
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        onClick={duplicate}
        disabled={busy !== null}
        title="نسخ المنتج"
        aria-label={`نسخ ${product.name}`}
      >
        {busy === "duplicate" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
      </Button>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            title="حذف المنتج"
            aria-label={`حذف ${product.name}`}
            className="text-[#a2434f] hover:bg-[#a2434f]/10"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-md">
          <DialogTitle className="text-lg font-bold text-plum">
            حذف المنتج
          </DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-relaxed text-muted">
            «{product.name}» هيتحذف نهائي من الكتالوج. بيانات الطلبات القديمة
            هتفضل محفوظة زي ما هي لأنها بتحتفظ بنسخة من اسم المنتج وصورته وسعره.
          </DialogDescription>

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={busy === "delete"}
            >
              إلغاء
            </Button>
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
