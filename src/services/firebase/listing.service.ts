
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
  runTransaction,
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

  likesCount?: number;
  dislikesCount?: number;
  favoritesCount?: number;

  likedBy?: string[];
  dislikedBy?: string[];
  favoritedBy?: string[];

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

  const businessRef = doc(db, "businesses", listingData.businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    throw new Error("Selected business was not found.");
  }

  const business = businessSnapshot.data();

  if (business.ownerId !== user.uid) {
    throw new Error("You cannot add listings to this business.");
  }

  if (business.status !== "APPROVED") {
    throw new Error("Your business must be approved first.");
  }

  const listingRef = await addDoc(collection(db, "listings"), {
    ...listingData,

    ownerId: user.uid,
    businessName: business.name,
    imageURL: null,
    status: "ACTIVE",

    // Reactions and favorites
    likesCount: 0,
    dislikesCount: 0,
    favoritesCount: 0,

    likedBy: [],
    dislikedBy: [],
    favoritedBy: [],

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

  if (
    !businessSnapshot.exists() ||
    businessSnapshot.data().ownerId !== user.uid ||
    businessSnapshot.data().status !== "APPROVED"
  ) {
    throw new Error("Selected business is not valid or approved.");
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

  listings.sort((a: any, b: any) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;

    return dateB - dateA;
  });

  return listings;
};

// Thumbs up or thumbs down for a product or service
export const toggleListingReaction = async (
  listingId: string,
  reaction: "LIKE" | "DISLIKE"
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to react to listings.");
  }

  const listingRef = doc(db, "listings", listingId);

  return await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(listingRef);

    if (!snapshot.exists()) {
      throw new Error("Listing not found.");
    }

    const data = snapshot.data();

    const likedBy: string[] = data.likedBy || [];
    const dislikedBy: string[] = data.dislikedBy || [];

    const alreadyLiked = likedBy.includes(user.uid);
    const alreadyDisliked = dislikedBy.includes(user.uid);

    let updatedLikedBy = [...likedBy];
    let updatedDislikedBy = [...dislikedBy];

    if (reaction === "LIKE") {
      if (alreadyLiked) {
        updatedLikedBy = updatedLikedBy.filter(
          (id) => id !== user.uid
        );
      } else {
        updatedLikedBy.push(user.uid);

        updatedDislikedBy = updatedDislikedBy.filter(
          (id) => id !== user.uid
        );
      }
    }

    if (reaction === "DISLIKE") {
      if (alreadyDisliked) {
        updatedDislikedBy = updatedDislikedBy.filter(
          (id) => id !== user.uid
        );
      } else {
        updatedDislikedBy.push(user.uid);

        updatedLikedBy = updatedLikedBy.filter(
          (id) => id !== user.uid
        );
      }
    }

    transaction.update(listingRef, {
      likedBy: updatedLikedBy,
      dislikedBy: updatedDislikedBy,
      likesCount: updatedLikedBy.length,
      dislikesCount: updatedDislikedBy.length,
      updatedAt: serverTimestamp(),
    });

    return {
      liked: updatedLikedBy.includes(user.uid),
      disliked: updatedDislikedBy.includes(user.uid),
      likesCount: updatedLikedBy.length,
      dislikesCount: updatedDislikedBy.length,
    };
  });
};

// Add or remove a product or service from Favorites
export const toggleListingFavorite = async (
  listingId: string
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to save favorites.");
  }

  const listingRef = doc(db, "listings", listingId);

  return await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(listingRef);

    if (!snapshot.exists()) {
      throw new Error("Listing not found.");
    }

    const data = snapshot.data();
    const favoritedBy: string[] = data.favoritedBy || [];

    const alreadyFavorited = favoritedBy.includes(user.uid);

    const updatedFavoritedBy = alreadyFavorited
      ? favoritedBy.filter((id) => id !== user.uid)
      : [...favoritedBy, user.uid];

    transaction.update(listingRef, {
      favoritedBy: updatedFavoritedBy,
      favoritesCount: updatedFavoritedBy.length,
      updatedAt: serverTimestamp(),
    });

    return {
      favorited: updatedFavoritedBy.includes(user.uid),
      favoritesCount: updatedFavoritedBy.length,
    };
  });
};
