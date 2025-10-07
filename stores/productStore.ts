import { create } from "zustand";
import { productRepo } from "@/lib/repositories/productRepo";
import { Product, CreateProduct, UpdateProduct } from "@/lib/schemas";

type ProductState = {
  // State
  productsById: Record<string, Product>;
  sellerProducts: Record<string, Product[]>; // seller ID -> products
  activeProducts: Product[];
  loading: boolean;
  updating: Record<string, boolean>; // Track loading state per product
  error?: string;

  // Actions
  loadProduct: (id: string) => Promise<void>;
  loadProductsBySeller: (sellerId: string) => Promise<void>;
  loadActiveProducts: (limit?: number) => Promise<void>;
  createProduct: (productData: CreateProduct) => Promise<Product | null>;
  updateProduct: (id: string, updates: UpdateProduct) => Promise<void>;
  updatePrice: (id: string, newPrice: number) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  searchProducts: (searchTerm: string) => Promise<Product[]>;

  // Utilities
  getProductById: (id: string) => Product | undefined;
  clearError: () => void;
};

export const useProductStore = create<ProductState>((set, get) => ({
  // Initial state
  productsById: {},
  sellerProducts: {},
  activeProducts: [],
  loading: false,
  updating: {},
  error: undefined,

  // Actions
  async loadProduct(id: string) {
    set({ loading: true, error: undefined });
    try {
      const product = await productRepo.getById(id);
      if (product) {
        set((state) => ({
          productsById: { ...state.productsById, [id]: product },
          loading: false,
        }));
      } else {
        set({ loading: false, error: "Product not found" });
      }
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load product" });
    }
  },

  async loadProductsBySeller(sellerId: string) {
    set({ loading: true, error: undefined });
    try {
      const products = await productRepo.getBySellerId(sellerId);
      set((state) => ({
        sellerProducts: { ...state.sellerProducts, [sellerId]: products },
        productsById: {
          ...state.productsById,
          ...products.reduce((acc, product) => ({ ...acc, [product.id]: product }), {}),
        },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load seller products" });
    }
  },

  async loadActiveProducts(limit?: number) {
    set({ loading: true, error: undefined });
    try {
      const products = await productRepo.getActiveProducts(limit);
      set((state) => ({
        activeProducts: products,
        productsById: {
          ...state.productsById,
          ...products.reduce((acc, product) => ({ ...acc, [product.id]: product }), {}),
        },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load active products" });
    }
  },

  async createProduct(productData: CreateProduct) {
    set({ loading: true, error: undefined });
    try {
      const product = await productRepo.create(productData);
      set((state) => ({
        productsById: { ...state.productsById, [product.id]: product },
        sellerProducts: {
          ...state.sellerProducts,
          [productData.sellerId]: [
            product,
            ...(state.sellerProducts[productData.sellerId] || []),
          ],
        },
        activeProducts: product.active
          ? [product, ...state.activeProducts]
          : state.activeProducts,
        loading: false,
      }));
      return product;
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to create product" });
      return null;
    }
  },

  async updateProduct(id: string, updates: UpdateProduct) {
    const originalProduct = get().productsById[id];
    if (!originalProduct) {
      set({ error: "Product not found" });
      return;
    }

    // Optimistic update
    const updatedProduct = { ...originalProduct, ...updates };
    set((state) => ({
      productsById: { ...state.productsById, [id]: updatedProduct },
      updating: { ...state.updating, [id]: true },
      error: undefined,
    }));

    try {
      await productRepo.update(id, updates);
      // Update successful - optimistic update was correct
    } catch (error: any) {
      // Rollback on failure
      set((state) => ({
        productsById: { ...state.productsById, [id]: originalProduct },
        error: error.message || "Failed to update product",
      }));
    } finally {
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest };
      });
    }
  },

  async updatePrice(id: string, newPrice: number) {
    const originalProduct = get().productsById[id];
    if (!originalProduct) {
      set({ error: "Product not found" });
      return;
    }

    // 1. Optimistic UI Update: Update the state immediately
    set((state) => ({
      productsById: {
        ...state.productsById,
        [id]: { ...originalProduct, priceCents: newPrice },
      },
      updating: { ...state.updating, [id]: true },
      error: undefined,
    }));

    try {
      // 2. Call the repository to update the backend
      await productRepo.updatePrice({ id, priceCents: newPrice });
    } catch (error: any) {
      // 3. Rollback on Failure: Revert to the original state
      set((state) => ({
        productsById: {
          ...state.productsById,
          [id]: originalProduct,
        },
        error: error.message || "Update failed. Please try again.",
      }));
    } finally {
      // 4. Clean up loading state
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest };
      });
    }
  },

  async deleteProduct(id: string) {
    set((state) => ({ updating: { ...state.updating, [id]: true }, error: undefined }));
    try {
      await productRepo.delete(id);
      set((state) => {
        const { [id]: _, ...remainingProducts } = state.productsById;
        const { [id]: __, ...remainingUpdating } = state.updating;

        // Remove from seller products and active products
        const updatedSellerProducts = { ...state.sellerProducts };
        Object.keys(updatedSellerProducts).forEach(sellerId => {
          updatedSellerProducts[sellerId] = updatedSellerProducts[sellerId].filter(p => p.id !== id);
        });

        return {
          productsById: remainingProducts,
          sellerProducts: updatedSellerProducts,
          activeProducts: state.activeProducts.filter(p => p.id !== id),
          updating: remainingUpdating,
        };
      });
    } catch (error: any) {
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest, error: error.message || "Failed to delete product" };
      });
    }
  },

  async searchProducts(searchTerm: string) {
    set({ loading: true, error: undefined });
    try {
      const products = await productRepo.searchByName(searchTerm);
      set((state) => ({
        productsById: {
          ...state.productsById,
          ...products.reduce((acc, product) => ({ ...acc, [product.id]: product }), {}),
        },
        loading: false,
      }));
      return products;
    } catch (error: any) {
      set({ loading: false, error: error.message || "Search failed" });
      return [];
    }
  },

  // Utilities
  getProductById(id: string) {
    return get().productsById[id];
  },

  clearError() {
    set({ error: undefined });
  },
}));