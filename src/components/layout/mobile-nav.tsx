"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Mail, Menu, PackageSearch, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SocialLinks } from "@/components/layout/social-links";
import { InstallButton } from "@/components/pwa/InstallButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  SheetContent,
} from "@/components/ui/dialog";
import { primaryNav } from "@/data/catalog";
import { contactDetails } from "@/data/site";
import { useStore } from "@/lib/store";
import { toArabicRank } from "@/lib/utils";

export function MobileNav() {
  const { catalogCategories } = useStore();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="فتح القائمة"
          className="grid size-9 place-items-center rounded-full text-plum transition-colors hover:bg-plum/5 lg:hidden"
        >
          <Menu className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </button>
      </DialogTrigger>

      <SheetContent aria-describedby={undefined}>
        <div className="flex h-full flex-col overflow-y-auto">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <DialogTitle className="sr-only">قائمة التنقل</DialogTitle>
            <DialogDescription className="sr-only">
              روابط المتجر والفئات وطرق التواصل
            </DialogDescription>
            <Logo />
            <DialogClose
              className="grid size-9 place-items-center rounded-full border border-line bg-white/60 text-plum transition-colors hover:bg-white"
              aria-label="إغلاق القائمة"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogClose>
          </div>

          <nav aria-label="التنقل في الموبايل" className="px-5 py-5">
            <ul className="space-y-1">
              {primaryNav.map((link, index) => (
                <li key={link.href + link.label}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="group flex items-center gap-3 rounded-2xl px-2 py-3 transition-colors hover:bg-white/70"
                  >
                    <span className="w-6 text-[0.65rem] font-semibold text-plum/35">
                      {toArabicRank(index + 1)}
                    </span>
                    <span className="flex-1 text-lg font-medium text-plum">
                      {link.label}
                    </span>
                    <ArrowLeft
                      className="size-4 text-plum/30 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-plum"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-line pt-5">
              <p className="type-eyebrow mb-3">الفئات</p>
              <div className="flex flex-wrap gap-2">
                {catalogCategories.map((category) => (
                  <Link
                    key={category.id}
                    href={category.href}
                    onClick={close}
                    className="rounded-full border border-plum/12 bg-white/60 px-3 py-1.5 text-xs text-plum transition-colors hover:border-plum/30 hover:bg-white"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <Link
                href="/wishlist"
                onClick={close}
                className="rounded-2xl border border-line bg-white/55 px-3 py-3 text-sm font-medium text-plum"
              >
                المفضلة
              </Link>
              <Link
                href="/cart"
                onClick={close}
                className="rounded-2xl border border-line bg-white/55 px-3 py-3 text-sm font-medium text-plum"
              >
                السلة
              </Link>
              <Link
                href="/orders/track"
                onClick={close}
                className="col-span-2 flex items-center gap-2 rounded-2xl border border-line bg-white/55 px-3 py-3 text-sm font-medium text-plum"
              >
                <PackageSearch className="size-4 text-plum/50" aria-hidden="true" />
                تتبع طلبك
              </Link>
            </div>

            <InstallButton
              variant="menu"
              className="mt-2"
              onBeforeOpen={close}
            />
          </nav>

          <div className="mt-auto space-y-6 px-5 pb-8">
            <Button asChild size="lg" className="w-full">
              <Link href="/shop" onClick={close}>
                تسوّقي دلوقتي
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>

            <div className="rounded-3xl border border-line bg-white/55 p-4">
              <p className="type-eyebrow mb-2">تواصلي معنا</p>
              <a
                href={`mailto:${contactDetails.email}`}
                className="flex items-center gap-2 text-sm text-plum hover:underline"
              >
                <Mail className="size-4 text-plum/50" aria-hidden="true" />
                {contactDetails.email}
              </a>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {contactDetails.hours}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted">تابعينا على</p>
              <SocialLinks />
            </div>
          </div>
        </div>
      </SheetContent>
    </Dialog>
  );
}
