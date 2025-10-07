"use client";

import { ReactNode } from "react";
import { useUserStore } from "@/stores/userStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ShoppingCart,
  Package,
  Users,
  Store,
  TrendingUp,
  Settings,
  LogOut,
  User
} from "lucide-react";

interface DashboardLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
}

export function DashboardLayout({ children, title, description }: DashboardLayoutProps) {
  const { currentUser, currentSellerProfile, logout } = useUserStore();

  const isSeller = currentUser?.roles.includes("SELLER");
  const isBuyer = currentUser?.roles.includes("BUYER");

  const navigation = [
    ...(isBuyer ? [
      { name: "My Orders", href: "/dashboard/orders", icon: ShoppingCart },
      { name: "Browse Products", href: "/dashboard/products", icon: Package },
    ] : []),
    ...(isSeller ? [
      { name: "My Products", href: "/dashboard/seller/products", icon: Package },
      { name: "Orders to Fulfill", href: "/dashboard/seller/orders", icon: ShoppingCart },
      { name: "Store Analytics", href: "/dashboard/seller/analytics", icon: TrendingUp },
      { name: "Store Settings", href: "/dashboard/seller/store", icon: Store },
    ] : []),
    { name: "Profile", href: "/dashboard/profile", icon: User },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
        <div className="flex h-16 items-center justify-between px-6 border-b">
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        </div>

        {/* User Info */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
              <User className="h-5 w-5 text-gray-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{currentUser?.name}</p>
              <p className="text-xs text-gray-500">{currentUser?.email}</p>
              {isSeller && currentSellerProfile && (
                <p className="text-xs text-blue-600">{currentSellerProfile.storeName}</p>
              )}
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {currentUser?.roles.map((role) => (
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

        {/* Navigation */}
        <nav className="mt-6 px-3">
          <ul className="space-y-1">
            {navigation.map((item) => (
              <li key={item.name}>
                <a
                  href={item.href}
                  className="group flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 hover:text-gray-900"
                >
                  <item.icon className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500" />
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Logout */}
        <div className="absolute bottom-6 left-6 right-6">
          <Button
            onClick={logout}
            variant="outline"
            className="w-full justify-start"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="pl-64">
        <div className="sticky top-0 z-40 bg-white shadow-sm border-b">
          <div className="px-6 py-4">
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-gray-600">{description}</p>
            )}
          </div>
        </div>

        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}