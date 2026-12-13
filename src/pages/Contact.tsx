import { useState } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import SEO, { SITE_URL, SITE_NAME, SITE_PHONE, breadcrumbJsonLd } from "@/components/SEO";
import { Phone, MessageCircle, MapPin, ArrowRight, Mail, CheckCircle2, Loader2 } from "lucide-react";
import { apiService } from "@/services/api";

const PHONE_DISPLAY = "+254 725 606 061";
const PHONE_TEL = "+254725606061";
const WHATSAPP_NUMBER = "254725606061";

const INQUIRY_TYPES = [
  "General Inquiry",
  "Product Question",
  "Order Support",
  "Become a Partner / Stockist",
  "Feedback or Suggestion",
  "Complaint",
];

const Contact = () => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    website: "", // honeypot
    inquiryType: INQUIRY_TYPES[0],
    message: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setErrorMsg("");
    try {
      await apiService.sendContactMessage({
        name: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        inquiryType: form.inquiryType,
        message: form.message.trim(),
        website: form.website,
      });
      setStatus("sent");
      setForm((f) => ({ ...f, lastName: "", phone: "", message: "" }));
    } catch (err: any) {
      const msg = String(err?.message || "");
      setErrorMsg(
        msg.includes("429")
          ? "Too many messages sent. Please try again later."
          : `We couldn't send your message. Please try again or call ${PHONE_DISPLAY}.`
      );
      setStatus("error");
    }
  };

  const contactJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${SITE_URL}/contact`,
    name: `Contact ${SITE_NAME}`,
    url: `${SITE_URL}/contact`,
    description:
      "Contact Gnomis Quality Products — Kenya’s favorite snack brand. Questions, feedback or partnerships: call or WhatsApp us.",
    mainEntity: {
      "@type": "Organization",
      name: SITE_NAME,
      telephone: SITE_PHONE,
      email: "sales@gnomisproducts.com",
      url: SITE_URL,
      address: { "@type": "PostalAddress", addressCountry: "KE" },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: SITE_PHONE,
        contactType: "customer service",
        availableLanguage: ["English", "Swahili"],
        areaServed: "KE",
      },
    },
  };

  const fieldCls =
    "w-full bg-transparent border-0 border-b-2 border-gray-200 focus:border-[#f6171c] outline-none py-1.5 sm:py-2 text-base sm:text-sm text-gray-800 placeholder:text-gray-400 transition-colors rounded-none";
  const labelCls = "block text-[11px] font-bold tracking-wide uppercase text-gray-700";

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Contact Us"
        description="Get in touch with Gnomis Quality Products — Kenya’s favorite snack brand. Call or WhatsApp +254 725 606 061 for questions, feedback and partnerships."
        path="/contact"
        keywords="contact Gnomis Quality Products, Gnomis snacks Kenya, Gnomis stockist, Gnomis WhatsApp"
        jsonLd={[
          contactJsonLd,
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]),
        ]}
      />
      <Navigation />

      <section className="relative overflow-hidden bg-gradient-to-b from-[#fff5f5] to-white">
        {/* Decorative organic shapes (desktop) */}
        <svg
          aria-hidden="true"
          className="hidden lg:block absolute right-0 top-0 h-full w-[52%] pointer-events-none"
          viewBox="0 0 600 700"
          preserveAspectRatio="xMaxYMin slice"
        >
          <defs>
            <linearGradient id="redA" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff3b40" />
              <stop offset="1" stopColor="#f6171c" />
            </linearGradient>
            <linearGradient id="redB" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d9141a" />
              <stop offset="1" stopColor="#9d0c11" />
            </linearGradient>
            <linearGradient id="greenA" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1fd011" />
              <stop offset="1" stopColor="#0c8f04" />
            </linearGradient>
          </defs>
          <path d="M250 0 C190 90 240 190 340 235 C460 290 520 390 600 395 L600 0 Z" fill="url(#redB)" />
          <path d="M370 0 C335 115 430 215 525 335 C585 410 560 530 470 630 C435 672 445 700 445 700 L600 700 L600 0 Z" fill="url(#redA)" />
          <path d="M455 700 C470 610 540 560 600 545 L600 700 Z" fill="url(#greenA)" />
        </svg>
        <span aria-hidden="true" className="hidden lg:block absolute left-[46%] top-[26%] h-9 w-9 rounded-full bg-[#10b306] shadow-lg" />

        <div className="container mx-auto px-4 relative">
          <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-center py-5 sm:py-14 lg:min-h-[640px]">
            {/* Form */}
            <div className="max-w-md w-full">
              <h1 className="hero-h text-3xl sm:text-5xl font-semibold text-gray-900">Contact</h1>
              <p className="mt-1.5 text-[13px] sm:text-sm text-gray-600">Questions, feedback or want to stock our snacks? Send us a message.</p>

              {/* Quick actions (phones) */}
              <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
                <a href={`tel:${PHONE_TEL}`} className="flex items-center justify-center gap-1.5 rounded-full bg-[#f6171c] text-white text-sm font-semibold h-10 shadow-md active:scale-95 transition">
                  <Phone className="h-4 w-4" /> Call
                </a>
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-full bg-[#10b306] text-white text-sm font-semibold h-10 shadow-md active:scale-95 transition">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 sm:mt-8 space-y-4 sm:space-y-6">
                <div className="grid grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label htmlFor="firstName" className={labelCls}>First name <span className="text-[#f6171c]">*</span></label>
                    <input id="firstName" name="firstName" value={form.firstName} onChange={handleChange} required className={fieldCls} placeholder="First name" />
                  </div>
                  <div>
                    <label htmlFor="lastName" className={labelCls}>Last name</label>
                    <input id="lastName" name="lastName" value={form.lastName} onChange={handleChange} className={fieldCls} placeholder="Last name" />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className={labelCls}>Email <span className="text-[#f6171c]">*</span></label>
                  <input id="email" name="email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={handleChange} required className={fieldCls} placeholder="you@example.com" />
                </div>

                <div>
                  <label htmlFor="phone" className={labelCls}>Phone number</label>
                  <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} className={fieldCls} placeholder="e.g. 0712 345 678" />
                </div>

                {/* Honeypot: hidden from people, bots fill it */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input id="website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={handleChange} />
                </div>

                <div>
                  <label htmlFor="inquiryType" className={labelCls}>What is this about?</label>
                  <select id="inquiryType" name="inquiryType" value={form.inquiryType} onChange={handleChange} className={fieldCls}>
                    {INQUIRY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className={labelCls}>Questions or comments <span className="text-[#f6171c]">*</span></label>
                  <textarea id="message" name="message" value={form.message} onChange={handleChange} required rows={3} className={`${fieldCls} resize-none`} placeholder="Type your message here…" />
                </div>

                {status === "sent" && (
                  <div role="status" className="flex items-start gap-2 rounded-2xl bg-[#10b306]/10 border border-[#10b306]/30 text-[#0a6b04] px-4 py-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                    <span>Thank you! Your message has been sent. We've emailed you a confirmation and will reply shortly.</span>
                  </div>
                )}
                {status === "error" && (
                  <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">{errorMsg}</div>
                )}

                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="group w-full sm:w-auto justify-between sm:justify-start inline-flex items-center gap-4 rounded-full bg-[#f6171c] hover:bg-[#c20f14] text-white pl-7 pr-2 py-2 font-semibold text-sm shadow-[0_10px_24px_rgba(246,23,28,.35)] transition"
                >
                  {status === "sending" ? "Sending…" : "Send message"}
                  <span className="h-9 w-9 rounded-full bg-[#c20f14] group-hover:bg-[#9d0c11] grid place-items-center transition">
                    {status === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  </span>
                </button>
              </form>
            </div>

            {/* Info blob */}
            <div className="flex justify-center lg:justify-start lg:pl-6">
              <div
                className="w-full max-w-md bg-white shadow-[0_25px_60px_rgba(0,0,0,.18)] rounded-3xl lg:rounded-none lg:[border-radius:58%_42%_52%_48%/46%_56%_44%_54%] p-5 sm:p-10 lg:min-h-[400px] flex flex-col justify-center"
              >
                <div className="px-0 sm:px-4">
                  <div className="h-1 w-12 rounded bg-[#f6171c] mb-3" />
                  <div className="flex items-center gap-3">
                    <img src="/logo-sm.png" alt="Gnomis Quality Products" className="h-14 w-14 object-contain" width="56" height="56" />
                    <h2 className="hero-h text-xl font-semibold text-gray-900 leading-tight">Gnomis Quality Products</h2>
                  </div>

                  <ul className="mt-4 sm:mt-5 space-y-3 sm:space-y-4 text-sm text-gray-700">
                    <li className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-[#f6171c] shrink-0" />
                      <span>Kenya — available at all major stores.<br />
                        <a href="/#our-partners" className="text-[#f6171c] font-semibold hover:underline">See our partners</a>
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-[#f6171c] shrink-0" />
                      <a href={`tel:${PHONE_TEL}`} className="hover:underline">{PHONE_DISPLAY}</a>
                    </li>
                    <li className="flex items-start gap-3">
                      <Mail className="h-5 w-5 text-[#f6171c] shrink-0" />
                      <span>
                        <a href="mailto:sales@gnomisproducts.com" className="block hover:underline">sales@gnomisproducts.com</a>
                        <a href="mailto:order@gnomisproducts.com" className="block hover:underline">order@gnomisproducts.com</a>
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <MessageCircle className="h-5 w-5 text-[#10b306] shrink-0" />
                      <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        Chat with us on WhatsApp
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

      </section>

      <Footer />
    </div>
  );
};

export default Contact;
