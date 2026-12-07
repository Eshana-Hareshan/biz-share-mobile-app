
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { API_BASE_URL } from "@/services/api";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      Alert.alert("Email Required", "Please enter your email address.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/auth/request-password-reset-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send the verification code."
        );
      }

      Alert.alert(
        "OTP Sent",
        "A 6-digit verification code has been sent to your email.",
        [
          {
            text: "Continue",
            onPress: () => {
              router.push({
                pathname: "/(auth)/reset-password-otp",
                params: { email: normalizedEmail },
              });
            },
          },
        ]
      );
    } catch (error: any) {
      console.log("Forgot password error:", error);

      Alert.alert(
        "Unable to Send OTP",
        error.message ||
          "Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={23}
              color="#172B24"
            />
          </TouchableOpacity>

          <View style={styles.iconContainer}>
            <Ionicons
              name="lock-open-outline"
              size={38}
              color="#159B62"
            />
          </View>

          <Text style={styles.title}>Forgot Password?</Text>

          <Text style={styles.description}>
            Enter the email address connected to your BizShare account.
            We will send you a verification code to reset your password.
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>

            <View style={styles.inputWrapper}>
              <Ionicons
                name="mail-outline"
                size={20}
                color="#7A8A82"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your registered email"
                placeholderTextColor="#A0AAA5"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.sendButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleSendOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.sendButtonText}>
                  Send Verification Code
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => router.replace("/(auth)/login")}
          >
            <Text style={styles.loginLinkText}>
              Back to Login
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 25,
    paddingBottom: 35,
  },
  backButton: {
    width: 45,
    height: 45,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E1E9E4",
    justifyContent: "center",
    alignItems: "center",
  },
  iconContainer: {
    width: 85,
    height: 85,
    borderRadius: 25,
    backgroundColor: "#EAF7F0",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 65,
    marginBottom: 25,
  },
  title: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#172B24",
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: "#7A8A82",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 12,
    marginBottom: 35,
  },
  inputContainer: {
    marginBottom: 25,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#172B24",
    marginBottom: 9,
  },
  inputWrapper: {
    height: 55,
    borderWidth: 1,
    borderColor: "#E1E9E4",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    backgroundColor: "#FAFCFA",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: "#172B24",
  },
  sendButton: {
    height: 55,
    borderRadius: 12,
    backgroundColor: "#159B62",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.7,
  },
  loginLink: {
    alignItems: "center",
    marginTop: 30,
  },
  loginLinkText: {
    color: "#159B62",
    fontSize: 14,
    fontWeight: "600",
  },
});
