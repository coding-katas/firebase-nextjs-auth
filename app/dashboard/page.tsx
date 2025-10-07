"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/stores/userStore";
import { useAuth } from "@/contexts/AuthContext";
import {
  ShoppingCart,
  Package,
  Store,
  TrendingUp,
  Users,
  ArrowRight
} from "lucide-react";

export default function DashboardPage() {
  const { currentUser, currentSellerProfile } = useUserStore();
  const { user } = useAuth();

  // Fallback user data when Zustand store is empty but Firebase user exists
  const effectiveUser = currentUser || (user ? {
    id: user.uid,
    email: user.email || '',
    name: user.displayName || user.email?.split('@')[0] || 'User',
    roles: ['BUYER', 'SELLER'] as const, // Default to both roles for testing
    createdAt: new Date(),
  } : null);

  const isSeller = effectiveUser?.roles.includes("SELLER");
  const isBuyer = effectiveUser?.roles.includes("BUYER");

  const quickActions = [
    ...(isBuyer ? [
      {
        title: "Browse Products",
        description: "Discover products from our marketplace",
        href: "/dashboard/products",
        icon: Package,
        color: "bg-blue-500"
      },
      {
        title: "My Orders",
        description: "Track your order history",
        href: "/dashboard/orders",
        icon: ShoppingCart,
        color: "bg-green-500"
      }
    ] : []),
    ...(isSeller ? [
      {
        title: "Manage Products",
        description: "Add and edit your product catalog",
        href: "/dashboard/seller/products",
        icon: Package,
        color: "bg-purple-500"
      },
      {
        title: "Fulfill Orders",
        description: "Process customer orders",
        href: "/dashboard/seller/orders",
        icon: ShoppingCart,
        color: "bg-orange-500"
      },
      {
        title: "Store Settings",
        description: "Manage your store profile",
        href: "/dashboard/seller/store",
        icon: Store,
        color: "bg-indigo-500"
      }
    ] : []),
    {
      title: "Profile Settings",
      description: "Update your personal information",
      href: "/dashboard/profile",
      icon: Users,
      color: "bg-gray-500"
    }
  ];

  return (
    <DashboardLayout
      title="Dashboard Overview"
      description="Welcome to your marketplace dashboard"
    >
      <div className="space-y-6">
        {/* Welcome Section */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Welcome back, {effectiveUser?.name}!
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Here's what's happening with your account today.
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  {effectiveUser?.roles.map((role) => (
                    <span
                      key={role}
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        role === "SELLER"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              {isSeller && currentSellerProfile && (
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {currentSellerProfile.storeName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {currentSellerProfile.active ? "Store Active" : "Store Inactive"}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickActions.map((action) => (
              <Card key={action.title} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${action.color}`}>
                      <action.icon className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {action.title}
                      </h4>
                      <p className="text-xs text-gray-600 mt-1">
                        {action.description}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2 p-0 h-auto text-blue-600 hover:text-blue-800"
                        onClick={() => window.location.href = action.href}
                      >
                        Go to {action.title}
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Account Status */}
        <Card>
          <CardHeader>
            <CardTitle>Account Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Account Type</h4>
                <div className="flex flex-wrap gap-1">
                  {effectiveUser?.roles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Member Since</h4>
                <p className="text-sm text-gray-600">
                  {effectiveUser?.createdAt ? new Date(effectiveUser.createdAt).toLocaleDateString() : 'N/A'}
                </p>
              </div>

              {isSeller && currentSellerProfile && (
                <>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-900">Store Status</h4>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        currentSellerProfile.active
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {currentSellerProfile.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-900">Store Name</h4>
                    <p className="text-sm text-gray-600">{currentSellerProfile.storeName}</p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Getting Started */}
        {isSeller && !currentSellerProfile && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="flex items-start space-x-3">
                <Store className="h-6 w-6 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-900">Complete Your Seller Setup</h4>
                  <p className="text-xs text-blue-700 mt-1">
                    Create your seller profile to start listing products and selling on our marketplace.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 text-blue-600 border-blue-600 hover:bg-blue-600 hover:text-white"
                    onClick={() => window.location.href = "/dashboard/profile"}
                  >
                    Create Seller Profile
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
