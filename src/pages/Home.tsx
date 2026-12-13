import { useState, useEffect, useMemo, useCallback, memo, useRef } from "react";
import { productSlug } from "@/lib/utils";
import { toBlogSlug } from "@/utils/blogSlug";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import {
  Truck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  WifiOff,
  Star,
  Phone,
  MapPin,
  ShoppingCart,
  MessageCircle,
  FileText,
  Leaf,
  BadgeCheck,
  Sparkles,
  PackageCheck
} from "lucide-react";
import { useProducts, useFeaturedProducts, useCategories, useSearchProductsDebounced, useSliderImages, usePublicBlogs } from "@/hooks/useApi";
import { formatPrice } from "@/data/products";
import { optimizedImageUrl } from "@/lib/utils";
import { useNetworkStatus, isNetworkError } from "@/hooks/useNetworkStatus";

const uiHeroImage = "/home/home-hero.jpg";

const PARTNERS = [
  { name: "Naivas", src: "/partners/naivas.png" },
  { name: "Quickmart", src: "/partners/quickmart.jpeg" },
  { name: "Chieni", src: "/partners/chieni.jpg" },
  { name: "County", src: "/partners/county.jpeg" },
  { name: "Eastmatt", src: "/partners/eastmatt.png" },
  { name: "Emart", src: "/partners/emart.png" },
  { name: "Home Way Supermarket", src: "/partners/homeway.jpg" },
  { name: "Jamaa", src: "/partners/jamaa.png" },
  { name: "Khetia’s", src: "/partners/khetias.png" },
  { name: "Kipchimatt", src: "/partners/kipchimatt.png" },
  { name: "Maguna’s", src: "/partners/magunas.png" },
  { name: "Nice Supermarket", src: "/partners/nice.jpg" },
  { name: "Powermart", src: "/partners/powermart.png" },
  { name: "Roadmap Supermarket", src: "/partners/roadmap.jpg" },
  { name: "Skymart", src: "/partners/skymart.png" },
  { name: "Woolmart", src: "/partners/woolmart.png" },
];

const HERO_SLIDES = [
  { src: "/home/home-hero.jpg", sm: "/home/home-hero-sm.jpg", xs: "/home/home-hero-xs.jpg", alt: "Gnomis popcorn — we pop up your world" },
  { src: "/home/home-hero-2.jpg", sm: "/home/home-hero-2-sm.jpg", xs: "/home/home-hero-2-xs.jpg", alt: "Gnomis roasted peanuts — a warm drink's best friend" },
  { src: "/home/home-hero-3.jpg", sm: "/home/home-hero-3-sm.jpg", xs: "/home/home-hero-3-xs.jpg", alt: "Gnomis snacks — stock iko, jaza trolley" },
  { src: "/home/home-hero-4.jpg", sm: "/home/home-hero-4-sm.jpg", xs: "/home/home-hero-4-xs.jpg", alt: "Gnomis Ganthia Bites in 200gms, 100gms and 50gms" },
  { src: "/home/home-hero-5.jpg", sm: "/home/home-hero-5-sm.jpg", xs: "/home/home-hero-5-xs.jpg", alt: "Gnomis Far Far in 400gms and 50gms" },
  { src: "/home/home-hero-6.jpg", sm: "/home/home-hero-6-sm.jpg", xs: "/home/home-hero-6-xs.jpg", alt: "Gnomis Ganthia Bites for comrades" },
];

const Home = memo(() => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  
  // Read search query from URL parameters
  const urlSearchParams = new URLSearchParams(location.search);
  const urlSearchQuery = urlSearchParams.get('search') || '';
  
  const [searchQuery, setSearchQuery] = useState(urlSearchQuery);
  const { isOnline } = useNetworkStatus();
  
  // Update search query when URL changes
  useEffect(() => {
    setSearchQuery(urlSearchQuery);
  }, [urlSearchQuery]);

  // Hero carousel: auto-advance every 4.5s
  const [heroIndex, setHeroIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const [heroPaused, setHeroPaused] = useState(false);
  useEffect(() => {
    // Skip auto-advance while hovered/touched, when the user prefers reduced motion, or when the tab is hidden
    if (heroPaused || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(t);
  }, [heroIndex, heroPaused]);

  // Slider images from backend (with fallback)
  const { data: sliderImages } = useSliderImages();

  // Defer blogs fetch until the browser is idle so it doesn't compete with critical API calls
  const [blogsReady, setBlogsReady] = useState(false);
  useEffect(() => {
    if ("requestIdleCallback" in window) {
      const id = (window as any).requestIdleCallback(() => setBlogsReady(true), { timeout: 2000 });
      return () => (window as any).cancelIdleCallback?.(id);
    }
    const t = setTimeout(() => setBlogsReady(true), 800);
    return () => clearTimeout(t);
  }, []);
  const { data: publicBlogs, loading: blogsLoading, error: blogsError } = usePublicBlogs(4, blogsReady);

  // Memoized banner slider images - LCP optimized
  const bannerImages = useMemo(() => {
    if (sliderImages && Array.isArray(sliderImages) && sliderImages.length > 0) {
      return sliderImages.map((img: any) => ({
        image: img.imageUrl,
        title: img.title || "Kenya’s Favorite Snack Brand",
        subtitle: img.subtitle || "“Where Crunch Meets Happiness.”",
        titleColor: img.titleColor || "#ffffff",
        subtitleColor: img.subtitleColor || "#ffffff",
      }));
    }

    // Fallback static image
    return [
      {
        image: uiHeroImage,
        title: "Kenya’s Favorite Snack Brand",
        subtitle: "“Where Crunch Meets Happiness.”",
        titleColor: "#ffffff",
        subtitleColor: "#ffffff",
      },
    ];
  }, [sliderImages]);

  // Priority data fetching - load critical data first
  const { data: categories, loading: categoriesLoading, error: categoriesError } = useCategories();
  const { data: featuredProducts, loading: featuredLoading, error: featuredError } = useFeaturedProducts();
  
  // Secondary data - load after critical data
  const { data: allProducts, loading: productsLoading, error: productsError } = useProducts();
  
  // Search only when needed
  const { data: searchResults, loading: searchLoading } = useSearchProductsDebounced(
    searchQuery.length > 2 ? searchQuery : '', 
    300
  );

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
  
  // Helper function to check if product has any offers (from SKUs or general price)
  const hasOffer = useCallback((product: any) => {
    // Check if product has SKUs with discounts
    if (product.skus && product.skus.length > 0) {
      return product.skus.some((sku: any) => 
        sku.originalPrice && sku.originalPrice > sku.price
      );
    }
    // Check general product discount
    return product.originalPrice && product.originalPrice > product.price;
  }, []);

  // Helper function to get best discount percentage from SKUs only
  const getBestDiscountFromSKU = useCallback((product: any) => {
    let maxDiscount = 0;
    
    // Only check SKU discounts
    if (product.skus && product.skus.length > 0) {
      product.skus.forEach((sku: any) => {
        if (sku.originalPrice && sku.originalPrice > sku.price) {
          const discount = ((sku.originalPrice - sku.price) / sku.originalPrice) * 100;
          if (discount > maxDiscount) {
            maxDiscount = discount;
          }
        }
      });
    }
    
    return maxDiscount;
  }, []);

  // "Our Products" section: paged carousel of products
  const offersOfTheWeek = useMemo(() => 
    (allProducts as any[])?.filter(product => product) || [],
    [allProducts]
  );
  const [productPage, setProductPage] = useState(0);
  const [productPageSize, setProductPageSize] = useState(6);
  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth;
      // Phones show every product (no paging); tablets/desktop page through them
      setProductPageSize(w >= 1024 ? 8 : w >= 640 ? 4 : 1000);
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);
  const productPages = Math.max(1, Math.ceil((offersOfTheWeek as any[]).length / productPageSize));
  useEffect(() => { if (productPage >= productPages) setProductPage(0); }, [productPage, productPages]);
  const visibleProducts = (offersOfTheWeek as any[]).slice(productPage * productPageSize, (productPage + 1) * productPageSize);
  
  // Get all unique brands from products
  const allBrands = useMemo(() => {
    if (!allProducts || !Array.isArray(allProducts)) return [];
    const brands = new Set<string>();
    (allProducts as any[]).forEach((product: any) => {
      if (product.brand) {
        brands.add(product.brand.toLowerCase());
      }
    });
    return Array.from(brands);
  }, [allProducts]);

  // Check if search query exactly matches a brand name
  const isBrandSearch = useMemo(() => {
    if (!searchQuery) return false;
    const lowerQuery = searchQuery.toLowerCase().trim();
    return allBrands.includes(lowerQuery);
  }, [searchQuery, allBrands]);

  // Filter products by exact brand if it's a brand search
  const brandFilteredProducts = useMemo(() => {
    if (!isBrandSearch || !allProducts) return [];
    const lowerQuery = searchQuery.toLowerCase().trim();
    return (allProducts as any[]).filter((product: any) => 
      product.brand && product.brand.toLowerCase() === lowerQuery
    );
  }, [isBrandSearch, searchQuery, allProducts]);

  // Get the actual brand name (with proper casing) from filtered products
  const brandName = useMemo(() => {
    if (!isBrandSearch || brandFilteredProducts.length === 0) return null;
    return brandFilteredProducts[0]?.brand || searchQuery;
  }, [isBrandSearch, brandFilteredProducts, searchQuery]);

  const displayProducts = useMemo(() => {
    if (!searchQuery) {
      return (featuredProducts as any[])?.slice(0, 4) || [];
    }
    
    // If it's an exact brand match, show all products from that brand
    if (isBrandSearch) {
      return brandFilteredProducts;
    }
    
    // Otherwise, use search results
    return (searchResults as any[]) || [];
  }, [searchQuery, searchResults, featuredProducts, isBrandSearch, brandFilteredProducts]);

  // Memoized helper function to safely filter products by category
  const filterProductsByCategory = useCallback((products: any[], categoryName: string) => {
    if (!products || !Array.isArray(products)) return [];
    const needle = categoryName.toLowerCase();
    return products.filter((p) => {
      if (!p) return false;
      const cat =
        typeof p.category === "string" ? p.category :
        p.category && typeof p.category === "object" ? (p.category?.name ?? "") :
        "";
      return !!cat && cat.toLowerCase().includes(needle);
    });
  }, []);

  // Popular spices derived from DB-driven product categories (instead of a dedicated "popular wines" endpoint)
  const popularSpices = useMemo(() => {
    if (!allProducts || !Array.isArray(allProducts)) return [];
    return filterProductsByCategory(allProducts as any[], "spice")
      .slice()
      .sort((a: any, b: any) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 6);
  }, [allProducts, filterProductsByCategory]);

  const spiceCategoryPath = useMemo(() => {
    const list = (categories as any[]) || [];
    const spiceCat = list.find((c) => typeof c?.name === "string" && c.name.toLowerCase().includes("spice"));
    return `/category/${(spiceCat?.name ?? "spices").toLowerCase()}`;
  }, [categories]);



  // Generate enhanced structured data for the website - MUST be before early returns
  const structuredData = useMemo(() => {
    const baseUrl = window.location.origin;
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      "name": "Gnomis Quality Products and Food Store",
      "alternateName": "Gnomis Quality Products",
      "description": "Buy premium spices, herbs, pure honey, seeds & nuts and healthy living essentials online. Fast delivery to homes, restaurants and hotels across Nairobi and Kenya.",
      "url": baseUrl,
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${baseUrl}/search?q={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Gnomis Quality Products and Food Store",
        "url": baseUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${baseUrl}/sp.png`,
          "width": 512,
          "height": 512
        }
      },
      "inLanguage": "en-KE",
      "isAccessibleForFree": true
    };
  }, []);

  const organizationData = useMemo(() => {
    const baseUrl = window.location.origin;
    return {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      "@id": `${baseUrl}/#organization`,
      "name": "Gnomis Quality Products and Food Store",
      "legalName": "Gnomis Quality Products and Food Store",
      "description": "Online store for premium spices, herbs, pure honey, seeds & nuts and healthy living essentials. Delivery to homes, restaurants and hotels across Nairobi and Kenya.",
      "slogan": "Premium spices and healthy living essentials, delivered fresh.",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/sp.png`,
        "width": 512,
        "height": 512
      },
      "image": `${baseUrl}/sp.png`,
      "contactPoint": [
        {
          "@type": "ContactPoint",
          "telephone": "+254-725-606061",
          "contactType": "customer service",
          "availableLanguage": ["English", "Swahili"],
          "areaServed": "KE",
          "hoursAvailable": {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday"
            ],
            "opens": "09:00",
            "closes": "23:00"
          }
        }
      ],
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "KE",
        "addressLocality": "Nairobi",
        "addressRegion": "Nairobi County"
      },
      "areaServed": [
        { "@type": "City", "name": "Nairobi" },
        { "@type": "Country", "name": "Kenya" }
      ],
      "currenciesAccepted": "KES",
      "paymentAccepted": "M-Pesa, Credit Card, Debit Card, Cash on Delivery",
      "knowsAbout": [
        "Spices",
        "Herbs",
        "Pure Honey",
        "Seeds and Nuts",
        "Healthy Living",
        "Spice Delivery Nairobi",
        "Restaurant Food Supply",
        "Hotel Food Supply"
      ],
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Gnomis Quality Products Product Range",
        "itemListElement": [
          { "@type": "OfferCatalog", "name": "Spices" },
          { "@type": "OfferCatalog", "name": "Herbs" },
          { "@type": "OfferCatalog", "name": "Honey" },
          { "@type": "OfferCatalog", "name": "Seeds & Nuts" },
          { "@type": "OfferCatalog", "name": "Healthy Living Essentials" }
        ]
      }
    };
  }, []);

  // Enhanced ItemList structured data for featured products
  const featuredProductsStructuredData = useMemo(() => {
    if (!featuredProducts || (featuredProducts as any[]).length === 0) return null;
    
    const baseUrl = window.location.origin;
    const products = (featuredProducts as any[]).slice(0, 12);
    
    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Featured Products - Gnomis Quality Products and Food Store",
      "description": "Handpicked selection of premium spices and food products available at Gnomis Quality Products and Food Store",
      "numberOfItems": products.length,
      "itemListElement": products.map((product, index) => {
        // Safely extract category name - category may be an object or a string
        const categoryName = typeof product.category === 'object'
          ? (product.category?.name || 'Spices')
          : (product.category || 'Spices');

        // Build clean image array - filter out null/undefined
        const images = product.images && product.images.length > 0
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
            : `${product.name} - Premium ${categoryName} available at Gnomis Quality Products and Food Store. Fast delivery in Nairobi and across Kenya.`,
          ...(images.length > 0 && { "image": images }),
          "brand": {
            "@type": "Brand",
            "name": product.brand || "Gnomis Quality Products and Food Store"
          },
          "category": categoryName,
          "sku": product.id?.toString() || "",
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
          }
        };

        // Add aggregateRating only if rating exists
        if (product.rating) {
          productSchema.aggregateRating = {
            "@type": "AggregateRating",
            "ratingValue": product.rating,
            "reviewCount": product.reviews?.length || product.reviewCount || 1,
            "bestRating": "5",
            "worstRating": "1"
          };
        }

        return {
          "@type": "ListItem",
          "position": index + 1,
          "item": productSchema
        };
      })
    };
  }, [featuredProducts]);

  // FAQ structured data for common questions
  const faqStructuredData = useMemo(() => {
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How fast is your spices and food delivery service?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "We offer fast same-day delivery service across Nairobi and Kenya. Orders are processed quickly and delivered fresh to your doorstep."
          }
        },
        {
          "@type": "Question",
          "name": "What products does Gnomis Quality Products sell?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "We stock premium spices, fresh and dried herbs, pure natural honey, seeds & nuts, and healthy living essentials. Browse our selection online and choose the items you need for your kitchen."
          }
        },
        {
          "@type": "Question",
          "name": "Do you supply restaurants and hotels?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Besides home deliveries, we supply spices, herbs, honey, seeds and nuts in bulk to restaurants and hotels across Nairobi and Kenya, with reliable scheduled deliveries."
          }
        },
        {
          "@type": "Question",
          "name": "Do you deliver outside Nairobi?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes, we deliver spices, herbs, honey, seeds and nuts across Kenya. Delivery times may vary depending on your location."
          }
        },
        {
          "@type": "Question",
          "name": "What payment methods do you accept?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "We accept multiple payment methods including mobile money, credit/debit cards, and cash on delivery for your convenience."
          }
        }
      ]
    };
  }, []);

  const hasNetworkError = !isOnline ||
    isNetworkError(productsError) ||
    isNetworkError(featuredError) ||
    isNetworkError(categoriesError);

  return (
    <div className="min-h-screen bg-[#fbf6ea]">
      {/* SEO Meta Tags - Enhanced */}
      <Helmet>
        <title>Gnomis Quality Products | Spices, Herbs, Honey, Seeds & Nuts Delivery Kenya</title>
        <meta name="description" content="Buy premium spices, herbs, pure honey, seeds & nuts online in Kenya. Healthy living essentials delivered to your home, restaurant or hotel — fast same-day delivery across Nairobi." />
        <meta name="keywords" content="spices delivery Kenya, buy spices online Nairobi, herbs delivery Nairobi, pure honey Kenya, seeds and nuts Nairobi, healthy living products Kenya, spice shop Nairobi, restaurant spice supplier Nairobi, hotel food supplier Kenya, bulk spices Nairobi, organic herbs Kenya, same day spice delivery Nairobi" />
        <meta name="author" content="Gnomis Quality Products and Food Store" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="googlebot" content="index, follow" />
        <meta name="language" content="English" />
        <meta name="geo.region" content="KE" />
        <meta name="geo.placename" content="Nairobi" />
        <meta name="geo.position" content="-1.2921;36.8219" />
        <link rel="canonical" href={window.location.origin} />
        
        {/* Performance optimizations */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="//api.nairobispices.co.ke" />
        {/* Open Graph Tags - Enhanced */}
        <meta property="og:title" content="Gnomis Quality Products | Spices, Herbs, Honey, Seeds & Nuts Delivered Fast" />
        <meta property="og:description" content="Premium spices, herbs, pure honey, seeds & nuts delivered to your home, restaurant or hotel. Fast delivery across Nairobi and Kenya." />
        <meta property="og:image" content={`${window.location.origin}/sp.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Gnomis Quality Products and Food Store - Premium Spices & Food Delivery" />
        <meta property="og:url" content={window.location.origin} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Gnomis Quality Products and Food Store" />
        <meta property="og:locale" content="en_KE" />
        <meta property="og:locale:alternate" content="sw_KE" />
        
        {/* Twitter Card Tags - Enhanced */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Gnomis Quality Products | Spices, Herbs, Honey, Seeds & Nuts Delivery Kenya" />
        <meta name="twitter:description" content="Order spices, herbs, honey, seeds & nuts online with fast delivery to homes, restaurants and hotels across Nairobi and Kenya." />
        <meta name="twitter:image" content={`${window.location.origin}/sp.png`} />
        <meta name="twitter:image:alt" content="Gnomis Quality Products and Food Store - Premium Spices & Food Delivery" />
        
        {/* Additional SEO Tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#f6171c" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Gnomis Quality Products and Food Store" />
        <meta name="application-name" content="Gnomis Quality Products and Food Store" />
        <meta name="msapplication-TileColor" content="#f6171c" />
        
        {/* Structured Data - WebSite */}
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
        
        {/* Structured Data - Organization */}
        <script type="application/ld+json">
          {JSON.stringify(organizationData)}
        </script>
        
        {/* Structured Data - Featured Products ItemList */}
        {featuredProductsStructuredData && (
          <script type="application/ld+json">
            {JSON.stringify(featuredProductsStructuredData)}
          </script>
        )}
        
        {/* Structured Data - FAQ */}
        <script type="application/ld+json">
          {JSON.stringify(faqStructuredData)}
        </script>
      </Helmet>

      {/* Navigation */}
      <Navigation />

      {/* Offline / network error banner */}
      {hasNetworkError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-red-700">
            <WifiOff className="h-4 w-4 flex-shrink-0" />
            <span>Connection issue — some content may not load.</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => window.location.reload()} className="text-xs h-7 border-red-300 text-red-700 hover:bg-red-100">
            Retry
          </Button>
        </div>
      )}

      {/* ── HERO (Redesigned) ── */}
      <section className="hero-wrap" aria-label="Hero">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="hero-grid">
            <div>
              <div className="hero-badges flex flex-nowrap sm:flex-wrap gap-1 sm:gap-2 mb-3">
                {[
                  { icon: Leaf, label: "Proudly Kenyan" },
                  { icon: BadgeCheck, label: "Premium Quality" },
                  { icon: PackageCheck, label: "Carefully Packed" },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="hero-pill whitespace-nowrap"
                  >
                    <Icon className="h-3 w-3 sm:h-4 sm:w-4 text-[#f6171c] shrink-0" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>

              <h1 className="hero-h text-[26px] sm:text-5xl lg:text-6xl font-semibold text-[color:var(--ink)] leading-[1.05]">
                <span style={{ color: "#10b306" }}>Kenya’s Favorite Snack Brand</span>
                <span className="block text-[color:var(--olive)]">
                  “Where Crunch Meets Happiness.”
                </span>
              </h1>

              <p className="mt-3 sm:mt-4 text-[13px] sm:text-base text-gray-600 max-w-xl leading-relaxed line-clamp-2 sm:line-clamp-none">
                Crafted for those who crave bold flavor, freshness, and fun — from perfectly roasted peanuts to buttery popcorn and crispy farfar.
              </p>

              <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 [&_a]:block [&_button]:w-full sm:[&_button]:w-auto">
                <a href="#offers-week">
                  <Button className="rounded-full bg-[color:var(--olive)] hover:bg-[color:var(--olive2)] text-white h-10 px-6 font-semibold">
                    Shop Now <ArrowRight className="h-4 w-4" />
                  </Button>
                </a>
                <Link to="/trade">
                  <Button
                    variant="outline"
                    className="rounded-full border-black/10 bg-white/60 hover:bg-white text-gray-900 h-10 px-6 font-semibold"
                  >
                    Partner with Us
                  </Button>
                </Link>
              </div>
            </div>

            <div
              className="hero-img"
              aria-roledescription="carousel"
              aria-label="Featured promotions"
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setHeroPaused(true); }}
              onTouchEnd={(e) => {
                setHeroPaused(false);
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                touchX.current = null;
                if (Math.abs(dx) < 40) return;
                setHeroIndex((i) => (dx < 0 ? (i + 1) % HERO_SLIDES.length : (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length));
              }}
            >
              <div className="hero-track" style={{ transform: `translateX(-${heroIndex * 100}%)` }}>
                {HERO_SLIDES.map((slide, i) => (
                  <div className="hero-slide" key={slide.src} aria-hidden={i !== heroIndex}>
                    <img
                      src={slide.src}
                      srcSet={`${slide.xs} 400w, ${slide.sm} 640w, ${slide.src} 1080w`}
                      sizes="(max-width: 1023px) 60vw, 360px"
                      width={1080}
                      height={1350}
                      alt={slide.alt}
                      loading={i <= 1 ? "eager" : "lazy"}
                      decoding="async"
                      {...(i === 0 ? ({ fetchpriority: "high" } as any) : {})}
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                aria-label="Previous slide"
                className="hero-arrow hero-arrow-prev"
                onClick={() => setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                className="hero-arrow hero-arrow-next"
                onClick={() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="hero-dots">
                {HERO_SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Show slide ${i + 1}`}
                    className={i === heroIndex ? "active" : ""}
                    onClick={() => setHeroIndex(i)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Benefits */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pb-5 sm:pb-6">
            {[
              { icon: Sparkles, title: "Bold Flavor", text: "Crafted for those who crave it" },
              { icon: PackageCheck, title: "Fresh & Crispy", text: "Packed with care, every time" },
              { icon: Leaf, title: "Trusted Farmers", text: "Best ingredients" },
              { icon: MapPin, title: "Everywhere", text: "At all major stores in Kenya" },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-white/90 border border-black/5 shadow-sm px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <span className="mt-0.5 h-8 w-8 shrink-0 rounded-xl bg-[#f6171c]/10 grid place-items-center">
                    <Icon className="h-4 w-4 text-[#f6171c]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] sm:text-sm font-semibold text-gray-900 leading-tight">{title}</p>
                    <p className="text-[11px] sm:text-xs text-gray-600 leading-snug mt-0.5">{text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ── OFFERS OF THE WEEK ── */}
      <section id="offers-week" style={{ scrollMarginTop: 72 }} aria-label="Our Delicious Snacks" className="py-5 sm:py-6 bg-[#f5efe2]" itemScope itemType="https://schema.org/ItemList">
        <div className="container mx-auto px-4">
          {/* Section header */}
          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[color:var(--olive)] font-semibold mb-1">
                <Leaf className="h-3.5 w-3.5" /> Gnomis Quality Products
              </div>
              <h2 className="hero-h text-2xl sm:text-3xl font-semibold text-gray-900">
                Our Delicious Snacks
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-gray-600 max-w-xl">
                Crunch, pop, and savor the flavor — Gnomis makes every bite worth sharing.
              </p>
            </div>
            <Link to="/featured" className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--olive)] hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4" aria-hidden="true">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-[190px] sm:h-[150px] rounded-3xl bg-white/70 animate-pulse border border-black/5" />
              ))}
            </div>
          ) : (offersOfTheWeek as any[])?.length > 0 ? (
            <div className="relative px-0 sm:px-5">
              {productPages > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous products"
                    onClick={() => setProductPage((p) => (p - 1 + productPages) % productPages)}
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-[#fbeaea] border border-black/5 shadow-md grid place-items-center text-gray-800 hover:bg-white transition"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next products"
                    onClick={() => setProductPage((p) => (p + 1) % productPages)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-[#f6171c] shadow-md grid place-items-center text-white hover:bg-[#c20f14] transition"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
              <div key={productPage} className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 sm:mx-4 animate-in fade-in slide-in-from-right-4 duration-500">
                {visibleProducts.map((product: any) => {
                  const firstSku = product.skus && product.skus.length > 0 ? product.skus[0] : null;
                  const price = firstSku ? firstSku.price : product.price;
                  const unit = firstSku?.code;
                  const discount = Math.round(getBestDiscountFromSKU(product));
                  const rating = Math.round(Number(product.rating) || 0);
                  return (
                    <Link key={product.id} to={`/product/${productSlug(product)}`} className="block group w-full sm:max-w-[330px] sm:h-[145px] justify-self-center">
                      <div className="relative flex flex-col sm:flex-row items-stretch justify-between gap-0 sm:gap-2 h-full sm:h-[145px] rounded-2xl sm:rounded-3xl !bg-white border border-black/5 shadow-md hover:shadow-lg transition-all duration-200 group-hover:-translate-y-0.5 overflow-hidden">
                        {discount > 0 && (
                          <span className="absolute top-3 left-3 bg-[#10b306] text-white px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide">
                            {discount}% off
                          </span>
                        )}
                        <div className="flex flex-col justify-between min-w-0 flex-1 p-2.5 pt-1.5 sm:pt-8 overflow-hidden">
                          <div>
                            <h3 className="text-[13px] sm:text-base font-semibold text-gray-900 line-clamp-2 leading-snug min-h-[2.4em] sm:min-h-0 group-hover:text-[color:var(--olive)] transition-colors">
                              {product.name}
                            </h3>
                            {rating > 0 && (
                              <div className="mt-1 flex" aria-label={`${rating} out of 5 stars`}>
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <Star key={n} className={`h-3.5 w-3.5 ${n <= rating ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}`} />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="order-first sm:order-none w-full sm:w-[55%] h-32 sm:h-auto shrink-0 sm:self-stretch">
                          <img
                            src={optimizedImageUrl(product.image, 500)}
                            alt={product.name}
                            className="h-full w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
              {productPages > 1 && (
                <div className="mt-3 flex justify-center gap-2">
                  {Array.from({ length: productPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Products page ${i + 1}`}
                      onClick={() => setProductPage(i)}
                      className={`h-2 rounded-full transition-all ${i === productPage ? "w-6 bg-[#f6171c]" : "w-2 bg-black/20"}`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="font-medium">Products coming soon – check back!</p>
            </div>
          )}

          <div className="mt-5 sm:hidden text-center">
            <Link to="/featured" className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--olive)] hover:underline">
              View all products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── DISCOVER GNOMIS BRAND ── */}
      <section id="discover-gnomis" aria-label="Discover Gnomis Brand" className="py-6 sm:py-8 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-8 items-center">
            <div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[color:var(--olive)] font-semibold mb-1">
                <Sparkles className="h-3.5 w-3.5" /> Our Story
              </div>
              <h2 className="hero-h text-2xl sm:text-3xl font-semibold text-gray-900 leading-tight">
                Discover <span style={{ color: "#10b306" }}>Gnomis</span> Brand
              </h2>
              <p className="mt-1 text-sm sm:text-base font-semibold text-[#f6171c]">A Taste of Joy, Born from Quality.</p>
              <div className="mt-2 space-y-2 text-[13px] sm:text-sm text-gray-600 leading-relaxed max-w-xl">
                <p>
                  Gnomis Snacks brings irresistible, high-quality snacks to life — crafted for those who crave bold
                  flavor, freshness, and fun. From our perfectly roasted peanuts to buttery popcorn and crispy farfar,
                  every bite captures the essence of joy and togetherness.
                </p>
                <p>
                  Proudly Kenyan, we partner with trusted farmers to source the best ingredients — ensuring every pack of
                  Gnomis is bursting with authentic taste and wholesome goodness. Our mission is simple: make every
                  moment more delightful, one snack at a time.
                </p>
              </div>

              <ul className="mt-3 space-y-2 max-w-xl">
                {[
                  { icon: BadgeCheck, title: "Quality you can taste", text: "Carefully made and packed so every bite is fresh and crispy." },
                  { icon: PackageCheck, title: "Sizes for everyone", text: "From small packs to family sizes, there is a Gnomis snack for every budget." },
                  { icon: MapPin, title: "Available at all major stores", text: "Find Gnomis snacks near you, or order online for delivery." },
                ].map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 h-8 w-8 shrink-0 rounded-xl bg-[#f6171c]/10 grid place-items-center">
                      <Icon className="h-5 w-5 text-[#f6171c]" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-gray-900">{title}</span>
                      <span className="block text-xs sm:text-sm text-gray-600">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <a href="#offers-week">
                  <Button className="rounded-full bg-[#f6171c] hover:bg-[#c20f14] text-white h-10 px-6 font-semibold">
                    Shop Our Snacks <ArrowRight className="h-4 w-4" />
                  </Button>
                </a>
                <Link to="/contact">
                  <Button variant="outline" className="rounded-full border-black/10 bg-white/70 hover:bg-white text-gray-900 h-10 px-6 font-semibold">
                    Contact Us
                  </Button>
                </Link>
              </div>
            </div>

            <div className="w-full max-w-xs mx-auto lg:max-w-sm lg:ml-auto">
              <div className="overflow-hidden rounded-3xl border border-black/5 shadow-xl bg-white">
                <img
                  src="/home/gnomis-award.jpg"
                  alt="Gnomis — Snacks Brand of the Year, Kenya, Consumer FMCG Awards 2024/2025"
                  width={1200}
                  height={870}
                  className="w-full h-auto block"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── OUR PARTNERS ── */}
      <section id="our-partners" style={{ scrollMarginTop: 72 }} aria-label="Our Partners" className="cv-auto py-5 sm:py-6 bg-[#f5efe2]">
        <div className="container mx-auto px-4">
          <div className="text-center mb-3">
            <div className="flex items-center justify-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[color:var(--olive)] font-semibold mb-1">
              <BadgeCheck className="h-3.5 w-3.5" /> Where to Find Us
            </div>
            <h2 className="hero-h text-2xl sm:text-3xl font-semibold text-gray-900">Our Partners</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3">
            {PARTNERS.map((p) => (
              <div
                key={p.src}
                className="h-14 sm:h-16 rounded-xl bg-white border border-black/5 shadow-sm hover:shadow-md transition-shadow overflow-hidden p-2 box-border"
              >
                <img src={p.src} alt={p.name} title={p.name} className="block h-full w-full object-contain" loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BLOGS ── */}
      <section id="blog-posts" aria-label="Latest Blog Posts" className="cv-auto py-7 sm:py-12 bg-[#fbf6ea]">
        <div className="container mx-auto px-4">
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[color:var(--olive)] font-semibold mb-1">
                <FileText className="h-3.5 w-3.5" /> From Our Kitchen
              </div>
              <h2 className="hero-h text-2xl sm:text-3xl font-semibold text-gray-900">Latest Articles</h2>
            </div>
            <Link to="/blogs" className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--olive)] hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {blogsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-hidden="true">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="rounded-3xl bg-white/60 border border-black/5 animate-pulse overflow-hidden">
                  <div className="h-44 bg-[#e8e0d0]" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 bg-[#e8e0d0] rounded w-3/4" />
                    <div className="h-3 bg-[#e8e0d0] rounded w-full" />
                    <div className="h-3 bg-[#e8e0d0] rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : blogsError ? (
            <div className="text-center py-10 text-gray-500">Failed to load articles</div>
          ) : publicBlogs && publicBlogs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicBlogs.map((blog: any) => (
                <Link
                  key={blog.id}
                  to={`/blog/${toBlogSlug(blog.title, blog.id)}`}
                  className="group rounded-3xl bg-white border border-black/5 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden block"
                >
                  <div className="h-36 sm:h-44 bg-[#f5efe2] overflow-hidden">
                    {blog.featuredImage ? (
                      <img
                        src={optimizedImageUrl(blog.featuredImage, 600)}
                        alt={blog.title || "Article"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[color:var(--olive)]/40">
                        <FileText className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] uppercase tracking-widest text-[color:var(--olive)] font-semibold mb-1">
                      {blog.createdAt ? new Date(blog.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : ""}
                    </p>
                    <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug group-hover:text-[color:var(--olive)] transition-colors">
                      {blog.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-gray-500 line-clamp-2">
                      {blog.excerpt || (blog.content ? blog.content.replace(/<[^>]*>/g, "").slice(0, 120) : "")}
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--olive)]">
                      Read more <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-gray-500">No articles available</div>
          )}

          <div className="mt-5 sm:hidden text-center">
            <Link to="/blogs" className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--olive)] hover:underline">
              View all articles <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="cv-auto py-8 sm:py-14 bg-[color:var(--olive)] text-white" aria-label="Call to Action">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-white/15 mb-4">
            <Leaf className="h-6 w-6" />
          </div>
          <h2 className="hero-h text-2xl sm:text-3xl font-semibold mb-6">Ready to Order or Partner?</h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="tel:+254725606061">
              <Button size="default" className="w-full sm:w-auto bg-white text-[color:var(--olive)] hover:bg-white/90 font-semibold rounded-full px-7">
                <Phone className="mr-2 h-4 w-4" />
                Call Us: +254 725 606 061
              </Button>
            </a>
            <Link to="/trade">
              <Button size="default" variant="outline" className="w-full sm:w-auto border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white font-semibold rounded-full px-7">
                <ArrowRight className="mr-2 h-4 w-4" />
                Partner with Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <Footer />
    </div>
  );
});

Home.displayName = 'Home';

export default Home;