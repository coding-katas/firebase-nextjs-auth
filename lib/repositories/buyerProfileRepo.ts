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
  BuyerProfileZ,
  CreateBuyerProfileZ,
  UpdateBuyerProfileZ,
  BuyerProfile,
  CreateBuyerProfile,
  UpdateBuyerProfile
} from "@/lib/schemas";

const COLLECTION_NAME = "buyerProfiles";

// Helper function to convert Firestore data to our schema
const firestoreToBuyerProfile = (data: any): BuyerProfile => {
  return BuyerProfileZ.parse({
    ...data,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
  });
};

// Helper function to convert our data to Firestore format
const buyerProfileToFirestore = (profile: Partial<BuyerProfile>) => {
  const { createdAt, ...rest } = profile;
  return {
    ...rest,
    createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt,
  };
};

export const buyerProfileRepo = {
  async getById(id: string): Promise<BuyerProfile | null> {
    try {
      const profileRef = doc(db, COLLECTION_NAME, id);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        return null;
      }

      return firestoreToBuyerProfile({ id: profileSnap.id, ...profileSnap.data() });
    } catch (error) {
      console.error("Error fetching buyer profile:", error);
      throw error;
    }
  },

  async create(id: string, profileData: CreateBuyerProfile): Promise<BuyerProfile> {
    try {
      // Validate input
      const validatedData = CreateBuyerProfileZ.parse(profileData);

      const profile: BuyerProfile = {
        id, // This should match the userId
        ...validatedData,
        createdAt: new Date(),
      };

      const profileRef = doc(db, COLLECTION_NAME, id);
      await setDoc(profileRef, buyerProfileToFirestore(profile));

      return profile;
    } catch (error) {
      console.error("Error creating buyer profile:", error);
      throw error;
    }
  },

  async update(id: string, updates: UpdateBuyerProfile): Promise<void> {
    try {
      // Validate input
      const validatedUpdates = UpdateBuyerProfileZ.parse(updates);

      const profileRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(profileRef, buyerProfileToFirestore(validatedUpdates));
    } catch (error) {
      console.error("Error updating buyer profile:", error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const profileRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(profileRef);
    } catch (error) {
      console.error("Error deleting buyer profile:", error);
      throw error;
    }
  },

  async getActiveProfiles(limitCount?: number): Promise<BuyerProfile[]> {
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
        firestoreToBuyerProfile({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching active buyer profiles:", error);
      throw error;
    }
  },

  async getAllProfiles(limitCount?: number): Promise<BuyerProfile[]> {
    try {
      const profilesRef = collection(db, COLLECTION_NAME);
      let q = query(profilesRef, orderBy("createdAt", "desc"));

      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc =>
        firestoreToBuyerProfile({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching all buyer profiles:", error);
      throw error;
    }
  },
};