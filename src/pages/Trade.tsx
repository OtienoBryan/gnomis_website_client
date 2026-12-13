import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import SEO, { breadcrumbJsonLd } from "@/components/SEO";
import { ArrowRight, BadgeCheck, Handshake, Megaphone, Tag, Truck, ShieldCheck, MapPin } from "lucide-react";

const BENEFITS = [
  { icon: Tag, title: "Competitive Pricing", text: "Wholesale discounts and bulk-purchase benefits that keep your margins healthy." },
  { icon: ShieldCheck, title: "High-Quality Snacks", text: "Made to strict hygiene and safety standards, so every pack is one you can trust." },
  { icon: BadgeCheck, title: "Strong Brand Reputation", text: "A growing Kenyan brand with a loyal base of customers who ask for Gnomis by name." },
  { icon: Truck, title: "Timely Deliveries", text: "Reliable, efficient distribution across the region to keep your shelves stocked." },
  { icon: Megaphone, title: "Marketing Support", text: "Point-of-sale materials and promotional help to move product faster." },
];

const Trade = () => (
  <div className="min-h-screen bg-white">
    <SEO
      title="Trade with Gnomis — Become a Distribution Partner"
      description="Wholesalers, retailers and distributors: partner with Gnomis Quality Products, supplying potato crisps, popcorn, ganthia, roasted peanuts and farfar across Kenya and East Africa."
      path="/trade"
      keywords="Gnomis trade partner, Gnomis distributor Kenya, wholesale snacks Kenya, snack distribution East Africa"
      jsonLd={[breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Trade", path: "/trade" }])]}
    />
    <Navigation />

    {/* Hero */}
    <section
      className="border-b border-black/5"
      style={{
        background:
          'linear-gradient(rgba(255,255,255,.35), rgba(255,255,255,.35)), url("/home/hero-bg.jpg") top left / 520px 520px repeat, #f1f0ec',
      }}
    >
      <div className="container mx-auto px-4 py-6 sm:py-14 grid lg:grid-cols-2 gap-5 sm:gap-8 items-center">
        <div>
          <p className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase font-semibold text-[#f6171c] mb-2">
            <Handshake className="h-3.5 w-3.5" /> Partner with Gnomis
          </p>
          <h1 className="hero-h text-[26px] sm:text-5xl font-semibold text-gray-900 leading-tight">
            Trade with <span style={{ color: "#10b306" }}>Gnomis</span> Quality Products
          </h1>
          <p className="mt-3 sm:mt-4 text-[13px] sm:text-base text-gray-600 leading-relaxed max-w-xl">
            We invite wholesalers, retailers and distributors to grow with us. Gnomis Quality Products Limited supplies
            potato crisps, popcorn, ganthia, roasted peanuts and farfar across Kenya and East Africa, and is one of
            Kenya’s fastest-growing snack brands.
          </p>
          <p className="mt-2 sm:mt-3 text-[13px] sm:text-base text-gray-600 leading-relaxed max-w-xl">
            We believe in long-term trust, consistency and mutual growth — with quality products, reliable supply and
            competitive wholesale prices for every trade partner.
          </p>
          <div className="mt-4 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 [&_a]:block [&_button]:w-full sm:[&_button]:w-auto">
            <Link to="/contact">
              <Button className="rounded-full bg-[#f6171c] hover:bg-[#c20f14] text-white h-10 px-4 sm:px-6 font-semibold text-sm">
                Get in Touch <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#why-trade">
              <Button variant="outline" className="rounded-full border-black/10 bg-white/70 hover:bg-white text-gray-900 h-10 px-4 sm:px-6 font-semibold text-sm">
                Why trade with us
              </Button>
            </a>
          </div>
        </div>
        <div className="w-full max-w-sm sm:max-w-lg mx-auto lg:max-w-none">
          <div className="overflow-hidden rounded-3xl border border-black/5 shadow-xl bg-white">
            <img
              src="/trade/trade-network.jpg"
              alt="Gnomis Snacks Trade Network"
              width={1200}
              height={677}
              className="w-full h-44 sm:h-auto object-cover block"
              decoding="async"
              {...({ fetchpriority: "high" } as any)}
            />
          </div>
        </div>
      </div>
    </section>

    {/* Why trade */}
    <section id="why-trade" className="py-7 sm:py-14 bg-white" style={{ scrollMarginTop: 72 }}>
      <div className="container mx-auto px-4">
        <div className="text-center mb-5 sm:mb-8">
          <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-[#f6171c] mb-1">The benefits</p>
          <h2 className="hero-h text-xl sm:text-4xl font-semibold text-gray-900">Why Trade with Gnomis?</h2>
        </div>
        <div className="grid lg:grid-cols-2 gap-4 sm:gap-8 items-center">
          <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-black/5 shadow-lg order-1 lg:order-1">
            <img
              src="/trade/benefits.jpg"
              alt="Wholesale Snack Benefits — Gnomis snacks on supermarket shelves"
              width={1200}
              height={675}
              className="w-full h-32 sm:h-auto object-cover block"
              loading="lazy"
              decoding="async"
            />
          </div>
          <ul className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 sm:gap-3 lg:gap-4 order-2 lg:order-2">
            {BENEFITS.map(({ icon: Icon, title, text }, i) => (
              <li
                key={title}
                className={`flex flex-col sm:flex-row items-start gap-2 sm:gap-3 rounded-2xl bg-[#fbf6ea] border border-black/5 p-3 sm:p-4 ${
                  i === BENEFITS.length - 1 && BENEFITS.length % 2 === 1 ? "col-span-2 lg:col-span-1" : ""
                }`}
              >
                <span className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl bg-[#f6171c]/10 grid place-items-center">
                  <Icon className="h-5 w-5 text-[#f6171c]" />
                </span>
                <span>
                  <span className="block text-[13px] sm:text-base font-semibold text-gray-900 leading-tight">{title}</span>
                  <span className="block text-[11px] sm:text-sm text-gray-600 mt-0.5 leading-snug">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>

    {/* Distribution */}
    <section className="py-7 sm:py-14 bg-[#f5efe2]">
      <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-5 sm:gap-8 items-center">
        <div>
          <p className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase font-semibold text-[#f6171c] mb-1">
            <MapPin className="h-3.5 w-3.5" /> Growing across the region
          </p>
          <h2 className="hero-h text-xl sm:text-4xl font-semibold text-gray-900">Distribution Opportunities</h2>
          <p className="mt-2 sm:mt-3 text-[13px] sm:text-base text-gray-600 leading-relaxed max-w-xl">
            Gnomis is expanding across Kenya and into neighbouring countries, and we are looking for distribution
            partners in major towns and emerging markets. Our snacks suit every kind of outlet — from small kiosks to
            supermarkets.
          </p>
        </div>
        <div className="overflow-hidden rounded-3xl border border-black/5 shadow-lg bg-white">
          <img
            src="/trade/distribution.jpg"
            alt="Gnomis Distribution Map — Gnomis popcorn at a partner supermarket"
            width={1200}
            height={675}
            className="w-full h-44 sm:h-auto object-cover block"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-8 sm:py-14 bg-[#f6171c] text-white text-center">
      <div className="container mx-auto px-4">
        <h2 className="hero-h text-xl sm:text-4xl font-semibold">Become a Gnomis Trade Partner Today</h2>
        <p className="mt-2 sm:mt-3 text-[13px] sm:text-base text-white/90 max-w-xl mx-auto">
          Join our distribution network and build a lasting partnership with one of Kenya’s fastest-growing snack brands.
        </p>
        <Link to="/contact" className="block sm:inline-block mt-5 sm:mt-6 max-w-xs mx-auto sm:max-w-none">
          <Button className="w-full sm:w-auto rounded-full bg-white text-[#f6171c] hover:bg-white/90 h-11 px-8 font-semibold">
            Get in Touch <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </section>

    <Footer />
  </div>
);

export default Trade;
