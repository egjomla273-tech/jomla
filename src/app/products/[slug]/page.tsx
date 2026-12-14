import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { ProductDetailView } from "@/components/product/product-detail-view";
import { RelatedProducts } from "@/components/product/related-products";
import { Container } from "@/components/ui/container";
import { getDb } from "@/server/db";
import {
  getProductBySlug,
  getCategoryById,
  getRelatedProducts,
} from "@/server/catalog";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const db = await getDb();
  const product = await getProductBySlug(db, slug);

  if (!product) return { title: "المنتج مش موجود" };

  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.description,
      images: [{ url: product.images[0], alt: product.alt }],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const db = await getDb();
  const product = await getProductBySlug(db, slug);

  if (!product) notFound();

  const category = await getCategoryById(db, product.categoryId);
  const related = await getRelatedProducts(db, product, 4);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    ...(product.sku ? { sku: product.sku } : {}),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "EGP",
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviewCount ?? 1,
          },
        }
      : {}),
  };

  return (
    <Container className="pb-16 pt-5 md:pb-24 md:pt-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Breadcrumbs
        items={[
          { label: "كل المنتجات", href: "/shop" },
          ...(category
            ? [{ label: category.name, href: category.href }]
            : []),
          { label: product.name },
        ]}
      />

      <div className="mt-5 md:mt-7">
        <ProductDetailView product={product} />
      </div>

      <RelatedProducts product={product} products={related} />
    </Container>
  );
}