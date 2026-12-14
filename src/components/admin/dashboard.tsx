"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Container } from "@/components/ui/container";
import Link from "next/link";
import { useAdmin } from "@/hooks/use-admin";

export function AdminDashboard() {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, loading } = useAdmin();

  // Check authentication
  useEffect(() => {
    if (loading) return;
    if (!admin?.id) {
      router.push("/admin/login");
    }
  }, [admin, loading, router, pathname]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">بنجهز الصفحة...</div>;
  }

  if (!admin?.id) {
    return null;
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Sidebar */}
      <nav className="border-r border-line/70 w-64 bg-white min-h-screen p-6">
        <h2 className="text-xl font-bold text-plum mb-8">لوحة التحكم</h2>

        <ul className="space-y-3">
          <Link href="/admin/dashboard" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <path d="M3 12l2-2l2-2l2-2l2 2l2 2l2-2l2 2L3 12z" />
              <path d="M7.835 4.697a1.995 1.995 0 0 1 1.438 1.195h1.367a1.997 1.997 0 0 1 1.432 1.853l-4.195 5.639a1.992 1.992 0 0 1-1.018.609h-5.566a1.992 1.992 0 0 1-1.017-.609L7.835 4.697z" />
            </svg>
            الرئيسية
          </Link>

          <Link href="/admin/products" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.59" cy="8.59" r="1.5" />
              <circle cx="15.41" cy="15.41" r="1.5" />
            </svg>
            المنتجات
          </Link>

          <Link href="/admin/categories" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v8c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4m5.618-4.029L15 6l-2-2-2 2" />
            </svg>
            التصنيفات
          </Link>

          <Link href="/admin/orders" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <path d="M3 4h18M3 12h18M3 20h18" />
              <path d="M9 18l6-6 6 6" />
            </svg>
            الطلبات
          </Link>

          <Link href="/admin/coupons" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <rect x="2" y="6" width="20" height="12" rx="2" ry="2" />
              <path d="M6 2l3 6h4l3-6h5l3 6H3" />
            </svg>
            الكوبونات
          </Link>

          <Link href="/admin/settings" rel="nofollow" className="flex items-center gap-3 px-3 py-2 rounded-md text-plum/75 hover:text-plum transition-colors border-b border-line/10 mb-2">
            <svg className="size-4" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} fill="none">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            الإعدادات
          </Link>
        </ul>
      </nav>

      {/* Main content */}
      <main className="flex-1 p-6">
        <Container />
      </main>
    </div>
  );
}