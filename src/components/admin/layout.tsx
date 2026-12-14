"use client";

import Link from "next/link";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-layout min-h-screen bg-cream">
      <header className="border-b border-line/70 bg-cream/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold text-plum">جملة - لوحة التحكم</h1>
          <Link
            href="/admin/products"
            className="text-sm text-plum/75 transition-colors hover:text-plum"
          >
            إدارة المنتجات
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl p-4">{children}</div>
    </div>
  );
}
