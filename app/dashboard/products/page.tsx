"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ProductDashboard } from "@/components/dashboard/ProductDashboard";

export default function ProductsPage() {
  return (
    <DashboardLayout
      title="Product Catalog"
      description="Browse all available products from our marketplace"
    >
      <ProductDashboard isPublic={true} />
    </DashboardLayout>
  );
}