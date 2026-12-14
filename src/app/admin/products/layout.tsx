import type { Metadata } from "next";
import { AdminToastProvider } from "@/components/admin/toast";

export const metadata: Metadata = {
  title: "إدارة المنتجات",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminProductsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminToastProvider>{children}</AdminToastProvider>;
}
