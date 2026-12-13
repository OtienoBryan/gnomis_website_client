import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Converts a product name into a URL-friendly slug.
 * e.g. "Johnnie Walker Black Label" → "johnnie-walker-black-label"
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")   // remove non-alphanumeric chars (except spaces/hyphens)
    .replace(/\s+/g, "-")            // replace spaces with hyphens
    .replace(/-+/g, "-");            // collapse multiple hyphens
}

/**
 * Builds the URL slug for a product: just the slugified name, no ID.
 * e.g. { id: 42, name: "Chilli Flakes" } → "chilli-flakes"
 */
export function productSlug(product: { id: number; name: string }): string {
  return slugify(product.name);
}

/**
 * Returns a bandwidth-optimized variant of a Cloudinary image URL by injecting
 * f_auto (WebP/AVIF), q_auto and a width cap. Non-Cloudinary URLs pass through
 * unchanged; empty URLs fall back to the local placeholder.
 */
export function optimizedImageUrl(url: string | null | undefined, width = 400): string {
  if (!url) return "/placeholder.svg";
  const marker = "/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1 || !url.includes("res.cloudinary.com")) return url;
  const rest = url.slice(idx + marker.length);
  // Already transformed (e.g. w_800,q_auto/...) — leave as is
  if (/^[a-z]+_[^/]+\//i.test(rest)) return url;
  return `${url.slice(0, idx + marker.length)}f_auto,q_auto,w_${width},c_limit/${rest}`;
}

/**
 * Extracts the numeric product ID from a product slug.
 * e.g. "johnnie-walker-42" → 42
 */
export function slugToProductId(slug: string): number {
  const parts = slug.split("-");
  const id = parseInt(parts[parts.length - 1], 10);
  return isNaN(id) ? 0 : id;
}