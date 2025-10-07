
```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
  ORDERS ||--o{ ORDER_ITEMS : contains

  USERS {
    string id
    string email
    string name
    timestamp createdAt
  }

  PRODUCTS {
    string id
    string sku
    string name
    int priceCents
    boolean active
    timestamp createdAt
  }

  ORDERS {
    string id
    string userId
    enum status "PENDING|PAID|SHIPPED|CANCELED"
    timestamp createdAt
    int totalCents
  }

  ORDER_ITEMS {
    string id
    string orderId
    string productId
    int quantity
    int unitPriceCents
    int lineTotalCents
    string productName
  }
```