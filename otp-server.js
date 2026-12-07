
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

const generateOtp = () =>
  crypto.randomInt(100000, 1000000).toString();

// ==========================================
// 5. VALIDATION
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

const validatePasswordReset = (email, otp, newPassword) => {
  if (
    typeof email !== "string" ||
    typeof otp !== "string" ||
    typeof newPassword !== "string"
  ) {
    return "Please provide valid password reset details.";
  }

  if (!isValidEmail(email.trim())) {
    return "Please enter a valid email address.";
  }

  if (!/^\d{6}$/.test(otp)) {
    return "Please enter a valid 6-digit OTP.";
  }

  if (newPassword.length < 6 || newPassword.length > 128) {
    return "New password must contain between 6 and 128 characters.";
  }

  return null;
};

// ==========================================
// 6. SEND OTP EMAIL
// ==========================================

const sendOtpEmail = async (email, otp, purpose) => {
  const isPasswordReset = purpose === "password-reset";

  const subject = isPasswordReset
    ? "Your BizShare password reset code"
    : "Your BizShare verification code";

  const heading = isPasswordReset
    ? "Reset your BizShare password"
    : "Welcome to BizShare!";

  const description = isPasswordReset
    ? "Use this code to reset your password:"
    : "Use this code to verify your email address:";

  await transporter.sendMail({
    from: `BizShare <${process.env.GMAIL_USER}>`,
    to: email,
    subject,

    text: `
${heading}

${description}

Your OTP is ${otp}.

This code expires in 5 minutes.

Do not share this code with anyone.
    `,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px">
        <h2 style="color:#159B62">${heading}</h2>

        <p>${description}</p>

        <h1 style="letter-spacing:8px;color:#159B62">
          ${otp}
        </h1>

        <p>This code expires in 5 minutes.</p>

        <p>Please do not share this code with anyone.</p>

        <p style="color:#777;font-size:12px">
          If you did not request this code, you can ignore this email.
        </p>
      </div>
    `,
  });
};

// ==========================================
// 7. TEST BACKEND
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "BizShare OTP server is running.",
  });
});

// ==========================================
// 8. REQUEST REGISTRATION OTP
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

    // Check whether the email is already registered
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

    const otp = generateOtp();
    const docId = emailDocumentId(normalizedEmail);

    const otpRef = db
      .collection("emailOtps")
      .doc(docId);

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

    try {
      await sendOtpEmail(
        normalizedEmail,
        otp,
        "registration"
      );
    } catch (mailError) {
      await otpRef.delete();
      throw mailError;
    }

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email.",
    });

  } catch (error) {
    console.error("Request registration OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send verification code.",
    });
  }
});

// ==========================================
// 9. VERIFY REGISTRATION OTP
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

    // Create Firebase account
    createdUser = await auth.createUser({
      email: normalizedEmail,
      password,
      displayName: name.trim(),
      emailVerified: true,
    });

    // Create Firestore profile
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
    console.error("Verify registration OTP error:", error);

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
// 10. REQUEST PASSWORD RESET OTP
// ==========================================

app.post(
  "/api/auth/request-password-reset-otp",
  async (req, res) => {
    try {
      const { email } = req.body;

      if (
        typeof email !== "string" ||
        !isValidEmail(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Find existing Firebase account
      let existingUser;

      try {
        existingUser = await auth.getUserByEmail(
          normalizedEmail
        );
      } catch (error) {
        if (error.code === "auth/user-not-found") {
          return res.status(404).json({
            success: false,
            message: "No account found with this email address.",
          });
        }

        throw error;
      }

      const otp = generateOtp();
      const docId = emailDocumentId(normalizedEmail);

      // Separate collection for password reset
      const otpRef = db
        .collection("passwordResetOtps")
        .doc(docId);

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
            uid: existingUser.uid,
            otpHash: hashOtp(normalizedEmail, otp),
            expiresAt: Date.now() + OTP_EXPIRY,
            lastSentAt: Date.now(),
            attempts: 0,
            consumedAt: null,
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

      try {
        await sendOtpEmail(
          normalizedEmail,
          otp,
          "password-reset"
        );
      } catch (mailError) {
        await otpRef.delete();
        throw mailError;
      }

      return res.status(200).json({
        success: true,
        message: "Password reset OTP sent to your registered email.",
      });

    } catch (error) {
      console.error("Password reset OTP error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to send password reset OTP.",
      });
    }
  }
);

// ==========================================
// 11. VERIFY OTP AND UPDATE PASSWORD
// ==========================================

app.post("/api/auth/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const validationError = validatePasswordReset(
      email,
      otp,
      newPassword
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const docId = emailDocumentId(normalizedEmail);

    const otpRef = db
      .collection("passwordResetOtps")
      .doc(docId);

    // Verify OTP and mark it as consumed
    const verification = await db.runTransaction(
      async (transaction) => {
        const snapshot = await transaction.get(otpRef);

        if (!snapshot.exists) {
          return { status: "NOT_FOUND" };
        }

        const data = snapshot.data();

        if (Date.now() > data.expiresAt) {
          transaction.delete(otpRef);
          return { status: "EXPIRED" };
        }

        if (data.attempts >= MAX_ATTEMPTS) {
          transaction.delete(otpRef);
          return { status: "MAX_ATTEMPTS" };
        }

        if (data.consumedAt) {
          return { status: "ALREADY_USED" };
        }

        const submittedHash = Buffer.from(
          hashOtp(normalizedEmail, otp),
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

          return { status: "INVALID" };
        }

        // Prevent the same OTP from being used twice
        transaction.update(otpRef, {
          consumedAt: Date.now(),
        });

        return {
          status: "VERIFIED",
          uid: data.uid,
        };
      }
    );

    if (verification.status !== "VERIFIED") {
      const messages = {
        NOT_FOUND: "Please request a new password reset OTP.",
        EXPIRED: "Your OTP has expired. Request another OTP.",
        MAX_ATTEMPTS: "Too many incorrect attempts. Request a new OTP.",
        INVALID: "Incorrect OTP. Please try again.",
        ALREADY_USED: "This OTP has already been used. Request another OTP.",
      };

      return res.status(400).json({
        success: false,
        message: messages[verification.status],
      });
    }

    // Update Firebase Authentication password
    try {
      await auth.updateUser(verification.uid, {
        password: newPassword,
      });
    } catch (updateError) {
      // Allow the user to request another OTP if update fails
      await otpRef.delete();
      throw updateError;
    }

    // Delete the used OTP
    await otpRef.delete();

    return res.status(200).json({
      success: true,
      message: "Your password has been changed successfully.",
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password. Please try again.",
    });
  }
});

// ==========================================
// 12. START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BizShare OTP server running on port ${PORT}`);
});
