import Link from "next/link";
import { desc, like } from "drizzle-orm";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { storeSettings } from "@/server/db/schema";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ContactMessage = {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  submittedAt?: string;
};

export default async function AdminInboxPage() {
  const admin = await requireAdmin();
  const db = await getDb();

  const messageRows = await db
    .select()
    .from(storeSettings)
    .where(like(storeSettings.key, "contact_message_%"))
    .orderBy(desc(storeSettings.updatedAt))
    .limit(100);

  const messages = messageRows.flatMap((row) => {
    try {
      const parsed = JSON.parse(row.value) as ContactMessage;
      return [{ id: row.id, submittedAt: row.updatedAt, ...parsed }];
    } catch {
      return [];
    }
  });

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-medium text-muted">
              لوحة الإدارة · {admin.name}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-plum sm:text-3xl">
              رسائل التواصل
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              رسائل نموذج التواصل المتخزنة في D1.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/coupons">أكواد الخصم</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/shipping">مناطق الشحن</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Badge variant="soft">
            {formatNumber(messages.length)} رسالة تواصل
          </Badge>
        </div>

        <section className="mt-5">
          <h2 className="text-sm font-bold text-plum">رسائل التواصل</h2>
          <div className="mt-3 overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
            <table className="w-full min-w-[50rem] border-collapse text-sm">
              <caption className="sr-only">رسائل التواصل الواردة</caption>
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="px-4 py-3 text-start font-medium">التاريخ</th>
                  <th className="px-3 py-3 text-start font-medium">الاسم</th>
                  <th className="px-3 py-3 text-start font-medium">البريد</th>
                  <th className="px-3 py-3 text-start font-medium">الهاتف</th>
                  <th className="px-3 py-3 text-start font-medium">الموضوع</th>
                  <th className="px-4 py-3 text-start font-medium">الرسالة</th>
                </tr>
              </thead>
              <tbody>
                {messages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-muted"
                    >
                      لسه مفيش رسائل.
                    </td>
                  </tr>
                ) : (
                  messages.map((message) => (
                    <tr
                      key={message.id}
                      className="border-b border-line/60 align-top last:border-0"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                        {new Date(message.submittedAt).toLocaleString("ar-EG")}
                      </td>
                      <td className="px-3 py-3">{message.name ?? "—"}</td>
                      <td className="px-3 py-3 text-xs" dir="ltr">
                        {message.email ?? "—"}
                      </td>
                      <td className="px-3 py-3 text-xs" dir="ltr">
                        {message.phone || "—"}
                      </td>
                      <td className="px-3 py-3">{message.subject ?? "—"}</td>
                      <td className="max-w-sm px-4 py-3 text-xs leading-relaxed text-muted">
                        {message.message ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </Container>
    </div>
  );
}
