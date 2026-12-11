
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
  listingType?: "PRODUCT" | "SERVICE";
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
  imageURLs?: string[];
  status: "ACTIVE" | "SOLD" | "UNAVAILABLE";

  likesCount?: number;
  dislikesCount?: number;
  favoritesCount?: number;

  likedBy?: string[];
  dislikedBy?: string[];
  favoritedBy?: string[];

  averageRating?: number;
  totalRatings?: number;
  totalStars?: number;

  createdAt?: any;
  updatedAt?: any;
}

// Create a product or service
export const createListing = async (listingData: ListingData) => {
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
    listingType: listingData.type,
    ownerId: user.uid,
    businessName: business.name,
    imageURL: null,
    imageURLs: [],
    status: "ACTIVE",

    likesCount: 0,
    dislikesCount: 0,
    favoritesCount: 0,

    likedBy: [],
    dislikedBy: [],
    favoritedBy: [],

    averageRating: 0,
    totalRatings: 0,
    totalStars: 0,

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

// Get listings saved by the logged-in user
export const getMyFavoriteListings = async () => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to view your favorites.");
  }

  const favoritesQuery = query(
    collection(db, "listings"),
    where("favoritedBy", "array-contains", user.uid)
  );

  const snapshot = await getDocs(favoritesQuery);

  const favorites = snapshot.docs
    .map((listingDoc) => ({
      id: listingDoc.id,
      ...listingDoc.data(),
    }))
    .filter(
      (listing: any) => listing.status === "ACTIVE"
    );

  favorites.sort((a: any, b: any) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;

    return dateB - dateA;
  });

  return favorites;
};

// Get one listing
export const getListingById = async (listingId: string): Promise<Listing> => {
  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  return {
    id: listingSnapshot.id,
    ...(listingSnapshot.data() as Omit<Listing, "id">),
  };
};

// Get active listings belonging to a specific business
export const getListingsByBusinessId = async (
  businessId: string,
  businessName?: string
): Promise<Listing[]> => {
  const listingsQuery = query(
    collection(db, "listings"),
    where("businessId", "==", businessId)
  );

  const snapshot = await getDocs(listingsQuery);
  let rawDocs = snapshot.docs;

  // Fallback for legacy listings that may have been linked by businessName
  if (rawDocs.length === 0 && businessName?.trim()) {
    const fallbackQuery = query(
      collection(db, "listings"),
      where("businessName", "==", businessName.trim())
    );
    const fallbackSnap = await getDocs(fallbackQuery);
    rawDocs = fallbackSnap.docs;
  }

  const listings = rawDocs
    .map((listingDoc) => ({
      id: listingDoc.id,
      ...(listingDoc.data() as Omit<Listing, "id">),
    }))
    .filter(
      (item) =>
        !item.status ||
        item.status === "ACTIVE" ||
        item.status === "UNAVAILABLE" ||
        (item.status as string) === "AVAILABLE"
    );

  listings.sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;
    return dateB - dateA;
  });

  return listings;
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
    listingType: listingData.type,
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

  const listingData = listingSnapshot.data();

  if (listingData.ownerId !== user.uid) {
    throw new Error("You are not allowed to delete this listing.");
  }

  // Clean up associated ratings and subtract them from the business aggregate
  const ratingsSnap = await getDocs(
    query(collection(db, "ratings"), where("listingId", "==", listingId))
  );

  let removedStars = 0;
  let removedCount = 0;

  for (const ratingDoc of ratingsSnap.docs) {
    removedStars += Number(ratingDoc.data().rating || 0);
    removedCount += 1;
    await deleteDoc(ratingDoc.ref);
  }

  if (removedCount > 0 && listingData.businessId) {
    const businessRef = doc(db, "businesses", listingData.businessId);
    await runTransaction(db, async (transaction) => {
      const bizSnap = await transaction.get(businessRef);
      if (!bizSnap.exists()) return;
      const biz = bizSnap.data();
      const prevCount = Number(biz.totalRatings || 0);
      const prevStars = Number(
        biz.totalStars ?? (biz.averageRating || 0) * prevCount
      );
      const nextCount = Math.max(0, prevCount - removedCount);
      const nextStars = Math.max(0, prevStars - removedStars);
      const nextAverage =
        nextCount > 0 ? Number((nextStars / nextCount).toFixed(2)) : 0;

      transaction.update(businessRef, {
        totalRatings: nextCount,
        totalStars: nextStars,
        averageRating: nextAverage,
        updatedAt: serverTimestamp(),
      });
    });
  }

  await deleteDoc(listingRef);

  return true;
};

const uploadSingleListingPhotoToCloudinary = async (
  listingId: string,
  imageUri: string
): Promise<string> => {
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

  return result.secure_url as string;
};

// Upload up to 3 listing images (keeping already-uploaded remote URLs)
export const uploadListingImages = async (
  listingId: string,
  imageUris: string[]
): Promise<string[]> => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to upload images.");
  }

  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  if (listingSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to update this listing.");
  }

  const cappedUris = imageUris.filter(Boolean).slice(0, 3);
  const finalURLs: string[] = [];

  for (const uri of cappedUris) {
    if (uri.startsWith("http://") || uri.startsWith("https://")) {
      finalURLs.push(uri);
    } else {
      const uploadedUrl = await uploadSingleListingPhotoToCloudinary(
        listingId,
        uri
      );
      finalURLs.push(uploadedUrl);
    }
  }

  await updateDoc(listingRef, {
    imageURLs: finalURLs,
    imageURL: finalURLs[0] || null,
    updatedAt: serverTimestamp(),
  });

  return finalURLs;
};

// Upload a single listing image to Cloudinary
export const uploadListingImage = async (
  listingId: string,
  imageUri: string
) => {
  const urls = await uploadListingImages(listingId, [imageUri]);
  return urls[0] || null;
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
export const toggleListingFavorite = async (listingId: string) => {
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

// Update listing status
export const updateListingStatus = async (
  listingId: string,
  status: "ACTIVE" | "SOLD" | "UNAVAILABLE"
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to update listing status.");
  }

  const listingRef = doc(db, "listings", listingId);
  const listingSnapshot = await getDoc(listingRef);

  if (!listingSnapshot.exists()) {
    throw new Error("Listing not found.");
  }

  if (listingSnapshot.data().ownerId !== user.uid) {
    throw new Error("You are not allowed to update this listing.");
  }

  await updateDoc(listingRef, {
    status,
    updatedAt: serverTimestamp(),
  });

  return true;
};
