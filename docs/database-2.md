# Integrating Zod, Zustand, and Firestore in a Next.js App

This document provides a practical guide for structuring your Next.js application using Firestore for the database, Zod for data validation, and Zustand for client-side state management. It assumes you have already set up Firebase Authentication and Firestore in your project.

## 1. Technology Adoption Strategy

Follow this phased approach to integrate these libraries effectively.

### When to add Zod

**Day 1.** Use Zod immediately to validate all external data boundaries. This includes:

- User input from forms.
- Data read from and written to Firestore.
- Responses from any external APIs.

**Why?** Zod acts as a contract between your application and your data sources, preventing schema drift and catching data integrity issues early as your application grows.

### When to add Firebase (Auth + Firestore)

You've already done this, which is great. The key principle is to hide Firebase behind a dedicated data-access layer (e.g., a "repository" or "adapter" pattern).

**Why?** This abstraction makes your code easier to test (you can mock the data layer), and allows you to swap out the backend in the future without rewriting your entire application logic.

### When to add Zustand

Start with React's built-in state management (`useState`, `useContext`). Introduce Zustand only when you encounter specific needs:

- **Shared Client State:** When state needs to be accessed and modified across different pages or deeply nested components (e.g., shopping cart, user profile/session cache).
- **Optimistic UI Updates:** For a faster user experience where the UI updates instantly while the backend operation completes (e.g., adding an item to the cart).
- **State Persistence:** When you need to save client state to localStorage or IndexedDB to survive page reloads.
- **Middleware:** If you need functionality like logging, devtools integration, or other advanced state management patterns.

## 2. Firestore Schema Design

### Feasibility and Cost Analysis

#### Can your schema be done in Firestore?

Yes, a typical e-commerce/marketplace model maps well to Firestore's document-based structure. You can achieve a highly read-optimized user experience.

#### Is it cheaper than SQL?

Firestore can be cheaper at low-to-medium traffic, especially with simple, targeted queries (e.g., fetching a document by its ID). You pay per operation and benefit from auto-scaling without managing servers.

Firestore can become more expensive than SQL for:

- Read-heavy pages that require fetching many individual documents.
- Complex queries involving filters, joins, or aggregations (which often require denormalization or Cloud Functions to emulate).
- Write-heavy workloads on the same "hot" documents.

**Rule of Thumb:** Choose Firestore if your queries are simple (fetch by ID, owner, status), you can denormalize data for performance, and you value automatic scaling and offline support.

### Firestore Data Model

This model includes users, products, and orders, with roles for "BUYER" and "SELLER".

#### Mermaid Diagram: Data Model

```mermaid
erDiagram
  USERS ||--o| SELLER_PROFILES : "optional if role includes SELLER"
  USERS ||--o| BUYER_PROFILES : "optional if role includes BUYER"
  USERS ||--o{ ORDERS : "places (as BUYER)"
  SELLER_PROFILES ||--o{ PRODUCTS : "lists"
  PRODUCTS ||--o{ ORDER_ITEMS : "referenced_by"
  ORDERS ||--o{ ORDER_ITEMS : "contains"

  USERS {
    string id
    string email
    string name
    string[] roles
    timestamp createdAt
  }

  BUYER_PROFILES {
    string id        "== userId of buyer"
    string displayName
    string shippingAddress
    string contactEmail
    string preferredPaymentMethod
    boolean active
    timestamp createdAt
  }

  SELLER_PROFILES {
    string id        "== userId of seller"
    string displayName
    string storeName
    string contactEmail
    boolean active
    timestamp createdAt
  }

  PRODUCTS {
    string id
    string sellerId   "== SELLER_PROFILES.id"
    string sku
    string name
    int priceCents
    boolean active
    timestamp createdAt
  }

  ORDERS {
    string id
    string buyerId    "USERS.id"
    string sellerId   "SELLER_PROFILES.id (single-seller model)"
    enum status "PENDING|PAID|SHIPPED|CANCELED|REFUNDED"
    timestamp createdAt
    int totalCents    "denormalized"
    %% Option A: items[] embedded here (small orders)
  }

  ORDER_ITEMS {
    string id
    string orderId
    string productId
    string sellerId     "helps queries and marketplace scenarios"
    int quantity
    int unitPriceCents
    int lineTotalCents "denormalized"
    string productName  "snapshot"
  }
```

### Collection Paths

- `users/{userId}`
- `buyerProfiles/{buyerId}` (ID should match the userId of the buyer)
- `sellerProfiles/{sellerId}` (ID should match the userId of the seller)
- `products/{productId}`
- `orders/{orderId}`

### Modeling Order Items: Two Options

#### Option A (Embed)

Store OrderItem data as an array field directly on the order document.

**Pros:** Fast and cheap for reads. You get the entire order with all its items in a single document fetch.

**Cons:** Not scalable for very large orders (Firestore documents have a 1MB size limit). Difficult to update a single line item without rewriting the whole array.

**Best for:** Applications where orders typically have a small-to-moderate number of items.

#### Option B (Subcollection)

Create a subcollection for items within each order.

**Path:** `orders/{orderId}/items/{itemId}`

**Pros:** Highly scalable, supports unlimited items per order. Easy to query and update individual line items.

**Cons:** Requires an additional query to fetch the items for an order.

**Best for:** Applications with potentially large orders or frequent per-line-item updates.

### Denormalization (Recommended)

To minimize queries and improve performance, duplicate data where it makes sense:

- In `OrderItem`, store a snapshot of `productName` and `unitPriceCents`. This ensures order history remains accurate even if the original product is changed or deleted.
- Pre-compute and store `lineTotalCents` on each `OrderItem` and `totalCents` on the `Order` document. This is best done in a Cloud Function or a transaction to ensure accuracy.
- In `OrderItem`, store the `sellerId` to simplify queries for seller dashboards.

## 3. Data Validation with Zod

Define your data schemas once with Zod and reuse them throughout your application. This ensures type safety at runtime.

### Minimal Schemas (TypeScript + Zod)

```typescript
import { z } from "zod";

// Schema for an item within an order
export const OrderItemZ = z.object({
  id: z.string(),
  orderId: z.string(),
  productId: z.string(),
  quantity: z.number().int().positive(),
  // A snapshot of the price at the time of purchase
  unitPriceCents: z.number().int().nonnegative(),
  // A snapshot of the product name
  productName: z.string().optional(),
  // Denormalized total for this line item (quantity * unitPriceCents)
  lineTotalCents: z.number().int().nonnegative().optional(),
});

// Schema for an order
export const OrderZ = z.object({
  id: z.string(),
  userId: z.string(),
  status: z.enum(["PENDING", "PAID", "SHIPPED", "CANCELED"]),
  // Use a Zod transform to convert Firestore Timestamps to JS Dates on read
  createdAt: z.date(),
  // Denormalized total for the entire order
  totalCents: z.number().int().nonnegative().optional(),
  // Use this field if you chose Option A (embedded items)
  items: z.array(OrderItemZ).optional(),
});

export type Order = z.infer<typeof OrderZ>;
export type OrderItem = z.infer<typeof OrderItemZ>;
```

## 4. Architecture and State Management

### Client Architecture Diagram

```mermaid
graph LR
    subgraph "Client (Next.js App)"
        UI[UI Components]
        ZOD[Zod Schemas<br/>(Runtime Validation)]
        ZUST[Zustand Store<br/>(Client State)]
        SDK[Firebase JS SDK<br/>(Data Access Layer)]
        PERSIST[(IndexedDB/localStorage)]
    end

    subgraph "Firebase Backend"
        AUTH[Firebase Auth]
        FS[(Cloud Firestore)]
        FUNC[Cloud Functions]
    end

    UI -->|User input validation| ZOD
    UI -->|Actions/dispatch| ZUST
    ZUST -->|Manages optimistic state| UI
    ZUST -->|Persist state| PERSIST
    ZUST -->|Calls data layer to<br/>read/write data| SDK
    
    SDK -->|Auth operations| AUTH
    SDK -->|CRUD operations| FS
    FS <-->|onWrite triggers| FUNC
    FUNC -->|Perform trusted operations| FS
```

### Zustand for Client State

**Guideline:** Do NOT treat Zustand as your primary database. Firestore is your source of truth. Use Zustand as a high-performance cache and UI state manager.

### A Practical Pattern: Repository + Zod + Zustand

This example shows how to perform an optimistic UI update when a seller changes a product's price.

#### 1. Create a Repository for Firestore Interactions (`/lib/productRepo.ts`)

This layer handles all communication with Firestore and validates data with Zod.

```typescript
// /lib/productRepo.ts
import { z } from "zod";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "./firebase"; // Your initialized Firestore instance

const ProductUpdatePriceZ = z.object({
  id: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
});

export const productRepo = {
  async updatePrice(data: { id: string; priceCents: number }) {
    // Validate input before sending to Firestore
    const validatedData = ProductUpdatePriceZ.parse(data);
    const productRef = doc(db, "products", validatedData.id);
    await updateDoc(productRef, { priceCents: validatedData.priceCents });
  },
};
```

#### 2. Create a Zustand Store (`/stores/productStore.ts`)

The store manages the optimistic update, handles success, and rolls back on failure.

```typescript
// /stores/productStore.ts
import { create } from "zustand";
import { productRepo } from "@/lib/productRepo";
import { Product } from "@/lib/schemas"; // Assuming you have a Product schema

type ProductState = {
  productsById: Record<string, Product>;
  updating: Record<string, boolean>; // Track loading state per product
  error?: string;
  // Action to update the price
  updatePrice: (id: string, newPrice: number) => Promise<void>;
};

export const useProductStore = create<ProductState>((set, get) => ({
  productsById: {},
  updating: {},
  error: undefined,
  
  async updatePrice(id, newPrice) {
    const originalProduct = get().productsById[id];
    if (!originalProduct) return;

    // 1. Optimistic UI Update: Update the state immediately
    set((state) => ({
      productsById: {
        ...state.productsById,
        [id]: { ...originalProduct, priceCents: newPrice },
      },
      updating: { ...state.updating, [id]: true },
      error: undefined,
    }));

    try {
      // 2. Call the repository to update the backend
      await productRepo.updatePrice({ id, priceCents: newPrice });
    } catch (e: any) {
      // 3. Rollback on Failure: Revert to the original state
      set((state) => ({
        productsById: {
          ...state.productsById,
          [id]: originalProduct,
        },
        error: e.message ?? "Update failed. Please try again.",
      }));
    } finally {
      // 4. Clean up loading state
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest };
      });
    }
  },
}));
```

## 5. Firestore Security Rules

These rules are critical for securing your data. They ensure users can only access and modify data they are authorized to. This version is tailored for BUYER and SELLER roles, without an admin.

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // --- Helper Functions ---
    function isSignedIn() {
      return request.auth != null;
    }

    // Check if the user has a specific role in their custom claims
    // You must set these claims using a Cloud Function when a user's role changes.
    function hasRole(role) {
      return isSignedIn() && role in request.auth.token.roles;
    }

    // Check if the requesting user is the owner of the document
    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    // --- Collection Rules ---
    match /users/{userId} {
      allow read, write: if isOwner(userId);
    }

    match /sellerProfiles/{sellerId} {
      allow read: if true; // Publicly viewable seller profiles
      allow write: if isOwner(sellerId); // Only the seller can edit their profile
    }

    match /products/{productId} {
      allow read: if true; // Publicly viewable product catalog
      // Only users with a "SELLER" role can create/update products they own
      allow create, update, delete:
        if hasRole("SELLER") && request.resource.data.sellerId == request.auth.uid;
    }

    match /orders/{orderId} {
      // A user can read an order if they are the buyer or the seller
      allow read: if isSignedIn() && (
          request.auth.uid == resource.data.buyerId ||
          request.auth.uid == resource.data.sellerId
        );
      
      // Only a buyer can create an order for themselves
      allow create: if isSignedIn() && request.resource.data.buyerId == request.auth.uid;

      // The buyer or seller can update an order (e.g., to cancel or to ship)
      // Note: You should add more granular logic here to control status transitions.
      allow update: if isSignedIn() && (
          request.auth.uid == resource.data.buyerId ||
          request.auth.uid == resource.data.sellerId
        );
    }
  }
}
```

## 6. Recommended Firestore Indexes

To ensure your queries are fast and efficient, create these composite indexes in the Firebase console.

### For Products

- `products`: `(sellerId, createdAt descending)` - For a seller to view their own products.
- `products`: `(active, createdAt descending)` - For showing all active products in the public catalog.

### For Orders

- `orders`: `(buyerId, createdAt descending)` - For a buyer's "My Orders" page.
- `orders`: `(sellerId, createdAt descending)` - For a seller's dashboard of orders they need to fulfill.
- `orders`: `(status, createdAt descending)` - For filtering orders by status.

### For Order Items (if using a collection group query)

- `orderItems`: `(sellerId, createdAt ascending)` - For a seller to see all items they've sold across all orders.

## 7. Role-Based Dashboard Scenarios

### Buyer Dashboard

- **My Orders:** Query the `orders` collection `where('buyerId', '==', auth.currentUser.uid)`.
- **Order Details:** Fetch a single document from `orders/{orderId}`. If using subcollections for items, run a second query on `orders/{orderId}/items`.
- **Profile:** Read and write to the `users/{userId}` document.

### Seller Dashboard

- **My Products:** Query the `products` collection `where('sellerId', '==', auth.currentUser.uid)`.
- **Fulfillment Queue:** Query the `orders` collection `where('sellerId', '==', auth.currentUser.uid)` and `where('status', 'in', ['PAID', 'PENDING'])`.
- **Analytics:** For simple analytics, you can query your orders. For advanced reporting, consider exporting your Firestore data to BigQuery.