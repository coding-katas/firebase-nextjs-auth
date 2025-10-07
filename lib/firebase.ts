import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Validate Firebase configuration
if (!firebaseConfig.apiKey || firebaseConfig.apiKey === 'your-firebase-api-key') {
  console.error('❌ Firebase is not configured!');
  console.error('📋 Please follow these steps:');
  console.error('1. Create a Firebase project at https://console.firebase.google.com');
  console.error('2. Get your Firebase config from Project Settings');
  console.error('3. Update .env.local with your Firebase credentials');
  console.error('4. See docs/FIREBASE_SETUP.md for detailed instructions');
  throw new Error('Firebase configuration is missing. Please set up your .env.local file.');
}

// Initialize Firebase (client-side)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Debug Firebase connection (defer console logs to improve performance)
if (typeof window !== 'undefined') {
  setTimeout(() => {
    console.log('🔥 Firebase initialized with project:', firebaseConfig.projectId);
  }, 0);
}

// Set auth persistence to local storage (browser restart safe)
if (typeof window !== 'undefined') {
  // Defer non-critical operations to avoid blocking initial load
  setTimeout(() => {
    setPersistence(auth, browserLocalPersistence).then(() => {
      console.log('✅ Auth persistence set to local storage');
    }).catch((error) => {
      console.warn('⚠️ Failed to set auth persistence:', error);
    });

    // Test Firestore connectivity (optional) - defer this too
    import('firebase/firestore').then(({ enableNetwork }) => {
      enableNetwork(db).catch((error) => {
        console.warn('⚠️ Failed to enable Firestore network:', error);
      });
    });
  }, 500);
}

export { app, auth, db, googleProvider };
