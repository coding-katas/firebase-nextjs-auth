# Sample Data for E-commerce Marketplace

This file contains sample data that follows the schema defined in `database-2.md`. The data represents a marketplace with buyers, sellers, products, and orders.

## Data Structure Overview

- **Users**: Both buyers and sellers with role-based access
- **Seller Profiles**: Extended profiles for users with SELLER role
- **Products**: Items sold by sellers with pricing and status
- **Orders**: Purchase transactions with items and status tracking
- **Order Items**: Individual items within orders with snapshots
- **Audit Logs**: Change tracking for all operations

## Sample Data

See `sample-data.json` for the complete dataset in proper JSON format.

### Key Features Demonstrated

1. **Multi-role Users**: Users can be both buyers and sellers
2. **Product Catalog**: Active and inactive products with pricing in cents
3. **Order Lifecycle**: Orders progress through PENDING → PAID → SHIPPED states
4. **Data Denormalization**: Product names and prices are snapshotted in order items
5. **Audit Trail**: All changes are tracked with timestamps and user attribution

### Data Relationships

- Orders link buyers to sellers through user IDs
- Order items reference both the original product and the seller
- Seller profiles extend user data for commerce functionality
- Audit logs track changes across all entity types

This sample data provides a foundation for testing the marketplace functionality and understanding the data flow between different components of the system.