"use client";

import { Button } from "@/components/ui/button";

export function ProductForm({
  isEditing = false,
}: {
  initialData?: unknown;
  onSave?: (data: unknown) => void;
  isEditing?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-soft">
      <h3 className="mb-2 text-xl font-bold text-plum">
        {isEditing ? "تعديل منتج" : "إضافة منتج"}
      </h3>
      <p className="text-sm text-muted">
        نموذج إدارة المنتجات غير مكتمل في هذه المرحلة.
      </p>
      <Button type="button" disabled className="mt-4">
        غير متاح
      </Button>
    </div>
  );
}
