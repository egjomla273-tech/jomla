import type { MetadataRoute } from "next";

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://jomla.store").replace(
    /\/+$/,
    "",
  );
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/checkout", "/cart"],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
