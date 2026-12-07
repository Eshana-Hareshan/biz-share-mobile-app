
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
  GoogleAuthProvider,
  signInWithCredential,
} from "firebase/auth";

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "./config";

// Email registration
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

// Email login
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

// Google login
export const loginWithGoogle = async () => {
  const {
    GoogleSignin,
    isSuccessResponse,
  } = await import("@react-native-google-signin/google-signin");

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
    throw new Error("Google ID token was not received.");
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
      email: user.email,
      photoURL: user.photoURL,
      createdAt: serverTimestamp(),
    });
  }

  return user;
};

// Logout
export const logoutUser = async () => {
  await signOut(auth);
};

// Password reset
export const resetPassword = async (email: string) => {
  await sendPasswordResetEmail(
    auth,
    email.trim().toLowerCase()
  );
};
