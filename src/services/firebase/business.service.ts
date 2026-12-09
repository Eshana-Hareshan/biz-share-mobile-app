
import {
  addDoc,
  collection,
  serverTimestamp,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";

import { auth, db } from "./config";

export interface BusinessData {
  name: string;
  category: string;
  description: string;
  phoneNumber: string;
  whatsappNumber: string;
  address: string;
}

// Create a new business
export const createBusiness = async (
  businessData: BusinessData
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to create a business.");
  }

  const businessRef = await addDoc(
    collection(db, "businesses"),
    {
      ...businessData,
      ownerId: user.uid,
      ownerName: user.displayName || "",
      ownerEmail: user.email || "",
      logoURL: null,
      coverURL: null,
      status: "PENDING",
      isVerified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
  );

  return businessRef.id;
};

// Get businesses created by the logged-in user
export const getMyBusinesses = async () => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to view your businesses.");
  }

  const businessesQuery = query(
    collection(db, "businesses"),
    where("ownerId", "==", user.uid)
  );

  const snapshot = await getDocs(businessesQuery);

  return snapshot.docs.map((businessDoc) => ({
    id: businessDoc.id,
    ...businessDoc.data(),
  }));
};

// Update an existing business
export const updateBusiness = async (
  businessId: string,
  businessData: BusinessData
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to update a business.");
  }

  const businessRef = doc(db, "businesses", businessId);

  await updateDoc(businessRef, {
    ...businessData,
    updatedAt: serverTimestamp(),
  });

  return true;
};

// Delete an existing business
export const deleteBusiness = async (businessId: string) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to delete a business.");
  }

  const businessRef = doc(db, "businesses", businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    throw new Error("Business not found.");
  }

  if (businessSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to delete this business.");
  }

  await deleteDoc(businessRef);

  return true;
};
