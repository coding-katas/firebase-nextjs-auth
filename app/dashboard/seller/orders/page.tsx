"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { OrderDashboard } from "@/components/dashboard/OrderDashboard";

export default function SellerOrdersPage() {
  return (
    <DashboardLayout
      title="Orders to Fulfill"
      description="Manage and fulfill customer orders"
    >
      <OrderDashboard viewType="seller" />
    </DashboardLayout>
  );
}