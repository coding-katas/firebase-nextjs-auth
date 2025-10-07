import { z } from "zod";

// User Roles Enum
export const UserRoleZ = z.enum(["BUYER", "SELLER"]);

// User Schema
export const UserZ = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().min(1),
  roles: z.array(UserRoleZ),
  createdAt: z.date(),
});

// Buyer Profile Schema
export const BuyerProfileZ = z.object({
  id: z.string(), // matches userId
  displayName: z.string().min(1),
  shippingAddress: z.string().min(1),
  contactEmail: z.string().email(),
  preferredPaymentMethod: z.string().optional(),
  active: z.boolean(),
  createdAt: z.date(),
});

// Seller Profile Schema
export const SellerProfileZ = z.object({
  id: z.string(), // matches userId
  displayName: z.string().min(1),
  storeName: z.string().min(1),
  contactEmail: z.string().email(),
  active: z.boolean(),
  createdAt: z.date(),
});

// Product Schema
export const ProductZ = z.object({
  id: z.string(),
  sellerId: z.string(),
  sku: z.string().min(1),
  name: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  active: z.boolean(),
  createdAt: z.date(),
});

// Order Status Enum
export const OrderStatusZ = z.enum(["PENDING", "PAID", "SHIPPED", "CANCELED", "REFUNDED"]);

// Order Item Schema
export const OrderItemZ = z.object({
  id: z.string(),
  orderId: z.string(),
  productId: z.string(),
  sellerId: z.string(), // helps with queries and marketplace scenarios
  quantity: z.number().int().positive(),
  unitPriceCents: z.number().int().nonnegative(), // snapshot at time of purchase
  lineTotalCents: z.number().int().nonnegative(), // denormalized (quantity * unitPriceCents)
  productName: z.string().min(1), // snapshot for order history
});

// Order Schema
export const OrderZ = z.object({
  id: z.string(),
  buyerId: z.string(),
  sellerId: z.string(), // single-seller model
  status: OrderStatusZ,
  createdAt: z.date(),
  totalCents: z.number().int().nonnegative(), // denormalized
  items: z.array(OrderItemZ).optional(), // Option A: embedded items
});

// Create/Update schemas (without auto-generated fields)
export const CreateUserZ = UserZ.omit({ id: true, createdAt: true });
export const UpdateUserZ = CreateUserZ.partial();

export const CreateBuyerProfileZ = BuyerProfileZ.omit({ id: true, createdAt: true });
export const UpdateBuyerProfileZ = CreateBuyerProfileZ.partial();

export const CreateSellerProfileZ = SellerProfileZ.omit({ id: true, createdAt: true });
export const UpdateSellerProfileZ = CreateSellerProfileZ.partial();

export const CreateProductZ = ProductZ.omit({ id: true, createdAt: true });
export const UpdateProductZ = CreateProductZ.partial();

export const CreateOrderZ = OrderZ.omit({ id: true, createdAt: true, totalCents: true });
export const UpdateOrderZ = z.object({
  status: OrderStatusZ.optional(),
});

export const CreateOrderItemZ = OrderItemZ.omit({ id: true, lineTotalCents: true });

// Form validation schemas
export const ProductUpdatePriceZ = z.object({
  id: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
});

// TypeScript types
export type User = z.infer<typeof UserZ>;
export type BuyerProfile = z.infer<typeof BuyerProfileZ>;
export type SellerProfile = z.infer<typeof SellerProfileZ>;
export type Product = z.infer<typeof ProductZ>;
export type Order = z.infer<typeof OrderZ>;
export type OrderItem = z.infer<typeof OrderItemZ>;
export type UserRole = z.infer<typeof UserRoleZ>;
export type OrderStatus = z.infer<typeof OrderStatusZ>;

export type CreateUser = z.infer<typeof CreateUserZ>;
export type UpdateUser = z.infer<typeof UpdateUserZ>;
export type CreateBuyerProfile = z.infer<typeof CreateBuyerProfileZ>;
export type UpdateBuyerProfile = z.infer<typeof UpdateBuyerProfileZ>;
export type CreateSellerProfile = z.infer<typeof CreateSellerProfileZ>;
export type UpdateSellerProfile = z.infer<typeof UpdateSellerProfileZ>;
export type CreateProduct = z.infer<typeof CreateProductZ>;
export type UpdateProduct = z.infer<typeof UpdateProductZ>;
export type CreateOrder = z.infer<typeof CreateOrderZ>;
export type UpdateOrder = z.infer<typeof UpdateOrderZ>;
export type CreateOrderItem = z.infer<typeof CreateOrderItemZ>;