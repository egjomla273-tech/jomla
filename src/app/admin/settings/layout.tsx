import type { Metadata } from "next";
import { AdminToastProvider } from "@/components/admin/toast";

export const metadata: Metadata = {
  title: "إعدادات المتجر",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminSettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminToastProvider>{children}</AdminToastProvider>;
}
