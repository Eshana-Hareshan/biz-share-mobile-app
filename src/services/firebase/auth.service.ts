
import {
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { updateProfile,signOut } from "firebase/auth";
import { auth, db } from "./config";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  phoneNumber?: string;
  createdAt?: any;
  updatedAt?: any;
}

// Get current user's profile
export const getUserProfile = async (): Promise<UserProfile | null> => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not logged in.");
  }

  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    return null;
  }

  return userSnapshot.data() as UserProfile;
};

// Update user profile
export const updateUserProfile = async (
  name: string,
  phoneNumber: string
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not logged in.");
  }

  const userRef = doc(db, "users", user.uid);

  await updateDoc(userRef, {
    name: name.trim(),
    phoneNumber: phoneNumber.trim(),
    updatedAt: serverTimestamp(),
  });

  await updateProfile(user, {
    displayName: name.trim(),
  });

  return true;
};

// Logout
export const logoutUser = async () => {
  await signOut(auth);
};
