
import {
  addDoc,
  collection,
  serverTimestamp,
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
