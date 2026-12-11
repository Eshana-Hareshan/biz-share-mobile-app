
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
import { LocationData } from "@/utils/location";

export type BusinessLocation = LocationData;

// Business data interface
export interface BusinessData {
  name: string;
  category: string;
  description: string;
  phoneNumber: string;
  whatsappNumber: string;
  address: string;

  // Optional Google Maps location
  location?: BusinessLocation | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Business extends BusinessData {
  id: string;
  ownerId: string;
  ownerName?: string;
  ownerEmail?: string;
  logoURL?: string | null;
  coverURL?: string | null;
  status: string;
  isVerified: boolean;
  averageRating?: number;
  totalRatings?: number;
  totalStars?: number;
  createdAt?: any;
  updatedAt?: any;
}

// Create a new business
export const createBusiness = async (
  businessData: BusinessData
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to create a business.");
  }

  const normalizedLocation = businessData.location ?? null;

  const businessRef = await addDoc(
    collection(db, "businesses"),
    {
      ...businessData,
      location: normalizedLocation,
      latitude:
        normalizedLocation?.latitude ?? businessData.latitude ?? null,
      longitude:
        normalizedLocation?.longitude ?? businessData.longitude ?? null,
      ownerId: user.uid,
      ownerName: user.displayName || "",
      ownerEmail: user.email || "",
      logoURL: null,
      coverURL: null,
      status: "PENDING",
      isVerified: false,
      averageRating: 0,
      totalRatings: 0,
      totalStars: 0,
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
  const normalizedLocation = businessData.location ?? null;

  await updateDoc(businessRef, {
    ...businessData,
    location: normalizedLocation,
    latitude:
      normalizedLocation?.latitude ?? businessData.latitude ?? null,
    longitude:
      normalizedLocation?.longitude ?? businessData.longitude ?? null,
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

// Upload a business logo or cover image
export const uploadBusinessImage = async (
  businessId: string,
  imageUri: string,
  imageType: "logo" | "cover"
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to upload an image.");
  }

  const businessRef = doc(db, "businesses", businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    throw new Error("Business not found.");
  }

  if (businessSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to update this business.");
  }

  const response = await fetch(imageUri);
  const blob = await response.blob();

  const formData = new FormData();

  formData.append("file", blob as any);
  formData.append("upload_preset", "bizshare_profiles");
  formData.append(
    "folder",
    `bizshare/business-images/${businessId}`
  );

  const uploadResponse = await fetch(
    "https://api.cloudinary.com/v1_1/brk28sxu/image/upload",
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await uploadResponse.json();

  if (!uploadResponse.ok) {
    throw new Error(
      result.error?.message || "Business image upload failed."
    );
  }

  const imageURL = result.secure_url;

  await updateDoc(businessRef, {
    [imageType === "logo" ? "logoURL" : "coverURL"]: imageURL,
    updatedAt: serverTimestamp(),
  });

  return imageURL;
};

// Get all approved businesses
export const getAllApprovedBusinesses = async () => {
  const businessesQuery = query(
    collection(db, "businesses"),
    where("status", "==", "APPROVED")
  );

  const snapshot = await getDocs(businessesQuery);

  return snapshot.docs.map((businessDoc) => ({
    id: businessDoc.id,
    ...businessDoc.data(),
  }));
};
