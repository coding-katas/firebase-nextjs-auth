import { create } from "zustand";
import { orderRepo } from "@/lib/repositories/orderRepo";
import { Order, CreateOrder, UpdateOrder, CreateOrderItem, OrderItem } from "@/lib/schemas";

type OrderState = {
  // State
  ordersById: Record<string, Order>;
  buyerOrders: Record<string, Order[]>; // buyer ID -> orders
  sellerOrders: Record<string, Order[]>; // seller ID -> orders
  ordersByStatus: Record<string, Order[]>; // status -> orders
  orderItems: Record<string, OrderItem[]>; // order ID -> items
  loading: boolean;
  updating: Record<string, boolean>;
  error?: string;

  // Actions
  loadOrder: (id: string) => Promise<void>;
  loadOrdersByBuyer: (buyerId: string) => Promise<void>;
  loadOrdersBySeller: (sellerId: string) => Promise<void>;
  loadOrdersByStatus: (status: string) => Promise<void>;
  loadOrderItems: (orderId: string) => Promise<void>;
  createOrder: (orderData: CreateOrder) => Promise<Order | null>;
  createOrderWithItems: (orderData: CreateOrder, items: CreateOrderItem[]) => Promise<Order | null>;
  updateOrder: (id: string, updates: UpdateOrder) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  addOrderItem: (orderItem: CreateOrderItem) => Promise<OrderItem | null>;

  // Utilities
  getOrderById: (id: string) => Order | undefined;
  getOrderItems: (orderId: string) => OrderItem[];
  clearError: () => void;
};

export const useOrderStore = create<OrderState>((set, get) => ({
  // Initial state
  ordersById: {},
  buyerOrders: {},
  sellerOrders: {},
  ordersByStatus: {},
  orderItems: {},
  loading: false,
  updating: {},
  error: undefined,

  // Actions
  async loadOrder(id: string) {
    set({ loading: true, error: undefined });
    try {
      const order = await orderRepo.getById(id);
      if (order) {
        set((state) => ({
          ordersById: { ...state.ordersById, [id]: order },
          loading: false,
        }));
      } else {
        set({ loading: false, error: "Order not found" });
      }
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load order" });
    }
  },

  async loadOrdersByBuyer(buyerId: string) {
    set({ loading: true, error: undefined });
    try {
      const orders = await orderRepo.getByBuyerId(buyerId);
      set((state) => ({
        buyerOrders: { ...state.buyerOrders, [buyerId]: orders },
        ordersById: {
          ...state.ordersById,
          ...orders.reduce((acc, order) => ({ ...acc, [order.id]: order }), {}),
        },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load buyer orders" });
    }
  },

  async loadOrdersBySeller(sellerId: string) {
    set({ loading: true, error: undefined });
    try {
      const orders = await orderRepo.getBySellerId(sellerId);
      set((state) => ({
        sellerOrders: { ...state.sellerOrders, [sellerId]: orders },
        ordersById: {
          ...state.ordersById,
          ...orders.reduce((acc, order) => ({ ...acc, [order.id]: order }), {}),
        },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load seller orders" });
    }
  },

  async loadOrdersByStatus(status: string) {
    set({ loading: true, error: undefined });
    try {
      const orders = await orderRepo.getByStatus(status);
      set((state) => ({
        ordersByStatus: { ...state.ordersByStatus, [status]: orders },
        ordersById: {
          ...state.ordersById,
          ...orders.reduce((acc, order) => ({ ...acc, [order.id]: order }), {}),
        },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load orders by status" });
    }
  },

  async loadOrderItems(orderId: string) {
    set({ loading: true, error: undefined });
    try {
      const items = await orderRepo.getOrderItems(orderId);
      set((state) => ({
        orderItems: { ...state.orderItems, [orderId]: items },
        loading: false,
      }));
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to load order items" });
    }
  },

  async createOrder(orderData: CreateOrder) {
    set({ loading: true, error: undefined });
    try {
      const order = await orderRepo.create(orderData);
      set((state) => ({
        ordersById: { ...state.ordersById, [order.id]: order },
        buyerOrders: {
          ...state.buyerOrders,
          [orderData.buyerId]: [order, ...(state.buyerOrders[orderData.buyerId] || [])],
        },
        sellerOrders: {
          ...state.sellerOrders,
          [orderData.sellerId]: [order, ...(state.sellerOrders[orderData.sellerId] || [])],
        },
        loading: false,
      }));
      return order;
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to create order" });
      return null;
    }
  },

  async createOrderWithItems(orderData: CreateOrder, items: CreateOrderItem[]) {
    set({ loading: true, error: undefined });
    try {
      const order = await orderRepo.createOrderWithItems(orderData, items);
      set((state) => ({
        ordersById: { ...state.ordersById, [order.id]: order },
        buyerOrders: {
          ...state.buyerOrders,
          [orderData.buyerId]: [order, ...(state.buyerOrders[orderData.buyerId] || [])],
        },
        sellerOrders: {
          ...state.sellerOrders,
          [orderData.sellerId]: [order, ...(state.sellerOrders[orderData.sellerId] || [])],
        },
        orderItems: order.items ? { ...state.orderItems, [order.id]: order.items } : state.orderItems,
        loading: false,
      }));
      return order;
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to create order with items" });
      return null;
    }
  },

  async updateOrder(id: string, updates: UpdateOrder) {
    const originalOrder = get().ordersById[id];
    if (!originalOrder) {
      set({ error: "Order not found" });
      return;
    }

    // Optimistic update
    const updatedOrder = { ...originalOrder, ...updates };
    set((state) => ({
      ordersById: { ...state.ordersById, [id]: updatedOrder },
      updating: { ...state.updating, [id]: true },
      error: undefined,
    }));

    try {
      await orderRepo.update(id, updates);

      // Update order in relevant collections if status changed
      if (updates.status) {
        set((state) => {
          const updateOrderInArray = (orders: Order[]) =>
            orders.map(order => order.id === id ? updatedOrder : order);

          return {
            buyerOrders: {
              ...state.buyerOrders,
              [updatedOrder.buyerId]: updateOrderInArray(state.buyerOrders[updatedOrder.buyerId] || [])
            },
            sellerOrders: {
              ...state.sellerOrders,
              [updatedOrder.sellerId]: updateOrderInArray(state.sellerOrders[updatedOrder.sellerId] || [])
            },
            ordersByStatus: {
              ...state.ordersByStatus,
              [updates.status!]: [updatedOrder, ...(state.ordersByStatus[updates.status!] || []).filter(o => o.id !== id)]
            }
          };
        });
      }
    } catch (error: any) {
      // Rollback on failure
      set((state) => ({
        ordersById: { ...state.ordersById, [id]: originalOrder },
        error: error.message || "Failed to update order",
      }));
    } finally {
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest };
      });
    }
  },

  async deleteOrder(id: string) {
    set((state) => ({ updating: { ...state.updating, [id]: true }, error: undefined }));
    try {
      await orderRepo.delete(id);
      set((state) => {
        const { [id]: deletedOrder, ...remainingOrders } = state.ordersById;
        const { [id]: _, ...remainingUpdating } = state.updating;
        const { [id]: __, ...remainingOrderItems } = state.orderItems;

        if (!deletedOrder) return { updating: remainingUpdating };

        // Remove from buyer and seller orders
        const updatedBuyerOrders = { ...state.buyerOrders };
        const updatedSellerOrders = { ...state.sellerOrders };
        const updatedOrdersByStatus = { ...state.ordersByStatus };

        if (updatedBuyerOrders[deletedOrder.buyerId]) {
          updatedBuyerOrders[deletedOrder.buyerId] = updatedBuyerOrders[deletedOrder.buyerId].filter(o => o.id !== id);
        }

        if (updatedSellerOrders[deletedOrder.sellerId]) {
          updatedSellerOrders[deletedOrder.sellerId] = updatedSellerOrders[deletedOrder.sellerId].filter(o => o.id !== id);
        }

        if (updatedOrdersByStatus[deletedOrder.status]) {
          updatedOrdersByStatus[deletedOrder.status] = updatedOrdersByStatus[deletedOrder.status].filter(o => o.id !== id);
        }

        return {
          ordersById: remainingOrders,
          buyerOrders: updatedBuyerOrders,
          sellerOrders: updatedSellerOrders,
          ordersByStatus: updatedOrdersByStatus,
          orderItems: remainingOrderItems,
          updating: remainingUpdating,
        };
      });
    } catch (error: any) {
      set((state) => {
        const { [id]: _, ...rest } = state.updating;
        return { updating: rest, error: error.message || "Failed to delete order" };
      });
    }
  },

  async addOrderItem(orderItem: CreateOrderItem) {
    set({ loading: true, error: undefined });
    try {
      const item = await orderRepo.addOrderItem(orderItem);
      set((state) => ({
        orderItems: {
          ...state.orderItems,
          [orderItem.orderId]: [...(state.orderItems[orderItem.orderId] || []), item],
        },
        loading: false,
      }));
      return item;
    } catch (error: any) {
      set({ loading: false, error: error.message || "Failed to add order item" });
      return null;
    }
  },

  // Utilities
  getOrderById(id: string) {
    return get().ordersById[id];
  },

  getOrderItems(orderId: string) {
    return get().orderItems[orderId] || [];
  },

  clearError() {
    set({ error: undefined });
  },
}));