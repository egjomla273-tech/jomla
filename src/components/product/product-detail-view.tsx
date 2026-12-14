"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";import {
  ArrowLeft,
  Check,
  Package,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import { ProductGallery } from "@/components/product/product-gallery";
import { Price } from "@/components/product/price";
import { QuantitySelector } from "@/components/product/quantity-selector";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Button } from "@/components/ui/button";
import { defaultStorefrontSettings } from "@/data/settings";
import { useStore } from "@/lib/store";
import {
  describeVariant,
  discountLabel,
  findVariant,
  getProductStock,
  isInStock,
  isSelectionComplete,
} from "@/lib/catalog";
import { cn, formatNumber } from "@/lib/utils";
import type { Product } from "@/types";

type ProductDetailViewProps = {
  product: Product;
};

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const { addToCart, notify } = useStore();
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const category =
    product.categoryName && product.categoryHref
      ? { name: product.categoryName, href: product.categoryHref }
      : null;
  const hasOptions = Boolean(product.options?.length);
  const complete = isSelectionComplete(product, selection);
  const variant = findVariant(product, selection);
  const totalStock = getProductStock(product);
  const available = isInStock(product);

  const currentStock = hasOptions
    ? complete
      ? variant?.stock ?? 0
      : null
    : totalStock;

  const missingOptions =
    product.options
      ?.filter((option) => !selection[option.id])
      .map((option) => option.name) ?? [];

  const maxQuantity = Math.max(1, currentStock ?? 1);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  function selectOption(optionId: string, valueId: string) {
    const nextSelection = { ...selection, [optionId]: valueId };
    const nextVariant = findVariant(product, nextSelection);
    const nextStock = nextVariant?.stock ?? getProductStock(product);

    setSelection(nextSelection);
    setQuantity((current) => Math.min(current, Math.max(1, nextStock)));
    setError(null);
    setAdded(false);
  }

  function handleAddToCart() {
    if (!available) {
      notify("المنتج ده خلص من المخزون", "error");
      return;
    }

    if (hasOptions && !complete) {
      const message = `اختاري ${missingOptions.join(" و ")} الأول`;
      setError(message);
      notify(message, "error");
      return;
    }

    if (currentStock === 0) {
      setError("الخيار ده خلص من المخزون");
      notify("الخيار ده خلص من المخزون", "error");
      return;
    }

    const ok = addToCart(product, { selection, quantity });
    if (!ok) return;

    setError(null);
    setAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 2400);
  }

  const variantDescription = describeVariant(product, variant);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 xl:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <ProductGallery
          images={product.images}
          alt={product.alt}
          productName={product.name}
          discountBadge={discountLabel(product)}
          customBadge={product.badge}
          soldOut={!available}
        />

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { icon: Truck, label: "شحن سريع" },
            { icon: RotateCcw, label: "إرجاع سهل" },
            { icon: ShieldCheck, label: "دفع عند الاستلام" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/60 px-2 py-3 text-center"
            >
              <item.icon
                className="size-4 text-plum/55"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <span className="text-[0.62rem] font-medium text-plum/75">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2 text-[0.7rem]">
          {category ? (
            <Link
              href={category.href}
              className="rounded-full border border-plum/12 bg-white/70 px-2.5 py-1 text-plum/75 transition-colors hover:border-plum/25"
            >
              {category.name}
            </Link>
          ) : null}
          {product.rating ? (
            <span className="flex items-center gap-1 text-muted">
              <Star
                className="size-3 fill-butter-deep text-butter-deep"
                aria-hidden="true"
              />
              <span className="font-medium text-plum">
                {formatNumber(product.rating)}
              </span>
              {product.reviewCount ? (
                <span>({formatNumber(product.reviewCount)} تقييم)</span>
              ) : null}
            </span>
          ) : null}
        </div>

        <h1 className="type-h2 mt-3 text-balance text-[1.9rem] text-plum sm:text-[2.2rem]">
          {product.name}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Price
            price={product.price}
            oldPrice={product.oldPrice}
            size="lg"
          />
          <StockSummary
            totalStock={totalStock}
            currentStock={currentStock}
            complete={complete}
            hasOptions={hasOptions}
            missingOptions={missingOptions}
          />
        </div>

        <p className="mt-5 text-sm leading-[1.95] text-muted">
          {product.description}
        </p>

        {hasOptions ? (
          <div className="mt-7 space-y-5">
            {product.options?.map((option) => {
              const selectedValue = option.values.find(
                (value) => value.id === selection[option.id],
              );

              return (
                <fieldset key={option.id}>
                  <legend className="flex items-center gap-1.5 text-xs font-semibold text-plum">
                    {option.name}
                    <span className="font-normal text-muted">
                      {selectedValue ? `— ${selectedValue.label}` : "— اختاري"}
                    </span>
                  </legend>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {option.values.map((value) => {
                      const isSelected = selection[option.id] === value.id;
                      const valueAvailable =
                        product.variants?.some(
                          (item) =>
                            item.options[option.id] === value.id &&
                            item.stock > 0,
                        ) ?? true;

                      if (value.hex) {
                        return (
                          <button
                            key={value.id}
                            type="button"
                            onClick={() => selectOption(option.id, value.id)}
                            aria-pressed={isSelected}
                            aria-label={`${option.name}: ${value.label}`}
                            className={cn(
                              "relative grid size-10 place-items-center rounded-full border-2 transition-all duration-300",
                              isSelected
                                ? "border-plum"
                                : "border-transparent hover:border-plum/25",
                              !valueAvailable && "opacity-45",
                            )}
                          >
                            <span
                              className="size-7 rounded-full ring-1 ring-black/5"
                              style={{ backgroundColor: value.hex }}
                            />
                            {isSelected ? (
                              <Check
                                className="absolute size-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                                strokeWidth={3}
                                aria-hidden="true"
                              />
                            ) : null}
                          </button>
                        );
                      }

                      return (
                        <button
                          key={value.id}
                          type="button"
                          onClick={() => selectOption(option.id, value.id)}
                          aria-pressed={isSelected}
                          className={cn(
                            "min-w-12 rounded-full border px-4 py-2 text-xs font-medium transition-colors",
                            isSelected
                              ? "border-plum bg-plum text-cream"
                              : "border-plum/15 bg-white text-plum hover:border-plum/35",
                            !valueAvailable &&
                              "opacity-45 line-through decoration-plum/30",
                          )}
                        >
                          {value.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        ) : null}

        {variantDescription ? (
          <p className="mt-4 rounded-xl bg-white/60 px-3 py-2 text-[0.7rem] text-plum/70">
            اختيارك: {variantDescription}
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-pink px-3 py-2 text-xs font-medium text-plum"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <QuantitySelector
            value={quantity}
            max={maxQuantity}
            onChange={setQuantity}
            disabled={!available || currentStock === 0}
            label={`كمية ${product.name}`}
          />
          <Button
            type="button"
            size="lg"
            onClick={handleAddToCart}
            disabled={!available}
            className="flex-1"
          >
            {!available ? (
              "الكمية خلصت"
            ) : added ? (
              <>
                <Check aria-hidden="true" />
                اتضافت للسلة
              </>
            ) : (
              <>
                أضيفي للسلة
                <ArrowLeft aria-hidden="true" />
              </>
            )}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WishlistButton product={product} variant="labelled" className="flex-1 sm:flex-none" />
          <Link
            href="/cart"
            className="inline-flex h-12 items-center justify-center rounded-full px-5 text-sm font-medium text-plum/70 underline-offset-4 transition-colors hover:text-plum hover:underline"
          >
            عرض السلة
          </Link>
        </div>

        <div className="mt-7 space-y-3 rounded-[1.5rem] border border-line bg-white/55 p-4">
          <InfoRow
            icon={Truck}
            title={`توصيل خلال ${defaultStorefrontSettings.shippingEstimate}`}
            description={
              totalStock > 0
                ? "الشحن بيتحسب حسب المحافظة قبل تأكيد الطلب"
                : "هنقولك أول ما يتوفر تاني"
            }
          />
          <InfoRow
            icon={RotateCcw}
            title={`إرجاع خلال ${formatNumber(defaultStorefrontSettings.returnsDays)} يوم`}
            description="بشرط إن القطعة تكون بحالتها الأصلية"
          />
          <InfoRow
            icon={Package}
            title="تغليف بعناية"
            description="كل طلب بيوصلك متغلف بعناية وبتفاصيل صغيرة"
          />
        </div>

        <div className="mt-8 border-t border-line pt-6">
          <h2 className="text-sm font-semibold text-plum">التفاصيل</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {product.details.map((detail) => (
              <li
                key={detail}
                className="flex items-start gap-2 text-[0.78rem] leading-relaxed text-muted"
              >
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-sage/35 text-plum">
                  <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {detail}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function StockSummary({
  totalStock,
  currentStock,
  complete,
  hasOptions,
  missingOptions,
}: {
  totalStock: number;
  currentStock: number | null;
  complete: boolean;
  hasOptions: boolean;
  missingOptions: string[];
}) {
  if (totalStock <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-plum/8 px-3 py-1 text-[0.68rem] font-medium text-muted">
        <span className="size-1.5 rounded-full bg-plum/35" aria-hidden="true" />
        الكمية خلصت
      </span>
    );
  }

  if (hasOptions && !complete) {
    return (
      <span className="text-[0.68rem] text-muted">
        اختاري {missingOptions.join(" و ")} عشان تشوفي التوفر
      </span>
    );
  }

  if (currentStock === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-plum/8 px-3 py-1 text-[0.68rem] font-medium text-muted">
        <span className="size-1.5 rounded-full bg-plum/35" aria-hidden="true" />
        هذا الخيار خلص
      </span>
    );
  }

  const stock = currentStock ?? totalStock;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/20 px-3 py-1 text-[0.68rem] font-medium text-plum">
      <span
        className={cn(
          "size-1.5 rounded-full",
          stock <= 6 ? "bg-butter-deep" : "bg-sage",
        )}
        aria-hidden="true"
      />
      {stock <= 6 ? `كمية محدودة — باقي ${formatNumber(stock)}` : "متوفر"}
    </span>
  );
}

function InfoRow({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Truck;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-cream text-plum/60">
        <Icon className="size-3.5" strokeWidth={1.7} aria-hidden="true" />
      </span>
      <div>
        <p className="text-xs font-medium text-plum">{title}</p>
        <p className="mt-0.5 text-[0.65rem] leading-relaxed text-muted">
          {description}
        </p>
      </div>
    </div>
  );
}
