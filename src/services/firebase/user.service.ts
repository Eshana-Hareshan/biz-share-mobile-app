
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  updateProfile,
} from "firebase/auth";

import { auth, db } from "./config";
import { LocationData, LocationPreference } from "@/utils/location";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  phoneNumber?: string;
  selectedLocation?: LocationData | null;
  locationPreference?: LocationPreference | null;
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
  phoneNumber: string,
  photoURL?: string
) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not logged in.");
  }

  const trimmedName = name.trim();
  const trimmedPhone = phoneNumber.trim();

  await updateProfile(user, {
    displayName: trimmedName,
    ...(photoURL !== undefined ? { photoURL } : {}),
  });

  const userRef = doc(db, "users", user.uid);

  await setDoc(
    userRef,
    {
      uid: user.uid,
      name: trimmedName,
      email: user.email || "",
      photoURL: photoURL ?? user.photoURL ?? null,
      phoneNumber: trimmedPhone,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return true;
};

// Upload profile picture
export const uploadProfilePicture = async (imageUri: string) => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not logged in.");
  }

  const response = await fetch(imageUri);
  const blob = await response.blob();

  const formData = new FormData();

  formData.append("file", blob as any);
  formData.append("upload_preset", "bizshare_profiles");
  formData.append("folder", "bizshare/profile-pictures");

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
      result.error?.message || "Profile picture upload failed."
    );
  }

  const downloadURL = result.secure_url;

  await updateProfile(user, {
    photoURL: downloadURL,
  });

  await setDoc(
    doc(db, "users", user.uid),
    {
      photoURL: downloadURL,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return downloadURL;
};

