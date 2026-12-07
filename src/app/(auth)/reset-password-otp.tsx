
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
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function ResetPasswordOTPScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [otp, setOtp] = useState("");

  const handleContinue = () => {
    const cleanOtp = otp.trim();

    if (!cleanOtp) {
      Alert.alert("OTP Required", "Please enter the verification code.");
      return;
    }

    if (!/^\d{6}$/.test(cleanOtp)) {
      Alert.alert(
        "Invalid OTP",
        "Please enter the complete 6-digit verification code."
      );
      return;
    }

    router.push({
      pathname: "/(auth)/reset-new-password",
      params: {
        email: email || "",
        otp: cleanOtp,
      },
    });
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
              name="mail-open-outline"
              size={38}
              color="#159B62"
            />
          </View>

          <Text style={styles.title}>Verify Your Email</Text>

          <Text style={styles.description}>
            Enter the 6-digit verification code sent to:
          </Text>

          <Text style={styles.emailText}>
            {email || "Your email address"}
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Verification Code</Text>

            <TextInput
              style={styles.otpInput}
              placeholder="000000"
              placeholderTextColor="#A0AAA5"
              value={otp}
              onChangeText={(value) =>
                setOtp(value.replace(/[^0-9]/g, "").slice(0, 6))
              }
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
              autoFocus
            />
          </View>

          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>
              Continue
            </Text>

            <Ionicons
              name="arrow-forward"
              size={20}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          <Text style={styles.note}>
            Your verification code expires after 5 minutes.
          </Text>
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
    marginTop: 12,
  },
  emailText: {
    fontSize: 14,
    color: "#159B62",
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 35,
  },
  inputContainer: {
    marginBottom: 25,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#172B24",
    marginBottom: 12,
    textAlign: "center",
  },
  otpInput: {
    height: 65,
    borderWidth: 1,
    borderColor: "#E1E9E4",
    borderRadius: 12,
    backgroundColor: "#FAFCFA",
    fontSize: 27,
    fontWeight: "bold",
    letterSpacing: 12,
    color: "#172B24",
  },
  continueButton: {
    height: 55,
    borderRadius: 12,
    backgroundColor: "#159B62",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  note: {
    fontSize: 12,
    color: "#9AA69F",
    textAlign: "center",
    marginTop: 25,
  },
});
