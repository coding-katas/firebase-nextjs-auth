#!/usr/bin/env tsx

/**
 * Script to import sample data into Firestore for testing
 *
 * Usage:
 * npm run import-sample-data
 *
 * This script will:
 * 1. Read the sample data from docs/sample-data-real-users.json
 * 2. Import users, buyer profiles, seller profiles, products, and orders
 * 3. Create all documents in the firestore-test database
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

// Firebase config (same as in lib/firebase.ts)
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'firestore-test'); // Target the test database

interface SampleData {
  users: any[];
  buyerProfiles: any[];
  sellerProfiles: any[];
  products: any[];
  orders: any[];
  orderItems: any[];
}

interface FirestoreDocument {
  name: string;
  fields: any;
  createTime: string;
  updateTime: string;
}

// Helper function to parse Firestore export format
function parseFirestoreExport(firestoreArray: FirestoreDocument[]): SampleData {
  const result: SampleData = {
    users: [],
    buyerProfiles: [],
    sellerProfiles: [],
    products: [],
    orders: [],
    orderItems: []
  };

  firestoreArray.forEach(doc => {
    const collection = doc.name.split('/')[5]; // Extract collection name from path
    const id = doc.name.split('/')[6]; // Extract document ID from path

    // Convert Firestore fields to simple object
    const data: any = { id };
    Object.keys(doc.fields).forEach(key => {
      const field = doc.fields[key];
      if (field.stringValue) data[key] = field.stringValue;
      else if (field.integerValue) data[key] = parseInt(field.integerValue);
      else if (field.booleanValue !== undefined) data[key] = field.booleanValue;
      else if (field.timestampValue) data[key] = field.timestampValue;
      else if (field.arrayValue) {
        if (key === 'roles') {
          data[key] = field.arrayValue.values.map((v: any) => v.stringValue);
        } else if (key === 'items') {
          data[key] = field.arrayValue.values.map((v: any) => {
            const item: any = {};
            Object.keys(v.mapValue.fields).forEach(itemKey => {
              const itemField = v.mapValue.fields[itemKey];
              if (itemField.stringValue) item[itemKey] = itemField.stringValue;
              else if (itemField.integerValue) item[itemKey] = parseInt(itemField.integerValue);
            });
            return item;
          });
        }
      }
    });

    // Add to appropriate collection
    switch (collection) {
      case 'users': result.users.push(data); break;
      case 'buyerProfiles': result.buyerProfiles.push(data); break;
      case 'sellerProfiles': result.sellerProfiles.push(data); break;
      case 'products': result.products.push(data); break;
      case 'orders': result.orders.push(data); break;
      case 'orderItems': result.orderItems.push(data); break;
    }
  });

  return result;
}

async function importSampleData() {
  try {
    console.log('🔄 Starting sample data import...');

    // Read sample data
    const sampleDataPath = join(process.cwd(), 'docs', 'sample-data-real-users.json');
    const sampleDataRaw = readFileSync(sampleDataPath, 'utf-8');
    const rawData = JSON.parse(sampleDataRaw);

    // Check if it's Firestore export format (array) or clean JSON format (object)
    let sampleData: SampleData;
    if (Array.isArray(rawData)) {
      console.log('📄 Detected Firestore export format, parsing...');
      sampleData = parseFirestoreExport(rawData);
    } else {
      console.log('📄 Detected clean JSON format');
      sampleData = rawData as SampleData;
    }

    console.log('📊 Sample data loaded:');
    console.log(`  - ${sampleData.users.length} users`);
    console.log(`  - ${sampleData.buyerProfiles.length} buyer profiles`);
    console.log(`  - ${sampleData.sellerProfiles.length} seller profiles`);
    console.log(`  - ${sampleData.products.length} products`);
    console.log(`  - ${sampleData.orders.length} orders`);
    console.log(`  - ${sampleData.orderItems.length} order items`);

    // Import users
    console.log('\\n👤 Importing users...');
    for (const user of sampleData.users) {
      const userDoc = doc(db, 'users', user.id);
      await setDoc(userDoc, {
        ...user,
        createdAt: new Date(user.createdAt),
      });
      console.log(`  ✅ User: ${user.email}`);
    }

    // Import buyer profiles
    console.log('\\n🛒 Importing buyer profiles...');
    for (const profile of sampleData.buyerProfiles) {
      const profileDoc = doc(db, 'buyerProfiles', profile.id);
      await setDoc(profileDoc, {
        ...profile,
        createdAt: new Date(profile.createdAt),
      });
      console.log(`  ✅ Buyer profile: ${profile.displayName}`);
    }

    // Import seller profiles
    console.log('\\n🏪 Importing seller profiles...');
    for (const profile of sampleData.sellerProfiles) {
      const profileDoc = doc(db, 'sellerProfiles', profile.id);
      await setDoc(profileDoc, {
        ...profile,
        createdAt: new Date(profile.createdAt),
      });
      console.log(`  ✅ Seller profile: ${profile.storeName}`);
    }

    // Import products
    console.log('\\n📦 Importing products...');
    for (const product of sampleData.products) {
      const productDoc = doc(db, 'products', product.id);
      await setDoc(productDoc, {
        ...product,
        createdAt: new Date(product.createdAt),
      });
      console.log(`  ✅ Product: ${product.name} - $${(product.priceCents / 100).toFixed(2)}`);
    }

    // Import orders
    console.log('\\n📋 Importing orders...');
    for (const order of sampleData.orders) {
      const orderDoc = doc(db, 'orders', order.id);
      await setDoc(orderDoc, {
        ...order,
        createdAt: new Date(order.createdAt),
        items: order.items.map((item: any) => ({
          ...item,
        })),
      });
      console.log(`  ✅ Order: ${order.id} - ${order.status} - $${(order.totalCents / 100).toFixed(2)}`);
    }

    // Import order items (separate collection)
    console.log('\\n📄 Importing order items...');
    for (const item of sampleData.orderItems) {
      const itemDoc = doc(db, 'orderItems', item.id);
      await setDoc(itemDoc, item);
      console.log(`  ✅ Order item: ${item.productName} x${item.quantity}`);
    }

    console.log('\\n🎉 Sample data import completed successfully!');
    console.log('\\n📍 All data has been written to the "firestore-test" database.');
    console.log('\\n🔍 You can now test the application with realistic data.');

  } catch (error) {
    console.error('❌ Error importing sample data:', error);
    process.exit(1);
  }
}

// Run the import
importSampleData();