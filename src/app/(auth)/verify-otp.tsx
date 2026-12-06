
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { API_BASE_URL } from "@/services/api";
import {
  getRegistrationDraft,
  clearRegistrationDraft,
} from "@/services/auth-registration-draft";
import { loginWithEmail } from "@/services/firebase/auth.service";

export default function VerifyOtpScreen() {
  const router = useRouter();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const draft = getRegistrationDraft();

  const handleVerify = async () => {
    if (!draft) {
      Alert.alert(
        "Registration Expired",
        "Please return to registration and try again."
      );
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      Alert.alert(
        "Invalid OTP",
        "Please enter the 6-digit verification code."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/auth/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: draft.name,
            email: draft.email,
            password: draft.password,
            otp: otp.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "OTP verification failed.");
      }

      clearRegistrationDraft();

      try {
        await loginWithEmail(draft.email, draft.password);

        Alert.alert(
          "Account Created",
          "Your BizShare account has been created successfully.",
          [
            {
              text: "Continue",
              onPress: () => router.replace("/(tabs)"),
            },
          ]
        );
      } catch (loginError) {
        Alert.alert(
          "Account Created",
          "Your account was created. Please log in with your email and password.",
          [
            {
              text: "Go to Login",
              onPress: () => router.replace("/(auth)/login"),
            },
          ]
        );
      }
    } catch (error) {
      console.log("OTP verification error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      Alert.alert("Verification Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!draft) {
      Alert.alert(
        "Registration Expired",
        "Please return to registration and try again."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/auth/request-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: draft.name,
            email: draft.email,
            password: draft.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not resend OTP.");
      }

      Alert.alert(
        "OTP Sent",
        "A new verification code has been sent to your email."
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not resend the verification code.";

      Alert.alert("Resend Failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons
            name="mail-outline"
            size={55}
            color="#159B62"
          />
        </View>

        <Text style={styles.title}>Verify Your Email</Text>

        <Text style={styles.subtitle}>
          We sent a 6-digit verification code to:
        </Text>

        <Text style={styles.email}>
          {draft?.email || "No registration email found"}
        </Text>

        <Text style={styles.label}>Verification Code</Text>

        <TextInput
          style={styles.otpInput}
          placeholder="Enter 6-digit OTP"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={setOtp}
          editable={!loading}
          textAlign="center"
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.disabledButton]}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Verify & Create Account</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>
            Didn't receive the code?
          </Text>

          <TouchableOpacity
            onPress={handleResendOtp}
            disabled={loading}
          >
            <Text style={styles.resendLink}>Resend OTP</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.replace("/(auth)/register")}
          disabled={loading}
        >
          <Text style={styles.backLink}>Back to Registration</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 25,
  },
  title: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#222222",
    textAlign: "center",
  },
  subtitle: {
    color: "#777777",
    textAlign: "center",
    marginTop: 12,
  },
  email: {
    color: "#159B62",
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 25,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
    marginBottom: 10,
  },
  otpInput: {
    height: 58,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    backgroundColor: "#FAFAFA",
    fontSize: 24,
    letterSpacing: 8,
  },
  button: {
    height: 54,
    backgroundColor: "#159B62",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 25,
  },
  resendText: {
    color: "#777777",
    marginRight: 5,
  },
  resendLink: {
    color: "#159B62",
    fontWeight: "bold",
  },
  backLink: {
    color: "#777777",
    textAlign: "center",
    marginTop: 25,
  },
});
