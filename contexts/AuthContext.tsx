'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import {
  type User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { sellerProfileRepo } from '@/lib/repositories/sellerProfileRepo';
import { buyerProfileRepo } from '@/lib/repositories/buyerProfileRepo';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, roles?: string[]) => Promise<User>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUserProfile: (displayName: string, photoURL?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('🔄 Auth state changed:', user ? `User: ${user.email}` : 'No user');
      setUser(user);

      // Set loading to false much faster on subsequent loads
      if (initialLoad) {
        setLoading(false);
        setInitialLoad(false);
      } else {
        // For route changes, set loading to false immediately
        setLoading(false);
      }

      // Handle Firestore operations separately and asynchronously only if user exists
      if (user) {
        // Use requestIdleCallback for better performance, fallback to setTimeout
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          window.requestIdleCallback(() => {
            handleUserFirestoreDocument(user).catch((error) => {
              console.warn('⚠️ Background Firestore operation failed:', error);
            });
          });
        } else {
          setTimeout(() => {
            handleUserFirestoreDocument(user).catch((error) => {
              console.warn('⚠️ Background Firestore operation failed:', error);
            });
          }, 500);
        }
      }
    });

    return unsubscribe;
  }, []);

  const handleUserFirestoreDocument = async (user: User) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);

      if (!userDoc.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        console.log('✅ User document created in Firestore');
      }
    } catch (firestoreError) {
      console.warn('⚠️ Failed to access Firestore:', firestoreError);
      // This is fine - authentication works without Firestore
    }
  };

  const signIn = async (email: string, password: string) => {
    // Firebase auth only - no waiting for Firestore
    await signInWithEmailAndPassword(auth, email, password);
    // Firestore operations happen in background via onAuthStateChanged
  };

  const signUp = async (email: string, password: string, name: string, roles: string[] = ['BUYER']) => {
    try {
      console.log('🔄 Creating user account...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ Firebase Auth account created');

      // Update profile with display name immediately
      await updateProfile(userCredential.user, {
        displayName: name,
      });

      // Defer Firestore operations to background for faster signup
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        window.requestIdleCallback(() => {
          createUserFirestoreDocument(userCredential.user, name, roles);
        });
      } else {
        setTimeout(() => {
          createUserFirestoreDocument(userCredential.user, name, roles);
        }, 100);
      }

      console.log('✅ Sign up process completed successfully');
      return userCredential.user;
    } catch (error) {
      console.error('❌ Sign up failed:', error);
      throw error;
    }
  };

  const createUserFirestoreDocument = async (user: User, name: string, roles: string[]) => {
    try {
      console.log('🔄 Creating Firestore document in background...');

      // Create user document
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: name,
        photoURL: null,
        roles: roles,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      console.log('✅ User document created successfully in Firestore');

      // Create buyer profile if user has BUYER role
      if (roles.includes('BUYER')) {
        try {
          console.log('🔄 Creating buyer profile...');
          const buyerProfile = await buyerProfileRepo.create(user.uid, {
            displayName: name,
            shippingAddress: 'Default Address - Please update in profile',
            contactEmail: user.email || '',
            preferredPaymentMethod: 'Credit Card',
            active: true,
          });
          console.log('✅ Buyer profile created successfully:', buyerProfile);
        } catch (buyerError) {
          console.warn('⚠️ Failed to create buyer profile:', buyerError);
        }
      }

      // Create seller profile if user has SELLER role
      if (roles.includes('SELLER')) {
        try {
          console.log('🔄 Creating seller profile...');
          const sellerProfile = await sellerProfileRepo.create(user.uid, {
            displayName: name,
            storeName: `${name}'s Store`,
            contactEmail: user.email || '',
            active: true,
          });
          console.log('✅ Seller profile created successfully:', sellerProfile);
        } catch (sellerError) {
          console.warn('⚠️ Failed to create seller profile:', sellerError);
        }
      }

    } catch (firestoreError) {
      console.warn('⚠️ Failed to create user document in Firestore:', firestoreError);
    }
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    // Fast logout - Firebase auth only
    await firebaseSignOut(auth);
    // State clearing happens via onAuthStateChanged
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const updateUserProfile = async (displayName: string, photoURL?: string) => {
    if (!user) return;

    await updateProfile(user, {
      displayName,
      photoURL: photoURL || user.photoURL,
    });

    // Update Firestore
    await setDoc(
      doc(db, 'users', user.uid),
      {
        displayName,
        photoURL: photoURL || user.photoURL,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    // Force refresh the user
    setUser(auth.currentUser);
  };

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    updateUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
