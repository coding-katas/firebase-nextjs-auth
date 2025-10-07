"use client";

import { useState, useEffect } from "react";
import { useOrderStore } from "@/stores/orderStore";
import { useUserStore } from "@/stores/userStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ShoppingCart,
  Package,
  Truck,
  AlertCircle,
  RefreshCw,
  Eye,
  Edit,
} from "lucide-react";
import { Order, OrderStatus } from "@/lib/schemas";

interface OrderDashboardProps {
  viewType: "buyer" | "seller";
}

export function OrderDashboard({ viewType }: OrderDashboardProps) {
  const {
    ordersById,
    buyerOrders,
    sellerOrders,
    ordersByStatus,
    loading,
    updating,
    error,
    loadOrdersByBuyer,
    loadOrdersBySeller,
    loadOrdersByStatus,
    updateOrder,
    clearError,
  } = useOrderStore();

  const { currentUser, currentSellerProfile } = useUserStore();

  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "ALL">("ALL");

  useEffect(() => {
    if (!currentUser) return;

    if (viewType === "buyer") {
      loadOrdersByBuyer(currentUser.id);
    } else if (viewType === "seller" && currentSellerProfile) {
      loadOrdersBySeller(currentSellerProfile.id);
    }
  }, [currentUser, currentSellerProfile, viewType, loadOrdersByBuyer, loadOrdersBySeller]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if (confirm(`Are you sure you want to change the order status to ${newStatus}?`)) {
      await updateOrder(orderId, { status: newStatus });
    }
  };

  const formatPrice = (priceCents: number) => {
    return `$${(priceCents / 100).toFixed(2)}`;
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "PAID":
        return "bg-green-100 text-green-800";
      case "SHIPPED":
        return "bg-blue-100 text-blue-800";
      case "CANCELED":
        return "bg-red-100 text-red-800";
      case "REFUNDED":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <AlertCircle className="h-4 w-4" />;
      case "PAID":
        return <Package className="h-4 w-4" />;
      case "SHIPPED":
        return <Truck className="h-4 w-4" />;
      case "CANCELED":
        return <AlertCircle className="h-4 w-4" />;
      case "REFUNDED":
        return <RefreshCw className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  // Get orders to display
  let displayOrders: Order[] = [];
  if (viewType === "buyer" && currentUser) {
    displayOrders = buyerOrders[currentUser.id] || [];
  } else if (viewType === "seller" && currentSellerProfile) {
    displayOrders = sellerOrders[currentSellerProfile.id] || [];
  }

  // Filter by status if selected
  if (selectedStatus !== "ALL") {
    displayOrders = displayOrders.filter(order => order.status === selectedStatus);
  }

  // Calculate stats
  const stats = {
    total: displayOrders.length,
    pending: displayOrders.filter(o => o.status === "PENDING").length,
    paid: displayOrders.filter(o => o.status === "PAID").length,
    shipped: displayOrders.filter(o => o.status === "SHIPPED").length,
    totalValue: displayOrders.reduce((sum, order) => sum + order.totalCents, 0),
  };

  const canUpdateStatus = viewType === "seller";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            {viewType === "buyer" ? "My Orders" : "Orders to Fulfill"}
          </h3>
          <p className="text-sm text-gray-600">
            {viewType === "buyer"
              ? "Track your order history and status"
              : "Manage and fulfill customer orders"}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Shipped</p>
                <p className="text-2xl font-bold text-blue-600">{stats.shipped}</p>
              </div>
              <Truck className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Value</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatPrice(stats.totalValue)}
                </p>
              </div>
              <Package className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium">Filter by status:</span>
            {["ALL", "PENDING", "PAID", "SHIPPED", "CANCELED", "REFUNDED"].map((status) => (
              <Button
                key={status}
                variant={selectedStatus === status ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedStatus(status as OrderStatus | "ALL")}
              >
                {status}
              </Button>
            ))}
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

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Orders ({displayOrders.length})
            {selectedStatus !== "ALL" && ` - ${selectedStatus}`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-sm text-gray-500">Loading orders...</div>
            </div>
          ) : displayOrders.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <ShoppingCart className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">
                  {selectedStatus !== "ALL"
                    ? `No ${selectedStatus.toLowerCase()} orders found`
                    : "No orders yet"}
                </p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Date</TableHead>
                  {viewType === "buyer" && <TableHead>Seller</TableHead>}
                  {viewType === "seller" && <TableHead>Buyer</TableHead>}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-sm">
                      {order.id.slice(-8)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(order.status)}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(order.status)}
                          <span>{order.status}</span>
                        </div>
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatPrice(order.totalCents)}
                    </TableCell>
                    <TableCell>
                      {order.items ? order.items.length : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    {viewType === "buyer" && (
                      <TableCell className="text-sm">
                        Seller ID: {order.sellerId.slice(-8)}
                      </TableCell>
                    )}
                    {viewType === "seller" && (
                      <TableCell className="text-sm">
                        Buyer ID: {order.buyerId.slice(-8)}
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button size="sm" variant="outline">
                          <Eye className="h-3 w-3" />
                        </Button>
                        {canUpdateStatus && (
                          <div className="flex space-x-1">
                            {order.status === "PENDING" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStatusChange(order.id, "PAID")}
                                disabled={updating[order.id]}
                              >
                                Mark Paid
                              </Button>
                            )}
                            {order.status === "PAID" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStatusChange(order.id, "SHIPPED")}
                                disabled={updating[order.id]}
                              >
                                Ship
                              </Button>
                            )}
                            {(order.status === "PENDING" || order.status === "PAID") && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStatusChange(order.id, "CANCELED")}
                                disabled={updating[order.id]}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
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