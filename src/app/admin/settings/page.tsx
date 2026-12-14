import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { WhatsAppSettingsForm } from "@/components/admin/settings/whatsapp-settings-form";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  getStorefrontSettings,
  resolveStoreWhatsAppPhone,
} from "@/server/settings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const db = await getDb();
  const [settings, resolvedWhatsApp] = await Promise.all([
    getStorefrontSettings(db),
    resolveStoreWhatsAppPhone(db),
  ]);

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-medium text-muted">
              لوحة الإدارة · {admin.name}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-plum sm:text-3xl">
              الإعدادات
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              ظبّطي بيانات التواصل مع المتجر. رقم واتساب هو اللي العميل بيفتحه
              عشان يبعت تفاصيل طلبه.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/orders">إدارة الطلبات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/products">إدارة المنتجات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/coupons">أكواد الخصم</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/inbox">الرسائل</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 max-w-3xl">
          <WhatsAppSettingsForm
            initialWhatsApp={settings.whatsapp}
            resolvedWhatsApp={resolvedWhatsApp}
            canEdit={admin.role === "owner"}
          />
        </div>
      </Container>
    </div>
  );
}
