import { Link, useLocation, useNavigate } from "react-router-dom";
import { CartSidebar } from "@/components/ui/cart-sidebar";
import { useCart } from "@/contexts/CartContext";
import { useUser } from "@/contexts/UserContext";
import { useCategories, useSearchProductsDebounced, useSubCategories } from "@/hooks/useApi";
import { formatPrice } from "@/data/products";
import { productSlug } from "@/lib/utils";
import {
  MapPin,
  Search,
  Menu,
  X,
  ShoppingCart,
  Phone,
  User,
  LogOut,
  Package,
} from "lucide-react";
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from "react";

// Auth modals pull in the lottie animation library (~300 kB), so load them only when first opened
const LoginModal = lazy(() => import("@/components/auth/LoginModal").then((m) => ({ default: m.LoginModal })));
const RegisterModal = lazy(() => import("@/components/auth/RegisterModal").then((m) => ({ default: m.RegisterModal })));

const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { cartItems, updateQuantity, removeItem } = useCart();

  const { user, isAuthenticated, logout } = useUser();

  const { data: apiCategoriesData, loading: categoriesLoading } = useCategories();
  const apiCategories: any[] = (apiCategoriesData as any[] | null) ?? [];

  const { data: allSubcategoriesData } = useSubCategories();
  const allSubcategories: any[] = (allSubcategoriesData as any[] | null) ?? [];

  const { data: searchSuggestions = [], loading: suggestionsLoading } = useSearchProductsDebounced(searchQuery, 200) as {
    data: any[] | null;
    loading: boolean;
    error?: string | null;
  };

  const getSubcategoriesForCategory = (categoryName: string, categoryId?: number) => {
    if (categoryId && allSubcategories) {
      const apiSubcategories = allSubcategories
        .filter((sub: any) => sub.categoryId === categoryId && sub.isActive)
        .map((sub: any) => ({
          name: sub.name,
          path: `/category/${sub.name.toLowerCase().replace(/\s+/g, "-")}`,
        }));
      if (apiSubcategories.length > 0) return apiSubcategories;
    }
    const staticSubcategories: Record<string, Array<{ name: string; path: string }>> = {
      Wine: [
        { name: "Red Wine", path: "/category/red-wine" },
        { name: "Champagne", path: "/category/champagne" },
        { name: "White Wine", path: "/category/white-wine" },
        { name: "Rose", path: "/category/rose" },
        { name: "Sparkling", path: "/category/sparkling" },
      ],
      More: [
        { name: "Mixers", path: "/category/mixers" },
        { name: "Convenience Store", path: "/category/convenience" },
      ],
    };
    return staticSubcategories[categoryName] ?? null;
  };

  const categories = useMemo(() => {
    const baseCategories = [{ name: "Home", path: "/", icon: "🏠", id: undefined }];
    const apiCategoriesList = (apiCategories || [])
      .slice()
      .sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
      .map((category) => {
        const subcategories = getSubcategoriesForCategory(category.name, category.id);
        return {
          name: category.name,
          path: `/category/${category.name.toLowerCase()}`,
          icon: getCategoryIcon(category.name),
          id: category.id,
          subcategories: subcategories || undefined,
        };
      })
      .filter(Boolean);
    const fallbackCategories = [
      { name: "Beer", path: "/category/beer", icon: "🍺", id: undefined },
      { name: "Wine", path: "/category/wine", icon: "🍷", id: undefined, subcategories: getSubcategoriesForCategory("Wine") },
      { name: "More", path: "/category/more", icon: "🍹", id: undefined, subcategories: getSubcategoriesForCategory("More") },
    ];
    return [...baseCategories, ...(apiCategoriesList.length > 0 ? apiCategoriesList : fallbackCategories)];
  }, [apiCategories, allSubcategories]);

  function getCategoryIcon(categoryName: string): string {
    const name = categoryName.toLowerCase();
    if (name.includes("wine")) return "🍷";
    if (name.includes("beer")) return "🍺";
    if (name.includes("spirit") || name.includes("whiskey") || name.includes("vodka") || name.includes("gin")) return "🥃";
    if (name.includes("champagne") || name.includes("sparkling")) return "🥂";
    if (name.includes("cocktail")) return "🍹";
    if (name.includes("liqueur")) return "🍸";
    return "🍷";
  }

  const isActiveCategory = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setShowSuggestions(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setShowSuggestions(value.length > 0);
    setSelectedSuggestionIndex(-1);
  };

  const getProductPrice = (p: any): { price: number; originalPrice: number | null } => {
    const skus = p?.skus;
    if (Array.isArray(skus) && skus.length > 0) {
      const first = skus[0];
      return {
        price: Number(first.price) || 0,
        originalPrice:
          first.originalPrice && Number(first.originalPrice) > Number(first.price)
            ? Number(first.originalPrice)
            : null,
      };
    }
    return { price: Number(p?.price) || 0, originalPrice: null };
  };

  const getProductHrefFromSuggestion = (p: any): string | null => {
    const rawId = p?.id ?? p?.productId ?? 0;
    const id = Number(rawId);
    const name = p?.name ?? p?.title ?? p?.productName ?? "product";
    if (!Number.isFinite(id) || id <= 0) return null;
    if (!name || typeof name !== "string") return null;
    return `/product/${productSlug({ id, name })}`;
  };

  const handleSuggestionClick = (product: any) => {
    const href = getProductHrefFromSuggestion(product);
    if (!href) return;
    navigate(href);
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const handleBrandClick = (brand: string) => {
    navigate(`/brands/${encodeURIComponent(brand)}`);
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const uniqueBrands = useMemo(() => {
    if (!searchSuggestions || searchSuggestions.length === 0 || !searchQuery) return [];
    const brands = new Set<string>();
    const lowerQuery = searchQuery.toLowerCase();
    searchSuggestions.forEach((product: any) => {
      if (product.brand && product.brand.toLowerCase().includes(lowerQuery)) {
        brands.add(product.brand);
      }
    });
    return Array.from(brands).slice(0, 5);
  }, [searchSuggestions, searchQuery]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || searchSuggestions.length === 0) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedSuggestionIndex((prev) => (prev < searchSuggestions.length - 1 ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : searchSuggestions.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedSuggestionIndex >= 0 && selectedSuggestionIndex < searchSuggestions.length) {
          handleSuggestionClick(searchSuggestions[selectedSuggestionIndex]);
        } else {
          handleSearch(e);
        }
        break;
      case "Escape":
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
        break;
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest("[data-search-suggestions]") && !target.closest("[data-search-form]")) {
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleViewBlogs = () => navigate("/blogs");

  // Display labels for nav items whose names come from the API
  const navLabel = (name: string) => (name.trim().toLowerCase() === "snacks" ? "Our Products" : name);

  // Desktop nav link style: pill buttons; the active page is a solid white pill with red text
  const desktopLinkCls = (active: boolean) =>
    `relative px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-200 before:content-[''] before:absolute before:-left-[4px] before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-white/50 first:before:hidden ${
      active
        ? "bg-white text-[#f6171c] shadow-md"
        : "text-white hover:bg-white/20 hover:-translate-y-0.5"
    }`;

  /* ─────────────────────────── Search dropdown (shared) ──────────────────────────── */
  const SearchDropdown = () =>
    showSuggestions && searchQuery.length > 0 ? (
      <div
        data-search-suggestions
        className="absolute top-full left-0 right-0 mt-1 bg-white border border-black/8 rounded-2xl shadow-2xl z-50 max-h-80 overflow-y-auto"
      >
        {suggestionsLoading ? (
          <div className="p-4 flex items-center justify-center gap-2 text-gray-400">
            <span className="h-4 w-4 rounded-full border-2 border-gray-300 border-t-wine animate-spin inline-block" />
            Searching…
          </div>
        ) : uniqueBrands.length > 0 || searchSuggestions.length > 0 ? (
          <div className="py-2">
            {uniqueBrands.length > 0 && (
              <>
                <div className="px-4 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Brands</div>
                {uniqueBrands.map((brand) => (
                  <button
                    key={brand}
                    onClick={() => handleBrandClick(brand)}
                    className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#f5efe2] transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#f6171c]/10 grid place-items-center shrink-0">
                      <span className="text-[#f6171c] font-bold text-xs">{brand.charAt(0)}</span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{brand}</div>
                      <div className="text-[10px] text-gray-400">View all {brand} products</div>
                    </div>
                  </button>
                ))}
                <div className="border-t border-gray-100 my-1" />
              </>
            )}
            {searchSuggestions.length > 0 && (
              <>
                {uniqueBrands.length > 0 && (
                  <div className="px-4 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Products</div>
                )}
                {(searchSuggestions as any[]).slice(0, 8).map((product, index) => {
                  const href = getProductHrefFromSuggestion(product);
                  if (!href) return null;
                  const { price, originalPrice } = getProductPrice(product);
                  return (
                    <Link
                      key={product.id ?? index}
                      to={href}
                      onClick={() => handleSuggestionClick(product)}
                      className={`flex items-center gap-3 px-4 py-2.5 hover:bg-[#f5efe2] transition-colors ${
                        index === selectedSuggestionIndex ? "bg-[#f5efe2]" : ""
                      }`}
                    >
                      <img
                        src={product.image || "/placeholder-product.jpg"}
                        alt={product.name}
                        className="w-10 h-10 object-contain rounded-lg border border-black/5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{product.name}</div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#f6171c]">KES {formatPrice(price)}</span>
                          {originalPrice && (
                            <span className="text-[10px] text-gray-400 line-through">KES {formatPrice(originalPrice)}</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-gray-400 text-sm">No results for "{searchQuery}"</div>
        )}
      </div>
    ) : null;

  return (
    <>
      {/* ── MAIN NAV ── */}
      <nav className="bg-[#f6171c] border-b border-white/10 shadow-md sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4">

          {/* Desktop: single row */}
          <div className="hidden md:flex items-center gap-3 py-1.5">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 mr-3">
              <div className="h-14 w-14 rounded-xl overflow-hidden bg-white/15 border border-white/20 p-0.5">
                <img src="/logo-sm.png" alt="Gnomis Quality Products" className="h-full w-full object-contain" width="64" height="64" />
              </div>
              <div className="leading-tight">
                <div className="text-xl leading-tight font-extrabold text-white tracking-tight whitespace-nowrap">Gnomis Quality Products</div>
                <div className="text-[13px] text-[#10b306] uppercase tracking-widest font-bold whitespace-nowrap">
                  Where Crunch Meets Happiness
                </div>
                <div className="flex items-center gap-1.5 text-[15px] leading-tight font-bold text-white whitespace-nowrap">
                  <Phone className="h-4 w-4" /> +254 725 606 061
                </div>
              </div>
            </Link>

            {/* Category links */}
            <div className="flex items-center justify-end gap-2 flex-1 overflow-x-auto scrollbar-hide py-1.5 px-1">
              {categories.map((cat) => (
                <Link
                  key={cat.path}
                  to={cat.path}
                  className={desktopLinkCls(isActiveCategory(cat.path))}
                >
                  {navLabel(cat.name)}
                </Link>
              ))}
              <button
                onClick={handleViewBlogs}
                className={desktopLinkCls(location.pathname.startsWith("/blog"))}
              >
                Blogs
              </button>
              <Link
                to="/trade"
                className={desktopLinkCls(location.pathname === "/trade")}
              >
                Partner with Us
              </Link>
              <Link
                to="/contact"
                className={desktopLinkCls(location.pathname === "/contact")}
              >
                Contact Us
              </Link>
            </div>

            {/* User + cart */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Cart */}
              <Link
                to="/cart"
                className="relative h-9 w-9 rounded-full bg-white/15 border border-white/20 grid place-items-center hover:bg-white/25 transition"
                aria-label="Cart"
              >
                <ShoppingCart className="h-4 w-4 text-white" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                    {cartItems.length}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Mobile: logo + actions */}
          <div className="md:hidden flex items-center justify-between gap-2 py-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg overflow-hidden bg-white/15 border border-white/20 p-0.5">
                <img src="/logo-sm.png" alt="Gnomis Quality Products" className="h-full w-full object-contain" width="64" height="64" />
              </div>
              <span className="text-base font-extrabold text-white tracking-tight">Gnomis Quality Products</span>
            </Link>
            <div className="flex items-center gap-2">
              <CartSidebar items={cartItems} onUpdateQuantity={updateQuantity} onRemoveItem={removeItem} />
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="h-9 w-9 rounded-full bg-white/15 border border-white/20 grid place-items-center hover:bg-white/25 transition"
                aria-label="Open menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5 text-white" /> : <Menu className="h-5 w-5 text-white" />}
              </button>
            </div>
          </div>

          {/* Mobile: category chips */}
          <div className="md:hidden flex gap-1.5 overflow-x-auto scrollbar-hide pb-2">
            {categories.map((cat) => (
              <Link
                key={cat.path}
                to={cat.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                  isActiveCategory(cat.path)
                    ? "bg-white text-[#f6171c] border-white"
                    : "bg-white/10 border-white/20 text-white/90 hover:bg-white/20"
                }`}
              >
                {navLabel(cat.name)}
              </Link>
            ))}
            <button
              onClick={handleViewBlogs}
              className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border bg-white/10 border-white/20 text-white/90 hover:bg-white/20 transition"
            >
              Blogs
            </button>
            <Link
              to="/trade"
              className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border bg-white/10 border-white/20 text-white/90 hover:bg-white/20 transition"
            >
              Partner with Us
            </Link>
            <Link
              to="/contact"
              className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border bg-white/10 border-white/20 text-white/90 hover:bg-white/20 transition"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile slide-in menu */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="bg-[#f6171c] w-72 h-full p-5 flex flex-col gap-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-2">
                <img src="/logo-sm.png" alt="Gnomis Quality Products" className="h-8 w-8 object-contain" width="32" height="32" />
                <span className="font-extrabold text-white text-sm">Gnomis Quality Products</span>
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="h-8 w-8 rounded-full bg-white/15 border border-white/20 grid place-items-center"
              >
                <X className="h-4 w-4 text-white" />
              </button>
            </div>

            {/* Category links */}
            <div className="flex flex-col gap-0.5 pt-2 border-t border-white/20">
              {categories.map((cat) => (
                <Link
                  key={cat.path}
                  to={cat.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActiveCategory(cat.path) ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {navLabel(cat.name)}
                </Link>
              ))}
              <button
                onClick={() => { handleViewBlogs(); setIsMobileMenuOpen(false); }}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white text-left transition"
              >
                Blogs
              </button>
              <Link
                to="/trade"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white transition"
              >
                Partner with Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white transition"
              >
                Contact Us
              </Link>
            </div>

            {/* Footer info */}
            <div className="mt-auto pt-4 border-t border-white/20 space-y-3">
              <a href="tel:+254725606061" className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition">
                <Phone className="h-4 w-4" /> +254 725 606 061
              </a>
              <div className="flex items-center gap-2 text-sm text-white/60">
                <MapPin className="h-4 w-4" /> Nairobi, Kenya
              </div>
              {isAuthenticated ? (
                <>
                  <Link
                    to="/orders"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition"
                  >
                    <Package className="h-4 w-4" /> My Orders
                  </Link>
                  <button
                    onClick={() => { logout(); setIsMobileMenuOpen(false); }}
                    className="flex items-center gap-2 text-sm text-red-300 hover:text-red-200 transition"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setIsLoginModalOpen(true); setIsMobileMenuOpen(false); }}
                  className="flex items-center gap-2 text-sm font-semibold text-white"
                >
                  <User className="h-4 w-4" /> Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Auth Modals (lazy) */}
      {(isLoginModalOpen || isRegisterModalOpen) && (
        <Suspense fallback={null}>
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onSwitchToRegister={() => {
            setIsLoginModalOpen(false);
            setIsRegisterModalOpen(true);
          }}
        />
        <RegisterModal
          isOpen={isRegisterModalOpen}
          onClose={() => setIsRegisterModalOpen(false)}
          onSwitchToLogin={() => {
            setIsRegisterModalOpen(false);
            setIsLoginModalOpen(true);
          }}
        />
        </Suspense>
      )}
    </>
  );
};

export default Navigation;
