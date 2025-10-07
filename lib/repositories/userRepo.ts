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
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  UserZ,
  CreateUserZ,
  UpdateUserZ,
  User,
  CreateUser,
  UpdateUser
} from "@/lib/schemas";

const COLLECTION_NAME = "users";

// Helper function to convert Firestore data to our schema
const firestoreToUser = (data: any): User => {
  return UserZ.parse({
    ...data,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
  });
};

// Helper function to convert our data to Firestore format
const userToFirestore = (user: Partial<User>) => {
  const { createdAt, ...rest } = user;
  return {
    ...rest,
    createdAt: createdAt instanceof Date ? Timestamp.fromDate(createdAt) : createdAt,
  };
};

export const userRepo = {
  async getById(id: string): Promise<User | null> {
    try {
      const userRef = doc(db, COLLECTION_NAME, id);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        return null;
      }

      return firestoreToUser({ id: userSnap.id, ...userSnap.data() });
    } catch (error) {
      console.error("Error fetching user:", error);
      throw error;
    }
  },

  async create(id: string, userData: CreateUser): Promise<User> {
    try {
      // Validate input
      const validatedData = CreateUserZ.parse(userData);

      const user: User = {
        id,
        ...validatedData,
        createdAt: new Date(),
      };

      const userRef = doc(db, COLLECTION_NAME, id);
      await setDoc(userRef, userToFirestore(user));

      return user;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  },

  async update(id: string, updates: UpdateUser): Promise<void> {
    try {
      // Validate input
      const validatedUpdates = UpdateUserZ.parse(updates);

      const userRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(userRef, userToFirestore(validatedUpdates));
    } catch (error) {
      console.error("Error updating user:", error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      const userRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(userRef);
    } catch (error) {
      console.error("Error deleting user:", error);
      throw error;
    }
  },

  async getByEmail(email: string): Promise<User | null> {
    try {
      const usersRef = collection(db, COLLECTION_NAME);
      const q = query(usersRef, where("email", "==", email));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const doc = querySnapshot.docs[0];
      return firestoreToUser({ id: doc.id, ...doc.data() });
    } catch (error) {
      console.error("Error fetching user by email:", error);
      throw error;
    }
  },

  async getUsersByRole(role: string): Promise<User[]> {
    try {
      const usersRef = collection(db, COLLECTION_NAME);
      const q = query(usersRef, where("roles", "array-contains", role));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc =>
        firestoreToUser({ id: doc.id, ...doc.data() })
      );
    } catch (error) {
      console.error("Error fetching users by role:", error);
      throw error;
    }
  },
};