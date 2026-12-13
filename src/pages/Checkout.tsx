import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { useCart } from "@/contexts/CartContext";
import { useUser } from "@/contexts/UserContext";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import {
  Truck,
  Lock,
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  MapPin,
  ShoppingBag,
} from "lucide-react";

const Checkout = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { cartItems, clearCart } = useCart();
  const { user, isAuthenticated, addLoyaltyPoints, createOrder } = useUser();

  const [isProcessing, setIsProcessing] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [summaryOpen, setSummaryOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: user ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() : "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address
      ? `${user.address.street}, ${user.address.city}, ${user.address.state} ${user.address.zipCode}`
      : "",
    instructions: "",
  });

  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      name: prev.name?.trim()
        ? prev.name
        : [user.firstName, user.lastName].filter(Boolean).join(" ").trim(),
      email: prev.email?.trim() ? prev.email : user.email || "",
      phone: prev.phone?.trim() ? prev.phone : user.phone || "",
      address: prev.address?.trim()
        ? prev.address
        : user.address
        ? `${user.address.street}, ${user.address.city}, ${user.address.state} ${user.address.zipCode}`
        : "",
    }));
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const isFormValid = () =>
    formData.name.trim() &&
    formData.email.trim() &&
    /\S+@\S+\.\S+/.test(formData.email) &&
    formData.phone.trim() &&
    formData.address.trim();

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.email.trim()) errors.email = "Email address is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = "Please enter a valid email";
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    if (!formData.address.trim()) errors.address = "Address is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const calculateSubtotal = () =>
    cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

  const calculateDeliveryFee = () => 0;

  const calculateTotal = () => calculateSubtotal() + calculateDeliveryFee();

  useEffect(() => {
    if (cartItems.length === 0) navigate("/cart");
  }, [cartItems.length, navigate]);

  const buildOrderData = (method: string) => ({
    customerName: formData.name,
    customerEmail: formData.email,
    customerPhone: formData.phone,
    items: [...cartItems].map((item) => ({
      productId: parseInt(item.id),
      quantity: item.quantity,
      price: item.price,
    })),
    subtotal: calculateSubtotal(),
    tax: 0,
    shipping: calculateDeliveryFee(),
    total: calculateTotal(),
    shippingAddress: formData.address,
    billingAddress: formData.address,
    notes: formData.instructions,
    paymentMethod: method,
  });

  const processOrder = async (method: string) => {
    setIsProcessing(true);
    try {
      if (!cartItems || cartItems.length === 0) {
        toast({ title: "Cart is empty", description: "Please add items before placing an order.", variant: "destructive" });
        return;
      }
      const orderData = buildOrderData(method);
      if (!orderData.items.length) {
        toast({ title: "Order Error", description: "No items found in order. Please try again.", variant: "destructive" });
        return;
      }
      const orderResponse = await createOrder(orderData);
      if (orderResponse) {
        if (isAuthenticated && user) {
          const pts = Math.floor(calculateSubtotal());
          addLoyaltyPoints(pts);
          toast({
            title: "Order Placed!",
            description: `Order #${orderResponse.orderNumber} received. We will contact you shortly. You earned ${pts} loyalty points!`,
          });
        } else {
          toast({
            title: "Order Placed!",
            description: `Order #${orderResponse.orderNumber} received. We will contact you shortly.`,
          });
        }
        clearCart();
        navigate("/");
      } else {
        toast({ title: "Order Failed", description: "There was an error creating your order. Please try again.", variant: "destructive" });
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast({
        title: "Order Failed",
        description: `Error: ${error.message || "Unknown error"}. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validateForm()) {
      toast({ title: "Complete all required fields", description: "Fill in name, email, phone, and address to continue.", variant: "destructive" });
      return;
    }
    processOrder("cash_on_delivery");
  };

  const subtotal = calculateSubtotal();
  const total = calculateTotal();
  const itemCount = cartItems.reduce((n, i) => n + i.quantity, 0);
  const money = (n: number) =>
    `KES ${n.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  /* ── Empty state ── */
  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#fbf6ea]">
        <Navigation />
        <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
          <div className="w-20 h-20 rounded-full bg-[#f6171c]/10 flex items-center justify-center mb-5">
            <ShoppingBag className="h-10 w-10 text-[#f6171c]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h1>
          <p className="text-muted-foreground mb-7">Add some Gnomis snacks before checking out.</p>
          <Button onClick={() => navigate("/category/snacks")} className="bg-[#f6171c] hover:bg-[#c20f14] text-white rounded-full px-8">
            Browse Our Snacks
          </Button>
        </div>
      </div>
    );
  }

  const fieldCls = (err?: string) =>
    `h-12 rounded-xl border-gray-200 bg-white text-base sm:text-sm focus-visible:ring-[#f6171c]/40 focus-visible:border-[#f6171c] ${err ? "border-red-400 bg-red-50" : ""}`;

  const FieldError = ({ msg }: { msg?: string }) =>
    msg ? (
      <p className="text-xs text-red-500 flex items-center gap-1">
        <AlertCircle className="h-3 w-3" />
        {msg}
      </p>
    ) : null;

  const payLabel = isProcessing ? (
    <>
      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
      Placing order...
    </>
  ) : (
    <>
      <ShoppingBag className="h-4 w-4 mr-2" />
      Place Order · {money(total)}
    </>
  );

  const SummaryInner = () => (
    <div className="space-y-4">
      <div className="space-y-3 max-h-[260px] lg:max-h-[320px] overflow-y-auto pr-1">
        {cartItems.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            <div className="relative h-14 w-14 rounded-xl bg-[#fbf6ea] border border-black/5 shrink-0">
              <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
              <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#f6171c] text-white text-[10px] font-bold flex items-center justify-center">
                {item.quantity}
              </span>
            </div>
            <p className="flex-1 min-w-0 text-sm font-medium text-gray-900 line-clamp-2 leading-snug">{item.name}</p>
            <p className="text-sm font-semibold text-gray-900 shrink-0 tabular-nums">{money(item.price * item.quantity)}</p>
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
          <span className="tabular-nums">{money(subtotal)}</span>
        </div>
      </div>

      <Separator />

      <div className="flex justify-between items-center">
        <span className="font-bold text-gray-900">Total</span>
        <span className="font-extrabold text-[#f6171c] text-2xl tabular-nums">{money(total)}</span>
      </div>

      <Button
        onClick={() => handleSubmit()}
        disabled={isProcessing || !isFormValid()}
        className="hidden lg:flex w-full bg-[#f6171c] hover:bg-[#c20f14] text-white font-semibold rounded-xl h-12 text-base disabled:opacity-50"
        size="lg"
      >
        {payLabel}
      </Button>

      {!isFormValid() && !isProcessing && (
        <p className="hidden lg:block text-xs text-red-500 text-center">Complete name, email, phone and address first</p>
      )}
    </div>
  );

  const SectionHead = ({ n, icon: Icon, title, sub }: { n: number; icon: any; title: string; sub: string }) => (
    <div className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100">
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#f6171c] text-white flex items-center justify-center text-sm font-bold shrink-0">{n}</div>
      <div className="min-w-0">
        <h2 className="font-semibold text-gray-900 leading-tight">{title}</h2>
        <p className="hidden sm:block text-xs text-muted-foreground">{sub}</p>
      </div>
      <Icon className="h-5 w-5 text-[#f6171c]/70 ml-auto shrink-0" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fbf6ea] pb-[88px] lg:pb-0">
      <Helmet>
        <title>Checkout | Gnomis Quality Products</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Navigation />

      {/* Header */}
      <section className="hero-wrap border-b border-black/5">
        <div className="container mx-auto px-4 max-w-6xl py-3 sm:py-8">
          <button
            onClick={() => navigate("/cart")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-[#f6171c] mb-2 touch-manipulation"
          >
            <ArrowLeft className="h-4 w-4" /> Back to cart
          </button>
          <div className="flex items-center sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-4xl font-extrabold text-gray-900 leading-tight">Checkout</h1>
              <p className="hidden sm:block text-sm text-gray-600 mt-0.5">Almost there — just a few details and your snacks are on the way.</p>
            </div>
            <ol className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold">
              <li className="flex items-center gap-1 text-[#0a8a04]"><Check className="h-3.5 w-3.5" />Cart</li>
              <li className="w-5 sm:w-8 h-px bg-gray-300" />
              <li className="flex items-center gap-1 text-[#f6171c]"><span className="w-4 h-4 rounded-full bg-[#f6171c] text-white text-[10px] flex items-center justify-center">2</span>Details</li>
              <li className="w-5 sm:w-8 h-px bg-gray-300" />
              <li className="flex items-center gap-1 text-gray-400"><span className="w-4 h-4 rounded-full bg-gray-300 text-white text-[10px] flex items-center justify-center">3</span>Done</li>
            </ol>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-6 lg:pb-12 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 sm:gap-6 lg:gap-8">

          {/* Mobile summary (collapsible) */}
          <div className="lg:hidden bg-white rounded-2xl shadow-sm border border-black/[0.05] overflow-hidden">
            <button
              onClick={() => setSummaryOpen((o) => !o)}
              className="w-full flex items-center justify-between px-4 py-3.5 touch-manipulation"
              aria-expanded={summaryOpen}
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <ShoppingBag className="h-4 w-4 text-[#f6171c]" />
                {summaryOpen ? "Hide" : "Show"} order summary
                <span className="text-xs font-normal text-muted-foreground">({itemCount})</span>
                {summaryOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </span>
              <span className="font-bold text-[#f6171c] text-sm tabular-nums">{money(total)}</span>
            </button>
            {summaryOpen && (
              <div className="px-4 pb-4 border-t border-gray-100 pt-4">
                <SummaryInner />
              </div>
            )}
          </div>

          {/* Left: form */}
          <div className="lg:col-span-3 space-y-5">
            <div className="bg-white rounded-2xl shadow-sm border border-black/[0.05] overflow-hidden">
              <SectionHead n={1} icon={MapPin} title="Delivery details" sub="Where should we send your order? We'll contact you to confirm." />
              <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-sm font-medium">Full name <span className="text-red-500">*</span></Label>
                  <Input id="name" name="name" autoComplete="name" value={formData.name} onChange={handleInputChange} placeholder="Enter your full name" className={fieldCls(formErrors.name)} />
                  <FieldError msg={formErrors.name} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-sm font-medium">Email <span className="text-red-500">*</span></Label>
                    <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" value={formData.email} onChange={handleInputChange} placeholder="you@example.com" className={fieldCls(formErrors.email)} />
                    <FieldError msg={formErrors.email} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-sm font-medium">Phone <span className="text-red-500">*</span></Label>
                    <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={formData.phone} onChange={handleInputChange} placeholder="07XX XXX XXX" className={fieldCls(formErrors.phone)} />
                    <FieldError msg={formErrors.phone} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address" className="text-sm font-medium">Delivery address <span className="text-red-500">*</span></Label>
                  <Textarea
                    id="address"
                    name="address"
                    autoComplete="street-address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Street, area, city…"
                    rows={2}
                    className={`rounded-xl border-gray-200 bg-white text-base sm:text-sm resize-none focus-visible:ring-[#f6171c]/40 focus-visible:border-[#f6171c] ${formErrors.address ? "border-red-400 bg-red-50" : ""}`}
                  />
                  <FieldError msg={formErrors.address} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="instructions" className="text-sm font-medium text-gray-700">
                    Delivery instructions <span className="text-muted-foreground font-normal">(optional)</span>
                  </Label>
                  <Textarea
                    id="instructions"
                    name="instructions"
                    value={formData.instructions}
                    onChange={handleInputChange}
                    placeholder="E.g. call when outside, gate code…"
                    rows={2}
                    className="rounded-xl border-gray-200 bg-white text-base sm:text-sm resize-none focus-visible:ring-[#f6171c]/40 focus-visible:border-[#f6171c]"
                  />
                </div>
              </form>
            </div>
          </div>

          {/* Right: desktop summary */}
          <div className="hidden lg:block lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-black/[0.05] lg:sticky lg:top-24 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Order summary</h2>
                <button onClick={() => navigate("/cart")} className="text-xs font-semibold text-[#f6171c] hover:text-[#c20f14]">Edit cart</button>
              </div>
              <div className="px-6 py-5">
                <SummaryInner />
                <p className="text-[11px] text-muted-foreground text-center mt-3">By placing this order you agree to our terms and conditions</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {/* Mobile sticky pay bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]">
        <div className="px-4 py-3">
          {!isFormValid() && !isProcessing && (
            <p className="text-[11px] text-red-500 text-center mb-1.5">Complete name, email, phone and address to continue</p>
          )}
          <Button
            onClick={() => handleSubmit()}
            disabled={isProcessing || !isFormValid()}
            className="w-full bg-[#f6171c] hover:bg-[#c20f14] active:scale-[0.98] text-white rounded-xl h-12 font-semibold text-base disabled:opacity-50 touch-manipulation transition"
          >
            {payLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
