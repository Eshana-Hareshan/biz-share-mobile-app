import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  updateProfile,
  signOut,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
} from "firebase/auth";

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

// Login with email and password
export const loginWithEmail = async (
  email: string,
  password: string
) => {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  return userCredential.user;
};

// Login with Google
export const loginWithGoogle = async () => {

  GoogleSignin.configure({
    webClientId:
      "19049226685-t1i0gp2m1qkfbfbjulirmfq4j306hocs.apps.googleusercontent.com",
  });

  await GoogleSignin.hasPlayServices({
    showPlayServicesUpdateDialog: true,
  });

  const response = await GoogleSignin.signIn();

  if (!isSuccessResponse(response)) {
    return null;
  }

  const idToken = response.data.idToken;

  if (!idToken) {
    throw new Error("Google Sign-In did not return an ID token.");
  }

  const credential = GoogleAuthProvider.credential(idToken);

  const userCredential = await signInWithCredential(
    auth,
    credential
  );

  const user = userCredential.user;

  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      name: user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return user;
};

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
