"use client";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { UserProfileManager } from "@/components/dashboard/UserProfileManager";

export default function ProfilePage() {
  return (
    <DashboardLayout
      title="Profile Settings"
      description="Manage your user profile and seller information"
    >
      <UserProfileManager />
    </DashboardLayout>
  );
}