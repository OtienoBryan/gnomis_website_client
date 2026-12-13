import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, FileText, ArrowRight } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import SEO, { SITE_URL, SITE_NAME, breadcrumbJsonLd } from "@/components/SEO";
import { usePublicBlogsAll } from "@/hooks/useApi";
import { toBlogSlug } from "@/utils/blogSlug";

const plainText = (blog: any) => (blog.content ? String(blog.content).replace(/<[^>]*>/g, "") : "");
const excerptOf = (blog: any, n: number) => blog.excerpt || plainText(blog).slice(0, n);
const readMinutes = (blog: any) => Math.max(1, Math.round(plainText(blog).split(/\s+/).filter(Boolean).length / 200));
const formatDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "";

export default function Blogs() {
  const { data: blogs, loading, error } = usePublicBlogsAll(true);

  const blogListJsonLd = useMemo(() => {
    if (!blogs || blogs.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": `${SITE_URL}/blogs`,
      name: `${SITE_NAME} Blog`,
      description:
        "Healthy living tips, spice guides, herb and honey knowledge, recipes and news from Gnomis Quality Products.",
      url: `${SITE_URL}/blogs`,
      publisher: { "@id": `${SITE_URL}/#organization` },
      blogPost: blogs.slice(0, 20).map((blog: any) => ({
        "@type": "BlogPosting",
        headline: blog.title,
        url: `${SITE_URL}/blog/${toBlogSlug(blog.title, blog.id)}`,
        ...(blog.featuredImage && { image: blog.featuredImage }),
        ...(blog.createdAt && { datePublished: blog.createdAt }),
        ...(blog.author && { author: { "@type": "Person", name: blog.author } }),
      })),
    };
  }, [blogs]);

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf6ea]">
      <SEO
        title="Blog — Healthy Living Tips, Spice Guides & Recipes"
        description="Healthy living tips, spice guides, herb and honey knowledge, and recipes from Gnomis Quality Products. Learn how to use spices, herbs, honey, seeds and nuts for a healthier lifestyle."
        path="/blogs"
        keywords="healthy living tips Kenya, spice guides, cooking with herbs, benefits of honey, seeds and nuts nutrition, spice recipes Nairobi"
        jsonLd={[
          ...(blogListJsonLd ? [blogListJsonLd] : []),
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Blog", path: "/blogs" }]),
        ]}
      />
      <Navigation />

      <main className="flex-1">
        {/* Hero */}
        <section
          className="border-b border-black/5"
          style={{
            background:
              'linear-gradient(rgba(255,255,255,.35), rgba(255,255,255,.35)), url("/home/hero-bg.jpg") top left / 520px 520px repeat, #f1f0ec',
          }}
        >
          <div className="container mx-auto px-4 py-6 sm:py-9 max-w-6xl text-center">
            <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-[#f6171c] mb-1">Stories & Updates</p>
            <h1 className="hero-h text-3xl sm:text-5xl font-semibold text-gray-900">
              The <span style={{ color: "#10b306" }}>Gnomis</span> Blog
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-xl mx-auto">
              Tips, news, and updates from Gnomis Quality Products.
            </p>
            {!loading && blogs ? (
              <span className="mt-3 inline-flex items-center rounded-full bg-white/80 border border-black/5 px-3 py-1 text-xs font-semibold text-gray-700">
                <span className="text-[#10b306] mr-1">{blogs.length}</span> {blogs.length === 1 ? "article" : "articles"}
              </span>
            ) : null}
          </div>
        </section>

        <div className="container mx-auto px-4 py-6 sm:py-8 max-w-6xl">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-3xl overflow-hidden shadow-sm border border-black/5 animate-pulse"
                  aria-hidden="true"
                >
                  <div className="h-48 bg-gray-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-11/12" />
                    <div className="h-3 bg-gray-200 rounded w-7/12" />
                    <div className="h-3 bg-gray-200 rounded w-9/12" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-gray-600 font-medium">{error}</p>
            </div>
          ) : blogs && blogs.length > 0 ? (
            <>
              {/* Featured (latest) article */}
              {(() => {
                const blog: any = blogs[0];
                return (
                  <Link
                    to={`/blog/${toBlogSlug(blog.title, blog.id)}`}
                    className="group grid md:grid-cols-2 bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl border border-black/5 transition-shadow duration-200 mb-6 sm:mb-8"
                  >
                    <div className="h-56 md:h-full md:min-h-[300px] bg-gray-100 overflow-hidden">
                      {blog.featuredImage ? (
                        <img
                          src={blog.featuredImage}
                          alt={blog.title || "Blog"}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          decoding="async"
                          {...({ fetchpriority: "high" } as any)}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <FileText className="h-10 w-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 sm:p-8 flex flex-col justify-center">
                      <span className="self-start rounded-full bg-[#f6171c] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1">
                        Latest
                      </span>
                      <h2 className="hero-h mt-3 text-xl sm:text-3xl font-semibold text-gray-900 leading-snug group-hover:text-[#f6171c] transition-colors">
                        {blog.title}
                      </h2>
                      <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{formatDate(blog.createdAt)}</span>
                        <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{readMinutes(blog)} min read</span>
                      </div>
                      <p className="mt-3 text-sm sm:text-base text-gray-600 line-clamp-4 leading-relaxed">{excerptOf(blog, 260)}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#f6171c]">
                        Read article <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })()}

              {blogs.length > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {blogs.slice(1).map((blog: any) => (
                    <Link
                      key={blog.id}
                      to={`/blog/${toBlogSlug(blog.title, blog.id)}`}
                      className="group flex flex-col bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 border border-black/5 transition-all duration-200"
                    >
                      <div className="h-48 bg-gray-100 overflow-hidden">
                        {blog.featuredImage ? (
                          <img
                            src={blog.featuredImage}
                            alt={blog.title || "Blog"}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <FileText className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-5 flex flex-col flex-1">
                        <div className="flex items-center gap-3 text-[11px] text-gray-500">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(blog.createdAt)}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{readMinutes(blog)} min read</span>
                        </div>
                        <h3 className="mt-2 text-base sm:text-lg font-bold text-gray-900 line-clamp-2 group-hover:text-[#f6171c] transition-colors leading-snug">
                          {blog.title}
                        </h3>
                        <p className="mt-2 text-sm text-gray-600 line-clamp-3">{excerptOf(blog, 170)}</p>
                        <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#f6171c]">
                          Read more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-gray-500">
              No blogs available
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

