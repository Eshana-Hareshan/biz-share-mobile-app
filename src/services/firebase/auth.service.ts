
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "./config";

// Register a new user
export const registerWithEmail = async (
  name: string,
  email: string,
  password: string
) => {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  const user = userCredential.user;

  try {
    await updateProfile(user, {
      displayName: name.trim(),
    });

    // Save user information in Firestore
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      name: name.trim(),
      email: user.email,
      photoURL: user.photoURL,
      createdAt: serverTimestamp(),
    });

    return user;
  } catch (error) {
    await deleteUser(user);
    throw error;
  }
};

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

// Logout
export const logoutUser = async () => {
  await signOut(auth);
};

// Send password reset email
export const resetPassword = async (email: string) => {
  await sendPasswordResetEmail(
    auth,
    email.trim().toLowerCase()
  );
};
