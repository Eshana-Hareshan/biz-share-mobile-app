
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
import { useLocalSearchParams, useRouter } from "expo-router";

import { API_BASE_URL } from "@/services/api";

export default function ResetNewPasswordScreen() {
  const router = useRouter();

  const { email, otp } = useLocalSearchParams<{
    email: string;
    otp: string;
  }>();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email || !otp) {
      Alert.alert(
        "Invalid Request",
        "Email or verification code is missing. Please restart the password reset process."
      );
      return;
    }

    if (!newPassword || !confirmPassword) {
      Alert.alert(
        "Missing Details",
        "Please enter and confirm your new password."
      );
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(
        "Weak Password",
        "Your password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        "Password Mismatch",
        "Your passwords do not match. Please try again."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            otp,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to reset your password."
        );
      }

      Alert.alert(
        "Password Updated",
        "Your password has been changed successfully. Please log in using your new password.",
        [
          {
            text: "Go to Login",
            onPress: () => {
              router.replace("/(auth)/login");
            },
          },
        ]
      );
    } catch (error: any) {
      console.log("Reset password error:", error);

      Alert.alert(
        "Password Reset Failed",
        error.message ||
          "Something went wrong. Please try again."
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
          {/* Back Button */}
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

          {/* Icon */}
          <View style={styles.iconContainer}>
            <Ionicons
              name="lock-closed-outline"
              size={38}
              color="#159B62"
            />
          </View>

          {/* Heading */}
          <Text style={styles.title}>Create New Password</Text>

          <Text style={styles.description}>
            Create a new password for your BizShare account.
          </Text>

          {/* Email */}
          <Text style={styles.emailText}>{email}</Text>

          {/* New Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>New Password</Text>

            <View style={styles.inputWrapper}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color="#7A8A82"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter new password"
                placeholderTextColor="#A0AAA5"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />

              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={
                    showPassword
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={21}
                  color="#7A8A82"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Confirm New Password</Text>

            <View style={styles.inputWrapper}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color="#7A8A82"
              />

              <TextInput
                style={styles.input}
                placeholder="Confirm new password"
                placeholderTextColor="#A0AAA5"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
              />

              <TouchableOpacity
                onPress={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >
                <Ionicons
                  name={
                    showConfirmPassword
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={21}
                  color="#7A8A82"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Password Hint */}
          <Text style={styles.passwordHint}>
            Your password must contain at least 6 characters.
          </Text>

          {/* Reset Button */}
          <TouchableOpacity
            style={[
              styles.resetButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleResetPassword}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.resetButtonText}>
                  Reset Password
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color="#FFFFFF"
                />
              </>
            )}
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
    marginTop: 50,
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
    marginTop: 12,
    lineHeight: 22,
  },
  emailText: {
    fontSize: 14,
    color: "#159B62",
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 30,
  },
  inputContainer: {
    marginBottom: 20,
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
  passwordHint: {
    fontSize: 12,
    color: "#9AA69F",
    marginTop: -5,
    marginBottom: 25,
  },
  resetButton: {
    height: 55,
    borderRadius: 12,
    backgroundColor: "#159B62",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.7,
  },
});
