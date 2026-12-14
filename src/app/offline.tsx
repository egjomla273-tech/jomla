"use client";

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "جُملة - اتصال الشبكة منقطع",
  description: "لا يمكن تحميل الجملة في هذه اللحظة. يرجى التحقق من اتصالك بالشبكة.",
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-cream text-plum p-8 rtl">
      <div className="max-w-md mx-auto text-center">
        <div className="w-16 h-16 rounded-2xl bg-plum/10 text-plum mx-auto mb-6 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="w-8 h-8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-plum mb-2">لا يوجد اتصال بالشبكة</h1>
        <p className="text-plum/60 mb-6">
          لا يمكن تحميل الجملة في هذه اللحظة. يرجى التحقق من اتصالك بالشبكة والمحاولة مرة أخرى.
        </p>

        <button
          onClick={() => window.location.reload()}
          className="bg-plum text-white px-6 py-3 rounded-xl font-medium hover:bg-plum/90 transition-colors"
          aria-label="إعادة المحاولة"
        >
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}