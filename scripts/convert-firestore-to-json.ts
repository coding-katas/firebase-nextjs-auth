#!/usr/bin/env tsx

/**
 * Script to convert Firestore export format to clean JSON format
 *
 * Usage:
 * npm run convert-firestore-to-json
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface FirestoreDocument {
  name: string;
  fields: any;
  createTime: string;
  updateTime: string;
}

interface SampleData {
  users: any[];
  buyerProfiles: any[];
  sellerProfiles: any[];
  products: any[];
  orders: any[];
  orderItems: any[];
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

async function convertFirestoreToJson() {
  try {
    console.log('🔄 Converting Firestore export to clean JSON format...');

    // Read the current file
    const inputPath = join(process.cwd(), 'docs', 'sample-data-real-users.json');
    const outputPath = inputPath; // Overwrite the same file

    const rawData = JSON.parse(readFileSync(inputPath, 'utf-8'));

    if (!Array.isArray(rawData)) {
      console.log('✅ File is already in clean JSON format');
      return;
    }

    console.log('📄 Converting from Firestore export format...');
    const cleanData = parseFirestoreExport(rawData);

    console.log('📊 Converted data:');
    console.log(`  - ${cleanData.users.length} users`);
    console.log(`  - ${cleanData.buyerProfiles.length} buyer profiles`);
    console.log(`  - ${cleanData.sellerProfiles.length} seller profiles`);
    console.log(`  - ${cleanData.products.length} products`);
    console.log(`  - ${cleanData.orders.length} orders`);
    console.log(`  - ${cleanData.orderItems.length} order items`);

    // Write the clean JSON format
    writeFileSync(outputPath, JSON.stringify(cleanData, null, 2), 'utf-8');

    console.log('✅ Conversion completed successfully!');
    console.log(`📁 File saved to: ${outputPath}`);

  } catch (error) {
    console.error('❌ Error converting file:', error);
    process.exit(1);
  }
}

// Run the conversion
convertFirestoreToJson();