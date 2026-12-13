import { Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import { UserProvider } from "@/contexts/UserContext";
import { PageLoader } from "@/components/ui/page-loader";
import { createLazyComponent } from "@/components/LazyWrapper";
import { resourcePreloader, CRITICAL_IMAGES, CRITICAL_ROUTES } from "@/services/preloader";
import FloatingContactButtons from "@/components/FloatingContactButtons";
import PerformanceMonitor from "@/components/PerformanceMonitor";
import { DevTools } from "@/components/DevTools";
import { apiService } from "@/services/api";

// Lazy load all pages with optimized loading states
const Home = createLazyComponent(() => import("./pages/Home"), "Loading home...", true);
const Category = createLazyComponent(() => import("./pages/Category"), "Loading category...");
const Product = createLazyComponent(() => import("./pages/Product"), "Loading product...");
const Cart = createLazyComponent(() => import("./pages/Cart"), "Loading cart...");
const Checkout = createLazyComponent(() => import("./pages/Checkout"), "Loading checkout...");
const Contact = createLazyComponent(() => import("./pages/Contact"), "Loading contact...");
const Trade = createLazyComponent(() => import("./pages/Trade"), "Loading...");
const Account = createLazyComponent(() => import("./pages/Account"), "Loading account...");
const Orders = createLazyComponent(() => import("./pages/Orders"), "Loading orders...");
const Offers = createLazyComponent(() => import("./pages/Offers"), "Loading offers...");
const Featured = createLazyComponent(() => import("./pages/Featured"), "Loading featured products...");
const Brands = createLazyComponent(() => import("./pages/Brands"), "Loading brands...");
const Origin = createLazyComponent(() => import("./pages/Origin"), "Loading origins...");
const Sitemap = createLazyComponent(() => import("./pages/Sitemap"), "Loading...");
const BlogDetail = createLazyComponent(() => import("./pages/BlogDetail"), "Loading blog...");
const Blogs = createLazyComponent(() => import("./pages/Blogs"), "Loading blogs...");
const NotFound = createLazyComponent(() => import("./pages/NotFound"), "Loading...");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 15 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});

// Kick off critical API fetches immediately at module load, in parallel with the
// lazy route chunks downloading. Query keys/staleTime match the hooks in useApi.ts,
// so when the page mounts the data is already in the cache (no fetch waterfall).
queryClient.prefetchQuery({
  queryKey: ["categories"],
  queryFn: () => apiService.getCategories(),
  staleTime: 10 * 60 * 1000,
});
if (window.location.pathname === "/") {
  queryClient.prefetchQuery({
    queryKey: ["featured-products"],
    queryFn: () => apiService.getFeaturedProducts(),
    staleTime: 5 * 60 * 1000,
  });
  queryClient.prefetchQuery({
    queryKey: ["products"],
    queryFn: () => apiService.getProducts(),
    staleTime: 5 * 60 * 1000,
  });
  queryClient.prefetchQuery({
    queryKey: ["slider-images"],
    queryFn: () => apiService.getSliderImages(),
    staleTime: 5 * 60 * 1000,
  });
}

// Component to handle login redirects
const LoginRedirect = () => {
  useEffect(() => {
    // Replace the current history entry to prevent back button issues
    window.history.replaceState({}, '', '/');
    // Clear any potential cached redirects
    localStorage.removeItem('redirectToLogin');
    sessionStorage.removeItem('redirectToLogin');
  }, []);
  
  return <Navigate to="/" replace />;
};

const App = () => {
  useEffect(() => {
    // Preload critical resources
    resourcePreloader.preloadImages(CRITICAL_IMAGES);
    resourcePreloader.preloadCriticalRoutes();
    
    // Clear any potential cached redirects to login
    if (window.location.pathname === '/login') {
      window.history.replaceState({}, '', '/');
      window.location.reload();
    }
    
    // Clear any potential cached redirect flags
    localStorage.removeItem('redirectToLogin');
    sessionStorage.removeItem('redirectToLogin');
    
    // Debug information
    console.log('App initialized. Current path:', window.location.pathname);
    if (window.location.pathname === '/login') {
      console.log('Redirecting from /login to /');
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <UserProvider>
          <CartProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/category/:category" element={<Category />} />
                <Route path="/product/:slug" element={<Product />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/trade" element={<Trade />} />
                <Route path="/account" element={<Account />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/offers" element={<Offers />} />
                <Route path="/featured" element={<Featured />} />
                <Route path="/brands/:brandName" element={<Brands />} />
                <Route path="/brands" element={<Brands />} />
                <Route path="/origin/:country" element={<Origin />} />
                <Route path="/origin" element={<Origin />} />
                <Route path="/sitemap.xml" element={<Sitemap />} />
                <Route path="/blogs" element={<Blogs />} />
                <Route path="/blog/:slug" element={<BlogDetail />} />
                {/* Redirect /login to home page to fix refresh issue */}
                <Route path="/login" element={<LoginRedirect />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              <FloatingContactButtons />
              {import.meta.env.DEV && <PerformanceMonitor showMetrics={true} />}
              {import.meta.env.DEV && <DevTools />}
            </BrowserRouter>
          </CartProvider>
        </UserProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
