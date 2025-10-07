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
import { db } from "@/lib/firebase";
import {
  SellerProfileZ,
  CreateSellerProfileZ,
  UpdateSellerProfileZ,
  SellerProfile,
  CreateSellerProfile,
  UpdateSellerProfile
} from "@/lib/schemas";

const COLLECTION_NAME = "sellerProfiles";

// Helper function to convert Firestore data to our schema
const firestoreToSellerProfile = (data: any): SellerProfile => {
  return SellerProfileZ.parse({
    ...data,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
  });
};

// Helper function to convert our data to Firestore format
const sellerProfileToFirestore = (profile: Partial<SellerProfile>) => {
  const { createdAt, ...rest } = profile;
  return {
    ...rest,
    createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt,
  };
};

export const sellerProfileRepo = {
  async getById(id: string): Promise<SellerProfile | null> {
    try {
      const profileRef = doc(db, COLLECTION_NAME, id);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        return null;
      }

      return firestoreToSellerProfile({ id: profileSnap.id, ...profileSnap.data() });
    } catch (error) {
      console.error("Error fetching seller profile:", error);
      throw error;
    }
  },

  async create(id: string, profileData: CreateSellerProfile): Promise<SellerProfile> {
    try {
      // Validate input
      const validatedData = CreateSellerProfileZ.parse(profileData);

      const profile: SellerProfile = {
        id, // This should match the userId
        ...validatedData,
        createdAt: new Date(),
      };

      const profileRef = doc(db, COLLECTION_NAME, id);
      await setDoc(profileRef, sellerProfileToFirestore(profile));

      return profile;
    } catch (error) {
      console.error("Error creating seller profile:", error);
      throw error;
    }
  },

  async update(id: string, updates: UpdateSellerProfile): Promise<void> {
    try {
      // Validate input
      const validatedUpdates = UpdateSellerProfileZ.parse(updates);

      const profileRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(profileRef, sellerProfileToFirestore(validatedUpdates));
    } catch (error) {
      console.error("Error updating seller profile:", error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const profileRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(profileRef);
    } catch (error) {
      console.error("Error deleting seller profile:", error);
      throw error;
    }
  },

  async getActiveProfiles(limitCount?: number): Promise<SellerProfile[]> {
    try {
      const profilesRef = collection(db, COLLECTION_NAME);
      let q = query(
        profilesRef,
        where("active", "==", true),
        orderBy("createdAt", "desc")
      );

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToSellerProfile({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching active seller profiles:", error);
      throw error;
    }
  },

  async getAllProfiles(limitCount?: number): Promise<SellerProfile[]> {
    try {
      const profilesRef = collection(db, COLLECTION_NAME);
      let q = query(profilesRef, orderBy("createdAt", "desc"));

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToSellerProfile({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching all seller profiles:", error);
      throw error;
    }
  },

  async searchByStoreName(searchTerm: string): Promise<SellerProfile[]> {
    try {
      // Note: This is a basic search. For better search functionality,
      // consider using Algolia or implement full-text search
      const profilesRef = collection(db, COLLECTION_NAME);
      const querySnapshot = await getDocs(profilesRef);

      const profiles = querySnapshot.docs.map(doc =>
        firestoreToSellerProfile({ id: doc.id, ...doc.data() })
      );

      // Filter by store name (case-insensitive)
      return profiles.filter(profile =>
        profile.storeName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    } catch (error) {
      console.error("Error searching seller profiles:", error);
      throw error;
    }
  },
};