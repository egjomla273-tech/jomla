"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminToast } from "@/components/admin/toast";

type WhatsAppSettingsFormProps = {
  initialWhatsApp: string;
  resolvedWhatsApp: string | null;
  canEdit: boolean;
};

export function WhatsAppSettingsForm({
  initialWhatsApp,
  resolvedWhatsApp,
  canEdit,
}: WhatsAppSettingsFormProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [value, setValue] = useState(initialWhatsApp);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp: value }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        notify(data?.error ?? "معرفناش نحفظ الإعدادات.", "error");
        return;
      }

      notify("اتحفظ رقم واتساب المتجر.", "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-[1.5rem] border border-line bg-white/80 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage/40 text-plum">
          <MessageCircle className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-plum">
            رقم واتساب المتجر
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            الرقم ده بيستخدم في زر «إرسال الطلب عبر واتساب» بعد تسجيل الطلب.
            اكتبيه بالصيغة الدولية من غير + أو مسافات، زي 201012345678.
          </p>
        </div>
      </div>

      <div className="mt-5 max-w-md">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-plum">
            رقم واتساب
          </span>
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="201012345678"
            dir="ltr"
            disabled={!canEdit || saving}
          />
        </label>

        <p className="mt-2 text-xs text-muted">
          الرقم الفعلي المستخدم دلوقتي:{" "}
          {resolvedWhatsApp ? (
            <span className="font-mono text-plum" dir="ltr">
              {resolvedWhatsApp}
            </span>
          ) : (
            "غير مضبوط"
          )}
        </p>

        {!canEdit ? (
          <p className="mt-3 rounded-xl border border-line bg-cream/50 px-3 py-2 text-xs text-muted">
            تعديل الإعدادات متاح لمالك المتجر بس.
          </p>
        ) : (
          <Button
            type="button"
            onClick={save}
            disabled={saving}
            className="mt-4"
          >
            {saving ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            حفظ الرقم
          </Button>
        )}
      </div>
    </section>
  );
}
