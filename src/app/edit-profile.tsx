
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { auth } from "@/services/firebase/config";

import {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
} from "@/services/firebase/user.service";

export default function EditProfileScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [photoURL, setPhotoURL] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load existing profile
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const profile = await getUserProfile();

        setName(
          profile?.name || auth.currentUser?.displayName || ""
        );

        setPhoneNumber(profile?.phoneNumber || "");

        setPhotoURL(
          profile?.photoURL || auth.currentUser?.photoURL || null
        );
      } catch (error) {
        console.log("Profile loading error:", error);

        Alert.alert(
          "Error",
          "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Select image from gallery
  const handleChooseImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow BizShare to access your photos."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.log("Image picker error:", error);

      Alert.alert(
        "Error",
        "Unable to select an image."
      );
    }
  };

  // Save profile and upload image if selected
  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Please enter your name.");
      return;
    }

    if (
      phoneNumber.trim() &&
      !/^\+?[0-9]{7,15}$/.test(phoneNumber.trim())
    ) {
      Alert.alert(
        "Invalid Phone Number",
        "Please enter a valid phone number."
      );
      return;
    }

    try {
      setSaving(true);

      let updatedPhotoURL = photoURL || undefined;

      // Upload new profile picture
      if (selectedImage) {
        updatedPhotoURL = await uploadProfilePicture(selectedImage);
      }

      // Update name and phone number
      await updateUserProfile(
        name,
        phoneNumber,
        updatedPhotoURL
      );

      Alert.alert(
        "Success",
        "Your profile has been updated successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.log("Profile update error:", error);

      Alert.alert(
        "Update Failed",
        error?.message || "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const displayedImage =
    selectedImage ||
    photoURL ||
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300";

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Text style={styles.backText}>‹</Text>
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Edit Profile</Text>

            <View style={styles.headerSpacer} />
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="large"
                color="#159B62"
              />
              <Text style={styles.loadingText}>
                Loading profile...
              </Text>
            </View>
          ) : (
            <View style={styles.form}>
              {/* Profile Picture */}
              <View style={styles.photoSection}>
                <View style={styles.photoContainer}>
                  <Image
                    source={{ uri: displayedImage }}
                    style={styles.profileImage}
                  />

                  <TouchableOpacity
                    style={styles.cameraButton}
                    onPress={handleChooseImage}
                    disabled={saving}
                  >
                    <Text style={styles.cameraIcon}>📷</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.photoTitle}>
                  Profile Picture
                </Text>

                <Text style={styles.photoSubtitle}>
                  Choose a photo from your gallery
                </Text>

                <TouchableOpacity
                  style={styles.changePhotoButton}
                  onPress={handleChooseImage}
                  disabled={saving}
                >
                  <Text style={styles.changePhotoText}>
                    Change Photo
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Description */}
              <Text style={styles.description}>
                Update your personal information below.
              </Text>

              {/* Full Name */}
              <Text style={styles.label}>Full Name</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor="#999"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!saving}
              />

              {/* Email */}
              <Text style={styles.label}>Email Address</Text>

              <TextInput
                style={[styles.input, styles.disabledInput]}
                value={auth.currentUser?.email || ""}
                editable={false}
              />

              <Text style={styles.helperText}>
                Your email address cannot be changed here.
              </Text>

              {/* Phone Number */}
              <Text style={styles.label}>Phone Number</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter your phone number"
                placeholderTextColor="#999"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                maxLength={16}
                editable={!saving}
              />

              {/* Save Button */}
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  saving && styles.disabledButton,
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <View style={styles.savingContent}>
                    <ActivityIndicator color="#FFFFFF" />

                    <Text style={styles.saveButtonText}>
                      Uploading / Saving...
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.saveButtonText}>
                    Save Changes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  header: {
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 32,
    color: "#222",
    marginTop: -4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    minHeight: 350,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#777",
    fontSize: 14,
  },
  form: {
    marginTop: 20,
  },
  photoSection: {
    alignItems: "center",
    marginBottom: 30,
  },
  photoContainer: {
    position: "relative",
  },
  profileImage: {
    width: 125,
    height: 125,
    borderRadius: 63,
    backgroundColor: "#EAF6EE",
    borderWidth: 4,
    borderColor: "#FFFFFF",
  },
  cameraButton: {
    position: "absolute",
    bottom: 3,
    right: 3,
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: "#159B62",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  cameraIcon: {
    fontSize: 17,
  },
  photoTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
    marginTop: 15,
  },
  photoSubtitle: {
    fontSize: 12,
    color: "#888",
    marginTop: 5,
  },
  changePhotoButton: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: "#EAF6EE",
  },
  changePhotoText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#159B62",
  },
  description: {
    color: "#777",
    fontSize: 14,
    marginBottom: 15,
  },
  label: {
    color: "#333",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 9,
    marginTop: 20,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E1E5EA",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    fontSize: 15,
    color: "#222",
  },
  disabledInput: {
    backgroundColor: "#EEF0F2",
    color: "#777",
  },
  helperText: {
    fontSize: 12,
    color: "#999",
    marginTop: 7,
  },
  saveButton: {
    height: 54,
    backgroundColor: "#159B62",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 35,
  },
  disabledButton: {
    opacity: 0.6,
  },
  savingContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
