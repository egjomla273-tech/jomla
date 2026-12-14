"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setError(data?.error ?? "معرفناش نسجّل دخولك");
        return;
      }

      router.replace("/admin/products");
      router.refresh();
    } catch {
      setError("معرفناش نوصل للسيرفر. جرّبي تاني.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="fixed inset-0 z-[80] flex min-h-dvh items-center justify-center overflow-y-auto bg-cream p-4 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -end-24 -top-24 size-72 rounded-full bg-pink/70 blur-3xl" />
        <div className="absolute -start-20 bottom-[-4rem] size-80 rounded-full bg-lavender/55 blur-3xl" />
      </div>

      <div className="relative w-full max-w-[27rem]">
        <div className="mb-5 flex justify-center">
          <Logo href="/" />
        </div>

        <div className="rounded-[2rem] border border-line/80 bg-white/90 p-6 shadow-soft backdrop-blur-sm sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted">بوابة الإدارة</p>
              <h1 className="mt-1.5 text-[1.65rem] font-bold leading-tight text-plum">
                تسجيل الدخول
              </h1>
            </div>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-pink text-plum">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
          </div>

          {error ? (
            <p
              role="alert"
              className="mb-5 rounded-2xl border border-pink-deep/60 bg-pink/55 px-4 py-3 text-sm leading-relaxed text-plum"
            >
              {error}
            </p>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-plum">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                  dir="ltr"
                  placeholder="admin@jomla.store"
                  className="w-full ps-5 pe-12"
                />
                <span className="pointer-events-none absolute inset-y-0 end-4 grid place-items-center text-muted/70">
                  <LockKeyhole className="size-4" aria-hidden="true" />
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-plum">
                كلمة المرور
              </label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  dir="ltr"
                  placeholder="••••••••"
                  className="w-full ps-12 pe-5"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 start-2 grid size-9 place-items-center self-center rounded-full text-muted transition-colors hover:bg-cream hover:text-plum"
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              size="lg"
              className="mt-1 w-full"
            >
              {submitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream"
                  />
                  بنسجّل دخولك…
                </>
              ) : (
                "دخول إلى لوحة الإدارة"
              )}
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-center border-t border-line/70 pt-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-cream hover:text-plum"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              الرجوع للمتجر
            </Link>
          </div>
        </div>

        <p className="mt-4 text-center text-[0.65rem] leading-relaxed text-muted/80">
          الدخول متاح بس لحسابات الإدارة المفعّلة
        </p>
      </div>
    </section>
  );
}
