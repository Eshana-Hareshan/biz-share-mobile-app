
import {
  addDoc,
  collection,
  serverTimestamp,
  doc,
  getDoc,
  updateDoc,
  getDocs,
  query,
  where,
  runTransaction,
  orderBy,
  increment,
  Timestamp,
} from "firebase/firestore";

import { auth, db } from "./config";

export interface PostData {
  businessId: string;
  caption: string;
  expiresAt: Date;
}

export interface Post {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar?: string | null;
  caption: string;
  imageURL: string | null;
  status: "ACTIVE" | "INACTIVE";
  likesCount: number;
  likedBy?: string[];
  commentsCount: number;
  createdAt?: any;
  expiresAt?: any;
}

export interface PostComment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  text: string;
  createdAt?: any;
}

// Create a new post
export const createPost = async (postData: PostData) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to create a post.");
  }

  if (!(postData.expiresAt instanceof Date) ||
      Number.isNaN(postData.expiresAt.getTime())) {
    throw new Error("Please select a valid expiry date.");
  }

  const expiryDate = new Date(postData.expiresAt);
  expiryDate.setHours(23, 59, 59, 999);

  if (expiryDate.getTime() <= Date.now()) {
    throw new Error("Please select a future expiry date.");
  }

  const businessRef = doc(db, "businesses", postData.businessId);
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    throw new Error("Selected business was not found.");
  }

  const business = businessSnapshot.data();

  if (business.ownerId !== user.uid) {
    throw new Error("You cannot create a post for this business.");
  }

  if (business.status !== "APPROVED") {
    throw new Error("Your business must be approved before posting.");
  }

  const postRef = await addDoc(collection(db, "posts"), {
    businessId: postData.businessId,
    businessName: business.name,
    ownerId: user.uid,
    ownerName: user.displayName || user.email || "BizShare User",
    ownerAvatar: user.photoURL || null,
    caption: postData.caption.trim(),
    imageURL: null,
    status: "ACTIVE",
    likesCount: 0,
    likedBy: [],
    commentsCount: 0,
    expiresAt: Timestamp.fromDate(expiryDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return postRef.id;
};

// Upload post image to Cloudinary
export const uploadPostImage = async (
  postId: string,
  imageUri: string
) => {
  const imageResponse = await fetch(imageUri);
  const imageBlob = await imageResponse.blob();

  const formData = new FormData();

  formData.append("file", imageBlob as any);
  formData.append("upload_preset", "bizshare_profiles");
  formData.append("folder", "bizshare/posts");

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
      result.error?.message || "Post image upload failed."
    );
  }

  const imageURL = result.secure_url;

  await updateDoc(doc(db, "posts", postId), {
    imageURL,
    updatedAt: serverTimestamp(),
  });

  return imageURL;
};

// Get active posts that have not expired
export const getAllPosts = async () => {
  const postsQuery = query(
    collection(db, "posts"),
    where("status", "==", "ACTIVE")
  );

  const snapshot = await getDocs(postsQuery);
  const now = Date.now();

  const posts = snapshot.docs
    .map((postDoc) => ({
      id: postDoc.id,
      ...postDoc.data(),
    }))
    .filter((post: any) => {
      if (!post.expiresAt) return true;

      const expiryTime = post.expiresAt?.toMillis?.();

      return expiryTime && expiryTime > now;
    });

  posts.sort((a: any, b: any) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;

    return dateB - dateA;
  });

  return posts;
};

// Get posts created by the logged-in user
export const getMyPosts = async () => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to view your posts.");
  }

  const postsQuery = query(
    collection(db, "posts"),
    where("ownerId", "==", user.uid)
  );

  const snapshot = await getDocs(postsQuery);

  const posts = snapshot.docs.map((postDoc) => ({
    id: postDoc.id,
    ...postDoc.data(),
  }));

  posts.sort((a: any, b: any) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;

    return dateB - dateA;
  });

  return posts;
};

// Get expired posts belonging to the logged-in user
export const getMyExpiredPosts = async () => {
  const posts = await getMyPosts();
  const now = Date.now();

  return posts.filter((post: any) => {
    if (post.status !== "ACTIVE" || !post.expiresAt) {
      return false;
    }

    const expiryTime = post.expiresAt?.toMillis?.();

    return expiryTime && expiryTime <= now;
  });
};

// Like or unlike a post
export const togglePostLike = async (postId: string) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to like a post.");
  }

  const postRef = doc(db, "posts", postId);

  return await runTransaction(db, async (transaction) => {
    const postSnapshot = await transaction.get(postRef);

    if (!postSnapshot.exists()) {
      throw new Error("Post not found.");
    }

    const postData = postSnapshot.data();
    const likedBy: string[] = postData.likedBy || [];

    const alreadyLiked = likedBy.includes(user.uid);

    const updatedLikedBy = alreadyLiked
      ? likedBy.filter((id) => id !== user.uid)
      : [...likedBy, user.uid];

    transaction.update(postRef, {
      likedBy: updatedLikedBy,
      likesCount: updatedLikedBy.length,
      updatedAt: serverTimestamp(),
    });

    return {
      liked: updatedLikedBy.includes(user.uid),
      likesCount: updatedLikedBy.length,
    };
  });
};

// Add a comment to a post
export const addPostComment = async (
  postId: string,
  commentText: string
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to comment.");
  }

  const text = commentText.trim();

  if (!text) {
    throw new Error("Please enter a comment.");
  }

  const postRef = doc(db, "posts", postId);
  const commentRef = doc(collection(db, "posts", postId, "comments"));

  await runTransaction(db, async (transaction) => {
    const postSnapshot = await transaction.get(postRef);

    if (!postSnapshot.exists()) {
      throw new Error("Post not found.");
    }

    transaction.set(commentRef, {
      postId,
      userId: user.uid,
      userName: user.displayName || user.email || "BizShare User",
      userAvatar: user.photoURL || null,
      text,
      createdAt: serverTimestamp(),
    });

    transaction.update(postRef, {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  });

  return commentRef.id;
};

// Get comments for a post
export const getPostComments = async (postId: string) => {
  const commentsQuery = query(
    collection(db, "posts", postId, "comments"),
    orderBy("createdAt", "asc")
  );

  const snapshot = await getDocs(commentsQuery);

  return snapshot.docs.map((commentDoc) => ({
    id: commentDoc.id,
    ...commentDoc.data(),
  })) as PostComment[];
};
