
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
import { Link, useRouter } from "expo-router";

import { loginWithEmail,loginWithGoogle } from "@/services/firebase/auth.service";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Login function
  const handleLogin = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      Alert.alert(
        "Missing Details",
        "Please enter your email and password."
      );
      return;
    }

    try {
      setLoading(true);

      await loginWithEmail(normalizedEmail, password);

      router.replace("/(tabs)");
    } catch (error: any) {
      console.log("Login error:", error);

      let message = "Unable to log in. Please try again.";

      switch (error.code) {
        case "auth/invalid-email":
          message = "Please enter a valid email address.";
          break;

        case "auth/user-not-found":
          message = "No account found with this email address.";
          break;

        case "auth/wrong-password":
          message = "Incorrect password. Please try again.";
          break;

        case "auth/invalid-credential":
          message = "Incorrect email or password.";
          break;

        case "auth/too-many-requests":
          message = "Too many attempts. Please try again later.";
          break;
      }

      Alert.alert("Login Failed", message);
    } finally {
      setLoading(false);
    }
  };


  // Google login function
  const handleGoogleLogin = async () => {
    try {
      setLoading(true);

      const user = await loginWithGoogle();

      if (!user) {
        return;
      }

      router.replace("/(tabs)");
    } catch (error: any) {
      console.log("Google Login Error:", error);

      Alert.alert(
        "Google Sign-In Failed",
        error.message || "Unable to sign in with Google."
      );
    } finally {
      setLoading(false);
    }
  };

  // Navigate to Forgot Password OTP screen
  const handleForgotPassword = () => {
    router.push("/(auth)/forgot-password");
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
          {/* Logo */}
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <Ionicons
                name="storefront"
                size={35}
                color="#FFFFFF"
              />
            </View>

            <Text style={styles.logoText}>BizShare</Text>

            <Text style={styles.tagline}>
              Create. Share. Discover.
            </Text>
          </View>

          {/* Heading */}
          <View style={styles.headingContainer}>
            <Text style={styles.heading}>Welcome Back!</Text>

            <Text style={styles.subHeading}>
              Sign in to continue exploring businesses.
            </Text>
          </View>

          {/* Email */}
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
                placeholder="Enter your email"
                placeholderTextColor="#A0AAA5"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>

            <View style={styles.inputWrapper}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color="#7A8A82"
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#A0AAA5"
                value={password}
                onChangeText={setPassword}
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

          {/* Forgot Password */}
          <TouchableOpacity
            style={styles.forgotContainer}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotText}>
              Forgot Password?
            </Text>
          </TouchableOpacity>

          {/* Login Button */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.loginButtonText}>
                  Login
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color="#FFFFFF"
                />
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.divider} />

            <Text style={styles.dividerText}>
              OR CONTINUE WITH
            </Text>

            <View style={styles.divider} />
          </View>

          {/* Google Button */}
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleLogin}
            disabled={loading}
          >
            <Ionicons
              name="logo-google"
              size={21}
              color="#DB4437"
            />

            <Text style={styles.googleButtonText}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          {/* Register Link */}
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>
              Don't have an account?{" "}
            </Text>

            <Link href="/(auth)/register" asChild>
              <TouchableOpacity>
                <Text style={styles.registerLink}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </Link>
          </View>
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
    paddingTop: 45,
    paddingBottom: 30,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 45,
  },
  logoIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: "#159B62",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  logoText: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#172B24",
  },
  tagline: {
    fontSize: 13,
    color: "#7A8A82",
    marginTop: 5,
  },
  headingContainer: {
    marginBottom: 30,
  },
  heading: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#172B24",
  },
  subHeading: {
    fontSize: 14,
    color: "#7A8A82",
    marginTop: 8,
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
  forgotContainer: {
    alignItems: "flex-end",
    marginTop: -5,
    marginBottom: 25,
  },
  forgotText: {
    fontSize: 13,
    color: "#159B62",
    fontWeight: "600",
  },
  loginButton: {
    height: 55,
    borderRadius: 12,
    backgroundColor: "#159B62",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.7,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 28,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5EBE7",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 11,
    color: "#9AA69F",
    fontWeight: "600",
  },
  googleButton: {
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E1E9E4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  googleButtonText: {
    fontSize: 14,
    color: "#172B24",
    fontWeight: "600",
  },
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 35,
    flexWrap: "wrap",
  },
  registerText: {
    fontSize: 13,
    color: "#7A8A82",
  },
  registerLink: {
    fontSize: 13,
    color: "#159B62",
    fontWeight: "bold",
  },
});
