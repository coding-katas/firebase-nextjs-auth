"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { OrderDashboard } from "@/components/dashboard/OrderDashboard";

export default function OrdersPage() {
  return (
    <DashboardLayout
      title="My Orders"
      description="Track your order history and status"
    >
      <OrderDashboard viewType="buyer" />
    </DashboardLayout>
  );
}