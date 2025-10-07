import { z } from "zod";
import {
  doc,
  collection,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  Timestamp,
  writeBatch
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/firebase";
import {
  OrderZ,
  OrderItemZ,
  CreateOrderZ,
  UpdateOrderZ,
  CreateOrderItemZ,
  Order,
  OrderItem,
  CreateOrder,
  UpdateOrder,
  CreateOrderItem
} from "@/lib/schemas";

const ORDERS_COLLECTION = "orders";
const ORDER_ITEMS_COLLECTION = "orderItems";

// Helper function to convert Firestore data to our schema
const firestoreToOrder = (data: any): Order => {
  return OrderZ.parse({
    ...data,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
  });
};

const firestoreToOrderItem = (data: any): OrderItem => {
  return OrderItemZ.parse(data);
};

// Helper function to convert our data to Firestore format
const orderToFirestore = (order: Partial<Order>) => {
  const { createdAt, ...rest } = order;
  return {
    ...rest,
    createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt,
  };
};

export const orderRepo = {
  async getById(id: string): Promise<Order | null> {
    try {
      const orderRef = doc(db, ORDERS_COLLECTION, id);
      const orderSnap = await getDoc(orderRef);

      if (!orderSnap.exists()) {
        return null;
      }

      return firestoreToOrder({ id: orderSnap.id, ...orderSnap.data() });
    } catch (error) {
      console.error("Error fetching order:", error);
      throw error;
    }
  },

  async create(orderData: CreateOrder): Promise<Order> {
    try {
      // Validate input
      const validatedData = CreateOrderZ.parse(orderData);

      const id = uuidv4();

      // Calculate total from items if provided
      let totalCents = 0;
      if (validatedData.items) {
        totalCents = validatedData.items.reduce((sum, item) => {
          const lineTotalCents = item.quantity * item.unitPriceCents;
          return sum + lineTotalCents;
        }, 0);
      }

      const order: Order = {
        id,
        ...validatedData,
        totalCents,
        createdAt: new Date(),
      };

      const orderRef = doc(db, ORDERS_COLLECTION, id);
      await setDoc(orderRef, orderToFirestore(order));

      return order;
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  },

  async update(id: string, updates: UpdateOrder): Promise<void> {
    try {
      // Validate input
      const validatedUpdates = UpdateOrderZ.parse(updates);

      const orderRef = doc(db, ORDERS_COLLECTION, id);
      await updateDoc(orderRef, validatedUpdates);
    } catch (error) {
      console.error("Error updating order:", error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const orderRef = doc(db, ORDERS_COLLECTION, id);
      await deleteDoc(orderRef);
    } catch (error) {
      console.error("Error deleting order:", error);
      throw error;
    }
  },

  async getByBuyerId(buyerId: string, limitCount?: number): Promise<Order[]> {
    try {
      const ordersRef = collection(db, ORDERS_COLLECTION);
      let q = query(
        ordersRef,
        where("buyerId", "==", buyerId),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToOrder({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching orders by buyer:", error);
      throw error;
    }
  },

  async getBySellerId(sellerId: string, limitCount?: number): Promise<Order[]> {
    try {
      const ordersRef = collection(db, ORDERS_COLLECTION);
      let q = query(
        ordersRef,
        where("sellerId", "==", sellerId),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToOrder({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching orders by seller:", error);
      throw error;
    }
  },

  async getByStatus(status: string, limitCount?: number): Promise<Order[]> {
    try {
      const ordersRef = collection(db, ORDERS_COLLECTION);
      let q = query(
        ordersRef,
        where("status", "==", status),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToOrder({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching orders by status:", error);
      throw error;
    }
  },

  // Order Items management (for subcollection approach - Option B)
  async addOrderItem(orderItem: CreateOrderItem): Promise<OrderItem> {
    try {
      const validatedData = CreateOrderItemZ.parse(orderItem);

      const id = uuidv4();
      const lineTotalCents = validatedData.quantity * validatedData.unitPriceCents;

      const item: OrderItem = {
        id,
        ...validatedData,
        lineTotalCents,
      };

      const itemRef = doc(db, ORDER_ITEMS_COLLECTION, id);
      await setDoc(itemRef, item);

      return item;
    } catch (error) {
      console.error("Error adding order item:", error);
      throw error;
    }
  },

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    try {
      const itemsRef = collection(db, ORDER_ITEMS_COLLECTION);
      const q = query(itemsRef, where("orderId", "==", orderId));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc =>
        firestoreToOrderItem({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching order items:", error);
      throw error;
    }
  },

  async createOrderWithItems(orderData: CreateOrder, items: CreateOrderItem[]): Promise<Order> {
    try {
      const batch = writeBatch(db);

      // Validate order data
      const validatedOrderData = CreateOrderZ.parse(orderData);

      const orderId = uuidv4();

      // Calculate total from items
      let totalCents = 0;
      const orderItems: OrderItem[] = [];

      for (const itemData of items) {
        const validatedItemData = CreateOrderItemZ.parse(itemData);
        const itemId = uuidv4();
        const lineTotalCents = validatedItemData.quantity * validatedItemData.unitPriceCents;

        const orderItem: OrderItem = {
          id: itemId,
          orderId,
          ...validatedItemData,
          lineTotalCents,
        };

        orderItems.push(orderItem);
        totalCents += lineTotalCents;

        // Add item to batch
        const itemRef = doc(db, ORDER_ITEMS_COLLECTION, itemId);
        batch.set(itemRef, orderItem);
      }

      // Create order with calculated total
      const order: Order = {
        id: orderId,
        ...validatedOrderData,
        totalCents,
        createdAt: new Date(),
        items: orderItems, // Include items for embedded approach
      };

      // Add order to batch
      const orderRef = doc(db, ORDERS_COLLECTION, orderId);
      batch.set(orderRef, orderToFirestore(order));

      // Commit the batch
      await batch.commit();

      return order;
    } catch (error) {
      console.error("Error creating order with items:", error);
      throw error;
    }
  },
};