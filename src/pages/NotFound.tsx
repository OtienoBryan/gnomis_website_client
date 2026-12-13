import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Home, Search, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#fbf6ea]">
      <Helmet>
        <title>Page Not Found | Gnomis Quality Products and Food Store</title>
        <meta name="description" content="Sorry, the page you're looking for doesn't exist. Browse our premium spices and food store." />
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      <Navigation />

      <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
        <div className="w-24 h-24 rounded-full bg-wine/10 flex items-center justify-center mb-6">
          <span className="text-4xl font-black text-wine">404</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-wine mb-3">Page not found</h1>
        <p className="text-muted-foreground mb-8 max-w-sm text-sm sm:text-base">
          We couldn't find <span className="font-medium text-gray-700">{location.pathname}</span>.
          It may have been moved or doesn't exist.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/">
            <Button className="bg-wine hover:bg-wine-light text-white rounded-full px-7 h-11">
              <Home className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <Link to="/offers">
            <Button variant="outline" className="rounded-full px-7 h-11 border-wine/30 text-wine hover:bg-wine/5">
              <Search className="h-4 w-4 mr-2" />
              Browse Offers
            </Button>
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default NotFound;
