"use client";

import { useState, useEffect } from "react";
import { useProductStore } from "@/stores/productStore";
import { useUserStore } from "@/stores/userStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Search, DollarSign, Package } from "lucide-react";
import { Product } from "@/lib/schemas";
import { AddProductDialog } from "./AddProductDialog";

interface ProductDashboardProps {
  sellerId?: string; // If provided, shows products for specific seller
  isPublic?: boolean; // If true, shows public product catalog
}

export function ProductDashboard({ sellerId, isPublic = false }: ProductDashboardProps) {
  const {
    productsById,
    sellerProducts,
    activeProducts,
    loading,
    updating,
    error,
    loadProductsBySeller,
    loadActiveProducts,
    updatePrice,
    deleteProduct,
    searchProducts,
    clearError,
  } = useProductStore();

  const { currentUser } = useUserStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [editingPrice, setEditingPrice] = useState<{ id: string; price: string } | null>(null);

  const effectiveSellerId = sellerId || currentUser?.id;
  const isOwner = !isPublic && currentUser?.id === effectiveSellerId;

  useEffect(() => {
    if (isPublic) {
      loadActiveProducts();
    } else if (effectiveSellerId) {
      loadProductsBySeller(effectiveSellerId);
    }
  }, [effectiveSellerId, isPublic, loadActiveProducts, loadProductsBySeller]);

  useEffect(() => {
    if (error) {
      console.error("Product dashboard error:", error);
    }
  }, [error]);

  const handleSearch = async () => {
    if (searchTerm.trim()) {
      const results = await searchProducts(searchTerm);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handlePriceUpdate = async (productId: string, newPrice: string) => {
    const priceCents = Math.round(parseFloat(newPrice) * 100);
    if (isNaN(priceCents) || priceCents < 0) {
      alert("Please enter a valid price");
      return;
    }

    await updatePrice(productId, priceCents);
    setEditingPrice(null);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      await deleteProduct(productId);
    }
  };

  const formatPrice = (priceCents: number) => {
    return `$${(priceCents / 100).toFixed(2)}`;
  };

  // Determine which products to display
  let displayProducts: Product[] = [];
  if (searchResults.length > 0) {
    displayProducts = searchResults;
  } else if (isPublic) {
    displayProducts = activeProducts;
  } else if (effectiveSellerId) {
    displayProducts = sellerProducts[effectiveSellerId] || [];
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            {isPublic ? "Product Catalog" : "My Products"}
          </h3>
          <p className="text-sm text-gray-600">
            {isPublic
              ? "Browse all available products"
              : "Manage your product inventory"}
          </p>
        </div>
        {isOwner && effectiveSellerId && (
          <AddProductDialog sellerId={effectiveSellerId} />
        )}
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} variant="outline">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-red-800">{error}</p>
              <Button onClick={clearError} variant="outline" size="sm">
                Dismiss
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Products ({displayProducts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-sm text-gray-500">Loading products...</div>
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <Package className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">
                  {searchTerm ? "No products found" : "No products yet"}
                </p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  {isOwner && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-sm">
                      {product.sku}
                    </TableCell>
                    <TableCell className="font-medium">
                      {product.name}
                    </TableCell>
                    <TableCell>
                      {editingPrice?.id === product.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editingPrice.price}
                            onChange={(e) =>
                              setEditingPrice({
                                id: product.id,
                                price: e.target.value,
                              })
                            }
                            className="w-24"
                          />
                          <Button
                            size="sm"
                            onClick={() =>
                              handlePriceUpdate(product.id, editingPrice.price)
                            }
                            disabled={updating[product.id]}
                          >
                            ✓
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingPrice(null)}
                          >
                            ✕
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{formatPrice(product.priceCents)}</span>
                          {isOwner && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setEditingPrice({
                                  id: product.id,
                                  price: (product.priceCents / 100).toString(),
                                })
                              }
                              disabled={updating[product.id]}
                            >
                              <DollarSign className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.active ? "default" : "secondary"}>
                        {product.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {new Date(product.createdAt).toLocaleDateString()}
                    </TableCell>
                    {isOwner && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline">
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteProduct(product.id)}
                            disabled={updating[product.id]}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}