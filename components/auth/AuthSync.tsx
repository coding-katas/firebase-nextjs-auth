'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useUserStore } from '@/stores/userStore';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { sellerProfileRepo } from '@/lib/repositories/sellerProfileRepo';
import { UserRole } from '@/lib/schemas';

export function AuthSync() {
  const { user, loading } = useAuth();
  const { setCurrentUser } = useUserStore();

  useEffect(() => {
    const syncUserData = async () => {
      if (!user || loading) {
        setCurrentUser(null);
        return;
      }

      try {
        // Get user data from Firestore
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          const syncedUser = {
            id: user.uid,
            email: user.email || '',
            name: userData.displayName || user.displayName || '',
            roles: userData.roles || ['BUYER'],
            createdAt: userData.createdAt ? new Date(userData.createdAt) : new Date(),
          };

          console.log('🔄 Syncing user data to store:', syncedUser);
          setCurrentUser(syncedUser);

          // Load seller profile if user has SELLER role
          if (syncedUser.roles.includes('SELLER')) {
            try {
              console.log('🔄 Loading seller profile...');
              const sellerProfile = await sellerProfileRepo.getById(user.uid);
              if (sellerProfile) {
                console.log('✅ Seller profile loaded:', sellerProfile);
                // The setCurrentUser will trigger the useUserStore to load the seller profile
              }
            } catch (profileError) {
              console.warn('⚠️ Failed to load seller profile:', profileError);
            }
          }
        } else {
          // Fallback if Firestore document doesn't exist - assume both roles for testing
          const fallbackUser = {
            id: user.uid,
            email: user.email || '',
            name: user.displayName || user.email?.split('@')[0] || 'User',
            roles: ['BUYER', 'SELLER'] as UserRole[], // Default to both roles when Firestore fails
            createdAt: new Date(),
          };

          console.log('⚠️ Using fallback user data with both roles:', fallbackUser);
          setCurrentUser(fallbackUser);
        }
      } catch (error) {
        console.error('❌ Failed to sync user data:', error);
        // Still set basic user data even if Firestore fails - include both roles for testing
        const basicUser = {
          id: user.uid,
          email: user.email || '',
          name: user.displayName || user.email?.split('@')[0] || 'User',
          roles: ['BUYER', 'SELLER'] as UserRole[], // Default to both roles for testing
          createdAt: new Date(),
        };
        setCurrentUser(basicUser);
      }
    };

    syncUserData();
  }, [user, loading, setCurrentUser]);

  // This component doesn't render anything
  return null;
}