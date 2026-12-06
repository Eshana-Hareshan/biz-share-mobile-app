require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10kb" }));

// ==========================================
// 1. CHECK ENVIRONMENT VARIABLES
// ==========================================

const requiredEnv = [
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "OTP_SECRET",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

// ==========================================
// 2. INITIALIZE FIREBASE ADMIN
// ==========================================

const serviceAccount = require("./serviceAccountKey.json");

initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();
const auth = getAuth();

// ==========================================
// 3. CONFIGURE GMAIL
// ==========================================

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

// ==========================================
// 4. OTP CONFIGURATION
// ==========================================

const OTP_EXPIRY = 5 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;
const MAX_ATTEMPTS = 5;

const emailDocumentId = (email) =>
  crypto
    .createHash("sha256")
    .update(email)
    .digest("hex");

const hashOtp = (email, otp) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// ==========================================
// 5. REGISTRATION VALIDATION
// ==========================================

const validateRegistration = (name, email, password) => {
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return "Please provide valid registration details.";
  }

  if (!name.trim() || !isValidEmail(email.trim())) {
    return "Please enter a valid name and email address.";
  }

  if (password.length < 6 || password.length > 128) {
    return "Password must contain between 6 and 128 characters.";
  }

  return null;
};

// ==========================================
// 6. TEST BACKEND
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "BizShare OTP server is running.",
  });
});

// ==========================================
// 7. REQUEST OTP
// ==========================================

app.post("/api/auth/request-otp", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const validationError = validateRegistration(
      name,
      email,
      password
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check existing Firebase account
    try {
      await auth.getUserByEmail(normalizedEmail);

      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    } catch (error) {
      if (error.code !== "auth/user-not-found") {
        throw error;
      }
    }

    // Generate secure 6-digit OTP
    const otp = crypto
      .randomInt(100000, 1000000)
      .toString();

    const docId = emailDocumentId(normalizedEmail);

    const otpRef = db
      .collection("emailOtps")
      .doc(docId);

    // Save OTP hash and enforce resend cooldown
    const canSend = await db.runTransaction(
      async (transaction) => {
        const snapshot = await transaction.get(otpRef);

        if (snapshot.exists) {
          const previous = snapshot.data();

          if (
            Date.now() - previous.lastSentAt <
            RESEND_COOLDOWN
          ) {
            return false;
          }
        }

        transaction.set(otpRef, {
          otpHash: hashOtp(normalizedEmail, otp),
          expiresAt: Date.now() + OTP_EXPIRY,
          lastSentAt: Date.now(),
          attempts: 0,
        });

        return true;
      }
    );

    if (!canSend) {
      return res.status(429).json({
        success: false,
        message: "Please wait 60 seconds before requesting another OTP.",
      });
    }

    // Send OTP email
    try {
      await transporter.sendMail({
        from: `BizShare <${process.env.GMAIL_USER}>`,
        to: normalizedEmail,
        subject: "Your BizShare verification code",

        text: `
Your BizShare verification code is ${otp}.

This code expires in 5 minutes.

Do not share this code with anyone.
        `,

        html: `
          <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px">
            <h2 style="color:#159B62">Welcome to BizShare!</h2>

            <p>Use this code to verify your email address:</p>

            <h1 style="letter-spacing:8px;color:#159B62">
              ${otp}
            </h1>

            <p>This code expires in 5 minutes.</p>

            <p>Please do not share this code with anyone.</p>
          </div>
        `,
      });
    } catch (mailError) {
      await otpRef.delete();
      throw mailError;
    }

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email.",
    });

  } catch (error) {
    console.error("Request OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send verification code.",
    });
  }
});

// ==========================================
// 8. VERIFY OTP AND CREATE ACCOUNT
// ==========================================

app.post("/api/auth/verify-otp", async (req, res) => {
  let createdUser = null;

  try {
    const { name, email, password, otp } = req.body;

    const validationError = validateRegistration(
      name,
      email,
      password
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (!/^\d{6}$/.test(String(otp || ""))) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit OTP.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const docId = emailDocumentId(normalizedEmail);

    const otpRef = db
      .collection("emailOtps")
      .doc(docId);

    // Verify OTP transactionally
    const verification = await db.runTransaction(
      async (transaction) => {
        const snapshot = await transaction.get(otpRef);

        if (!snapshot.exists) {
          return "NOT_FOUND";
        }

        const data = snapshot.data();

        if (Date.now() > data.expiresAt) {
          transaction.delete(otpRef);
          return "EXPIRED";
        }

        if (data.attempts >= MAX_ATTEMPTS) {
          transaction.delete(otpRef);
          return "MAX_ATTEMPTS";
        }

        const submittedHash = Buffer.from(
          hashOtp(normalizedEmail, String(otp)),
          "hex"
        );

        const storedHash = Buffer.from(
          data.otpHash,
          "hex"
        );

        const matches =
          submittedHash.length === storedHash.length &&
          crypto.timingSafeEqual(
            submittedHash,
            storedHash
          );

        if (!matches) {
          transaction.update(otpRef, {
            attempts: data.attempts + 1,
          });

          return "INVALID";
        }

        transaction.delete(otpRef);

        return "VERIFIED";
      }
    );

    if (verification !== "VERIFIED") {
      const messages = {
        NOT_FOUND: "Please request a new verification code.",
        EXPIRED: "Your OTP has expired. Please request another.",
        MAX_ATTEMPTS: "Too many incorrect attempts. Request a new OTP.",
        INVALID: "Incorrect OTP. Please try again.",
      };

      return res.status(400).json({
        success: false,
        message: messages[verification],
      });
    }

    // Create Firebase Authentication account
    createdUser = await auth.createUser({
      email: normalizedEmail,
      password,
      displayName: name.trim(),
      emailVerified: true,
    });

    // Create Firestore user profile
    await db
      .collection("users")
      .doc(createdUser.uid)
      .set({
        uid: createdUser.uid,
        name: name.trim(),
        email: normalizedEmail,
        photoURL: null,
        createdAt: FieldValue.serverTimestamp(),
      });

    return res.status(201).json({
      success: true,
      message: "Email verified and account created successfully.",
      uid: createdUser.uid,
    });

  } catch (error) {
    console.error("Verify OTP error:", error);

    // Clean up account if Firestore profile creation failed
    if (createdUser) {
      try {
        await auth.deleteUser(createdUser.uid);
      } catch (deleteError) {
        console.error("Account cleanup error:", deleteError);
      }
    }

    if (error.code === "auth/email-already-exists") {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to complete registration.",
    });
  }
});

// ==========================================
// 9. START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BizShare OTP server running on port ${PORT}`);
});
