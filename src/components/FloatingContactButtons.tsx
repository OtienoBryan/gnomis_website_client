import { useMemo } from "react";
import { Phone, MessageCircle } from "lucide-react";

const PHONE_DISPLAY = "0725606061";
const PHONE_E164 = "+254725606061";
const WHATSAPP_E164_NO_PLUS = "254725606061";

export default function FloatingContactButtons() {
  const whatsappHref = useMemo(() => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const msg = `Hello! I would like to order. Link: ${url}`;
    return `https://wa.me/${WHATSAPP_E164_NO_PLUS}?text=${encodeURIComponent(msg)}`;
  }, []);

  return (
    <div className="fixed right-4 bottom-28 sm:bottom-10 z-[60] flex flex-col gap-3">
      <a
        href={`tel:${PHONE_E164}`}
        className="group h-12 w-12 rounded-full bg-[#f6171c] text-white shadow-lg hover:bg-[#c20f14] active:scale-95 transition flex items-center justify-center"
        aria-label={`Call ${PHONE_DISPLAY}`}
        title={`Call ${PHONE_DISPLAY}`}
      >
        <Phone className="h-5 w-5" />
      </a>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noreferrer"
        className="group h-12 w-12 rounded-full bg-green-600 text-white shadow-lg hover:bg-green-700 active:scale-95 transition flex items-center justify-center"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        <MessageCircle className="h-5 w-5" />
      </a>
    </div>
  );
}

