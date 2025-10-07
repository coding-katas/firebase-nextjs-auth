Architecture Overview 📋
Layers Explained:
🌐 Routes Layer (Red) - Next.js 15 App Router pages

Handles routing and page rendering
Located in app directory
🎨 Component Layer (Blue) - React components

Business logic components
Located in components directory
🎭 UI Components (Cyan) - shadcn/ui components

Reusable UI primitives
Located in ui directory
🔄 Context Layer (Orange) - React Context

Authentication state management
Located in contexts directory
💾 Zustand Store Layer (Purple) - State management

Global state with Zustand
Located in stores directory

## Why Zustand? 🤔

### Context vs Zustand: The Separation Strategy

This project uses **both** React Context and Zustand, each serving distinct purposes:

#### 🔐 **AuthContext** (React Context) - Authentication Only
- **Purpose**: Manages Firebase Authentication state
- **Scope**: User authentication, sign-in/sign-out operations
- **Data**: Firebase User object (auth tokens, email verification status)
- **Why Context?**: Tight coupling with Firebase Auth lifecycle; rarely changes once authenticated
- **Location**: `contexts/AuthContext.tsx`

#### 💾 **Zustand Stores** - Business Data & Application State
- **Purpose**: Manages Firestore data, business logic, and application state
- **Scope**: Users, Orders, Products, Seller Profiles
- **Why Zustand?**:
  - **Better Performance**: No re-render cascade like Context
  - **Persistence**: Built-in `persist` middleware for offline support
  - **Granular Subscriptions**: Components only re-render when specific data changes
  - **Simpler Code**: No Provider hell, direct store access
  - **DevTools**: Better debugging with Zustand DevTools

### 📊 Zustand Store Usage Scenarios

#### 1. **UserStore** (`stores/userStore.ts`)
**Use Cases:**
- ✅ Store and cache user profile data from Firestore
- ✅ Manage current user's business profile (separate from auth)
- ✅ Handle seller profile creation and updates
- ✅ Persist user data across page refreshes
- ✅ Manage users by role (BUYER/SELLER)
- ✅ Cache multiple users for quick access

**Key Features:**
```typescript
// Persistent storage with zustand/middleware
persist(...)

// Normalized data structure for fast lookups
usersById: Record<string, User>
sellerProfilesById: Record<string, SellerProfile>

// Granular loading states
updating: Record<string, boolean>
```

**Example Usage:**
```tsx
// components/dashboard/UserProfileManager.tsx
const { currentUser, currentSellerProfile, updateUser } = useUserStore();
// Only re-renders when currentUser or currentSellerProfile changes
```

#### 2. **OrderStore** (`stores/orderStore.ts`)
**Use Cases:**
- ✅ Manage orders for buyers (purchase history)
- ✅ Manage orders for sellers (incoming orders)
- ✅ Filter orders by status (PENDING, PAID, SHIPPED, etc.)
- ✅ Handle order items (line items in cart/order)
- ✅ Real-time order updates across multiple components
- ✅ Normalized order data for efficient queries

**Key Features:**
```typescript
// Multiple indexes for different query patterns
buyerOrders: Record<string, Order[]>     // Fast buyer lookups
sellerOrders: Record<string, Order[]>    // Fast seller lookups
ordersByStatus: Record<string, Order[]>  // Status filtering
orderItems: Record<string, OrderItem[]>  // Order details
```

**Example Usage:**
```tsx
// components/dashboard/OrderDashboard.tsx
const { 
  loadOrdersByBuyer, 
  loadOrdersBySeller, 
  buyerOrders, 
  sellerOrders 
} = useOrderStore();

// Seller view: only subscribes to seller orders
if (isSeller) {
  useEffect(() => {
    loadOrdersBySeller(sellerId);
  }, [sellerId]);
}
```

#### 3. **ProductStore** (`stores/productStore.ts`)
**Use Cases:**
- ✅ Manage product catalog
- ✅ Seller product management (CRUD operations)
- ✅ Active product listings for buyers
- ✅ Product search and filtering
- ✅ Price updates with optimistic UI
- ✅ Per-product loading states

**Key Features:**
```typescript
// Optimized data structures
productsById: Record<string, Product>       // By ID lookup
sellerProducts: Record<string, Product[]>   // By seller
activeProducts: Product[]                    // Catalog view

// Granular loading per product
updating: Record<string, boolean>
```

**Example Usage:**
```tsx
// components/dashboard/ProductDashboard.tsx
const { 
  loadProductsBySeller, 
  sellerProducts, 
  updateProduct,
  updating 
} = useProductStore();

// Shows loading spinner only for specific product being updated
{updating[product.id] ? <Spinner /> : <EditButton />}
```

### 🎯 Benefits Summary

| Feature | React Context | Zustand |
|---------|--------------|---------|
| **Performance** | Re-renders all consumers | Granular subscriptions |
| **Persistence** | Manual implementation | Built-in middleware |
| **DevTools** | React DevTools only | Zustand DevTools |
| **Boilerplate** | Provider + Consumer | Direct access |
| **Best For** | Auth state, Theme | Business data, Cache |

### 🔄 Data Flow with Zustand

```
Component → Zustand Store → Repository → Zod Schema → Firebase/Firestore
     ↑                                                           ↓
     ←────────────────── Data flows back ─────────────────────
```

**Example Flow:**
1. User clicks "Update Profile" in `UserProfileManager`
2. Component calls `updateUser()` from `useUserStore()`
3. Store calls `userRepo.update()` with validated data
4. Repository validates data with Zod schema
5. Repository saves to Firestore
6. Store updates local state
7. All components subscribed to that user auto-update
🗄️ Repository Layer (Green) - Data access layer

CRUD operations abstraction
Located in repositories directory
✅ Schema Layer (Pink) - Zod validation

Type-safe data validation
Located in schemas.ts
🔥 Firebase Layer (Amber) - Backend services

Firebase SDK and Firestore database
Located in firebase.ts and firebase-admin.ts

### Data Flow:
```
Routes → Components → Context/Stores → Repositories → Schemas → Firebase → Firestore
```


```mermaid
graph TB
    %% Define styles for different layers
    classDef routeLayer fill:#FFE6E6,stroke:#FF6B6B,stroke-width:2px,color:#000
    classDef componentLayer fill:#E6F3FF,stroke:#4A90E2,stroke-width:2px,color:#000
    classDef contextLayer fill:#FFF4E6,stroke:#F59E0B,stroke-width:2px,color:#000
    classDef storeLayer fill:#F0E6FF,stroke:#9B59B6,stroke-width:2px,color:#000
    classDef repoLayer fill:#E6FFF2,stroke:#10B981,stroke-width:2px,color:#000
    classDef schemaLayer fill:#FFE6F7,stroke:#EC4899,stroke-width:2px,color:#000
    classDef firebaseLayer fill:#FFF9E6,stroke:#F97316,stroke-width:2px,color:#000
    classDef uiLayer fill:#E6F9FF,stroke:#06B6D4,stroke-width:2px,color:#000

    %% Routes Layer (Next.js App Router)
    subgraph Routes["🌐 Routes Layer (Next.js App Router)"]
        HomePage["/ <br/> app/page.tsx"]
        SignIn["🔐 /signin <br/> app/signin/page.tsx"]
        SignUp["📝 /signup <br/> app/signup/page.tsx"]
        Dashboard["📊 /dashboard <br/> app/dashboard/page.tsx"]
        Orders["📦 /dashboard/orders <br/> app/dashboard/orders/page.tsx"]
        Products["🛍️ /dashboard/products <br/> app/dashboard/products/page.tsx"]
        Profile["👤 /dashboard/profile <br/> app/dashboard/profile/page.tsx"]
        SellerOrders["📦 /dashboard/seller/orders <br/> app/dashboard/seller/orders/page.tsx"]
        SellerProducts["🛍️ /dashboard/seller/products <br/> app/dashboard/seller/products/page.tsx"]
    end

    %% Component Layer
    subgraph Components["🎨 Component Layer"]
        SignInForm["SignInForm <br/> components/auth/SignInForm.tsx"]
        SignUpForm["SignUpForm <br/> components/auth/SignUpForm.tsx"]
        GoogleBtn["GoogleSignInButton <br/> components/auth/GoogleSignInButton.tsx"]
        UserProfileComp["UserProfile <br/> components/auth/UserProfile.tsx"]
        DashboardLayout["DashboardLayout <br/> components/dashboard/DashboardLayout.tsx"]
        OrderDashboard["OrderDashboard <br/> components/dashboard/OrderDashboard.tsx"]
        ProductDashboard["ProductDashboard <br/> components/dashboard/ProductDashboard.tsx"]
        ProfileManager["UserProfileManager <br/> components/dashboard/UserProfileManager.tsx"]
    end

    %% UI Components
    subgraph UIComponents["🎭 UI Components (shadcn/ui)"]
        Button["Button <br/> components/ui/button.tsx"]
        Card["Card <br/> components/ui/card.tsx"]
        Input["Input <br/> components/ui/input.tsx"]
        Table["Table <br/> components/ui/table.tsx"]
        Badge["Badge <br/> components/ui/badge.tsx"]
    end

    %% Context Layer
    subgraph Context["🔄 Context Layer"]
        AuthContext["AuthContext <br/> contexts/AuthContext.tsx"]
    end

    %% Zustand Store Layer
    subgraph Stores["💾 Zustand Store Layer"]
        UserStore["UserStore <br/> stores/userStore.ts"]
        OrderStore["OrderStore <br/> stores/orderStore.ts"]
        ProductStore["ProductStore <br/> stores/productStore.ts"]
    end

    %% Repository Layer
    subgraph Repositories["🗄️ Repository Layer"]
        UserRepo["UserRepo <br/> lib/repositories/userRepo.ts"]
        OrderRepo["OrderRepo <br/> lib/repositories/orderRepo.ts"]
        ProductRepo["ProductRepo <br/> lib/repositories/productRepo.ts"]
        SellerRepo["SellerProfileRepo <br/> lib/repositories/sellerProfileRepo.ts"]
    end

    %% Schema Layer (Zod)
    subgraph Schemas["✅ Schema Layer (Zod)"]
        UserSchema["UserZ, UserRoleZ <br/> lib/schemas.ts"]
        OrderSchema["OrderZ, OrderStatusZ <br/> OrderItemZ <br/> lib/schemas.ts"]
        ProductSchema["ProductZ <br/> lib/schemas.ts"]
        SellerSchema["SellerProfileZ <br/> lib/schemas.ts"]
    end

    %% Firebase Layer
    subgraph Firebase["🔥 Firebase Layer"]
        FirebaseClient["Firebase Client SDK <br/> lib/firebase.ts"]
        FirebaseAdmin["Firebase Admin SDK <br/> lib/firebase-admin.ts"]
        Firestore["☁️ Firestore Database <br/> Collections: users, orders, <br/> products, sellerProfiles, <br/> orderItems"]
    end

    %% Connections - Routes to Components
    SignIn --> SignInForm
    SignIn --> GoogleBtn
    SignUp --> SignUpForm
    Dashboard --> DashboardLayout
    Orders --> OrderDashboard
    Products --> ProductDashboard
    Profile --> ProfileManager
    Profile --> UserProfileComp
    SellerOrders --> OrderDashboard
    SellerProducts --> ProductDashboard

    %% Components to UI
    SignInForm --> Button
    SignInForm --> Input
    SignUpForm --> Button
    SignUpForm --> Input
    GoogleBtn --> Button
    OrderDashboard --> Table
    OrderDashboard --> Card
    OrderDashboard --> Badge
    ProductDashboard --> Table
    ProductDashboard --> Card
    ProfileManager --> Card
    ProfileManager --> Input

    %% Components to Context
    SignInForm --> AuthContext
    SignUpForm --> AuthContext
    GoogleBtn --> AuthContext
    UserProfileComp --> AuthContext
    DashboardLayout --> AuthContext

    %% Components to Stores
    OrderDashboard --> OrderStore
    ProductDashboard --> ProductStore
    ProfileManager --> UserStore
    UserProfileComp --> UserStore

    %% Context to Firebase
    AuthContext --> FirebaseClient

    %% Stores to Repositories
    UserStore --> UserRepo
    UserStore --> SellerRepo
    OrderStore --> OrderRepo
    ProductStore --> ProductRepo

    %% Repositories to Schemas
    UserRepo --> UserSchema
    OrderRepo --> OrderSchema
    OrderRepo --> ProductSchema
    ProductRepo --> ProductSchema
    SellerRepo --> SellerSchema

    %% Repositories to Firebase
    UserRepo --> FirebaseClient
    OrderRepo --> FirebaseClient
    ProductRepo --> FirebaseClient
    SellerRepo --> FirebaseClient

    %% Firebase to Firestore
    FirebaseClient --> Firestore
    FirebaseAdmin --> Firestore

    %% Apply styles
    class HomePage,SignIn,SignUp,Dashboard,Orders,Products,Profile,SellerOrders,SellerProducts routeLayer
    class SignInForm,SignUpForm,GoogleBtn,UserProfileComp,DashboardLayout,OrderDashboard,ProductDashboard,ProfileManager componentLayer
    class Button,Card,Input,Table,Badge uiLayer
    class AuthContext contextLayer
    class UserStore,OrderStore,ProductStore storeLayer
    class UserRepo,OrderRepo,ProductRepo,SellerRepo repoLayer
    class UserSchema,OrderSchema,ProductSchema,SellerSchema schemaLayer
    class FirebaseClient,FirebaseAdmin,Firestore firebaseLayer
```