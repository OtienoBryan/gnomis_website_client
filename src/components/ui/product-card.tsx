import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Star, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Link, useNavigate } from "react-router-dom";
import { Product } from "@/services/api";
import { formatPrice, getDiscountPercentage, isProductInStock } from "@/data/products";
import { productSlug } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  compact?: boolean; // render a smaller, denser card layout
  hideAddToCart?: boolean; // hide the add to cart button
  hideDiscountBadge?: boolean; // hide the -X% badge
  hideCategoryBadge?: boolean; // hide the top-right category badge
}

export function ProductCard({
  product,
  onAddToCart,
  compact = false,
  hideAddToCart = false,
  hideDiscountBadge = false,
  hideCategoryBadge = false,
}: ProductCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isProductInStock(product)) return;
    
    // If product has SKUs, navigate to product page to select SKU
    if (product.skus && product.skus.length > 0) {
      navigate(`/product/${productSlug(product)}`);
      return;
    }
    
    // If no SKUs, add directly to cart
    setIsLoading(true);
    setTimeout(() => {
      onAddToCart(product);
      setIsLoading(false);
      toast({
        title: "Added to cart",
        description: `${product.name} has been added to your cart.`,
      });
    }, 500);
  };

  const discountPercentage = getDiscountPercentage(product);
  const inStock = isProductInStock(product);

  const handleLinkClick = () => {
    setIsNavigating(true);
  };

  return (
    <Link 
      to={`/product/${productSlug(product)}`} 
      className="block"
      onClick={handleLinkClick}
    >
      <Card className={
        `group overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.05] active:scale-95 border-0 flex flex-col touch-manipulation cursor-pointer relative ${isNavigating ? 'pointer-events-none' : ''}`
      }>
        {isNavigating && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-50 rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 text-white animate-spin" />
              <span className="text-white text-xs sm:text-sm font-semibold">Loading...</span>
            </div>
          </div>
        )}
        <div className="relative overflow-hidden">
          <img
            src={product.image || '/placeholder-product.jpg'}
            alt={product.name}
            className={`${compact ? 'h-52 sm:h-32 md:h-40 lg:h-52 xl:h-60' : 'h-72 sm:h-44 md:h-52 lg:h-72 xl:h-80'} w-full object-contain bg-white transition-transform duration-300 group-hover:scale-105`}
            loading="lazy"
            decoding="async"
          />
          {!hideDiscountBadge && discountPercentage && discountPercentage > 0 && (
            <Badge className="absolute top-1 sm:top-2 left-1 sm:left-2 bg-destructive text-destructive-foreground text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 sm:py-1">
              -{discountPercentage}%
            </Badge>
          )}
          {!inStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Badge variant="destructive" className="text-sm sm:text-base px-3 py-2 font-semibold bg-red-600 text-white">
                Out of Stock
              </Badge>
            </div>
          )}
          {!hideCategoryBadge && (
            <Badge className="absolute top-1 sm:top-2 right-1 sm:right-2 bg-wine text-white text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 sm:py-1">
              {product.category?.name || 'Drink'}
            </Badge>
          )}
        </div>
        
        <CardContent className={`${compact ? 'p-2 sm:p-2 md:p-3 lg:p-3' : 'p-3 sm:p-4 md:p-5'} flex flex-col h-full`}>
          <div className={`${compact ? 'space-y-1 sm:space-y-2' : 'space-y-2 sm:space-y-3'} flex-1`}>
            <h3 className={`${compact ? 'text-[10px] sm:text-xs md:text-xs lg:text-sm' : 'text-base sm:text-lg md:text-xl lg:text-2xl'} font-semibold line-clamp-1 group-hover:text-wine transition-colors`}>
              {product.name}
            </h3>
          
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${compact ? 'mt-1' : 'mt-3'}`}>
            <div className={`flex flex-col ${compact ? 'gap-1' : 'gap-2'}`}>
              {product.skus && product.skus.length > 0 ? (
                product.skus.map((sku, idx) => (
                  <div key={idx} className={`flex items-center ${compact ? 'gap-1 sm:gap-2' : 'gap-2 sm:gap-3'}`}>
                    <span className={`${compact ? 'text-[10px] sm:text-xs' : 'text-sm sm:text-base'} font-semibold text-gray-700`}>
                      {sku.code}:
                    </span>
                    <span className={`${compact ? 'text-xs sm:text-xs md:text-sm' : 'text-base sm:text-lg md:text-xl'} font-bold text-wine`}>
                      {formatPrice(sku.price)}
                    </span>
                    {sku.originalPrice && (
                      <span className={`${compact ? 'text-[10px] sm:text-xs' : 'text-sm sm:text-base'} text-muted-foreground line-through`}>
                        {formatPrice(sku.originalPrice)}
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <div className={`flex items-center ${compact ? 'gap-1 sm:gap-2' : 'gap-2 sm:gap-3'}`}>
                  <span className={`${compact ? 'text-xs sm:text-xs md:text-sm lg:text-base' : 'text-lg sm:text-xl md:text-2xl'} font-bold text-wine`}>
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className={`${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'} text-muted-foreground line-through`}>
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>
              )}
            </div>
            
            {!hideAddToCart && (
              inStock ? (
                <Button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleAddToCart();
                  }}
                  disabled={isLoading}
                  size="sm"
                  className={`bg-wine hover:bg-wine-light text-white w-full sm:w-auto ${compact ? 'text-xs sm:text-sm px-3 py-2 h-8' : 'text-sm sm:text-base px-4 py-2 h-9 sm:h-10'} touch-manipulation active:scale-95 transition-transform font-semibold`}
                >
                  <ShoppingCart className={`${compact ? 'h-3 w-3 sm:h-4 sm:w-4' : 'h-4 w-4 sm:h-4 sm:w-4'} mr-2`} />
                  {isLoading ? "Adding..." : "Add"}
                </Button>
              ) : (
                <div className={`w-full sm:w-auto flex items-center justify-center ${compact ? 'px-3 py-2 h-8 text-xs sm:text-sm' : 'px-4 py-2 h-9 sm:h-10 text-sm sm:text-base'} bg-gray-100 text-gray-500 font-semibold rounded-md`}>
                  Out of Stock
                </div>
              )
            )}
          </div>
        </div>
      </CardContent>
      </Card>
    </Link>
  );
}