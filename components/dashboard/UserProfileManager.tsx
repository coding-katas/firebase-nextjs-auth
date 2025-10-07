"use client";

import { useState, useEffect } from "react";
import { useUserStore } from "@/stores/userStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { User, Store, Mail, Calendar, Save, Edit, Plus } from "lucide-react";
import { UpdateUser, CreateSellerProfile, UpdateSellerProfile } from "@/lib/schemas";

export function UserProfileManager() {
  const {
    currentUser,
    currentSellerProfile,
    loading,
    error,
    updateUser,
    createSellerProfile,
    updateSellerProfile,
    clearError,
  } = useUserStore();

  const [isEditingUser, setIsEditingUser] = useState(false);
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  // User form state
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
  });

  // Seller profile form state
  const [storeForm, setStoreForm] = useState({
    displayName: "",
    storeName: "",
    contactEmail: "",
    active: true,
  });

  useEffect(() => {
    if (currentUser) {
      setUserForm({
        name: currentUser.name,
        email: currentUser.email,
      });
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentSellerProfile) {
      setStoreForm({
        displayName: currentSellerProfile.displayName,
        storeName: currentSellerProfile.storeName,
        contactEmail: currentSellerProfile.contactEmail,
        active: currentSellerProfile.active,
      });
    }
  }, [currentSellerProfile]);

  const handleUpdateUser = async () => {
    if (!currentUser) return;

    const updates: UpdateUser = {};
    if (userForm.name !== currentUser.name) updates.name = userForm.name;
    if (userForm.email !== currentUser.email) updates.email = userForm.email;

    if (Object.keys(updates).length > 0) {
      await updateUser(currentUser.id, updates);
    }
    setIsEditingUser(false);
  };

  const handleCreateSellerProfile = async () => {
    if (!currentUser) return;

    const profileData: CreateSellerProfile = {
      displayName: storeForm.displayName,
      storeName: storeForm.storeName,
      contactEmail: storeForm.contactEmail,
      active: storeForm.active,
    };

    const success = await createSellerProfile(currentUser.id, profileData);
    if (success) {
      setIsCreatingStore(false);
    }
  };

  const handleUpdateSellerProfile = async () => {
    if (!currentUser || !currentSellerProfile) return;

    const updates: UpdateSellerProfile = {};
    if (storeForm.displayName !== currentSellerProfile.displayName) {
      updates.displayName = storeForm.displayName;
    }
    if (storeForm.storeName !== currentSellerProfile.storeName) {
      updates.storeName = storeForm.storeName;
    }
    if (storeForm.contactEmail !== currentSellerProfile.contactEmail) {
      updates.contactEmail = storeForm.contactEmail;
    }
    if (storeForm.active !== currentSellerProfile.active) {
      updates.active = storeForm.active;
    }

    if (Object.keys(updates).length > 0) {
      await updateSellerProfile(currentUser.id, updates);
    }
    setIsEditingStore(false);
  };

  const canSell = currentUser?.roles.includes("SELLER");
  const hasSellerProfile = !!currentSellerProfile;

  if (!currentUser) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-gray-500">Please log in to view your profile.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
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

      {/* User Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <CardTitle>User Profile</CardTitle>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditingUser(!isEditingUser)}
            >
              <Edit className="h-4 w-4 mr-1" />
              {isEditingUser ? "Cancel" : "Edit"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              {isEditingUser ? (
                <Input
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="Enter your name"
                />
              ) : (
                <p className="text-sm">{currentUser.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              {isEditingUser ? (
                <Input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  placeholder="Enter your email"
                />
              ) : (
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <p className="text-sm">{currentUser.email}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Roles</label>
            <div className="flex space-x-2">
              {currentUser.roles.map((role) => (
                <Badge
                  key={role}
                  variant={role === "SELLER" ? "default" : "secondary"}
                >
                  {role}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Member Since</label>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <p className="text-sm">{new Date(currentUser.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          {isEditingUser && (
            <div className="pt-4 border-t">
              <Button onClick={handleUpdateUser} disabled={loading}>
                <Save className="h-4 w-4 mr-1" />
                Save Changes
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seller Profile */}
      {canSell && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Store className="h-5 w-5" />
                <CardTitle>Seller Profile</CardTitle>
              </div>
              {hasSellerProfile ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingStore(!isEditingStore)}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  {isEditingStore ? "Cancel" : "Edit Store"}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreatingStore(!isCreatingStore)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  {isCreatingStore ? "Cancel" : "Create Store"}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!hasSellerProfile && !isCreatingStore ? (
              <div className="text-center py-8">
                <Store className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">
                  You don't have a seller profile yet.
                </p>
                <p className="text-xs text-gray-400">
                  Create one to start selling products.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Display Name</label>
                  {(isEditingStore || isCreatingStore) ? (
                    <Input
                      value={storeForm.displayName}
                      onChange={(e) => setStoreForm({ ...storeForm, displayName: e.target.value })}
                      placeholder="Your display name"
                    />
                  ) : (
                    <p className="text-sm">{currentSellerProfile?.displayName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Store Name</label>
                  {(isEditingStore || isCreatingStore) ? (
                    <Input
                      value={storeForm.storeName}
                      onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                      placeholder="Your store name"
                    />
                  ) : (
                    <p className="text-sm">{currentSellerProfile?.storeName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Contact Email</label>
                  {(isEditingStore || isCreatingStore) ? (
                    <Input
                      type="email"
                      value={storeForm.contactEmail}
                      onChange={(e) => setStoreForm({ ...storeForm, contactEmail: e.target.value })}
                      placeholder="Store contact email"
                    />
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <p className="text-sm">{currentSellerProfile?.contactEmail}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  {(isEditingStore || isCreatingStore) ? (
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={storeForm.active}
                        onChange={(e) => setStoreForm({ ...storeForm, active: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm">Store is active</span>
                    </div>
                  ) : (
                    <Badge variant={currentSellerProfile?.active ? "default" : "secondary"}>
                      {currentSellerProfile?.active ? "Active" : "Inactive"}
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {(isEditingStore || isCreatingStore) && (
              <div className="pt-4 border-t">
                <Button
                  onClick={isCreatingStore ? handleCreateSellerProfile : handleUpdateSellerProfile}
                  disabled={loading}
                >
                  <Save className="h-4 w-4 mr-1" />
                  {isCreatingStore ? "Create Store" : "Save Changes"}
                </Button>
              </div>
            )}

            {hasSellerProfile && !isEditingStore && (
              <div className="pt-4 border-t text-xs text-gray-500">
                Store created: {new Date(currentSellerProfile!.createdAt).toLocaleDateString()}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}