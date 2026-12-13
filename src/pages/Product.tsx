import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { 
  ShoppingCart, 
  Star, 
  Truck, 
  Shield,
  Minus,
  Plus,
  CheckCircle,
  AlertCircle,
  MessageCircle,
  MapPin,
  Droplets,
  Package,
  ChevronRight
} from "lucide-react";
import type { Product } from "@/services/api";
import { useProducts, useProductsByCategory } from "@/hooks/useApi";
import { ProductPageSkeleton } from "@/components/ui/loading-skeleton";
import { formatPrice } from "@/data/products";
import { slugToProductId, productSlug, optimizedImageUrl } from "@/lib/utils";
import { SITE_URL } from "@/components/SEO";

const Product = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });
  const { addToCart } = useCart();

  // Product URLs no longer carry a numeric ID (e.g. "/product/chilli-flakes"), so the
  // product is resolved by matching the name slug against the full catalog. Old links
  // that still have a trailing "-{id}" (from before this change, or shared/indexed
  // externally) keep working via the legacy ID fallback below.
  const { data: allProducts, loading: productLoading, error: productError } = useProducts();
  const product = useMemo(() => {
    if (!allProducts || !slug) return null;
    const list = allProducts as any[];
    const bySlug = list.find((p) => p && productSlug(p) === slug);
    if (bySlug) return bySlug;
    const legacyId = slugToProductId(slug);
    return legacyId > 0 ? list.find((p) => p && p.id === legacyId) || null : null;
  }, [allProducts, slug]);
  const productId = product?.id || 0;

  // Only fetch related products after main product loads and has categoryId
  const shouldFetchRelated = !productLoading && product?.categoryId && product.categoryId > 0;
  const { data: relatedProducts = [] } = useProductsByCategory(product?.categoryId || 0, shouldFetchRelated);

  // Memoize filtered related products to avoid recalculation
  const filteredRelatedProducts = useMemo(() => {
    if (!relatedProducts || relatedProducts.length === 0) return [];
    return relatedProducts.filter(p => p.id !== productId);
  }, [relatedProducts, productId]);

  // Memoized helper function to get best discount percentage from SKUs only
  const getBestDiscountFromSKU = useCallback((product: any) => {
    if (!product?.skus || product.skus.length === 0) return 0;
    
    let maxDiscount = 0;
    for (const sku of product.skus) {
      if (sku.originalPrice && sku.originalPrice > sku.price) {
        const discount = ((sku.originalPrice - sku.price) / sku.originalPrice) * 100;
        if (discount > maxDiscount) {
          maxDiscount = discount;
        }
      }
    }
    return maxDiscount;
  }, []);

  const handleAddToCart = () => {
    if (!product || product.stock <= 0) return;
    
    // If product has SKUs, require SKU selection
    if (product.skus && product.skus.length > 0 && !selectedSku) {
      toast({
        title: "Please select a SKU",
        description: "Please select a SKU before adding to cart.",
        variant: "destructive"
      });
      return;
    }
    
    setIsLoading(true);
    // Add the product to cart with the selected quantity and SKU
    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedSku);
    }
    setTimeout(() => {
      setIsLoading(false);
      const skuText = selectedSku ? ` (${selectedSku})` : '';
      toast({
        title: "Added to cart",
        description: `${product.name}${skuText} (${quantity}x) has been added to your cart.`,
      });
    }, 500);
  };

  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Set default SKU when product loads
  useEffect(() => {
    if (product?.skus && product.skus.length > 0 && !selectedSku) {
      setSelectedSku(product.skus[0].code);
    }
  }, [product, selectedSku]);

  // Prefetch product images for faster switching
  useEffect(() => {
    if (product?.images && product.images.length > 1) {
      product.images.forEach((imageUrl) => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'image';
        link.href = imageUrl;
        document.head.appendChild(link);
      });
    }
  }, [product?.images]);

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= (product?.stock || 0)) {
      setQuantity(newQuantity);
    }
  };

  const handleWhatsAppOrder = () => {
    if (!product) return;
    
    const selectedSkuData = product.skus && selectedSku 
      ? product.skus.find(sku => sku.code === selectedSku)
      : null;
    
    const price = selectedSkuData?.price || product.price;
    const skuText = selectedSkuData ? ` (${selectedSkuData.code})` : '';
    
    const message = `Hello! I would like to order:\n\n` +
      `*${product.name}*${skuText}\n` +
      `Brand: ${product.brand}\n` +
      `Quantity: ${quantity}\n` +
      `Price: KES ${formatPrice(price)}\n` +
      `Total: KES ${formatPrice(price * quantity)}\n\n` +
      `Product Link: ${window.location.href}`;
    
    const whatsappNumber = '254725606061';
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
  };


  // Memoize discount percentage calculation
  // Prefer SKU-based discounts (the ribbon is shown even when a product has SKUs).
  const discountPercentage = useMemo(() => {
    if (!product) return 0;

    const selectedSkuData =
      selectedSku && product.skus && product.skus.length > 0
        ? product.skus.find((s: any) => s.code === selectedSku)
        : null;

    if (
      selectedSkuData?.originalPrice &&
      selectedSkuData.originalPrice > selectedSkuData.price
    ) {
      return Math.round(
        ((selectedSkuData.originalPrice - selectedSkuData.price) /
          selectedSkuData.originalPrice) *
          100
      );
    }

    if (product.skus && product.skus.length > 0) {
      return Math.round(getBestDiscountFromSKU(product));
    }

    if (!product.originalPrice || product.originalPrice <= product.price) return 0;
    return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
  }, [product, selectedSku, getBestDiscountFromSKU]);

  // Memoize enhanced structured data for SEO - MUST be before early returns to follow Rules of Hooks
  const structuredData = useMemo(() => {
    if (!product) return null;
    
    const baseUrl = SITE_URL;
    const productUrl = `${baseUrl}/product/${productSlug(product)}`;
    
    // Build product schema
    // Safely extract category name - may be an object or string
    const categoryName = typeof product.category === 'object'
      ? (product.category?.name || 'Drinks')
      : (product.category || 'Drinks');

    // Build clean image array - filter out null/undefined
    const productImages = product.images && product.images.length > 0
      ? product.images.filter(Boolean)
      : (product.image ? [product.image] : []);

    const productSchema: any = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": productUrl,
    "name": product.name,
      "description": product.description
        ? product.description
        : `${product.name}${product.brand ? ` by ${product.brand}` : ''}${product.origin ? ` from ${product.origin}` : ''} - Premium ${categoryName} available at Gnomis Quality Products and Food Store.${product.alcoholContent ? ` Alcohol content: ${product.alcoholContent}% ABV.` : ''}${product.volume ? ` Volume: ${product.volume}.` : ''} Fast 30-minute delivery in Nairobi and across Kenya.`,
      ...(productImages.length > 0 && { "image": productImages }),
    "brand": {
      "@type": "Brand",
        "name": product.brand || "Gnomis Quality Products and Food Store"
    },
      "category": categoryName,
      "sku": product.id?.toString() || "",
      "mpn": product.id?.toString() || "",
      "url": productUrl,
      "manufacturer": product.brand ? {
        "@type": "Organization",
        "name": product.brand
      } : undefined,
    "offers": {
      "@type": "Offer",
      "price": (product.price ?? 0).toString(),
      "priceCurrency": "KES",
      "availability": (product.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "url": productUrl,
        "priceValidUntil": new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      "seller": {
        "@type": "Organization",
          "name": "Gnomis Quality Products and Food Store",
          "url": baseUrl
    },
        "shippingDetails": {
          "@type": "OfferShippingDetails",
          "shippingRate": {
            "@type": "MonetaryAmount",
            "value": "0",
            "currency": "KES"
          },
          "shippingDestination": {
            "@type": "DefinedRegion",
            "addressCountry": "KE"
          },
          "deliveryTime": {
            "@type": "ShippingDeliveryTime",
            "businessDays": {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            },
            "cutoffTime": "23:00",
            "handlingTime": {
              "@type": "QuantitativeValue",
              "minValue": 0,
              "maxValue": 1,
              "unitCode": "DAY"
            },
            "transitTime": {
              "@type": "QuantitativeValue",
              "minValue": 0,
              "maxValue": 1,
              "unitCode": "DAY"
            }
          }
        }
      }
    };

    // Add aggregateRating only if rating exists
    if (product.rating) {
      productSchema.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": product.rating,
        "reviewCount": product.reviewCount || 1,
        "bestRating": "5",
        "worstRating": "1"
      };
    }

    // Add additional properties
    const additionalProperties = [];
    if (product.alcoholContent) {
      additionalProperties.push({
        "@type": "PropertyValue",
        "name": "Alcohol Content",
        "value": product.alcoholContent
      });
    }
    if (product.volume) {
      additionalProperties.push({
        "@type": "PropertyValue",
        "name": "Volume",
        "value": product.volume
      });
    }
    if (product.origin) {
      additionalProperties.push({
        "@type": "PropertyValue",
        "name": "Origin",
        "value": product.origin
      });
    }
    if (product.stock !== undefined) {
      additionalProperties.push({
        "@type": "PropertyValue",
        "name": "Stock",
        "value": product.stock > 0 ? "In Stock" : "Out of Stock"
      });
    }

    if (additionalProperties.length > 0) {
      productSchema.additionalProperty = additionalProperties;
    }

    // Add SKU offers if available
    if (product.skus && product.skus.length > 0) {
      productSchema.hasVariant = product.skus.map((sku: any) => ({
        "@type": "ProductModel",
        "name": `${product.name} - ${sku.code}`,
        "sku": sku.code,
        "offers": {
          "@type": "Offer",
          "price": sku.price,
          "priceCurrency": "KES",
          "availability": "https://schema.org/InStock",
          "url": productUrl,
          "priceValidUntil": new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          "seller": {
            "@type": "Organization",
            "name": "Gnomis Quality Products and Food Store"
          }
        }
      }));
    }

    return productSchema;
  }, [product]);

  // Breadcrumb structured data
  const breadcrumbStructuredData = useMemo(() => {
    if (!product) return null;
    
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": SITE_URL
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": product.category?.name || "Products",
          "item": `${SITE_URL}/category/${product.category?.name?.toLowerCase() || 'products'}`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": product.name,
          "item": `${SITE_URL}/product/${productSlug(product)}`
      }
    ]
  };
  }, [product]);

  // FAQ structured data for SEO
  const faqStructuredData = useMemo(() => {
    if (!product) return null;
    
    const faqs = [
      {
        "@type": "Question",
        "name": `What is the price of ${product.name}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `The price of ${product.name} by ${product.brand} is KES ${formatPrice(product.price)}${product.volume ? ` for ${product.volume}` : ''}. ${product.originalPrice && product.originalPrice > product.price ? `Original price was KES ${formatPrice(product.originalPrice)}.` : ''}`
        }
      },
      {
        "@type": "Question",
        "name": `Is ${product.name} available for delivery in Kenya?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes, ${product.name} is available for delivery across Kenya. We offer fast 30-minute delivery in Nairobi and delivery to other cities in Kenya. ${product.stock > 0 ? 'The product is currently in stock.' : 'Please check availability before ordering.'}`
        }
      },
      {
        "@type": "Question",
        "name": `What is the alcohol content of ${product.name}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": product.alcoholContent 
            ? `${product.name} has an alcohol content of ${product.alcoholContent}% ABV.`
            : `Alcohol content information is not available for ${product.name}. Please contact us for more details.`
        }
      }
    ];

    if (product.origin) {
      faqs.push({
        "@type": "Question",
        "name": `Where is ${product.name} from?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${product.name} by ${product.brand} is from ${product.origin}.`
        }
      });
    }

    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqs
    };
  }, [product]);

  // Show skeleton immediately while loading - better perceived performance.
  // Still render title/canonical here: the slug is known synchronously from the
  // route, so there's no need to wait for the product data to resolve it. If
  // Googlebot's renderer snapshots the page mid-load (a real risk now that
  // resolving a product means searching the full catalog client-side, see
  // productSlug/slugToProductId usage below), the page must never look like an
  // empty/error page with no SEO signals — that's exactly what causes a "soft 404".
  if (productLoading) {
    return (
      <div className="min-h-screen bg-[#fbf6ea]">
        <Helmet>
          <title>{slug ? `${slug.replace(/-/g, " ")} | Gnomis Quality Products and Food Store` : "Product | Gnomis Quality Products and Food Store"}</title>
          <meta name="robots" content="index, follow" />
          {slug && <link rel="canonical" href={`${SITE_URL}/product/${slug}`} />}
        </Helmet>
        <Navigation />
        <ProductPageSkeleton />
        <Footer />
      </div>
    );
  }

  // Handle error state — genuinely tell crawlers not to index this. A thin "not
  // found" page returned with a 200 status and no robots directive is precisely
  // what Google flags as a "soft 404"; noindex makes the non-indexing intentional
  // instead of ambiguous.
  if (productError || !product) {
    return (
      <div className="min-h-screen bg-[#fbf6ea] flex items-center justify-center px-4">
        <Helmet>
          <title>Product Not Found | Gnomis Quality Products and Food Store</title>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <div className="text-center">
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#f6171c] mb-3 sm:mb-4">Product Not Found</h1>
          <p className="text-muted-foreground mb-3 sm:mb-4 text-sm sm:text-base">
            {productError || "The product you're looking for doesn't exist."}
          </p>
          <Link to="/">
            <Button className="text-xs sm:text-sm touch-manipulation bg-[#f6171c] hover:bg-[#c20f14] text-white">Return to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fbf6ea]">
      <Helmet>
        <title>{`${product.name} - ${product.brand} | Buy Online | KES ${formatPrice(product.price)} | Gnomis Quality Products and Food Store`}</title>
        <meta name="description" content={`Buy ${product.name} by ${product.brand} online at Gnomis Quality Products and Food Store. ${product.description || `Premium ${product.category?.name || 'product'}`} ${product.origin ? `from ${product.origin}` : ''} ${product.alcoholContent ? `(${product.alcoholContent}% ABV)` : ''} ${product.volume ? `- ${product.volume}` : ''}. Fast 30-minute delivery in Nairobi & Kenya. Free delivery available. Order now!`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <link rel="canonical" href={`${SITE_URL}/product/${productSlug(product)}`} />
        {product.images?.[0] && <link rel="preload" href={product.images[0]} as="image" fetchPriority="high" />}
        <meta property="og:title" content={`${product.name} - ${product.brand} | KES ${formatPrice(product.price)} | Gnomis Quality Products and Food Store`} />
        <meta property="og:url" content={`${SITE_URL}/product/${productSlug(product)}`} />
        <meta property="og:image" content={product.images?.[0] || product.image} />
        <meta property="og:type" content="product" />
        <meta property="product:price:amount" content={product.price?.toString() || "0"} />
        <meta property="product:price:currency" content="KES" />
        <meta name="theme-color" content="#f6171c" />
        {structuredData && <script type="application/ld+json">{JSON.stringify(structuredData)}</script>}
        {breadcrumbStructuredData && <script type="application/ld+json">{JSON.stringify(breadcrumbStructuredData)}</script>}
        {faqStructuredData && <script type="application/ld+json">{JSON.stringify(faqStructuredData)}</script>}
      </Helmet>

      <Navigation />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-black/5">
        <div className="container mx-auto px-3 sm:px-4 py-2.5">
          <nav aria-label="Breadcrumb" itemScope itemType="https://schema.org/BreadcrumbList">
            <ol className="flex items-center gap-1 text-xs text-gray-500 flex-wrap">
              <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                <Link to="/" className="hover:text-[#f6171c] transition-colors" itemProp="item">
                  <span itemProp="name">Home</span>
                </Link>
                <meta itemProp="position" content="1" />
              </li>
              <li><ChevronRight className="h-3 w-3" /></li>
              <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                <Link to={`/category/${product.category?.name?.toLowerCase() || 'products'}`} className="hover:text-[#f6171c] transition-colors capitalize" itemProp="item">
                  <span itemProp="name">{(product.category?.name || 'Products').toLowerCase() === 'snacks' ? 'Our Products' : (product.category?.name || 'Products')}</span>
                </Link>
                <meta itemProp="position" content="2" />
              </li>
              <li><ChevronRight className="h-3 w-3" /></li>
              <li className="text-[#f6171c] font-semibold truncate max-w-[180px] sm:max-w-xs" itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                <span itemProp="name">{product.name}</span>
                <meta itemProp="position" content="3" />
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {/* Main product section */}
      <div
        className="border-b border-black/5"
        style={{
          background:
            'linear-gradient(rgba(255,255,255,.35), rgba(255,255,255,.35)), url("/home/hero-bg.jpg") top left / 520px 520px repeat, #f1f0ec',
        }}
      >
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-5" itemScope itemType="https://schema.org/Product">
          <div className="rounded-3xl bg-white shadow-lg border border-black/5 p-3 sm:p-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-4 sm:gap-6 lg:gap-8 items-start">

            {/* ── LEFT: Image gallery ── */}
            <div className="flex flex-col gap-2 sm:gap-3 min-w-0 w-full md:max-w-[420px] md:justify-self-center">
              <div
                className="relative w-full aspect-[5/4] md:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden border border-black/5 bg-gradient-to-b from-[#fffdf8] to-[#f6efe0] md:cursor-zoom-in"
                onMouseMove={(e) => {
                  if (isZoomed) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setZoomPosition({
                      x: ((e.clientX - rect.left) / rect.width) * 100,
                      y: ((e.clientY - rect.top) / rect.height) * 100,
                    });
                  }
                }}
                onMouseEnter={() => setIsZoomed(true)}
                onMouseLeave={() => setIsZoomed(false)}
              >
                {discountPercentage > 0 && (
                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 bg-[#10b306] text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-md shadow">
                    {discountPercentage}% off
                  </div>
                )}
                <img
                  src={optimizedImageUrl(product.images?.[selectedImage] || product.image, 800)}
                  srcSet={(() => {
                    const u = product.images?.[selectedImage] || product.image;
                    return `${optimizedImageUrl(u, 400)} 400w, ${optimizedImageUrl(u, 800)} 800w, ${optimizedImageUrl(u, 1200)} 1200w`;
                  })()}
                  sizes="(max-width: 767px) 92vw, 420px"
                  alt={`${product.name} by ${product.brand}`}
                  className={`absolute inset-0 h-full w-full object-contain mix-blend-multiply p-3 sm:p-5 transition-transform duration-200 select-none ${isZoomed ? 'md:scale-[1.6]' : 'scale-100'}`}
                  style={{ transformOrigin: isZoomed ? `${zoomPosition.x}% ${zoomPosition.y}%` : 'center center' }}
                  loading="eager"
                  decoding="async"
                  width="800"
                  height="800"
                  fetchPriority="high"
                  itemProp="image"
                  draggable={false}
                />
              </div>

              {product.images && product.images.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2">
                  {product.images.slice(0, 5).map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      onClick={() => setSelectedImage(index)}
                      className={`aspect-square w-full rounded-lg sm:rounded-xl overflow-hidden border-2 bg-[#faf8f3] transition-all touch-manipulation ${
                        selectedImage === index ? 'border-[#f6171c] shadow-md' : 'border-black/10 hover:border-[#f6171c]/50'
                      }`}
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={selectedImage === index}
                    >
                      <img
                        src={optimizedImageUrl(image, 160)}
                        alt={`${product.name} view ${index + 1}`}
                        className="w-full h-full object-contain mix-blend-multiply p-1"
                        width={80}
                        height={80}
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── RIGHT: Product details ── */}
            <div className="space-y-2 sm:space-y-2.5 min-w-0">
              <div className="flex items-center justify-between gap-2 pt-1">
                {product.category?.name ? (
                  <Link
                    to={`/category/${product.category.name.toLowerCase()}`}
                    className="text-sm text-gray-500 hover:text-[#f6171c] transition-colors capitalize"
                  >
                    {product.category.name.toLowerCase() === 'snacks' ? 'Gnomis Quality Products' : product.category.name}
                  </Link>
                ) : (
                  <span className="text-sm text-gray-500">Gnomis Quality Products</span>
                )}
                {product.stock > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                    <CheckCircle className="h-3 w-3" /> In Stock
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                    <AlertCircle className="h-3 w-3" /> Out of Stock
                  </span>
                )}
              </div>

              <h1 className="hero-h text-2xl sm:text-3xl font-bold text-gray-900 leading-tight" itemProp="name">
                {product.name}
              </h1>

              {product.rating > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.floor(product.rating) ? 'text-amber-400 fill-amber-400' : 'text-gray-300 fill-gray-200'}`} />
                    ))}
                  </div>
                  <span className="text-sm font-semibold">{product.rating}</span>
                  <span className="text-xs text-muted-foreground">({product.reviewCount || 0} reviews)</span>
                </div>
              )}

              {/* Price — no SKUs */}
              {(!product.skus || product.skus.length === 0) && (
                <div className="flex items-baseline gap-3" itemProp="offers" itemScope itemType="https://schema.org/Offer">
                  <span className="text-xl sm:text-3xl font-extrabold text-gray-900" itemProp="price" content={product.price?.toString()}>
                    KES {formatPrice(product.price)}
                  </span>
                  <meta itemProp="priceCurrency" content="KES" />
                  <meta itemProp="availability" content={product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"} />
                  {product.originalPrice && product.originalPrice > product.price && (
                    <>
                      <span className="text-base text-muted-foreground line-through">KES {formatPrice(product.originalPrice)}</span>
                      <span className="rounded-md bg-[#f6171c] text-white text-xs font-semibold px-2.5 py-1">Sale</span>
                    </>
                  )}
                </div>
              )}

              {/* SKU selection */}
              {product.skus && product.skus.length > 0 && (
                <div className="space-y-2">
                  {(() => {
                    const cur = product.skus.find((sk) => sk.code === selectedSku) || product.skus[0];
                    return (
                      <div className="flex items-baseline gap-3">
                        <span className="text-xl sm:text-3xl font-extrabold text-gray-900">KES {formatPrice(cur.price)}</span>
                        {cur.originalPrice && cur.originalPrice > cur.price && (
                          <>
                            <span className="text-base text-muted-foreground line-through">KES {formatPrice(cur.originalPrice)}</span>
                            <span className="rounded-md bg-[#f6171c] text-white text-xs font-semibold px-2.5 py-1">Sale</span>
                          </>
                        )}
                      </div>
                    );
                  })()}
                  <p className="text-xs sm:text-sm font-semibold text-gray-700 pt-1">Choose a size</p>
                  <div className="flex flex-wrap gap-2">
                    {product.skus.map((sku, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedSku(sku.code)}
                        className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full border-2 text-[11px] sm:text-sm font-semibold transition-all ${
                          selectedSku === sku.code
                            ? 'border-[#f6171c] bg-[#f6171c] text-white shadow-md'
                            : 'border-black/10 bg-white text-gray-800 hover:border-[#f6171c]/50'
                        }`}
                      >
                        {sku.code}
                        <span className={`ml-2 text-xs font-bold ${selectedSku === sku.code ? 'text-white/90' : 'text-[#10b306]'}`}>
                          KES {formatPrice(sku.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity + CTA */}
              <div className="space-y-3 pt-1">
                <div>
                  <p className="text-xs text-gray-600 mb-1.5">Quantity</p>
                  <div className="flex items-center justify-between w-36 h-11 rounded-full border border-gray-300 bg-white px-1">
                    <button
                      onClick={() => handleQuantityChange(-1)}
                      disabled={quantity <= 1}
                      className="h-9 w-9 grid place-items-center rounded-full hover:bg-gray-100 transition-colors disabled:opacity-40 touch-manipulation"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-semibold tabular-nums">{quantity}</span>
                    <button
                      onClick={() => handleQuantityChange(1)}
                      disabled={quantity >= product.stock}
                      className="h-9 w-9 grid place-items-center rounded-full hover:bg-gray-100 transition-colors disabled:opacity-40 touch-manipulation"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {product.stock > 0 ? (
                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={handleAddToCart}
                      disabled={isLoading}
                      className="w-full rounded-xl bg-[#f6171c] hover:bg-[#c20f14] active:scale-[0.98] text-white font-semibold h-12 text-sm transition-transform touch-manipulation"
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {isLoading ? 'Adding…' : 'Add to cart'}
                    </Button>
                    <Button
                      onClick={handleWhatsAppOrder}
                      variant="outline"
                      className="w-full rounded-xl border-2 border-[#10b306] text-[#0a8a04] hover:bg-[#10b306] hover:text-white active:scale-[0.98] font-semibold h-12 text-sm transition-transform touch-manipulation"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Order on WhatsApp
                    </Button>
                  </div>
                ) : (
                  <div className="h-12 flex items-center justify-center rounded-xl bg-muted text-muted-foreground text-sm font-medium">
                    Out of Stock
                  </div>
                )}
              </div>

              {/* Spec pills */}
              {(product.origin || product.volume) && (
                <div className="flex flex-wrap gap-2">
                  {product.origin && (
                    <span className="inline-flex items-center gap-1.5 text-xs bg-[#f6171c]/10 text-[#c20f14] rounded-full px-3 py-1 font-medium">
                      <MapPin className="h-3 w-3" /> {product.origin}
                    </span>
                  )}
                  {product.volume && (
                    <span className="inline-flex items-center gap-1.5 text-xs bg-[#f6171c]/10 text-[#c20f14] rounded-full px-3 py-1 font-medium">
                      <Package className="h-3 w-3" /> {product.volume}
                    </span>
                  )}
                </div>
              )}

            </div>

            {/* About this product (full width, below the image and details) */}
            <div itemProp="description" aria-label="About this product" className="col-span-1 md:col-span-2 min-w-0 self-start rounded-2xl bg-[#fbf6ea] border border-black/5 p-3 sm:p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-1">About this product</h2>
              <div>
                {product.description ? (
                  <div
                    className="text-xs sm:text-sm text-gray-600 leading-relaxed product-description"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    {`Discover ${product.name} by ${product.brand}${product.origin ? ` from ${product.origin}` : ''}${product.category?.name ? `, from our ${product.category.name.toLowerCase() === 'snacks' ? 'range of delicious snacks' : product.category.name.toLowerCase()}` : ''}. Crunch, pop, and savor the flavor — Gnomis makes every bite worth sharing.`}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-6 sm:py-10 pb-24 sm:pb-10">
        {/* Reviews */}
        {(product.rating > 0 || product.reviewCount > 0) && (
        <section className="mt-6 sm:mt-8" aria-label="Customer Reviews">
          <div className="rounded-3xl bg-white border border-black/5 shadow-sm p-5 sm:p-8">
            <h2 className="hero-h text-xl sm:text-2xl font-semibold text-gray-900 mb-4">Customer Reviews</h2>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="text-center sm:px-6">
                <p className="text-5xl font-extrabold text-[#f6171c]">{product.rating || '—'}</p>
                <div className="flex justify-center gap-0.5 mt-1 mb-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < Math.floor(product.rating || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300 fill-gray-200'}`} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{product.reviewCount || 0} reviews</p>
              </div>
              <Separator orientation="vertical" className="hidden sm:block h-16" />
              <p className="text-sm text-muted-foreground">
                Thanks to everyone who has shared their experience with {product.name}.
              </p>
            </div>
          </div>
        </section>
        )}

        {/* Related Products */}
        {filteredRelatedProducts.length > 0 && (
          <section
            className="mt-6 sm:mt-8 rounded-3xl bg-white border border-black/5 shadow-sm p-3 sm:p-4 [content-visibility:auto] [contain-intrinsic-size:auto_200px]"
            aria-label="Related Products"
            itemScope
            itemType="https://schema.org/ItemList"
          >
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h2 className="hero-h text-base sm:text-lg font-semibold text-gray-900" itemProp="name">
                You Might Also Like
              </h2>
              <Link to="/category/snacks" className="shrink-0 text-xs font-semibold text-[#f6171c] hover:text-[#c20f14]">
                View all →
              </Link>
            </div>
            <meta itemProp="numberOfItems" content={filteredRelatedProducts.slice(0, 6).length.toString()} />
            <div className="flex lg:grid lg:grid-cols-6 gap-2.5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory lg:snap-none -mx-3 px-3 sm:-mx-4 sm:px-4 lg:mx-0 lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filteredRelatedProducts.slice(0, 6).map((relatedProduct, index) => {
                const firstSku = relatedProduct.skus && relatedProduct.skus.length > 0 ? relatedProduct.skus[0] : null;
                const rPrice = firstSku ? firstSku.price : relatedProduct.price;
                const img = relatedProduct.image || '/placeholder-product.jpg';
                return (
                  <div
                    key={relatedProduct.id}
                    className="group snap-start shrink-0 w-[112px] sm:w-[130px] lg:w-auto"
                    itemScope
                    itemType="https://schema.org/ListItem"
                  >
                    <meta itemProp="position" content={(index + 1).toString()} />
                    <Link
                      to={`/product/${productSlug(relatedProduct)}`}
                      className="block h-full rounded-2xl bg-[#fbf6ea] border border-black/5 p-2 hover:border-[#f6171c]/40 hover:shadow-md transition"
                    >
                      <div className="h-16 sm:h-20 w-full">
                        <img
                          src={optimizedImageUrl(img, 400)}
                          alt={relatedProduct.name}
                          className="block h-full w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                          width={160}
                          height={80}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] sm:text-xs font-semibold line-clamp-2 leading-snug text-gray-900 group-hover:text-[#f6171c] transition-colors min-h-[2.1em]">
                        {relatedProduct.name}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-[#10b306]/10 px-2 py-0.5 text-[11px] font-bold text-[#0a8a04]">
                        KES {formatPrice(rPrice)}
                      </span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <Footer />

      {/* Sticky mobile CTA */}
      {product.stock > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#fbf6ea]/95 backdrop-blur-sm border-t border-black/10 shadow-lg p-2.5 sm:hidden">
          <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              {product.skus && product.skus.length > 0 && selectedSku ? (
                (() => {
                  const s = product.skus.find(sk => sk.code === selectedSku);
                  return s ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-[11px] text-gray-500">{s.code}:</span>
                      <span className="text-base font-bold text-[#f6171c]">KES {formatPrice(s.price)}</span>
                      {s.originalPrice && <span className="text-[10px] text-gray-400 line-through">KES {formatPrice(s.originalPrice)}</span>}
                    </div>
                  ) : null;
                })()
              ) : (
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-bold text-[#f6171c]">KES {formatPrice(product.price)}</span>
                  {product.originalPrice && <span className="text-[10px] text-gray-400 line-through">KES {formatPrice(product.originalPrice)}</span>}
                </div>
              )}
            </div>
            <Button
              onClick={handleAddToCart}
              disabled={isLoading}
              className="bg-[#f6171c] hover:bg-[#c20f14] text-white font-semibold text-xs h-9 px-3 rounded-xl"
            >
              <ShoppingCart className="h-3 w-3 mr-1.5" />
              {isLoading ? 'Adding…' : 'Add to Cart'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Product;
