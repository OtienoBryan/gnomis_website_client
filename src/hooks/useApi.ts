import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiService, Product, Category, SubCategory, SliderImage, Blog } from '@/services/api';

// Generic hook for API calls using React Query
export function useApi<T>(
  apiCall: () => Promise<T>,
  dependencies: any[] = []
) {
  const queryKey = ['api', apiCall.name || 'generic', ...dependencies];
  
  const { data, isLoading: loading, error } = useQuery({
    queryKey,
    queryFn: apiCall,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { 
    data: data || null, 
    loading, 
    error: error?.message || null 
  };
}

// Specific hooks for different data types with optimized query keys
export function useCategories() {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiService.getCategories(),
    staleTime: 10 * 60 * 1000, // 10 minutes - categories don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { data: data || null, loading, error: error?.message || null };
}

export function useProducts(enabled: boolean = true) {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['products'],
    queryFn: () => apiService.getProducts(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(800 * 2 ** attemptIndex, 4000),
    refetchOnWindowFocus: false,
  });

  return { data: data || null, loading, error: error?.message || null };
}

export function useFeaturedProducts() {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => apiService.getFeaturedProducts(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(800 * 2 ** attemptIndex, 4000),
    refetchOnWindowFocus: false,
  });

  return { data: data || null, loading, error: error?.message || null };
}

export function useNewArrivals() {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['new-arrivals'],
    queryFn: () => apiService.getNewArrivals(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { data: data || null, loading, error: error?.message || null };
}

export function usePopularWines() {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['popular-wines'],
    queryFn: () => apiService.getPopularWines(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { data: data || null, loading, error: error?.message || null };
}

export function useSliderImages() {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['slider-images'],
    queryFn: () => apiService.getSliderImages(),
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { data: (data as SliderImage[] | null) || null, loading, error: error?.message || null };
}

export function usePublicBlogs(limit: number = 4, enabled: boolean = true) {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['public-blogs', limit],
    queryFn: () => apiService.getPublicBlogs(limit),
    enabled,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  return { data: (data as Blog[] | null) || null, loading, error: error?.message || null }
}

export function usePublicBlogsAll(enabled: boolean = true) {
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['public-blogs-all'],
    queryFn: () => apiService.getPublicBlogsAll(),
    enabled,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  return { data: (data as Blog[] | null) || null, loading, error: error?.message || null }
}

export function usePublicBlog(id: number) {
  const { data, isLoading: loading, error } = useQuery<Blog>({
    queryKey: ['public-blog', id],
    queryFn: () => apiService.getPublicBlogById(id),
    enabled: id > 0,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  return { data: data || null, loading, error: error?.message || null }
}

export function useProduct(id: number): { data: Product | null; loading: boolean; error: string | null } {
  const { data, isLoading: loading, error } = useQuery<Product>({
    queryKey: ['product', id],
    queryFn: () => apiService.getProductById(id),
    enabled: id > 0, // Only fetch if valid ID
    staleTime: 10 * 60 * 1000, // 10 minutes - products don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes - keep in cache longer
    retry: 1, // Reduce retries for faster failure
    retryDelay: 500, // Faster retry
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Use cache if available
    refetchOnReconnect: false, // Don't refetch on reconnect
    networkMode: 'online', // Only fetch when online
  });

  return { 
    data: data || null, 
    loading, 
    error: error?.message || null 
  };
}

export function useProductsByCategory(categoryId: number, enabled: boolean = true): { data: Product[] | null; loading: boolean; error: string | null } {
  const queryKey = ['products-by-category', categoryId];
  
  const { data, isLoading: loading, error } = useQuery<Product[]>({
    queryKey,
    queryFn: () => apiService.getProductsByCategory(categoryId),
    enabled: enabled && categoryId > 0, // Only fetch if enabled and valid ID
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { 
    data: data || null, 
    loading, 
    error: error?.message || null 
  };
}

export function useProductsByCategoryName(categoryName: string, enabled: boolean = true) {
  const queryKey = ['products-by-category-name', categoryName];
  
  const { data, isLoading: loading, error } = useQuery({
    queryKey,
    queryFn: () => apiService.getProductsByCategoryName(categoryName),
    enabled: enabled && !!categoryName, // Only fetch if enabled and category name exists
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return { 
    data: data || null, 
    loading, 
    error: error?.message || null 
  };
}

export function useSearchProducts(query: string) {
  return useApi(
    () => query ? apiService.searchProducts(query) : Promise.resolve([]),
    [query]
  );
}

// Hook for search with debouncing
export function useSearchProductsDebounced(query: string, delay: number = 300) {
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, delay);

    return () => clearTimeout(timer);
  }, [query, delay]);

  return useSearchProducts(debouncedQuery);
}

// SubCategory hooks
export function useSubCategories(categoryId?: number) {
  return useApi(() => apiService.getSubCategories(categoryId), [categoryId]);
}

export function useSubCategory(id: number) {
  return useApi(() => apiService.getSubCategoryById(id), [id]);
}
