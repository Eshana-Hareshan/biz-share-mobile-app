
import {
  addDoc,
  collection,
  serverTimestamp,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

import { auth, db } from "./config";

export interface ListingData {
  businessId: string;
  type: "PRODUCT" | "SERVICE";
  title: string;
  category: string;
  description: string;
  price: number;
  availability: "AVAILABLE" | "UNAVAILABLE";
}

export interface Listing extends ListingData {
  id: string;
  ownerId: string;
  businessName: string;
  imageURL?: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt?: any;
  updatedAt?: any;
}

// Create a product or service
export const createListing = async (
  listingData: ListingData
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to create a listing.");
  }

  // Check whether the selected business belongs to the user
  const businessRef = doc(db, "businesses", listingData.businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    throw new Error("Selected business was not found.");
  }

  const business = businessSnapshot.data();

  if (business.ownerId !== user.uid) {
    throw new Error("You cannot add listings to this business.");
  }

  const listingRef = await addDoc(collection(db, "listings"), {
    ...listingData,
    ownerId: user.uid,
    businessName: business.name,
    imageURL: null,
    status: "ACTIVE",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return listingRef.id;
};

// Get listings created by the logged-in user
export const getMyListings = async () => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to view your listings.");
  }

  const listingsQuery = query(
    collection(db, "listings"),
    where("ownerId", "==", user.uid)
  );

  const snapshot = await getDocs(listingsQuery);

  return snapshot.docs.map((listingDoc) => ({
    id: listingDoc.id,
    ...listingDoc.data(),
  }));
};

// Get one listing
export const getListingById = async (listingId: string) => {
  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  return {
    id: listingSnapshot.id,
    ...listingSnapshot.data(),
  };
};

// Update a listing
export const updateListing = async (
  listingId: string,
  listingData: ListingData
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to update a listing.");
  }

  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  if (listingSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to update this listing.");
  }

  const businessRef = doc(db, "businesses", listingData.businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists() ||
      businessSnapshot.data().ownerId !== user.uid) {
    throw new Error("Selected business is not valid.");
  }

  await updateDoc(listingRef, {
    ...listingData,
    businessName: businessSnapshot.data().name,
    updatedAt: serverTimestamp(),
  });

  return true;
};

// Delete a listing
export const deleteListing = async (listingId: string) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to delete a listing.");
  }

  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  if (listingSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to delete this listing.");
  }

  await deleteDoc(listingRef);

  return true;
};

// Upload a listing image to Cloudinary
export const uploadListingImage = async (
  listingId: string,
  imageUri: string
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to upload an image.");
  }

  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  if (listingSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to update this listing.");
  }

  const response = await fetch(imageUri);
  const blob = await response.blob();

  const formData = new FormData();

  formData.append("file", blob as any);
  formData.append("upload_preset", "bizshare_profiles");
  formData.append("folder", `bizshare/listing-images/${listingId}`);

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
      result.error?.message || "Listing image upload failed."
    );
  }

  const imageURL = result.secure_url;

  await updateDoc(listingRef, {
    imageURL,
    updatedAt: serverTimestamp(),
  });

  return imageURL;
};

// Get all active listings from all businesses
export const getAllListings = async () => {
  const listingsQuery = query(
    collection(db, "listings"),
    where("status", "==", "ACTIVE")
  );

  const snapshot = await getDocs(listingsQuery);

  const listings = snapshot.docs.map((listingDoc) => ({
    id: listingDoc.id,
    ...listingDoc.data(),
  }));

  // Show newest listings first
  listings.sort((a: any, b: any) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;

    return dateB - dateA;
  });

  return listings;
};