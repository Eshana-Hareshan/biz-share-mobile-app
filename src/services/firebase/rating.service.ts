import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { auth, db } from "./config";

export type StarValue = 1 | 2 | 3 | 4 | 5;

export interface RatingItem {
  id: string;
  ratingId: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  businessId: string;
  listingId: string;
  listingTitle?: string;
  listingType: "PRODUCT" | "SERVICE";
  rating: number;
  review: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface RatingSummary {
  averageRating: number;
  totalRatings: number;
  totalStars: number;
  distribution: Record<StarValue, number>;
}

export interface ListingRatingsResult {
  ratings: RatingItem[];
  summary: RatingSummary;
  userRating: RatingItem | null;
}

export const buildRatingId = (listingId: string, userId: string): string =>
  `${listingId}_${userId}`;

function isPermissionDeniedError(error: any): boolean {
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  return (
    code.includes("permission-denied") ||
    message.includes("missing or insufficient permissions") ||
    message.includes("permission-denied")
  );
}

function getTimestampMillis(ts: any): number {
  if (!ts) return 0;
  if (typeof ts?.toMillis === "function") return ts.toMillis();
  if (typeof ts === "number") return ts;
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function computeRatingSummary(ratings: RatingItem[]): RatingSummary {
  const distribution: Record<StarValue, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  let totalStars = 0;

  for (const item of ratings) {
    const value = Math.round(Number(item.rating));
    if (value >= 1 && value <= 5) {
      totalStars += value;
      distribution[value as StarValue] += 1;
    }
  }

  const totalRatings = ratings.length;
  const averageRating =
    totalRatings > 0 ? Number((totalStars / totalRatings).toFixed(2)) : 0;

  return {
    averageRating,
    totalRatings,
    totalStars,
    distribution,
  };
}

function extractEmbeddedListingRatings(
  listingData: any,
  listingId: string
): RatingItem[] {
  const map = listingData?.reviewsMap;
  if (!map || typeof map !== "object") return [];

  return Object.entries(map)
    .map(([uid, entry]: [string, any]) => ({
      id: buildRatingId(listingId, uid),
      ratingId: buildRatingId(listingId, uid),
      userId: entry?.userId || uid,
      userName: entry?.userName || "BizShare User",
      userAvatar: entry?.userAvatar || null,
      businessId: listingData?.businessId || "",
      listingId,
      listingTitle: listingData?.title || "",
      listingType: (listingData?.type === "SERVICE"
        ? "SERVICE"
        : "PRODUCT") as "PRODUCT" | "SERVICE",
      rating: Number(entry?.rating || 0),
      review: entry?.review || "",
      createdAt: entry?.createdAt || null,
      updatedAt: entry?.updatedAt || null,
    }))
    .filter((item) => item.rating >= 1 && item.rating <= 5)
    .sort(
      (a, b) =>
        getTimestampMillis(b.updatedAt || b.createdAt) -
        getTimestampMillis(a.updatedAt || a.createdAt)
    );
}

/**
 * Fallback write directly onto the listing (and business) document if the
 * separate `/ratings` collection rules are not yet deployed in Firebase Console.
 */
async function submitOrUpdateRatingEmbeddedFallback(params: {
  listingId: string;
  rating: number;
  review: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Please log in to submit a rating.");
  }

  const listingRef = doc(db, "listings", params.listingId);

  await runTransaction(db, async (transaction) => {
    const listingSnap = await transaction.get(listingRef);
    if (!listingSnap.exists()) {
      throw new Error("Listing not found.");
    }

    const listingData = listingSnap.data();
    if (listingData.ownerId === user.uid) {
      throw new Error("You cannot rate your own listing.");
    }

    const businessId = listingData.businessId;
    const businessRef = businessId ? doc(db, "businesses", businessId) : null;
    const businessSnap = businessRef ? await transaction.get(businessRef) : null;

    if (businessSnap?.exists() && businessSnap.data().ownerId === user.uid) {
      throw new Error("You cannot rate your own business listing.");
    }

    const prevMap: Record<string, any> =
      listingData.reviewsMap && typeof listingData.reviewsMap === "object"
        ? { ...listingData.reviewsMap }
        : {};

    const existing = prevMap[user.uid];
    const isEditing = Boolean(existing);
    const oldRating = isEditing ? Number(existing.rating || 0) : 0;
    const deltaCount = isEditing ? 0 : 1;
    const deltaStars = params.rating - oldRating;

    const nowMs = Date.now();
    prevMap[user.uid] = {
      userId: user.uid,
      userName: user.displayName || user.email || "BizShare User",
      userAvatar: user.photoURL || null,
      rating: params.rating,
      review: params.review,
      createdAt: existing?.createdAt || nowMs,
      updatedAt: nowMs,
    };

    const prevListingCount = Math.round(Number(listingData.totalRatings || 0));
    const prevListingStars = Number(
      listingData.totalStars ??
        Number(listingData.averageRating || 0) * prevListingCount
    );
    const nextListingCount = Math.max(0, Math.round(prevListingCount + deltaCount));
    const nextListingStars = Math.max(0, prevListingStars + deltaStars);
    const nextListingAverage =
      nextListingCount > 0
        ? Number((nextListingStars / nextListingCount).toFixed(2))
        : 0;

    transaction.update(listingRef, {
      reviewsMap: prevMap,
      averageRating: nextListingAverage,
      totalRatings: nextListingCount,
      totalStars: nextListingStars,
      updatedAt: serverTimestamp(),
    });

    if (businessRef && businessSnap?.exists()) {
      const businessData = businessSnap.data();
      const prevBusinessCount = Math.round(
        Number(businessData.totalRatings || 0)
      );
      const prevBusinessStars = Number(
        businessData.totalStars ??
          Number(businessData.averageRating || 0) * prevBusinessCount
      );
      const nextBusinessCount = Math.max(
        0,
        Math.round(prevBusinessCount + deltaCount)
      );
      const nextBusinessStars = Math.max(0, prevBusinessStars + deltaStars);
      const nextBusinessAverage =
        nextBusinessCount > 0
          ? Number((nextBusinessStars / nextBusinessCount).toFixed(2))
          : 0;

      transaction.update(businessRef, {
        averageRating: nextBusinessAverage,
        totalRatings: nextBusinessCount,
        totalStars: nextBusinessStars,
        updatedAt: serverTimestamp(),
      });
    }
  });
}

async function deleteRatingEmbeddedFallback(listingId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Please log in to delete your rating.");
  }

  const listingRef = doc(db, "listings", listingId);

  await runTransaction(db, async (transaction) => {
    const listingSnap = await transaction.get(listingRef);
    if (!listingSnap.exists()) {
      throw new Error("Listing not found.");
    }

    const listingData = listingSnap.data();
    const prevMap: Record<string, any> =
      listingData.reviewsMap && typeof listingData.reviewsMap === "object"
        ? { ...listingData.reviewsMap }
        : {};

    const existing = prevMap[user.uid];
    if (!existing) {
      throw new Error("Rating not found.");
    }

    const oldRating = Number(existing.rating || 0);
    delete prevMap[user.uid];

    const prevListingCount = Math.round(Number(listingData.totalRatings || 0));
    const prevListingStars = Number(
      listingData.totalStars ??
        Number(listingData.averageRating || 0) * prevListingCount
    );
    const nextListingCount = Math.max(0, prevListingCount - 1);
    const nextListingStars = Math.max(0, prevListingStars - oldRating);
    const nextListingAverage =
      nextListingCount > 0
        ? Number((nextListingStars / nextListingCount).toFixed(2))
        : 0;

    transaction.update(listingRef, {
      reviewsMap: prevMap,
      averageRating: nextListingAverage,
      totalRatings: nextListingCount,
      totalStars: nextListingStars,
      updatedAt: serverTimestamp(),
    });

    const businessId = listingData.businessId;
    if (businessId) {
      const businessRef = doc(db, "businesses", businessId);
      const businessSnap = await transaction.get(businessRef);
      if (businessSnap.exists()) {
        const businessData = businessSnap.data();
        const prevBusinessCount = Math.round(
          Number(businessData.totalRatings || 0)
        );
        const prevBusinessStars = Number(
          businessData.totalStars ??
            Number(businessData.averageRating || 0) * prevBusinessCount
        );
        const nextBusinessCount = Math.max(0, prevBusinessCount - 1);
        const nextBusinessStars = Math.max(0, prevBusinessStars - oldRating);
        const nextBusinessAverage =
          nextBusinessCount > 0
            ? Number((nextBusinessStars / nextBusinessCount).toFixed(2))
            : 0;

        transaction.update(businessRef, {
          averageRating: nextBusinessAverage,
          totalRatings: nextBusinessCount,
          totalStars: nextBusinessStars,
          updatedAt: serverTimestamp(),
        });
      }
    }
  });
}

/**
 * Creates or updates the signed-in user's rating for a product or service,
 * atomically updating both the listing and parent business aggregates.
 */
export const submitOrUpdateRating = async (params: {
  listingId: string;
  rating: number;
  review?: string;
}): Promise<void> => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Please log in to submit a rating.");
  }

  const normalizedRating = Math.round(Number(params.rating));
  if (
    !Number.isInteger(normalizedRating) ||
    normalizedRating < 1 ||
    normalizedRating > 5
  ) {
    throw new Error("Please select a star rating between 1 and 5.");
  }

  const trimmedReview = (params.review || "").trim();
  const listingRef = doc(db, "listings", params.listingId);
  const ratingId = buildRatingId(params.listingId, user.uid);
  const ratingRef = doc(db, "ratings", ratingId);

  try {
    await runTransaction(db, async (transaction) => {
      const listingSnap = await transaction.get(listingRef);
      if (!listingSnap.exists()) {
        throw new Error("Listing not found.");
      }

      const listingData = listingSnap.data();
      if (listingData.ownerId === user.uid) {
        throw new Error("You cannot rate your own listing.");
      }

      const businessId = listingData.businessId;
      if (!businessId) {
        throw new Error("Associated business was not found.");
      }

      const businessRef = doc(db, "businesses", businessId);
      const businessSnap = await transaction.get(businessRef);
      if (!businessSnap.exists()) {
        throw new Error("Associated business was not found.");
      }

      const businessData = businessSnap.data();
      if (businessData.ownerId === user.uid) {
        throw new Error("You cannot rate your own business listing.");
      }

      const existingRatingSnap = await transaction.get(ratingRef);
      const isEditing = existingRatingSnap.exists();
      const oldRating = isEditing
        ? Number(existingRatingSnap.data().rating || 0)
        : 0;

      const deltaCount = isEditing ? 0 : 1;
      const deltaStars = normalizedRating - oldRating;

      const prevListingCount = Math.round(
        Number(listingData.totalRatings || 0)
      );
      const prevListingStars = Number(
        listingData.totalStars ??
          Number(listingData.averageRating || 0) * prevListingCount
      );
      const nextListingCount = Math.max(
        0,
        Math.round(prevListingCount + deltaCount)
      );
      const nextListingStars = Math.max(0, prevListingStars + deltaStars);
      const nextListingAverage =
        nextListingCount > 0
          ? Number((nextListingStars / nextListingCount).toFixed(2))
          : 0;

      const prevBusinessCount = Math.round(
        Number(businessData.totalRatings || 0)
      );
      const prevBusinessStars = Number(
        businessData.totalStars ??
          Number(businessData.averageRating || 0) * prevBusinessCount
      );
      const nextBusinessCount = Math.max(
        0,
        Math.round(prevBusinessCount + deltaCount)
      );
      const nextBusinessStars = Math.max(0, prevBusinessStars + deltaStars);
      const nextBusinessAverage =
        nextBusinessCount > 0
          ? Number((nextBusinessStars / nextBusinessCount).toFixed(2))
          : 0;

      const listingType: "PRODUCT" | "SERVICE" =
        listingData.type === "SERVICE" ? "SERVICE" : "PRODUCT";

      if (isEditing) {
        transaction.update(ratingRef, {
          rating: normalizedRating,
          review: trimmedReview,
          userName: user.displayName || user.email || "BizShare User",
          userAvatar: user.photoURL || null,
          listingTitle: listingData.title || "",
          updatedAt: serverTimestamp(),
        });
      } else {
        transaction.set(ratingRef, {
          ratingId,
          userId: user.uid,
          userName: user.displayName || user.email || "BizShare User",
          userAvatar: user.photoURL || null,
          businessId,
          listingId: params.listingId,
          listingTitle: listingData.title || "",
          listingType,
          rating: normalizedRating,
          review: trimmedReview,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      transaction.update(listingRef, {
        averageRating: nextListingAverage,
        totalRatings: nextListingCount,
        totalStars: nextListingStars,
        updatedAt: serverTimestamp(),
      });

      transaction.update(businessRef, {
        averageRating: nextBusinessAverage,
        totalRatings: nextBusinessCount,
        totalStars: nextBusinessStars,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error: any) {
    if (!isPermissionDeniedError(error)) {
      throw error;
    }

    try {
      await submitOrUpdateRatingEmbeddedFallback({
        listingId: params.listingId,
        rating: normalizedRating,
        review: trimmedReview,
      });
    } catch (fallbackError: any) {
      if (isPermissionDeniedError(fallbackError)) {
        throw new Error(
          "Firestore permissions denied rating access. Please deploy firestore.rules in Firebase Console."
        );
      }
      throw fallbackError;
    }
  }
};

/**
 * Deletes the signed-in user's rating for a listing and updates listing + business aggregates.
 */
export const deleteUserRating = async (listingId: string): Promise<void> => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Please log in to delete your rating.");
  }

  const ratingId = buildRatingId(listingId, user.uid);
  const ratingRef = doc(db, "ratings", ratingId);
  const listingRef = doc(db, "listings", listingId);

  try {
    await runTransaction(db, async (transaction) => {
      const ratingSnap = await transaction.get(ratingRef);
      if (!ratingSnap.exists()) {
        throw new Error("Rating not found.");
      }

      const ratingData = ratingSnap.data();
      if (ratingData.userId !== user.uid) {
        throw new Error("You can only delete your own rating.");
      }

      const oldRating = Number(ratingData.rating || 0);
      const listingSnap = await transaction.get(listingRef);
      const businessId = ratingData.businessId;
      const businessRef = businessId ? doc(db, "businesses", businessId) : null;
      const businessSnap = businessRef
        ? await transaction.get(businessRef)
        : null;

      transaction.delete(ratingRef);

      if (listingSnap.exists()) {
        const listingData = listingSnap.data();
        const prevCount = Math.round(Number(listingData.totalRatings || 0));
        const prevStars = Number(
          listingData.totalStars ??
            Number(listingData.averageRating || 0) * prevCount
        );
        const nextCount = Math.max(0, prevCount - 1);
        const nextStars = Math.max(0, prevStars - oldRating);
        const nextAverage =
          nextCount > 0 ? Number((nextStars / nextCount).toFixed(2)) : 0;

        transaction.update(listingRef, {
          averageRating: nextAverage,
          totalRatings: nextCount,
          totalStars: nextStars,
          updatedAt: serverTimestamp(),
        });
      }

      if (businessRef && businessSnap?.exists()) {
        const businessData = businessSnap.data();
        const prevCount = Math.round(Number(businessData.totalRatings || 0));
        const prevStars = Number(
          businessData.totalStars ??
            Number(businessData.averageRating || 0) * prevCount
        );
        const nextCount = Math.max(0, prevCount - 1);
        const nextStars = Math.max(0, prevStars - oldRating);
        const nextAverage =
          nextCount > 0 ? Number((nextStars / nextCount).toFixed(2)) : 0;

        transaction.update(businessRef, {
          averageRating: nextAverage,
          totalRatings: nextCount,
          totalStars: nextStars,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error: any) {
    if (!isPermissionDeniedError(error)) {
      throw error;
    }

    try {
      await deleteRatingEmbeddedFallback(listingId);
    } catch (fallbackError: any) {
      if (isPermissionDeniedError(fallbackError)) {
        throw new Error(
          "Firestore permissions denied deleting this rating. Please deploy firestore.rules in Firebase Console."
        );
      }
      throw fallbackError;
    }
  }
};

/**
 * Fetches all ratings & computed summary for a product or service.
 * Gracefully falls back to embedded listing reviews/aggregates if `/ratings` permissions are not deployed.
 */
export const getRatingsForListing = async (
  listingId: string,
  fallbackListing?: any
): Promise<ListingRatingsResult> => {
  const currentUid = auth.currentUser?.uid;

  try {
    const ratingsQuery = query(
      collection(db, "ratings"),
      where("listingId", "==", listingId)
    );

    const snapshot = await getDocs(ratingsQuery);
    const ratings: RatingItem[] = snapshot.docs.map((ratingDoc) => ({
      id: ratingDoc.id,
      ...(ratingDoc.data() as Omit<RatingItem, "id">),
    }));

    ratings.sort(
      (a, b) =>
        getTimestampMillis(b.updatedAt || b.createdAt) -
        getTimestampMillis(a.updatedAt || a.createdAt)
    );

    const userRating = currentUid
      ? ratings.find((item) => item.userId === currentUid) || null
      : null;

    return {
      ratings,
      summary: computeRatingSummary(ratings),
      userRating,
    };
  } catch (error: any) {
    if (!isPermissionDeniedError(error)) {
      throw error;
    }

    // Fallback: inspect listing document for embedded reviewsMap or aggregate fields
    let listingDocData = fallbackListing;
    if (!listingDocData) {
      try {
        const snap = await getDoc(doc(db, "listings", listingId));
        if (snap.exists()) {
          listingDocData = { id: snap.id, ...snap.data() };
        }
      } catch {
        listingDocData = null;
      }
    }

    const embedded = extractEmbeddedListingRatings(listingDocData, listingId);
    if (embedded.length > 0) {
      const userRating = currentUid
        ? embedded.find((item) => item.userId === currentUid) || null
        : null;
      return {
        ratings: embedded,
        summary: computeRatingSummary(embedded),
        userRating,
      };
    }

    const totalRatings = Math.round(Number(listingDocData?.totalRatings || 0));
    const averageRating = Number(listingDocData?.averageRating || 0);
    const totalStars = Number(
      listingDocData?.totalStars ?? averageRating * totalRatings
    );

    return {
      ratings: [],
      summary: {
        averageRating,
        totalRatings,
        totalStars,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      },
      userRating: null,
    };
  }
};

/**
 * Fetches all ratings across all products & services of a business and computes the exact overall rating.
 */
export const getRatingsForBusiness = async (
  businessId: string
): Promise<{ ratings: RatingItem[]; summary: RatingSummary }> => {
  try {
    const ratingsQuery = query(
      collection(db, "ratings"),
      where("businessId", "==", businessId)
    );

    const snapshot = await getDocs(ratingsQuery);
    const ratings: RatingItem[] = snapshot.docs.map((ratingDoc) => ({
      id: ratingDoc.id,
      ...(ratingDoc.data() as Omit<RatingItem, "id">),
    }));

    ratings.sort(
      (a, b) =>
        getTimestampMillis(b.updatedAt || b.createdAt) -
        getTimestampMillis(a.updatedAt || a.createdAt)
    );

    return {
      ratings,
      summary: computeRatingSummary(ratings),
    };
  } catch (error: any) {
    if (!isPermissionDeniedError(error)) {
      throw error;
    }

    // Fallback: aggregate from business's listings
    const listingsSnap = await getDocs(
      query(collection(db, "listings"), where("businessId", "==", businessId))
    );

    const embeddedAll: RatingItem[] = [];
    listingsSnap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      embeddedAll.push(...extractEmbeddedListingRatings(data, docSnap.id));
    });

    embeddedAll.sort(
      (a, b) =>
        getTimestampMillis(b.updatedAt || b.createdAt) -
        getTimestampMillis(a.updatedAt || a.createdAt)
    );

    if (embeddedAll.length > 0) {
      return {
        ratings: embeddedAll,
        summary: computeRatingSummary(embeddedAll),
      };
    }

    const bizSnap = await getDoc(doc(db, "businesses", businessId));
    const bizData = bizSnap.exists() ? bizSnap.data() : null;
    const totalRatings = Math.round(Number(bizData?.totalRatings || 0));
    const averageRating = Number(bizData?.averageRating || 0);

    return {
      ratings: [],
      summary: {
        averageRating,
        totalRatings,
        totalStars: Number(bizData?.totalStars ?? averageRating * totalRatings),
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      },
    };
  }
};
