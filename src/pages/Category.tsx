import { useState, useEffect, useMemo, useCallback } from "react";
import { productSlug } from "@/lib/utils";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { 
  Search, 
  SlidersHorizontal, 
  Star,
  Percent,
  X,
  MessageCircle,
  ShoppingCart
} from "lucide-react";
import { useProducts, useProductsByCategoryName, useProductsByCategory, useCategories } from "@/hooks/useApi";
import { SITE_URL } from "@/components/SEO";
import { Product } from "@/services/api";
import { LoadingWave, LoadingWine } from "@/components/ui/lottie-loader";
import { formatPrice } from "@/data/products";

const Category = () => {
  const { category } = useParams<{ category: string }>();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const categorySlug = useMemo(() => (category ? category.toLowerCase() : ""), [category]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);
  const [sortBy, setSortBy] = useState("name");
  const [priceRange, setPriceRange] = useState([0, 100000]);
  const [minRating, setMinRating] = useState(0);
  const [inStock, setInStock] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;
  const { addToCart } = useCart();

  // Fetch categories first (needed to find category ID)
  const { data: categories, loading: categoriesLoading } = useCategories();
  
  // Get current category to fetch its subcategories and products
  const currentCategory = useMemo(() => {
    if (!categories || !category) return null;
    return (categories as any[]).find(cat => cat.name.toLowerCase() === category.toLowerCase());
  }, [categories, category]);

  // Optimize: Use category ID directly when available to avoid extra API call in getProductsByCategoryName
  // This avoids fetching all categories again inside getProductsByCategoryName
  // Only fetch by ID if we have a valid category ID, otherwise use name-based lookup
  const hasValidCategoryId = currentCategory?.id && currentCategory.id > 0;
  const { data: categoryProductsById, loading: categoryLoadingById, error: categoryErrorById } = useProductsByCategory(
    currentCategory?.id || 0, 
    hasValidCategoryId
  );
  // Only fetch by name if we don't have a valid category ID yet (categories still loading)
  const { data: categoryProductsByName, loading: categoryLoadingByName, error: categoryErrorByName } = useProductsByCategoryName(
    category || "",
    !hasValidCategoryId && !!category // Only fetch if we don't have ID and have category name
  );
  
  // Prefer the ID-based result once it's in, but fall back to the name-based one.
  // State precedence: data > loading > error.
  // - "Loading" for as long as ANYTHING that could still produce data is pending
  //   (including the categories list itself, since it unlocks the ID-based fetch).
  //   This prevents a transient error from one source flashing an error page while
  //   another source is still on its way to succeeding.
  // - "Error" only once everything has settled without data. Googlebot renders get
  //   snapshotted at arbitrary moments; a flashed error/loading page with no SEO
  //   signals is what caused the "soft 404" flags on category URLs.
  const categoryProducts = categoryProductsById ?? categoryProductsByName;
  const categoryLoading = !categoryProducts && (categoriesLoading || categoryLoadingById || categoryLoadingByName);
  const categoryError = !categoryProducts && !categoryLoading
    ? (hasValidCategoryId ? categoryErrorById : categoryErrorByName)
    : null;
  
  // Only fetch all products if no category is specified
  const { data: allProducts, loading: productsLoading, error: productsError } = useProducts(!category);
  
  // Only fetch subcategories if we have a category ID
  // Subcategory filtering was removed from the UI, so no subcategories request is needed
  const subcategories: any[] = [];

  // Use category-specific products if available, otherwise use all products
  const baseProducts = useMemo(() => {
    if (category && categoryProducts) {
      return (categoryProducts as any[]) || [];
    }
    if (!category && allProducts) {
      return (allProducts as any[]) || [];
    }
    return [];
  }, [category, categoryProducts, allProducts]);

  // Memoize unique values for filters to avoid recalculating on every render
  const uniqueSizes = useMemo(() => {
    return [...new Set(baseProducts.map(p => p.volume).filter(Boolean))].sort();
  }, [baseProducts]);

  const uniqueSubCategories = useMemo(() => {
    return (subcategories as any[])?.map(sc => sc.name) || [];
  }, [subcategories]);

  // Products API does not always include the full `subcategory` relation,
  // but it does include `subcategoryId`. Map id -> name so filtering by name still works.
  const subCategoryIdToName = useMemo(() => {
    const map = new Map<string, string>();
    (subcategories as any[] | undefined)?.forEach((sc) => {
      if (sc?.id != null && sc?.name) {
        map.set(String(sc.id), sc.name);
      }
    });
    return map;
  }, [subcategories]);

  // Get category display name
  const categoryDisplayName = useMemo(() => {
    return currentCategory?.name || category || "All Drinks";
  }, [currentCategory, category]);

  // Memoize filtered products to avoid recalculating on every render
  // Display name for the page heading ("Snacks" is branded as "Our Products")
  const headingName = categoryDisplayName.trim().toLowerCase() === "snacks" ? "Our Products" : categoryDisplayName;

  const filteredProducts = useMemo(() => {
    return baseProducts.filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        product.brand?.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
      const matchesPrice = product.price >= priceRange[0] && product.price <= priceRange[1];
      
      const matchesRating = product.rating >= minRating;
      const matchesStock = !inStock || product.stock > 0;
      const matchesSize = selectedSize === "all" || product.volume === selectedSize;
      const productSubcategoryName =
        product.subcategoryId != null ? subCategoryIdToName.get(String(product.subcategoryId)) : undefined;
      const matchesSubCategory = selectedSubCategory === "all" || productSubcategoryName === selectedSubCategory;
      
      return matchesSearch && matchesPrice && matchesRating && matchesStock && matchesSize && matchesSubCategory;
    });
  }, [baseProducts, debouncedSearchQuery, priceRange, minRating, inStock, selectedSize, selectedSubCategory, subCategoryIdToName]);

  // Memoize sorted products
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "rating":
          return b.rating - a.rating;
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [filteredProducts, sortBy]);

  // Calculate pagination
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = useMemo(() => {
    return sortedProducts.slice(startIndex, endIndex);
  }, [sortedProducts, startIndex, endIndex]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, sortBy, priceRange, minRating, inStock, selectedSize, selectedSubCategory, category]);

  // Debounce search so we don't filter/sort on every keystroke.
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearchQuery(searchQuery), 250);
    return () => window.clearTimeout(t);
  }, [searchQuery]);


  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearchQuery("");
    setSortBy("name");
    setPriceRange([0, 100000]);
    setMinRating(0);
    setInStock(false);
    setSelectedSize("all");
    setSelectedSubCategory("all");
    setCurrentPage(1);
  }, []);

  // Always SITE_URL (the canonical www host), never window.location.origin — so the
  // canonical stays correct even if a page is fetched at the apex host before/without
  // the edge redirect.
  const canonicalHref = categorySlug ? `${SITE_URL}/category/${categorySlug}` : undefined;

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    // Scroll to top of products section when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const getBestDiscountFromSKU = useCallback((product: any) => {
    if (!product?.skus || product.skus.length === 0) return 0;
    let maxDiscount = 0;
    for (const sku of product.skus) {
      if (sku?.originalPrice && sku.originalPrice > sku.price) {
        const discount = ((sku.originalPrice - sku.price) / sku.originalPrice) * 100;
        if (discount > maxDiscount) maxDiscount = discount;
      }
    }
    return maxDiscount;
  }, []);

  const handleQuickAddToCart = useCallback(
    (e: React.MouseEvent, product: any) => {
      e.preventDefault();
      e.stopPropagation();
      const firstSkuCode =
        product?.skus && Array.isArray(product.skus) && product.skus.length > 0
          ? product.skus[0]?.code
          : null;
      addToCart(product, firstSkuCode);
    },
    [addToCart]
  );

  const handleQuickWhatsAppOrder = useCallback((e: React.MouseEvent, product: any) => {
    e.preventDefault();
    e.stopPropagation();

    const firstSku =
      product?.skus && Array.isArray(product.skus) && product.skus.length > 0
        ? product.skus[0]
        : null;

    const skuText = firstSku?.code ? ` (${firstSku.code})` : "";
    const price = firstSku?.price ?? product?.price ?? 0;
    const message =
      `Hello! I would like to order:\n\n` +
      `*${product?.name || "Product"}*${skuText}\n` +
      `Price: KES ${formatPrice(price)}\n` +
      `Product Link: ${window.location.origin}/product/${productSlug(product)}\n`;

    const whatsappNumber = "254725606061";
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  }, []);

  // Memoize structured data for SEO (must be before early returns to follow Rules of Hooks)
  const categoryStructuredData = useMemo(() => {
    const baseUrl = origin;
    const categoryUrl = canonicalHref ?? "";
    
    // Enhanced Product schema with more details (keep it lightweight by using only the current page items)
    const productSchemas = paginatedProducts.map((product, index) => {
      // Build clean image array - filter out null/undefined
      const productImages = product.images && product.images.length > 0
        ? product.images.filter(Boolean)
        : (product.image ? [product.image] : []);

      const productUrl = `${baseUrl}/product/${productSlug(product)}`;
      const productSchema: any = {
        "@type": "Product",
        "@id": productUrl,
        "name": product.name,
        "url": productUrl,
        "description": product.description
          ? product.description
          : `${product.name} - Premium ${categoryDisplayName.toLowerCase()} available at Gnomis Quality Products and Food Store. Fast delivery in Nairobi and across Kenya.`,
        ...(productImages.length > 0 && { "image": productImages }),
        "brand": {
          "@type": "Brand",
          "name": product.brand || "Gnomis Quality Products and Food Store"
        },
        "sku": product.id?.toString() || "",
        "mpn": product.id?.toString() || "",
        "offers": {
          "@type": "Offer",
          "price": (product.price ?? 0).toString(),
          "priceCurrency": "KES",
          "availability": (product.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          "url": productUrl,
          "priceValidUntil": new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          "seller": {
            "@type": "Organization",
            "name": "Gnomis Quality Products and Food Store"
          }
        },
        "category": categoryDisplayName
      };

      // Add aggregateRating only if rating exists
      if (product.rating) {
        productSchema.aggregateRating = {
          "@type": "AggregateRating",
          "ratingValue": product.rating,
          "reviewCount": product.reviews?.length || 1,
          "bestRating": "5",
          "worstRating": "1"
        };
      }

      // Add additional properties if they exist
      const additionalProperties = [
        ...(product.volume ? [{
          "@type": "PropertyValue",
          "name": "Volume",
          "value": product.volume
        }] : []),
        ...(product.origin ? [{
          "@type": "PropertyValue",
          "name": "Origin",
          "value": product.origin
        }] : []),
        ...(product.alcoholContent ? [{
          "@type": "PropertyValue",
          "name": "Alcohol Content",
          "value": product.alcoholContent
        }] : [])
      ].filter(Boolean);

      if (additionalProperties.length > 0) {
        productSchema.additionalProperty = additionalProperties;
      }

      return productSchema;
    });

    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${categoryDisplayName} - Premium Spices & Food | Gnomis Quality Products and Food Store`,
      "description": `Browse our extensive collection of ${categoryDisplayName.toLowerCase()} products. ${sortedProducts.length} premium quality products available with fast delivery across Kenya. Shop ${categoryDisplayName.toLowerCase()} online at Gnomis Quality Products and Food Store.`,
      "url": categoryUrl,
      "mainEntity": {
        "@type": "ItemList",
        "name": `${categoryDisplayName} Products Collection`,
          "description": `Complete collection of premium ${categoryDisplayName.toLowerCase()} products including spices, pantry essentials, and more. Fast delivery in Nairobi and across Kenya.`,
        "numberOfItems": sortedProducts.length,
        "itemListElement": productSchemas.map((product, index) => ({
          "@type": "ListItem",
          "position": startIndex + index + 1,
          "item": product
        }))
      },
      "publisher": {
        "@type": "Organization",
        "name": "Gnomis Quality Products and Food Store",
        "url": baseUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${baseUrl}/sp.png`
        }
      }
    };
  }, [categoryDisplayName, paginatedProducts, sortedProducts.length, startIndex, category, origin, canonicalHref]);

  // Separate BreadcrumbList schema for better SEO
  const breadcrumbStructuredData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": origin
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": categoryDisplayName,
          "item": canonicalHref ?? ""
        }
      ]
    };
  }, [categoryDisplayName, canonicalHref, origin]);

  // Organization schema for better brand recognition
  const organizationStructuredData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "Gnomis Quality Products and Food Store",
      "url": origin,
      "logo": `${origin}/sp.png`,
      "description": "Premium spices and food delivery service in Kenya. Fast delivery of spices, pantry essentials, and more across Nairobi and Kenya.",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "KE",
        "addressLocality": "Nairobi"
      },
      "sameAs": [
        // Add social media links if available
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "Customer Service",
        "areaServed": "KE",
        "availableLanguage": ["en"]
      }
    };
  }, [origin]);

  // Determine loading state - only show loading if critical data is missing
  // Categories can load in background, subcategories are optional
  const isLoadingCriticalData = (category && categoryLoading) || (!category && productsLoading);
  const hasError = (category && categoryError) || (!category && productsError);
  
  // Show loading state only for critical data (after all hooks).
  // Always render title/description/canonical here too — if Googlebot's renderer
  // snapshots the DOM while this branch is showing (a real risk on a slow backend
  // response), the page must still carry a canonical tag and real meta description
  // instead of looking like an empty/error page with no SEO signals (a "soft 404").
  if (isLoadingCriticalData) {
    return (
      <div className="min-h-screen bg-[#fbf6ea]">
        <Helmet>
          <title>{`${categoryDisplayName} - Premium Spices & Food | Gnomis Quality Products and Food Store`}</title>
          <meta name="description" content={`Browse our collection of ${categoryDisplayName.toLowerCase()} products with fast delivery across Nairobi and Kenya.`} />
          <meta name="robots" content="index, follow" />
          {canonicalHref && <link rel="canonical" href={canonicalHref} />}
        </Helmet>
        <Navigation />
        <div className="flex items-center justify-center py-12 sm:py-16 md:py-24 px-4">
          <div className="text-center">
            <LoadingWave size="xl" className="mx-auto mb-3 sm:mb-4" />
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#f6171c] mb-2 sm:mb-4">Loading Category...</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Discovering products for you...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state (after all hooks). A transient backend/network error shouldn't
  // ever be indexed — tell crawlers explicitly not to index this render.
  if (hasError) {
    return (
      <div className="min-h-screen bg-[#fbf6ea]">
        <Helmet>
          <title>{`${categoryDisplayName} - Gnomis Quality Products and Food Store`}</title>
          <meta name="robots" content="noindex, follow" />
          {canonicalHref && <link rel="canonical" href={canonicalHref} />}
        </Helmet>
        <Navigation />
        <div className="flex items-center justify-center py-12 sm:py-16 md:py-24 px-4">
          <div className="text-center">
            <div className="text-4xl sm:text-6xl mb-3 sm:mb-4">⚠️</div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#f6171c] mb-2 sm:mb-4">Connection Error</h1>
            <p className="text-muted-foreground mb-3 sm:mb-4 text-sm sm:text-base">Unable to load products</p>
            <Button onClick={() => window.location.reload()} className="text-xs sm:text-sm touch-manipulation">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fbf6ea]">
      {/* SEO Meta Tags */}
      <Helmet>
        <title>{`${categoryDisplayName} - Premium Spices & Food | Gnomis Quality Products and Food Store`}</title>
        <meta name="description" content={`Browse our extensive collection of ${categoryDisplayName.toLowerCase()} products. ${sortedProducts.length} premium quality products available with fast delivery across Kenya. Shop ${categoryDisplayName.toLowerCase()} online at Gnomis Quality Products and Food Store - Nairobi's trusted food delivery service.`} />
        <meta
          name="keywords"
          content={`${categoryDisplayName.toLowerCase()}, ${categoryDisplayName.toLowerCase()} delivery Kenya, spices delivery Nairobi, pantry essentials Kenya, premium ${categoryDisplayName.toLowerCase()}, buy ${categoryDisplayName.toLowerCase()} online, grocery delivery Nairobi, spices shop Nairobi, food delivery Kenya, ${categoryDisplayName.toLowerCase()} shop Nairobi`}
        />
        <meta name="author" content="Gnomis Quality Products and Food Store" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="googlebot" content="index, follow" />
        <meta name="language" content="English" />
        <meta name="geo.region" content="KE" />
        <meta name="geo.placename" content="Nairobi" />
        {canonicalHref && <link rel="canonical" href={canonicalHref} />}
        
        {/* Open Graph Tags - Enhanced */}
        <meta property="og:title" content={`${categoryDisplayName} - Premium Spices & Food | Gnomis Quality Products and Food Store`} />
        <meta
          property="og:description"
          content={`Browse our extensive collection of ${categoryDisplayName.toLowerCase()} products. ${sortedProducts.length} premium quality spices and food items available with fast delivery across Kenya.`}
        />
        <meta property="og:image" content={`${origin}/sp.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`${categoryDisplayName} - Gnomis Quality Products and Food Store`} />
        {canonicalHref && <meta property="og:url" content={canonicalHref} />}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Gnomis Quality Products and Food Store" />
        <meta property="og:locale" content="en_KE" />
        
        {/* Twitter Card Tags - Enhanced */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${categoryDisplayName} - Premium Spices & Food | Gnomis Quality Products and Food Store`} />
        <meta
          name="twitter:description"
          content={`Browse our extensive collection of ${categoryDisplayName.toLowerCase()} products. ${sortedProducts.length} premium quality spices and food items available with fast delivery across Kenya.`}
        />
        <meta name="twitter:image" content={`${origin}/sp.png`} />
        <meta name="twitter:image:alt" content={`${categoryDisplayName} - Gnomis Quality Products and Food Store`} />
        
        {/* Additional SEO Meta Tags */}
        <meta name="theme-color" content="#f6171c" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        
        {/* Structured Data - CollectionPage */}
        <script type="application/ld+json">
          {JSON.stringify(categoryStructuredData)}
        </script>
        
        {/* Structured Data - BreadcrumbList */}
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbStructuredData)}
        </script>
        
        {/* Structured Data - Organization */}
        <script type="application/ld+json">
          {JSON.stringify(organizationStructuredData)}
        </script>
      </Helmet>

      {/* Navigation */}
      <Navigation />

      {/* ── PAGE BODY ── */}
      <div className="min-h-screen bg-[#fbf6ea]">
        {/* ── HERO ── */}
        <section
          className="border-b border-black/5"
          style={{
            background:
              'linear-gradient(rgba(255,255,255,.35), rgba(255,255,255,.35)), url("/home/hero-bg.jpg") top left / 520px 520px repeat, #f1f0ec',
          }}
        >
          <div className="container mx-auto px-4 sm:px-6 py-3 sm:py-4">
            <nav className="mb-1.5" aria-label="Breadcrumb" itemScope itemType="https://schema.org/BreadcrumbList">
              <ol className="flex items-center gap-1.5 text-xs text-gray-500 flex-wrap">
                <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                  <Link to="/" className="hover:text-[#f6171c] transition-colors" itemProp="item">
                    <span itemProp="name">Home</span>
                  </Link>
                  <meta itemProp="position" content="1" />
                </li>
                <li aria-hidden="true" className="text-gray-300">/</li>
                <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="font-semibold text-[#f6171c]">
                  <span itemProp="name">{headingName}</span>
                  <meta itemProp="position" content="2" />
                </li>
              </ol>
            </nav>
            <header className="text-center sm:text-left">
                            <h1 className="hero-h text-2xl sm:text-3xl font-semibold text-gray-900 leading-tight" itemProp="name">
                {headingName}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-600 max-w-2xl">
                Crunch, pop, and savor the flavor — Gnomis makes every bite worth sharing.
              </p>
              <span className="mt-2 inline-flex items-center rounded-full bg-white/80 border border-black/5 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">
                <span className="text-[#10b306] mr-1">{sortedProducts.length}</span> products
              </span>
            </header>
          </div>
        </section>

        <div className="container mx-auto px-3 sm:px-5 py-4 sm:py-6">

          {/* ── PRODUCTS ── */}
          <main aria-label={`${categoryDisplayName} Products`}>
            {sortedProducts.length === 0 ? (
              <div className="text-center py-20 sm:py-28">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">No products found</h3>
                <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">Try adjusting your search or filters.</p>
                <Button variant="outline" onClick={resetFilters} className="rounded-xl px-6 h-9 text-sm">
                  Reset Filters
                </Button>
              </div>
            ) : (
              <>
                {/* Results bar */}
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <p className="text-xs text-gray-500">
                    Showing <span className="font-semibold text-gray-800">{startIndex + 1}–{Math.min(endIndex, sortedProducts.length)}</span> of <span className="font-semibold text-gray-800">{sortedProducts.length}</span>
                  </p>
                  <p className="text-xs text-gray-400 hidden sm:block">Page {currentPage} of {totalPages}</p>
                </div>

                {/* Grid */}
                <div
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3"
                  itemScope
                  itemType="https://schema.org/ItemList"
                >
                  {paginatedProducts.map((product, index) => {
                    const firstSku = product.skus && product.skus.length > 0 ? product.skus[0] : null;
                    const price = firstSku ? firstSku.price : product.price || 0;
                    const unit = firstSku?.code;
                    const discount = Math.round(getBestDiscountFromSKU(product));
                    const rating = Math.round(Number(product.rating) || 0);
                    return (
                      <article
                        key={product.id}
                        className="relative group h-full"
                        itemScope
                        itemType="https://schema.org/Product"
                        itemProp="itemListElement"
                      >
                        <Link to={`/product/${productSlug(product)}`} className="block group h-full">
                          <div className="relative flex flex-col h-full rounded-2xl !bg-white border border-black/5 shadow-md hover:shadow-lg transition-all duration-200 group-hover:-translate-y-0.5 overflow-hidden">
                            {discount > 0 && (
                              <span className="absolute top-2.5 left-2.5 z-10 bg-[#10b306] text-white px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[10px] font-bold uppercase tracking-wide">
                                {discount}% off
                              </span>
                            )}
                            <div className="h-28 sm:h-36 lg:h-40 bg-white">
                              <img
                                src={product.image || "/placeholder-product.jpg"}
                                alt={product.name}
                                className="block h-full w-full object-contain p-1.5 mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                                loading={index < 4 ? "eager" : "lazy"}
                                decoding="async"
                                itemProp="image"
                              />
                            </div>
                            <div className="px-2.5 pb-2.5 pt-0.5 sm:px-3 sm:pb-3 text-center">
                              <h3
                                className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-2 leading-snug min-h-[2.5em] group-hover:text-[#f6171c] transition-colors"
                                itemProp="name"
                              >
                                {product.name}
                              </h3>
                              {rating > 0 && (
                                <div className="mt-1 flex justify-center" aria-label={`${rating} out of 5 stars`}>
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star key={n} className={`h-3 w-3 ${n <= rating ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}`} />
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      </article>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 pt-4 border-t border-black/10">
                    <Pagination>
                      <PaginationContent className="gap-1">
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => { e.preventDefault(); if (currentPage > 1) handlePageChange(currentPage - 1); }}
                            className={currentPage === 1 ? 'pointer-events-none opacity-40' : 'cursor-pointer'}
                          />
                        </PaginationItem>

                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                            return (
                              <PaginationItem key={page}>
                                <PaginationLink
                                  href="#"
                                  onClick={(e) => { e.preventDefault(); handlePageChange(page); }}
                                  isActive={currentPage === page}
                                  className="cursor-pointer h-9 w-9 rounded-xl"
                                >
                                  {page}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          } else if (page === currentPage - 2 || page === currentPage + 2) {
                            return (
                              <PaginationItem key={page}>
                                <PaginationEllipsis />
                              </PaginationItem>
                            );
                          }
                          return null;
                        })}

                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) handlePageChange(currentPage + 1); }}
                            className={currentPage === totalPages ? 'pointer-events-none opacity-40' : 'cursor-pointer'}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </main>

        </div>

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
};

export default Category;