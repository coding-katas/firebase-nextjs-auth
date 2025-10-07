import { create } from "zustand";
import { persist } from "zustand/middleware";
import { userRepo } from "@/lib/repositories/userRepo";
import { sellerProfileRepo } from "@/lib/repositories/sellerProfileRepo";
import { User, CreateUser, UpdateUser, SellerProfile, CreateSellerProfile, UpdateSellerProfile } from "@/lib/schemas";

type UserState = {
  // Current user state
  currentUser: User | null;
  currentSellerProfile: SellerProfile | null;
  isAuthenticated: boolean;

  // Users and profiles
  usersById: Record<string, User>;
  sellerProfilesById: Record<string, SellerProfile>;
  loading: boolean;
  updating: Record<string, boolean>;
  error?: string;

  // Actions
  setCurrentUser: (user: User | null) => void;
  loadUser: (id: string) => Promise<void>;
  loadUserByEmail: (email: string) => Promise<void>;
  createUser: (id: string, userData: CreateUser) => Promise<User | null>;
  updateUser: (id: string, updates: UpdateUser) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  getUsersByRole: (role: string) => Promise<User[]>;

  // Seller Profile Actions
  loadSellerProfile: (id: string) => Promise<void>;
  createSellerProfile: (id: string, profileData: CreateSellerProfile) => Promise<SellerProfile | null>;
  updateSellerProfile: (id: string, updates: UpdateSellerProfile) => Promise<void>;
  deleteSellerProfile: (id: string) => Promise<void>;
  loadActiveSellerProfiles: () => Promise<void>;

  // Auth helpers
  logout: () => void;
  clearError: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      currentSellerProfile: null,
      isAuthenticated: false,
      usersById: {},
      sellerProfilesById: {},
      loading: false,
      updating: {},
      error: undefined,

      // Actions
      setCurrentUser(user: User | null) {
        set({
          currentUser: user,
          isAuthenticated: !!user,
        });

        // Load seller profile if user has SELLER role
        if (user && user.roles.includes("SELLER")) {
          get().loadSellerProfile(user.id);
        } else {
          set({ currentSellerProfile: null });
        }
      },

      async loadUser(id: string) {
        set({ loading: true, error: undefined });
        try {
          const user = await userRepo.getById(id);
          if (user) {
            set((state) => ({
              usersById: { ...state.usersById, [id]: user },
              loading: false,
            }));
          } else {
            set({ loading: false, error: "User not found" });
          }
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to load user" });
        }
      },

      async loadUserByEmail(email: string) {
        set({ loading: true, error: undefined });
        try {
          const user = await userRepo.getByEmail(email);
          if (user) {
            set((state) => ({
              usersById: { ...state.usersById, [user.id]: user },
              loading: false,
            }));
          } else {
            set({ loading: false, error: "User not found" });
          }
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to load user by email" });
        }
      },

      async createUser(id: string, userData: CreateUser) {
        set({ loading: true, error: undefined });
        try {
          const user = await userRepo.create(id, userData);
          set((state) => ({
            usersById: { ...state.usersById, [id]: user },
            loading: false,
          }));
          return user;
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to create user" });
          return null;
        }
      },

      async updateUser(id: string, updates: UpdateUser) {
        const originalUser = get().usersById[id];
        if (!originalUser) {
          set({ error: "User not found" });
          return;
        }

        // Optimistic update
        const updatedUser = { ...originalUser, ...updates };
        set((state) => ({
          usersById: { ...state.usersById, [id]: updatedUser },
          updating: { ...state.updating, [id]: true },
          error: undefined,
          // Update current user if it's the same user
          currentUser: state.currentUser?.id === id ? updatedUser : state.currentUser,
        }));

        try {
          await userRepo.update(id, updates);
        } catch (error: any) {
          // Rollback on failure
          set((state) => ({
            usersById: { ...state.usersById, [id]: originalUser },
            currentUser: state.currentUser?.id === id ? originalUser : state.currentUser,
            error: error.message || "Failed to update user",
          }));
        } finally {
          set((state) => {
            const { [id]: _, ...rest } = state.updating;
            return { updating: rest };
          });
        }
      },

      async deleteUser(id: string) {
        set((state) => ({ updating: { ...state.updating, [id]: true }, error: undefined }));
        try {
          await userRepo.delete(id);
          set((state) => {
            const { [id]: _, ...remainingUsers } = state.usersById;
            const { [id]: __, ...remainingUpdating } = state.updating;

            return {
              usersById: remainingUsers,
              updating: remainingUpdating,
              // Clear current user if it's the deleted user
              currentUser: state.currentUser?.id === id ? null : state.currentUser,
              isAuthenticated: state.currentUser?.id === id ? false : state.isAuthenticated,
            };
          });
        } catch (error: any) {
          set((state) => {
            const { [id]: _, ...rest } = state.updating;
            return { updating: rest, error: error.message || "Failed to delete user" };
          });
        }
      },

      async getUsersByRole(role: string) {
        set({ loading: true, error: undefined });
        try {
          const users = await userRepo.getUsersByRole(role);
          set((state) => ({
            usersById: {
              ...state.usersById,
              ...users.reduce((acc, user) => ({ ...acc, [user.id]: user }), {}),
            },
            loading: false,
          }));
          return users;
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to load users by role" });
          return [];
        }
      },

      // Seller Profile Actions
      async loadSellerProfile(id: string) {
        set({ loading: true, error: undefined });
        try {
          const profile = await sellerProfileRepo.getById(id);
          if (profile) {
            set((state) => ({
              sellerProfilesById: { ...state.sellerProfilesById, [id]: profile },
              currentSellerProfile: state.currentUser?.id === id ? profile : state.currentSellerProfile,
              loading: false,
            }));
          } else {
            set({ loading: false });
          }
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to load seller profile" });
        }
      },

      async createSellerProfile(id: string, profileData: CreateSellerProfile) {
        set({ loading: true, error: undefined });
        try {
          const profile = await sellerProfileRepo.create(id, profileData);
          set((state) => ({
            sellerProfilesById: { ...state.sellerProfilesById, [id]: profile },
            currentSellerProfile: state.currentUser?.id === id ? profile : state.currentSellerProfile,
            loading: false,
          }));
          return profile;
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to create seller profile" });
          return null;
        }
      },

      async updateSellerProfile(id: string, updates: UpdateSellerProfile) {
        const originalProfile = get().sellerProfilesById[id];
        if (!originalProfile) {
          set({ error: "Seller profile not found" });
          return;
        }

        // Optimistic update
        const updatedProfile = { ...originalProfile, ...updates };
        set((state) => ({
          sellerProfilesById: { ...state.sellerProfilesById, [id]: updatedProfile },
          updating: { ...state.updating, [id]: true },
          error: undefined,
          currentSellerProfile: state.currentUser?.id === id ? updatedProfile : state.currentSellerProfile,
        }));

        try {
          await sellerProfileRepo.update(id, updates);
        } catch (error: any) {
          // Rollback on failure
          set((state) => ({
            sellerProfilesById: { ...state.sellerProfilesById, [id]: originalProfile },
            currentSellerProfile: state.currentUser?.id === id ? originalProfile : state.currentSellerProfile,
            error: error.message || "Failed to update seller profile",
          }));
        } finally {
          set((state) => {
            const { [id]: _, ...rest } = state.updating;
            return { updating: rest };
          });
        }
      },

      async deleteSellerProfile(id: string) {
        set((state) => ({ updating: { ...state.updating, [id]: true }, error: undefined }));
        try {
          await sellerProfileRepo.delete(id);
          set((state) => {
            const { [id]: _, ...remainingProfiles } = state.sellerProfilesById;
            const { [id]: __, ...remainingUpdating } = state.updating;

            return {
              sellerProfilesById: remainingProfiles,
              updating: remainingUpdating,
              currentSellerProfile: state.currentUser?.id === id ? null : state.currentSellerProfile,
            };
          });
        } catch (error: any) {
          set((state) => {
            const { [id]: _, ...rest } = state.updating;
            return { updating: rest, error: error.message || "Failed to delete seller profile" };
          });
        }
      },

      async loadActiveSellerProfiles() {
        set({ loading: true, error: undefined });
        try {
          const profiles = await sellerProfileRepo.getActiveProfiles();
          set((state) => ({
            sellerProfilesById: {
              ...state.sellerProfilesById,
              ...profiles.reduce((acc, profile) => ({ ...acc, [profile.id]: profile }), {}),
            },
            loading: false,
          }));
        } catch (error: any) {
          set({ loading: false, error: error.message || "Failed to load active seller profiles" });
        }
      },

      // Auth helpers
      logout() {
        set({
          currentUser: null,
          currentSellerProfile: null,
          isAuthenticated: false,
          error: undefined,
        });
      },

      clearError() {
        set({ error: undefined });
      },
    }),
    {
      name: 'user-store',
      partialize: (state) => ({
        currentUser: state.currentUser,
        currentSellerProfile: state.currentSellerProfile,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);