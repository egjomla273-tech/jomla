import type { Metadata } from "next";
import { AdminToastProvider } from "@/components/admin/toast";

export const metadata: Metadata = {
  title: "أكواد الخصم",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminCouponsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminToastProvider>{children}</AdminToastProvider>;
}
