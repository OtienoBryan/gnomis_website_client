import { Helmet } from "react-helmet-async";

export const SITE_URL = "https://www.nairobispices.co.ke";
export const SITE_NAME = "Gnomis Quality Products and Food Store";
export const SITE_LOGO = `${SITE_URL}/sp.png`;
export const SITE_PHONE = "+254-725-606061";

interface SEOProps {
  /** Page title. The site name is appended automatically unless it already contains it. */
  title: string;
  description: string;
  /** Path starting with "/" (e.g. "/blogs"). Used for canonical + og:url. */
  path: string;
  keywords?: string;
  image?: string;
  imageAlt?: string;
  /** og:type — "website" | "article" | "product" */
  type?: string;
  noindex?: boolean;
  /** One or more JSON-LD objects rendered as application/ld+json scripts. */
  jsonLd?: object | object[];
  children?: React.ReactNode;
}

/**
 * Reusable per-page SEO head: title, meta, canonical, Open Graph,
 * Twitter Card and JSON-LD structured data.
 */
const SEO = ({
  title,
  description,
  path,
  keywords,
  image = SITE_LOGO,
  imageAlt = `${SITE_NAME} - Spices, Herbs, Honey, Seeds & Nuts delivered in Kenya`,
  type = "website",
  noindex = false,
  jsonLd,
  children,
}: SEOProps) => {
  const fullTitle = title.includes("Gnomis Quality Products") ? title : `${title} | ${SITE_NAME}`;
  const canonical = `${SITE_URL}${path}`;
  const jsonLdBlocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="author" content={SITE_NAME} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      )}
      <link rel="canonical" href={canonical} />

      {/* Geo targeting */}
      <meta name="geo.region" content="KE" />
      <meta name="geo.placename" content="Nairobi, Kenya" />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={imageAlt} />
      <meta property="og:locale" content="en_KE" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {/* Structured data */}
      {jsonLdBlocks.map((block, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(block)}
        </script>
      ))}

      {children}
    </Helmet>
  );
};

/** BreadcrumbList JSON-LD helper. items: [{ name, path }] — path relative to site root. */
export function breadcrumbJsonLd(items: { name: string; path?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: `${SITE_URL}${item.path}` } : {}),
    })),
  };
}

/** ItemList JSON-LD helper for product grids (offers, featured, categories). */
export function productItemListJsonLd(
  name: string,
  description: string,
  products: any[],
  slugFn: (p: any) => string,
  limit = 12,
) {
  const list = (products || []).slice(0, limit);
  if (list.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    description,
    numberOfItems: list.length,
    itemListElement: list.map((product, index) => {
      const url = `${SITE_URL}/product/${slugFn(product)}`;
      const categoryName =
        typeof product.category === "object"
          ? product.category?.name || "Spices"
          : product.category || "Spices";
      const images =
        product.images && product.images.length > 0
          ? product.images.filter(Boolean)
          : product.image
            ? [product.image]
            : [];
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          "@id": url,
          name: product.name,
          url,
          description:
            product.description ||
            `${product.name} — quality ${categoryName} from ${SITE_NAME}. Delivered to homes, restaurants and hotels across Nairobi and Kenya.`,
          ...(images.length > 0 && { image: images }),
          brand: { "@type": "Brand", name: product.brand || SITE_NAME },
          category: categoryName,
          offers: {
            "@type": "Offer",
            price: (product.price ?? 0).toString(),
            priceCurrency: "KES",
            availability:
              (product.stock ?? 0) > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            url,
            seller: { "@type": "Organization", name: SITE_NAME },
          },
        },
      };
    }),
  };
}

export default SEO;
