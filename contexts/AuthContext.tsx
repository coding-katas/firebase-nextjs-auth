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

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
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
      setLoading(false);

      // Handle Firestore operations separately and asynchronously only if user exists
      if (user) {
        // Use setTimeout to defer Firestore operations until after initial render
        setTimeout(() => {
          handleUserFirestoreDocument(user).catch((error) => {
            console.warn('⚠️ Background Firestore operation failed:', error);
          });
        }, 100);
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
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string, name: string) => {
    try {
      console.log('🔄 Creating user account...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('✅ Firebase Auth account created');

      // Update profile with display name
      console.log('🔄 Updating user profile...');
      await updateProfile(userCredential.user, {
        displayName: name,
      });
      console.log('✅ User profile updated');

      // Create user document in Firestore with error handling
      try {
        console.log('🔄 Creating Firestore document...');
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          displayName: name,
          photoURL: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        console.log('✅ User document created successfully in Firestore');
      } catch (firestoreError) {
        console.warn('⚠️ Failed to create user document in Firestore:', firestoreError);
        // Don't throw - user account was created successfully, just Firestore failed
        console.log('✅ Sign up completed successfully (without Firestore document)');
      }

      console.log('✅ Sign up process completed successfully');
      return userCredential.user;
    } catch (error) {
      console.error('❌ Sign up failed:', error);
      throw error;
    }
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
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

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
