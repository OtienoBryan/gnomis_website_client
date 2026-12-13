import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Calendar, User, Tag, FileText, Clock, MessageCircle } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import SEO, { SITE_URL, SITE_NAME, SITE_LOGO, breadcrumbJsonLd } from "@/components/SEO";
import { usePublicBlog, usePublicBlogsAll } from "@/hooks/useApi";
import { idFromBlogSlug, toBlogSlug } from "@/utils/blogSlug";

function estimateReadingTime(content: string): number {
  const words = content.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
    const blogId = slug ? idFromBlogSlug(slug) : 0;
  const { data: blog, loading, error } = usePublicBlog(blogId);
  const { data: allBlogs } = usePublicBlogsAll(true);
  const moreBlogs = useMemo(
    () => ((allBlogs as any[]) || []).filter((b) => b.id !== blogId).slice(0, 3),
    [allBlogs, blogId]
  );

  const blogDescription = blog
    ? (blog.excerpt || (blog.content ? stripHtml(blog.content).slice(0, 155) : "")) ||
      `Read "${blog.title}" on the ${SITE_NAME} blog.`
    : "";

  const articleJsonLd = useMemo(() => {
    if (!blog) return null;
    const url = `${SITE_URL}/blog/${slug}`;
    return {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: blog.title,
      description: blogDescription,
      ...(blog.featuredImage && { image: blog.featuredImage }),
      ...(blog.createdAt && { datePublished: blog.createdAt }),
      dateModified: blog.updatedAt || blog.createdAt,
      author: {
        "@type": blog.author ? "Person" : "Organization",
        name: blog.author || SITE_NAME,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        logo: { "@type": "ImageObject", url: SITE_LOGO },
      },
      ...(blog.tags && blog.tags.length > 0 && { keywords: blog.tags.join(", ") }),
      inLanguage: "en-KE",
    };
  }, [blog, slug, blogDescription]);

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf6ea]">
      {blog && (
        <SEO
          title={blog.title}
          description={blogDescription}
          path={`/blog/${slug}`}
          image={blog.featuredImage || undefined}
          imageAlt={blog.title}
          type="article"
          jsonLd={[
            ...(articleJsonLd ? [articleJsonLd] : []),
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Blog", path: "/blogs" },
              { name: blog.title },
            ]),
          ]}
        />
      )}
      <Navigation />

      <main className="flex-1">
        {loading ? (
          <div className="container mx-auto px-4 py-8 max-w-3xl">
            <BlogDetailSkeleton />
          </div>
        ) : error || !blog ? (
          <div className="container mx-auto px-4 py-16 max-w-3xl text-center">
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-lg font-semibold text-gray-700 mb-2">Blog post not found</p>
            <p className="text-sm text-gray-500 mb-6">
              This article may have been removed or is not yet published.
            </p>
            <Link
              to="/blogs"
              className="inline-flex items-center gap-2 bg-[#f6171c] hover:bg-[#c20f14] text-white text-sm font-semibold px-6 py-2.5 rounded-full transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              All articles
            </Link>
          </div>
        ) : (
          <>
            {/* Hero */}
            <section
              className="border-b border-black/5"
              style={{
                background:
                  'linear-gradient(rgba(255,255,255,.35), rgba(255,255,255,.35)), url("/home/hero-bg.jpg") top left / 520px 520px repeat, #f1f0ec',
              }}
            >
              <div className="container mx-auto px-4 pt-5 pb-14 sm:pb-20 max-w-3xl">
                <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-gray-500 flex-wrap">
                  <Link to="/" className="hover:text-[#f6171c] transition-colors">Home</Link>
                  <span className="text-gray-300">/</span>
                  <Link to="/blogs" className="hover:text-[#f6171c] transition-colors">Blog</Link>
                </nav>
                <h1 className="hero-h text-2xl sm:text-4xl font-semibold text-gray-900 leading-tight">
                  {blog.title}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-gray-600">
                  {blog.author && (
                    <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-[#f6171c]" />{blog.author}</span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#f6171c]" />
                    {new Date(blog.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                  </span>
                  {blog.content && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#f6171c]" />
                      {estimateReadingTime(blog.content)} min read
                    </span>
                  )}
                </div>
              </div>
            </section>

            <div className="container mx-auto px-4 max-w-3xl -mt-10 sm:-mt-14 relative z-10 pb-10">
              {/* Featured image */}
              {blog.featuredImage && (
                <div className="overflow-hidden rounded-3xl shadow-xl border border-black/5 bg-white mb-6">
                  <img
                    src={blog.featuredImage}
                    alt={blog.title}
                    className="w-full max-h-[420px] object-cover"
                    decoding="async"
                    {...({ fetchpriority: "high" } as any)}
                  />
                </div>
              )}

              {/* Article card */}
              <article className="bg-white rounded-3xl shadow-md border border-black/5 p-5 sm:p-9">
                {blog.excerpt && (
                  <p className="text-base sm:text-lg text-gray-700 italic border-l-4 border-[#f6171c] pl-4 mb-6 leading-relaxed">
                    {blog.excerpt}
                  </p>
                )}

                {blog.content ? (
                  <div
                    className="prose prose-sm sm:prose-base max-w-none text-gray-800
                      prose-headings:font-bold prose-headings:text-gray-900
                      prose-h2:mt-8 prose-h2:mb-3
                      prose-p:leading-relaxed prose-p:text-gray-700
                      prose-a:text-[#f6171c] prose-a:underline
                      prose-strong:text-gray-900
                      prose-img:rounded-2xl prose-img:shadow-md
                      prose-blockquote:border-[#f6171c] prose-blockquote:text-gray-600
                      prose-li:marker:text-[#f6171c]
                      prose-ul:list-disc prose-ol:list-decimal"
                    dangerouslySetInnerHTML={{ __html: blog.content }}
                  />
                ) : (
                  <p className="text-gray-500 italic">No content available.</p>
                )}

                {blog.tags && blog.tags.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-2">
                    <Tag className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    {blog.tags.map((tag) => (
                      <span
                        key={tag}
                        className="bg-[#f6171c]/10 text-[#c20f14] text-xs font-semibold px-3 py-1 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Share + back */}
                <div className="mt-8 pt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to="/blogs"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-[#f6171c] transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    All articles
                  </Link>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${blog.title} — ${SITE_URL}/blog/${slug}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#10b306] hover:bg-[#0c8f04] text-white text-sm font-semibold px-5 py-2 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Share on WhatsApp
                  </a>
                </div>
              </article>

              {/* More articles */}
              {moreBlogs.length > 0 && (
                <section className="mt-10" aria-label="More articles">
                  <h2 className="hero-h text-xl sm:text-2xl font-semibold text-gray-900 mb-4">Keep reading</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {moreBlogs.map((b: any) => (
                      <Link
                        key={b.id}
                        to={`/blog/${toBlogSlug(b.title, b.id)}`}
                        className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 border border-black/5 transition-all duration-200"
                      >
                        <div className="h-28 bg-gray-100 overflow-hidden">
                          {b.featuredImage ? (
                            <img src={b.featuredImage} alt={b.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" decoding="async" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400"><FileText className="h-6 w-6" /></div>
                          )}
                        </div>
                        <div className="p-3">
                          <h3 className="text-sm font-bold text-gray-900 line-clamp-2 group-hover:text-[#f6171c] transition-colors">{b.title}</h3>
                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#f6171c]">
                            Read more <ArrowRight className="h-3 w-3" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

function BlogDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 bg-gray-200 rounded w-3/4" />
      <div className="h-8 bg-gray-200 rounded w-1/2" />
      <div className="flex gap-4 mt-2">
        <div className="h-3 bg-gray-200 rounded w-24" />
        <div className="h-3 bg-gray-200 rounded w-20" />
        <div className="h-3 bg-gray-200 rounded w-16" />
      </div>
      <div className="border-t border-gray-200 pt-4 space-y-3 mt-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className={`h-3 bg-gray-200 rounded ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
    </div>
  );
}
