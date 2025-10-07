# Firestore Database Setup Steps

This document outlines the proper order of operations when setting up a Firestore database with security rules, indexes, and sample data.

---

## ⚠️ Important: Order of Operations

The order matters! Follow these steps sequentially:

1. **Create Firestore Indexes** (firestore.indexes.json)
2. **Deploy Security Rules** (firestore.rules)
3. **Import Sample Data** (sample-data-real-users-2.json)

---

## Why This Order?

### Step 1: Create Indexes First
**Before** importing data, you need to define composite indexes for compound queries.

**Why?**
- Firestore requires composite indexes for queries that filter and order by different fields
- If you import data first, then add indexes, users will get errors until indexes finish building
- Index creation can take minutes to hours depending on data size
- It's better to have indexes ready before data arrives

**Example:** The query `where('buyerId', '==', userId).orderBy('createdAt')` requires an index on `(buyerId, createdAt)`.

### Step 2: Deploy Security Rules
Security rules control who can read/write data.

**Why before data import?**
- Rules protect your data from unauthorized access
- If you import data first without proper rules, your database might be exposed
- Admin SDK bypasses rules during import, but client SDK queries will fail if rules aren't ready

### Step 3: Import Sample Data Last
Once indexes and rules are in place, you can safely import data.

**Why last?**
- Indexes are ready to handle the data
- Security rules are enforced for all client operations
- No "missing index" errors when users query the data

---

## Detailed Steps

### Step 1: Create and Deploy Firestore Indexes

#### 1.1 Define Indexes in `firestore.indexes.json`

```json
{
  "indexes": [
    {
      "collectionGroup": "products",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "active",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "createdAt",
          "order": "ASCENDING"
        }
      ]
    },
    {
      "collectionGroup": "orders",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "buyerId",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "createdAt",
          "order": "ASCENDING"
        }
      ]
    },
    {
      "collectionGroup": "orders",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "sellerId",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "createdAt",
          "order": "ASCENDING"
        }
      ]
    }
  ],
  "fieldOverrides": []
}
```

**Common Indexes You'll Need:**
- **Products**: `(active, createdAt)` - for filtering active products by date
- **Products**: `(sellerId, createdAt)` - for seller's product list
- **Orders**: `(buyerId, createdAt)` - for buyer's order history
- **Orders**: `(sellerId, createdAt)` - for seller's order list
- **Orders**: `(status, createdAt)` - for filtering by order status

#### 1.2 Deploy Indexes

```powershell
# Make sure firebase.json references the indexes file
firebase deploy --only firestore:indexes --project project-custom-01
```

**Expected Output:**
```
✓ firestore: deployed indexes in firestore.indexes.json successfully for firestore-test database
```

#### 1.3 Wait for Index Build
- Check Firebase Console: https://console.firebase.google.com/project/project-custom-01/firestore/indexes
- Wait until status shows "Enabled" (not "Building")
- Small databases: 1-5 minutes
- Large databases: Can take hours

---

### Step 2: Create and Deploy Security Rules

#### 2.1 Define Rules in `firestore.rules`

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Users collection - users can only access their own document
    match /users/{userId} {
      allow read, write: if isAuthenticated() && isOwner(userId);
    }

    // Buyer profiles - users can only access their own profile
    match /buyerProfiles/{buyerId} {
      allow read, write: if isAuthenticated() && isOwner(buyerId);
    }

    // Seller profiles - read all, write own only
    match /sellerProfiles/{sellerId} {
      allow read: if isAuthenticated();
      allow write: if isAuthenticated() && isOwner(sellerId);
    }

    // Products - read all, sellers write their own
    match /products/{productId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() && 
                       request.resource.data.sellerId == request.auth.uid;
      allow update, delete: if isAuthenticated() && 
                               resource.data.sellerId == request.auth.uid;
    }

    // Orders - buyers and sellers can access their own orders
    match /orders/{orderId} {
      allow read: if isAuthenticated() && 
                     (resource.data.buyerId == request.auth.uid || 
                      resource.data.sellerId == request.auth.uid);
      allow create: if isAuthenticated() && 
                       request.resource.data.buyerId == request.auth.uid;
      allow update: if isAuthenticated() && 
                       (resource.data.buyerId == request.auth.uid || 
                        resource.data.sellerId == request.auth.uid);
      allow delete: if isAuthenticated() && 
                       resource.data.buyerId == request.auth.uid;
    }

    // Order items - accessible to authenticated users
    match /orderItems/{itemId} {
      allow read, write: if isAuthenticated();
    }

    // Deny all other access
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

#### 2.2 Update `firebase.json`

```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json",
    "database": "firestore-test"
  }
}
```

#### 2.3 Deploy Security Rules

```powershell
firebase deploy --only firestore:rules --project project-custom-01
```

**Expected Output:**
```
✓ cloud.firestore: rules file firestore.rules compiled successfully
✓ firestore: released rules firestore.rules to cloud.firestore
```

---

### Step 3: Import Sample Data

#### 3.1 Verify Prerequisites
Before importing, make sure:
- ✅ Indexes are deployed and status is "Enabled"
- ✅ Security rules are deployed
- ✅ Firebase Admin SDK is configured (FIREBASE_SERVICE_ACCOUNT_KEY in .env.local)

#### 3.2 Prepare Sample Data File

Sample data should be in Firestore export format (`sample-data-real-users-2.json`):

```json
{
  "users": [
    {
      "name": "projects/project-custom-01/databases/(default)/documents/users/USER_ID",
      "fields": {
        "email": {"stringValue": "user@example.com"},
        "name": {"stringValue": "User Name"},
        "roles": {"arrayValue": {"values": [{"stringValue": "BUYER"}]}},
        "createdAt": {"timestampValue": "2025-10-05T10:30:00.000Z"}
      }
    }
  ],
  "buyerProfiles": [...],
  "sellerProfiles": [...],
  "products": [...],
  "orders": [...],
  "orderItems": [...]
}
```

#### 3.3 Run Import Script

```powershell
# Using the restore-firestore.ps1 script
.\scripts\restore-firestore.ps1
```

Or manually with Firebase CLI:

```powershell
# Import to named database
firebase firestore:import docs/sample-data-real-users-2.json --database firestore-test --project project-custom-01
```

**Expected Output:**
```
✓ Successfully imported data to firestore-test database
```

---

## Post-Import Verification

### 1. Check Firebase Console
Visit: https://console.firebase.google.com/project/project-custom-01/firestore/databases/firestore-test/data

**Verify:**
- ✅ All collections are present (users, buyerProfiles, sellerProfiles, products, orders, orderItems)
- ✅ Document counts match your sample data
- ✅ Field values are correct

### 2. Check Indexes
Visit: https://console.firebase.google.com/project/project-custom-01/firestore/indexes

**Verify:**
- ✅ All indexes show status "Enabled" (not "Building" or "Error")
- ✅ Composite indexes for products and orders are listed

### 3. Test Security Rules
Visit: https://console.firebase.google.com/project/project-custom-01/firestore/rules

**Use Rules Playground to test:**
```javascript
// Test reading own user document
service: cloud.firestore
path: /databases/firestore-test/documents/users/2YZpMPRurgMTx494o8ySKx5mRvX2
auth: { uid: '2YZpMPRurgMTx494o8ySKx5mRvX2' }
operation: get
// Should return: ✅ Allow
```

### 4. Test App Queries
Start your dev server and test:

```powershell
npm run dev
```

**Test these operations:**
1. Sign in with Google (user: anis.tajouri11@gmail.com)
2. Navigate to `/dashboard/products` - should load products without index errors
3. Navigate to `/dashboard/orders` - should load orders without index errors
4. Check browser console - no Firestore errors

---

## Common Issues and Solutions

### Issue 1: "The query requires an index"
**Cause:** Missing composite index for a compound query

**Solution:**
1. Click the URL in the error message to auto-create the index
2. Or add it manually to `firestore.indexes.json`
3. Deploy: `firebase deploy --only firestore:indexes`
4. Wait for index to build (check Firebase Console)

### Issue 2: "Missing or insufficient permissions"
**Cause:** Security rules are blocking the query

**Solution:**
1. Check `firestore.rules` for the collection
2. Verify the user is authenticated (`request.auth != null`)
3. Verify the user owns the resource (e.g., `request.auth.uid == userId`)
4. Deploy rules: `firebase deploy --only firestore:rules`

### Issue 3: Import fails with "Permission denied"
**Cause:** Firebase Admin credentials not configured

**Solution:**
1. Download service account key from Firebase Console
2. Base64 encode it: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("path/to/service-account.json"))`
3. Add to `.env.local`: `FIREBASE_SERVICE_ACCOUNT_KEY=your-base64-string`

### Issue 4: Indexes stuck in "Building" state
**Cause:** Large dataset or Firebase backend delay

**Solution:**
- Wait (can take up to 24 hours for very large datasets)
- Check Firebase Status: https://status.firebase.google.com/
- If stuck for >24 hours, delete and recreate the index

---

## Best Practices

### 1. Version Control
- ✅ Commit `firestore.rules` to git
- ✅ Commit `firestore.indexes.json` to git
- ❌ Don't commit `sample-data-real-users-2.json` if it contains real user data
- ❌ Don't commit `.env.local` (contains secrets)

### 2. Testing
- Always test rules in Firebase Console Rules Playground before deploying to production
- Test indexes with actual queries in development environment
- Use emulators for local testing:
  ```powershell
  firebase emulators:start --only firestore
  ```

### 3. Production Deployment
When deploying to production:
1. Deploy indexes first (allow time to build)
2. Deploy rules
3. Monitor for errors
4. Import data in small batches if dataset is large

### 4. Monitoring
Set up Firebase alerts for:
- Failed read/write operations
- Rule evaluation errors
- Index build failures

---

## Quick Reference Commands

```powershell
# Deploy everything at once
firebase deploy --only firestore --project project-custom-01

# Deploy only indexes
firebase deploy --only firestore:indexes --project project-custom-01

# Deploy only rules
firebase deploy --only firestore:rules --project project-custom-01

# Import data
firebase firestore:import docs/sample-data-real-users-2.json --database firestore-test --project project-custom-01

# Export data (backup)
firebase firestore:export backup-$(Get-Date -Format 'yyyy-MM-dd-HHmmss') --database firestore-test --project project-custom-01

# Start local emulator
firebase emulators:start --only firestore

# Check Firebase CLI version
firebase --version
```

---

## Summary Checklist

Before importing data, ensure:
- [ ] `firestore.indexes.json` is created with all required indexes
- [ ] Indexes are deployed: `firebase deploy --only firestore:indexes`
- [ ] Indexes show "Enabled" status in Firebase Console
- [ ] `firestore.rules` is created with proper security rules
- [ ] Rules are deployed: `firebase deploy --only firestore:rules`
- [ ] Rules are tested in Firebase Console Rules Playground
- [ ] `.env.local` has `FIREBASE_SERVICE_ACCOUNT_KEY` configured
- [ ] `firebase.json` references both rules and indexes files
- [ ] Sample data file is in correct Firestore export format

Then import data:
- [ ] Run import script or Firebase CLI command
- [ ] Verify data in Firebase Console
- [ ] Test queries in your app
- [ ] Check browser console for errors

---

**Last Updated:** October 7, 2025  
**Firebase Project:** project-custom-01  
**Database:** firestore-test
