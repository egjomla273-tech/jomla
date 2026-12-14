"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { CartIssues } from "@/components/cart/cart-issues";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { governorates } from "@/data/settings";
import {
  checkoutSchema,
  readLastOrder,
  saveLastOrder,
  type CheckoutFormValues,
  type CreateOrderResponse,
  type LastOrderReference,
} from "@/lib/checkout";
import { useStore } from "@/lib/store";
import { formatPrice, fromPiastres, isExternalImageUrl } from "@/lib/utils";
import type { WhatsAppOrderInfo } from "@/lib/whatsapp";
import type { TrackedOrder } from "@/types";

type ShippingQuoteState = {
  zoneName: string;
  fee: number;
  freeShippingApplied: boolean;
  freeShippingThreshold: number | null;
};

type AppliedCouponState = {
  code: string;
  discount: number;
  discountType: string;
};

export function CheckoutView() {
  const {
    hydrated,
    cartItems,
    cartIssues,
    cartLoading,
    cartError,
    refreshCart,
    clearCart,
    notify,
  } = useStore();

  const [shippingQuote, setShippingQuote] = useState<ShippingQuoteState | null>(
    null,
  );
  const [shippingError, setShippingError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponState | null>(
    null,
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<TrackedOrder | null>(
    null,
  );
  const [whatsappInfo, setWhatsappInfo] = useState<WhatsAppOrderInfo | null>(
    null,
  );
  const [lastOrder, setLastOrder] = useState<LastOrderReference | null>(null);
  const whatsappWindowRef = useRef<Window | null>(null);

  useEffect(() => {
    // Resume the last registered order so the customer can reopen WhatsApp
    // without creating a duplicate order.
    setLastOrder(readLastOrder());
  }, []);

  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      governorate: governorates[0],
      city: "",
      area: "",
      address: "",
      email: "",
      notes: "",
    },
  });

  const selectedGovernorate = watch("governorate");

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      ),
    [cartItems],
  );

  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const subtotalAfterDiscount = subtotal - discount;
  const shippingFee = shippingQuote?.fee ?? 0;
  const total = Math.max(0, subtotalAfterDiscount + shippingFee);

  const fetchShippingQuote = useCallback(
    async (governorate: string, orderSubtotal: number) => {
      if (!governorate) return;
      setShippingError(null);
      try {
        const response = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            governorate,
            subtotal: Math.max(0, orderSubtotal),
          }),
        });
        const data = (await response.json()) as
          | (ShippingQuoteState & { error?: string })
          | { error: string };

        if (!response.ok || "error" in data && data.error) {
          setShippingQuote(null);
          setShippingError(
            ("error" in data && data.error) ||
              "الشحن مش متاح للمحافظة دي حاليًا",
          );
          return;
        }

        setShippingQuote(data as ShippingQuoteState);
      } catch {
        setShippingQuote(null);
        setShippingError("معرفناش نحسب تكلفة الشحن دلوقتي.");
      } finally {
      }
    },
    [],
  );

  useEffect(() => {
    if (!hydrated || cartItems.length === 0) return;
    void fetchShippingQuote(selectedGovernorate, subtotalAfterDiscount);
  }, [
    hydrated,
    cartItems.length,
    selectedGovernorate,
    subtotalAfterDiscount,
    fetchShippingQuote,
  ]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) {
      setCouponError("اكتبي كود الخصم الأول");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = (await response.json()) as
        | (AppliedCouponState & { error?: string })
        | { error: string };

      if (!response.ok || ("error" in data && data.error)) {
        setAppliedCoupon(null);
        setCouponError(
          ("error" in data && data.error) || "كود الخصم مش صحيح",
        );
        return;
      }

      setAppliedCoupon(data as AppliedCouponState);
      notify("اتطبق كود الخصم بنجاح", "success");
    } catch {
      setCouponError("معرفناش نتحقق من كود الخصم دلوقتي");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    if (cartItems.length === 0 || cartIssues.length > 0) return;

    setSubmitting(true);
    setSubmitError(null);

    // Open a blank tab synchronously while we still have the user gesture.
    // If the browser blocks it, the order is still created and the result
    // screen always provides a reliable WhatsApp button.
    let popup: Window | null = null;
    try {
      popup = window.open("", "_blank");
      if (popup) {
        popup.opener = null;
        popup.document.title = "بنجهز طلبك...";
      }
    } catch {
      popup = null;
    }
    whatsappWindowRef.current = popup;

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: values,
          items: cartItems.map((item) => ({
            productId: item.product.id,
            variantId: item.variant?.id ?? null,
            quantity: item.quantity,
          })),
          couponCode: appliedCoupon?.code ?? null,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const data = (await response.json()) as
        | (CreateOrderResponse & { error?: string })
        | { error: string };

      if (!response.ok || ("error" in data && data.error)) {
        const message =
          ("error" in data && data.error) ||
          "معرفناش نسجل الطلب دلوقتي. حاولي تاني.";
        setSubmitError(message);
        if (popup && !popup.closed) popup.close();
        if (response.status === 409) {
          refreshCart();
        }
        return;
      }

      const result = data as CreateOrderResponse;
      const order = result.order;
      const reference: LastOrderReference = {
        orderNumber: order.orderNumber,
        phone: order.customer.phone,
        whatsappUrl: result.whatsapp.url,
        createdAt: order.createdAt,
      };

      saveLastOrder(reference);
      setLastOrder(reference);
      setWhatsappInfo(result.whatsapp);
      setConfirmedOrder(order);

      if (popup && !popup.closed) {
        if (result.whatsapp.url) {
          popup.location.replace(result.whatsapp.url);
        } else {
          popup.close();
        }
      }

      // The order is safely persisted. Clearing the cart prevents a duplicate
      // order while the WhatsApp message can still be reopened from the result.
      clearCart();
      notify("طلبك اتسجل. ابعتي الطلب على واتساب عشان يتأكد.", "success");
    } catch {
      if (popup && !popup.closed) popup.close();
      setSubmitError("حصل خطأ في الاتصال. اتأكدي من النت وحاولي تاني.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-2xl rounded-[1.75rem] border border-line bg-white/70 p-8 text-center">
        <Loader2 className="mx-auto size-6 animate-spin text-plum" />
        <p className="mt-3 text-sm text-muted">بنجهز صفحة إتمام الطلب...</p>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <section className="mx-auto max-w-3xl space-y-6 rounded-[1.75rem] border border-line bg-white/80 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-sage/30 text-plum">
            <CheckCircle2 className="size-8" />
          </div>
          <h2 className="mt-4 text-2xl font-semibold text-plum">
            طلبك اتسجل
          </h2>
          <p className="mt-2 text-sm text-muted">
            طلبك محفوظ دلوقتي برقم الطلب اللي تحت. الخطوة الجاية إنك تبعتي
            تفاصيل الطلب للمتجر على واتساب عشان يتأكد.
          </p>
          <div className="mt-4 rounded-2xl border border-line bg-cream/60 px-5 py-3">
            <span className="text-xs text-muted">رقم الطلب</span>
            <p className="mt-0.5 font-mono text-lg font-bold text-plum" dir="ltr">
              {confirmedOrder.orderNumber}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-sage/60 bg-sage/20 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/80 text-plum">
              <MessageCircle className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-plum">
                الخطوة الجاية: ابعتيه على واتساب
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                لسه ماتبعتش الطلب للمتجر. اضغطي الزرار يفتح واتساب برسالة
                جاهزة فيها رقم الطلب والمنتجات والعنوان، وبعدها ابعتيها بنفسك.
              </p>

              {whatsappInfo?.url ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild>
                    <a
                      href={whatsappInfo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle aria-hidden="true" />
                      ابعتي الطلب على واتساب
                    </a>
                  </Button>
                  <Button asChild variant="outline">
                    <a
                      href={whatsappInfo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      افتحي واتساب تاني
                    </a>
                  </Button>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-700">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {whatsappInfo?.error ??
                      "معرفناش نجهز رابط واتساب. طلبك محفوظ وممكن تتواصلي مع المتجر."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 rounded-2xl border border-line bg-white/70 p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-muted">بيانات التوصيل</p>
            <p className="mt-1 text-sm font-semibold text-plum">
              {confirmedOrder.customer.fullName}
            </p>
            <p className="text-sm text-muted" dir="ltr">
              {confirmedOrder.customer.phone}
            </p>
            <p className="mt-1 text-sm text-muted">
              {confirmedOrder.customer.governorate} - {confirmedOrder.customer.city}
            </p>
            <p className="text-sm text-muted" dir="ltr">
              {confirmedOrder.customer.area || "—"}
            </p>
            <p className="text-sm text-muted">{confirmedOrder.customer.address}</p>
            {confirmedOrder.customer.email && (
              <p className="mt-1 text-xs text-muted">
                {confirmedOrder.customer.email}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-muted">طريقة الدفع</p>
            <p className="mt-1 text-sm font-semibold text-plum">
              الدفع عند الاستلام (COD)
            </p>
            <p className="mt-1 text-xs text-muted">
              جهزي المبلغ المطلوب عند الاستلام من المندوب.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-line bg-white/70 p-4">
          <h3 className="text-sm font-semibold text-plum">ملخص الطلب</h3>
          <div className="divide-y divide-line">
            {confirmedOrder.lines.map((line, index) => (
              <div
                key={`${line.productId}-${line.variantLabel ?? "base"}-${index}`}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-plum">{line.name}</p>
                  {line.variantLabel && (
                    <p className="text-xs text-muted">{line.variantLabel}</p>
                  )}
                  <p className="text-xs text-muted">الكمية: {line.quantity}</p>
                </div>
                <p className="font-semibold text-plum">
                  {formatPrice(fromPiastres(line.unitPrice * line.quantity))}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-line pt-3 text-sm">
            <div className="flex justify-between text-muted">
              <span>المجموع الفرعي</span>
              <span>{formatPrice(fromPiastres(confirmedOrder.subtotal))}</span>
            </div>
            {confirmedOrder.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>الخصم</span>
                <span>-{formatPrice(fromPiastres(confirmedOrder.discount))}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>الشحن</span>
              <span>
                {confirmedOrder.shipping === 0
                  ? "مجاني"
                  : formatPrice(fromPiastres(confirmedOrder.shipping))}
              </span>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-plum">
              <span>الإجمالي المطلوب عند الاستلام</span>
              <span>{formatPrice(fromPiastres(confirmedOrder.total))}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/shop">كملي التسوق</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">رجوع للرئيسية</Link>
          </Button>
        </div>
      </section>
    );
  }

  if (cartItems.length === 0) {
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-[1.75rem] border border-line bg-white/70 p-6 text-center sm:p-8">
        <div>
          <h2 className="text-xl font-semibold text-plum">سلة التسوق فاضية</h2>
          <p className="mt-2 text-sm text-muted">
            ضيفي منتجات للسلة الأول عشان تقدري تكملّي الطلب.
          </p>
        </div>

        {lastOrder?.whatsappUrl ? (
          <div className="rounded-2xl border border-sage/60 bg-sage/20 p-4 text-start">
            <h3 className="text-sm font-semibold text-plum">
              عندك طلب مسجل مستني الإرسال
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              الطلب <span className="font-mono" dir="ltr">{lastOrder.orderNumber}</span>{" "}
              اتسجل بالفعل. تقدري تفتحي واتساب تاني وتبعتيه من غير ما تعملي
              طلب جديد.
            </p>
            <Button asChild className="mt-3">
              <a
                href={lastOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle aria-hidden="true" />
                افتحي واتساب تاني
              </a>
            </Button>
          </div>
        ) : null}

        <div className="flex justify-center gap-2">
          <Button asChild>
            <Link href="/shop">تصفحي المنتجات</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/cart">رجوع للسلة</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-8 lg:grid-cols-[1.25fr_0.9fr] lg:items-start"
      noValidate
    >
      <div className="space-y-6">
        <CartIssues issues={cartIssues} />
        {cartError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {cartError}
          </div>
        )}

        <section className="rounded-[1.75rem] border border-line bg-white/75 p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <MapPin className="size-5 text-plum" />
            <h2 className="text-lg font-semibold text-plum">بيانات التوصيل</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                الاسم بالكامل
              </label>
              <Input
                id="fullName"
                placeholder="مثال: سارة أحمد"
                {...register("fullName")}
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                رقم الموبايل
              </label>
              <Input
                id="phone"
                type="tel"
                dir="ltr"
                placeholder="01012345678"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                البريد الإلكتروني (اختياري)
              </label>
              <Input
                id="email"
                type="email"
                placeholder="example@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="governorate"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                المحافظة
              </label>
              <Select id="governorate" {...register("governorate")}>
                {governorates.map((gov) => (
                  <option key={gov} value={gov}>
                    {gov}
                  </option>
                ))}
              </Select>
              {errors.governorate && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.governorate.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="city"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                المدينة / المنطقة
              </label>
              <Input
                id="city"
                placeholder="مثال: مدينة نصر، المعادي..."
                {...register("city")}
              />
              {errors.city && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.city.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="area"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                المنطقة / الحي
              </label>
              <Input
                id="area"
                placeholder="مثال: المعادي، القاهرة الجديدة..."
                {...register("area")}
              />
              {errors.area && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.area.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="address"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                العنوان بالتفصيل
              </label>
              <Textarea
                id="address"
                rows={3}
                placeholder="الحي، اسم الشارع، رقم العمارة، الدور، الشقة، وأقرب علامة مميزة"
                {...register("address")}
              />
              {errors.address && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="notes"
                className="mb-1.5 block text-sm font-medium text-plum"
              >
                ملاحظات إضافية للتوصيل (اختياري)
              </label>
              <Textarea
                id="notes"
                rows={2}
                placeholder="مثال: الاتصال قبل الوصول بنصف ساعة"
                {...register("notes")}
              />
              {errors.notes && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.notes.message}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-line bg-white/75 p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-2.5">
            <PackageCheck className="size-5 text-plum" />
            <h2 className="text-lg font-semibold text-plum">طريقة الدفع</h2>
          </div>
          <div className="rounded-2xl border border-plum/30 bg-cream/50 p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-plum">
                الدفع عند الاستلام (COD)
              </span>
              <span className="rounded-full bg-sage/40 px-2.5 py-0.5 text-xs font-medium text-plum">
                متاح
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted">
              ادفعي كاش عند استلام الطلب. مش بنطلب أي بيانات بنكية.
            </p>
          </div>
        </section>
      </div>

      <aside className="space-y-5 rounded-[1.75rem] border border-line bg-white/80 p-5 sm:p-7 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold text-plum">ملخص الطلب</h2>

        <div className="max-h-80 space-y-3 overflow-y-auto pe-1">
          {cartItems.map((item) => (
            <div
              key={`${item.product.id}-${item.variant?.id ?? "base"}`}
              className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/70 p-2.5"
            >
              {item.product.images[0] ? (
                <Image
                  src={item.product.images[0]}
                  alt={item.product.name}
                  width={56}
                  height={56}
                  unoptimized={
                    isExternalImageUrl(item.product.images[0]) ||
                    item.product.images[0].startsWith("/api/images/")
                  }
                  className="size-14 rounded-xl object-cover"
                />
              ) : (
                <div className="size-14 rounded-xl bg-cream" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-plum">
                  {item.product.name}
                </p>
                {item.variantLabel && (
                  <p className="truncate text-xs text-muted">
                    {item.variantLabel}
                  </p>
                )}
                <p className="text-xs text-muted">
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </p>
              </div>
              <p className="text-sm font-semibold text-plum">
                {formatPrice(item.unitPrice * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-line pt-4">
          <label
            htmlFor="coupon-code"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-plum"
          >
            <Tag className="size-3.5" />
            كود الخصم
          </label>
          {appliedCoupon ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-sm">
              <span className="font-semibold text-emerald-800" dir="ltr">
                {appliedCoupon.code}
              </span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
              >
                <X className="size-3.5" />
                إزالة
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                id="coupon-code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="أدخلي الكود"
                dir="ltr"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleApplyCoupon}
                disabled={couponLoading}
              >
                {couponLoading ? "بنتحقق..." : "تطبيق"}
              </Button>
            </div>
          )}
          {couponError && (
            <p className="mt-1.5 text-xs text-rose-600">{couponError}</p>
          )}
        </div>

        <div className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between text-muted">
            <span>المجموع الفرعي</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>الخصم</span>
              <span>-{formatPrice(discount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-4" />
              الشحن
            </span>
            <span>
              {shippingQuote?.zoneName
                ? shippingQuote.freeShippingApplied
                  ? "مجاني (فوق الحد الأدنى)"
                  : formatPrice(shippingFee)
                : "—"}
            </span>
          </div>
          {shippingQuote?.freeShippingThreshold !== null &&
          shippingFee > 0 && (
            <p className="mt-1 text-[0.68rem] text-muted">
              الشحن مجاني للطلبات فوق{" "}
              {shippingQuote?.freeShippingThreshold !== null &&
              shippingQuote?.freeShippingThreshold !== undefined
                ? formatPrice(shippingQuote.freeShippingThreshold)
                : "—"}
            </p>
          )}
          {shippingError && (
            <p className="text-xs text-rose-600">{shippingError}</p>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-plum">
            <span>الإجمالي النهائي</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>

        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {submitError}
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={
            submitting ||
            cartLoading ||
            cartIssues.length > 0 ||
            Boolean(shippingError) ||
            !shippingQuote
          }
        >
          {submitting ? (
            <>
              <Loader2 className="me-2 size-4 animate-spin" />
              بنسجل الطلب...
            </>
          ) : (
            <>
              <MessageCircle className="me-2 size-4" aria-hidden="true" />
              سجلي الطلب وافتحي واتساب
            </>
          )}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
          <ShieldCheck className="size-4 text-plum" />
          بنتأكد من الأسعار والمخزون دلوقتي، والمخزون بيتخصم بس بعد تأكيد المتجر
        </p>
      </aside>
    </form>
  );
}
