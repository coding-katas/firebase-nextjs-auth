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
  Timestamp
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/firebase";
import {
  ProductZ,
  CreateProductZ,
  UpdateProductZ,
  ProductUpdatePriceZ,
  Product,
  CreateProduct,
  UpdateProduct
} from "@/lib/schemas";

const COLLECTION_NAME = "products";

// Helper function to convert Firestore data to our schema
const firestoreToProduct = (data: any): Product => {
  return ProductZ.parse({
    ...data,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
  });
};

// Helper function to convert our data to Firestore format
const productToFirestore = (product: Partial<Product>) => {
  const { createdAt, ...rest } = product;
  return {
    ...rest,
    createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt,
  };
};

export const productRepo = {
  async getById(id: string): Promise<Product | null> {
    try {
      const productRef = doc(db, COLLECTION_NAME, id);
      const productSnap = await getDoc(productRef);

      if (!productSnap.exists()) {
        return null;
      }

      return firestoreToProduct({ id: productSnap.id, ...productSnap.data() });
    } catch (error) {
      console.error("Error fetching product:", error);
      throw error;
    }
  },

  async create(productData: CreateProduct): Promise<Product> {
    try {
      // Validate input
      const validatedData = CreateProductZ.parse(productData);

      const id = uuidv4();
      const product: Product = {
        id,
        ...validatedData,
        createdAt: new Date(),
      };

      const productRef = doc(db, COLLECTION_NAME, id);
      await setDoc(productRef, productToFirestore(product));

      return product;
    } catch (error) {
      console.error("Error creating product:", error);
      throw error;
    }
  },

  async update(id: string, updates: UpdateProduct): Promise<void> {
    try {
      // Validate input
      const validatedUpdates = UpdateProductZ.parse(updates);

      const productRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(productRef, productToFirestore(validatedUpdates));
    } catch (error) {
      console.error("Error updating product:", error);
      throw error;
    }
  },

  async updatePrice(data: { id: string; priceCents: number }): Promise<void> {
    try {
      // Validate input before sending to Firestore
      const validatedData = ProductUpdatePriceZ.parse(data);
      const productRef = doc(db, COLLECTION_NAME, validatedData.id);
      await updateDoc(productRef, { priceCents: validatedData.priceCents });
    } catch (error) {
      console.error("Error updating product price:", error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const productRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(productRef);
    } catch (error) {
      console.error("Error deleting product:", error);
      throw error;
    }
  },

  async getBySellerId(sellerId: string, limitCount?: number): Promise<Product[]> {
    try {
      const productsRef = collection(db, COLLECTION_NAME);
      let q = query(
        productsRef,
        where("sellerId", "==", sellerId),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToProduct({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching products by seller:", error);
      throw error;
    }
  },

  async getActiveProducts(limitCount?: number): Promise<Product[]> {
    try {
      const productsRef = collection(db, COLLECTION_NAME);
      let q = query(
        productsRef,
        where("active", "==", true),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToProduct({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching active products:", error);
      throw error;
    }
  },

  async searchByName(searchTerm: string): Promise<Product[]> {
    try {
      // Note: This is a basic search. For better search functionality,
      // consider using Algolia or implement full-text search
      const productsRef = collection(db, COLLECTION_NAME);
      const querySnapshot = await getDocs(productsRef);

      const products = querySnapshot.docs.map(doc =>
        firestoreToProduct({ id: doc.id, ...doc.data() })
      );

      // Filter by name (case-insensitive)
      return products.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    } catch (error) {
      console.error("Error searching products:", error);
      throw error;
    }
  },
};