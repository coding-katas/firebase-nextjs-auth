import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, setPersistence, browserLocalPersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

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
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let googleProvider: GoogleAuthProvider;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
  
  // Initialize Firestore with the default (primary) database
  // Note: Named databases ('firestore-test') are not fully supported in the Web SDK
  // Use the default database instead
  db = getFirestore(app);
  
  googleProvider = new GoogleAuthProvider();
  
  console.log('✅ Firebase initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize Firebase:', error);
  throw error;
}

// Debug Firebase connection (defer console logs to improve performance)
if (typeof window !== 'undefined') {
  setTimeout(() => {
    console.log('🔥 Firebase initialized with project:', firebaseConfig.projectId);
    console.log('🔥 Using default Firestore database');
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
  }, 500);
}

export { app, auth, db, googleProvider };
