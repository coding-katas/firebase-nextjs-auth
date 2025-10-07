"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ProductDashboard } from "@/components/dashboard/ProductDashboard";

export default function SellerProductsPage() {
  return (
    <DashboardLayout
      title="My Products"
      description="Manage your product inventory and pricing"
    >
      <ProductDashboard isPublic={false} />
    </DashboardLayout>
  );
}