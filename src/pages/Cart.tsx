import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { ArrowLeft, ArrowRight, ShoppingBag, Trash2, Minus, Plus, Check } from "lucide-react";

const money = (n: number) =>
  `KES ${n.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Cart = () => {
  const navigate = useNavigate();
  const { cartItems, updateQuantity, removeItem, clearCart } = useCart();
  const { toast } = useToast();

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const originalTotal = cartItems.reduce((sum, item) => sum + (item.originalPrice || item.price) * item.quantity, 0);
  const savings = originalTotal - subtotal;
  const total = subtotal;
  const itemCount = cartItems.reduce((n, i) => n + i.quantity, 0);

  const handleQuantityChange = (id: string, change: number) => {
    const item = cartItems.find((i) => i.id === id);
    if (item) {
      const newQty = item.quantity + change;
      if (newQty >= 1) updateQuantity(id, newQty);
    }
  };

  const handleRemoveItem = (id: string) => {
    removeItem(id);
    toast({ title: "Item removed", description: "Item has been removed from your cart." });
  };

  const handleClearCart = () => {
    clearCart();
    toast({ title: "Cart cleared", description: "All items have been removed from your cart." });
  };

  const handleCheckout = () => navigate("/checkout");

  const helmet = (
    <Helmet>
      <title>Your Cart | Gnomis Quality Products</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );

  /* ── Empty state ── */
  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#fbf6ea]">
        {helmet}
        <Navigation />
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#f6171c]/10 flex items-center justify-center mb-5">
            <ShoppingBag className="h-10 w-10 sm:h-12 sm:w-12 text-[#f6171c]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">Your cart is empty</h1>
          <p className="text-muted-foreground mb-8 max-w-xs text-sm sm:text-base">
            Crunch, pop and savor — add some Gnomis snacks to get started.
          </p>
          <Link to="/category/snacks">
            <Button size="lg" className="bg-[#f6171c] hover:bg-[#c20f14] text-white rounded-full px-8 h-12">
              Browse Our Snacks
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const SummaryContent = () => (
    <div className="space-y-4">
      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
          <span className="tabular-nums">{money(originalTotal)}</span>
        </div>
        {savings > 0 && (
          <div className="flex justify-between text-[#0a8a04] font-medium">
            <span>Item savings</span>
            <span className="tabular-nums">−{money(savings)}</span>
          </div>
        )}
      </div>

      <Separator />

      <div className="flex justify-between items-center">
        <span className="font-bold text-gray-900 text-lg">Total</span>
        <span className="font-extrabold text-[#f6171c] text-2xl tabular-nums">{money(total)}</span>
      </div>

      <Button
        onClick={handleCheckout}
        size="lg"
        className="hidden lg:flex w-full bg-[#f6171c] hover:bg-[#c20f14] text-white font-semibold rounded-xl h-12 text-base"
      >
        Proceed to Checkout
        <ArrowRight className="h-4 w-4 ml-2" />
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fbf6ea] pb-[88px] lg:pb-0">
      {helmet}
      <Navigation />

      {/* Header */}
      <section className="hero-wrap border-b border-black/5">
        <div className="container mx-auto px-4 max-w-6xl py-3 sm:py-8">
          <Link
            to="/category/snacks"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-[#f6171c] mb-1 sm:mb-2 py-1 touch-manipulation"
          >
            <ArrowLeft className="h-4 w-4" /> Continue shopping
          </Link>
          <div className="flex items-center sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-4xl font-extrabold text-gray-900 leading-tight">Your Cart</h1>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                {itemCount} {itemCount === 1 ? "item" : "items"} ready to order
              </p>
            </div>
            <ol className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold">
              <li className="flex items-center gap-1 text-[#f6171c]">
                <span className="w-4 h-4 rounded-full bg-[#f6171c] text-white text-[10px] flex items-center justify-center">1</span>Cart
              </li>
              <li className="w-5 sm:w-8 h-px bg-gray-300" />
              <li className="flex items-center gap-1 text-gray-400">
                <span className="w-4 h-4 rounded-full bg-gray-300 text-white text-[10px] flex items-center justify-center">2</span>Details
              </li>
              <li className="w-5 sm:w-8 h-px bg-gray-300" />
              <li className="flex items-center gap-1 text-gray-400">
                <Check className="h-3.5 w-3.5" />Done
              </li>
            </ol>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-6 lg:pb-12 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 lg:gap-8">
          {/* Items */}
          <div className="lg:col-span-3 space-y-3">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3 sm:p-4 flex gap-3 sm:gap-4 shadow-sm border border-black/[0.05]"
              >
                <div className="w-[84px] h-[84px] sm:w-28 sm:h-28 rounded-xl bg-gradient-to-b from-[#fffdf8] to-[#f6efe0] border border-black/5 shrink-0 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    width={112}
                    height={112}
                    className="w-full h-full object-contain mix-blend-multiply p-2"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 leading-snug line-clamp-2 text-sm sm:text-base">{item.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[11px] text-gray-600 bg-[#f6171c]/10 text-[#c20f14] px-2 py-0.5 rounded-full capitalize">
                          {(() => {
                            const c = typeof item.category === "string" ? item.category : item.category?.name || "Snacks";
                            return c.toLowerCase() === "snacks" ? "Our Products" : c;
                          })()}
                        </span>
                        {!item.inStock && <Badge variant="destructive" className="text-[11px] py-0">Out of Stock</Badge>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-gray-400 hover:text-red-500 active:text-red-600 transition-colors shrink-0 p-2 -mt-1 -mr-1 rounded-xl touch-manipulation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center h-10 rounded-full border border-gray-300 bg-white px-0.5">
                      <button
                        onClick={() => handleQuantityChange(item.id, -1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="h-9 w-9 grid place-items-center rounded-full hover:bg-gray-100 disabled:opacity-30 transition touch-manipulation"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(item.id, 1)}
                        aria-label="Increase quantity"
                        className="h-9 w-9 grid place-items-center rounded-full hover:bg-gray-100 transition touch-manipulation"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-gray-900 text-sm sm:text-base leading-none tabular-nums">
                        {money(item.price * item.quantity)}
                      </div>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <div className="text-[11px] text-muted-foreground line-through mt-1 tabular-nums">
                          {money(item.originalPrice * item.quantity)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={handleClearCart}
              className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 hover:text-red-500 transition-colors py-2 touch-manipulation"
            >
              <Trash2 className="h-4 w-4" /> Clear cart
            </button>
          </div>

          {/* Summary */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-black/[0.05] lg:sticky lg:top-24 overflow-hidden">
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">Order summary</h2>
              </div>
              <div className="px-4 sm:px-6 py-4 sm:py-5">
                <SummaryContent />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {/* Mobile sticky checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between px-4 py-3 gap-4">
          <div className="min-w-0">
            <div className="text-[11px] text-muted-foreground">Total · {itemCount} {itemCount === 1 ? "item" : "items"}</div>
            <div className="text-lg font-extrabold text-[#f6171c] leading-tight tabular-nums">{money(total)}</div>
          </div>
          <Button
            onClick={handleCheckout}
            className="bg-[#f6171c] hover:bg-[#c20f14] active:scale-95 text-white rounded-xl px-6 h-12 font-semibold text-sm shrink-0 touch-manipulation transition"
          >
            Checkout
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
