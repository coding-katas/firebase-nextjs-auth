# Sample Data for Testing

This directory contains sample data files that can be used to populate the Firestore database for testing the marketplace application.

## Files

### `sample-data-real-users.json`
Contains realistic sample data based on actual Firebase user UIDs from your project. This data includes:

- **9 Users** - Real Firebase user accounts with various roles (BUYER, SELLER, or both)
- **6 Buyer Profiles** - Complete buyer information with shipping addresses and payment preferences
- **7 Seller Profiles** - Store information for sellers with contact details
- **10 Products** - Tech products with realistic names, SKUs, and prices
- **5 Orders** - Sample orders in various states (PENDING, PAID, SHIPPED, CANCELED)
- **7 Order Items** - Individual items within orders

### User Mappings

The sample data uses these real Firebase user UIDs:

| Email | User UID | Roles | Store Name |
|-------|----------|-------|------------|
| anis.tajouri11@gmail.com | 2YZpMPRurgMTx494o8ySKx5mRvX2 | BUYER, SELLER | Anis Premium Store |
| jane.seller@example.com | g5bx5bCggzaakOYerB5nGzi0kkg2 | BUYER, SELLER | Jane's Tech Emporium |
| anis.tajouri10@gmail.com | aOp2QeUvusSsBjCMQ3WPy4CGLhw2 | SELLER | TechSolutions Pro |
| testuser@example.com | 5a7DxASDnJM2uhCjYgxXPGBqJ8t2 | BUYER | - |
| anis.tajouri8@gmail.com | oWf0XSo47iTnezt4kp592n55vh63 | BUYER, SELLER | Global Electronics Hub |
| anis.tajouri4@gmail.com | MSKv2FzQKLWsELXFYWth70BOr0J3 | SELLER | Digital Innovations Store |
| anis.tajouri@gmail.com | XncbrdBSX5YMEPmdox7qjnNDykN2 | BUYER | - |
| anis.tajouri2@gmail.com | clq7GIpTksgMCSLzcx5YnqSDHyd2 | BUYER, SELLER | ElectroWorld |
| anis.tajouri1@gmail.com | rOpYFiprXSOlVlZNlXiCblSkDMk | SELLER | Gadget Galaxy |

## Database Structure

All data will be written to the **firestore-test** database with these collections:

```
firestore-test/
├── users/                    # User accounts
├── buyerProfiles/           # Buyer profile information
├── sellerProfiles/          # Seller store information
├── products/                # Product catalog
├── orders/                  # Order transactions
└── orderItems/              # Order line items (separate collection)
```

## How to Import Sample Data

### Prerequisites
1. Ensure your `.env.local` file is configured with Firebase credentials
2. Make sure the Firebase project has the "firestore-test" database created
3. Verify Firestore rules allow read/write access

### Import Command
```bash
npm run import-sample-data
```

This will:
1. Read the sample data from `docs/sample-data-real-users.json`
2. Connect to your Firebase project's "firestore-test" database
3. Create all documents with proper data types and timestamps
4. Display progress as it imports each collection

### Expected Output
```
🔄 Starting sample data import...
📊 Sample data loaded:
  - 9 users
  - 6 buyer profiles
  - 7 seller profiles
  - 10 products
  - 5 orders
  - 7 order items

👤 Importing users...
  ✅ User: anis.tajouri11@gmail.com
  ✅ User: jane.seller@example.com
  ...

🛒 Importing buyer profiles...
  ✅ Buyer profile: Anis Tajouri
  ...

🏪 Importing seller profiles...
  ✅ Seller profile: Anis Premium Store
  ...

📦 Importing products...
  ✅ Product: MacBook Pro 16-inch M3 - $2999.99
  ...

📋 Importing orders...
  ✅ Order: order_001 - SHIPPED - $3159.98
  ...

📄 Importing order items...
  ✅ Order item: MacBook Pro 16-inch M3 x1
  ...

🎉 Sample data import completed successfully!
```

## Testing the Application

After importing the sample data, you can:

1. **Test Authentication**: Log in with any of the existing user emails
2. **Browse Products**: View the 10 sample products across different sellers
3. **Test Buyer Features**:
   - Browse and search products
   - View order history for buyer accounts
   - Update buyer profile information
4. **Test Seller Features**:
   - Manage product listings
   - View and fulfill orders
   - Update store settings
5. **Test Admin Features**:
   - View all users, orders, and products
   - Monitor marketplace activity

## Sample Products

The dataset includes realistic tech products:

- **MacBook Pro 16-inch M3** - $2,999.99
- **Sony WH-1000XM5 Headphones** - $399.99
- **Apple Watch Series 9** - $429.99
- **iPad Pro 12.9-inch** - $1,299.99
- **iPhone 15 Pro Max** - $1,199.99
- **Samsung Galaxy S24 Ultra** - $1,099.99
- **Canon EOS R5 Camera** - $3,899.99
- **Mechanical Gaming Keyboard** - $159.99
- **Logitech MX Master 3S Mouse** - $99.99 (inactive)
- **Dell 4K Monitor 27-inch** - $549.99

## Sample Orders

The dataset includes orders in various states to test different workflows:

- **SHIPPED**: Completed orders for testing buyer order history
- **PAID**: Orders ready for seller fulfillment
- **PENDING**: New orders awaiting payment
- **CANCELED**: Canceled orders for testing refund workflows

## Troubleshooting

### Import Fails with Authentication Error
- Verify your `.env.local` file has correct Firebase credentials
- Ensure the Firebase project exists and is accessible

### Import Fails with Permission Error
- Check Firestore security rules allow write access
- Verify the "firestore-test" database exists in your Firebase project

### Data Not Appearing in App
- Ensure the app is configured to use the "firestore-test" database
- Check browser console for any Firestore connection errors
- Verify the import script completed without errors

## Customizing Sample Data

To modify the sample data:

1. Edit `docs/sample-data-real-users.json`
2. Follow the existing schema structure
3. Use ISO 8601 date strings for timestamps
4. Ensure foreign key relationships are maintained (e.g., `sellerId` in products matches user IDs)
5. Run the import script again to update the database

The import script will overwrite existing documents with the same IDs, so you can safely re-run it to update data.