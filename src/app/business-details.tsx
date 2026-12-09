
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { doc, getDoc } from "firebase/firestore";

import { db } from "@/services/firebase/config";
import {
  deleteBusiness,
  uploadBusinessImage,
} from "@/services/firebase/business.service";

interface Business {
  id: string;
  name: string;
  category: string;
  description: string;
  phoneNumber: string;
  whatsappNumber: string;
  address: string;
  status: string;
  isVerified: boolean;
  ownerId: string;
  logoURL?: string | null;
  coverURL?: string | null;
}

export default function BusinessDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const loadBusiness = async () => {
      try {
        if (!id || Array.isArray(id)) {
          throw new Error("Business ID is missing.");
        }

        const businessRef = doc(db, "businesses", id);
        const snapshot = await getDoc(businessRef);

        if (!snapshot.exists()) {
          setBusiness(null);
          return;
        }

        setBusiness({
          id: snapshot.id,
          ...snapshot.data(),
        } as Business);
      } catch (error: any) {
        Alert.alert(
          "Error",
          error.message || "Unable to load business details."
        );
      } finally {
        setLoading(false);
      }
    };

    loadBusiness();
  }, [id]);

  // Choose and upload business logo or cover image
  const handleChooseImage = async (
    imageType: "logo" | "cover"
  ) => {
    if (!business) return;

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
        aspect: imageType === "logo" ? [1, 1] : [16, 9],
        quality: 0.7,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      setUploadingImage(true);

      const imageURL = await uploadBusinessImage(
        business.id,
        result.assets[0].uri,
        imageType
      );

      setBusiness((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          [imageType === "logo" ? "logoURL" : "coverURL"]:
            imageURL,
        };
      });

      Alert.alert(
        "Upload Successful",
        imageType === "logo"
          ? "Your business logo has been updated."
          : "Your business cover image has been updated."
      );
    } catch (error: any) {
      Alert.alert(
        "Upload Failed",
        error.message || "Unable to upload image."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "APPROVED":
        return "#159B62";
      case "REJECTED":
        return "#DC2626";
      default:
        return "#D97706";
    }
  };

  const getStatusLabel = (status?: string) => {
    switch (status) {
      case "APPROVED":
        return "Approved";
      case "REJECTED":
        return "Rejected";
      default:
        return "Pending Approval";
    }
  };

  const handleDeleteBusiness = () => {
    if (!business) return;

    Alert.alert(
      "Delete Business",
      `Are you sure you want to delete "${business.name}"? This action cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: confirmDelete,
        },
      ]
    );
  };

  const confirmDelete = async () => {
    if (!business) return;

    try {
      setDeleting(true);

      await deleteBusiness(business.id);

      Alert.alert(
        "Business Deleted",
        "Your business has been deleted successfully.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/my-businesses"),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Delete Failed",
        error.message || "Unable to delete business."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#159B62" />
          <Text style={styles.loadingText}>
            Loading business details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>
            Business Not Found
          </Text>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerBack}
        >
          <Text style={styles.headerBackText}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Business Details</Text>

        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/edit-business",
              params: { id: business.id },
            })
          }
          style={styles.editHeaderButton}
          activeOpacity={0.8}
        >
          <Text style={styles.editHeaderText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Business Cover Image */}
        <View style={styles.cover}>
          {business.coverURL ? (
            <Image
              source={{ uri: business.coverURL }}
              style={styles.coverImage}
            />
          ) : (
            <Text style={styles.coverIcon}>🏪</Text>
          )}

          <TouchableOpacity
            style={styles.coverUploadButton}
            onPress={() => handleChooseImage("cover")}
            disabled={uploadingImage}
            activeOpacity={0.8}
          >
            <Text style={styles.coverUploadText}>
              {uploadingImage ? "Uploading..." : "Change Cover"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Business Logo */}
          <View style={styles.logoSection}>
            {business.logoURL ? (
              <Image
                source={{ uri: business.logoURL }}
                style={styles.logoImage}
              />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Text style={styles.logoPlaceholderText}>🏪</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.logoUploadButton}
              onPress={() => handleChooseImage("logo")}
              disabled={uploadingImage}
              activeOpacity={0.8}
            >
              <Text style={styles.logoUploadText}>
                {uploadingImage ? "Uploading..." : "Upload Logo"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <Text style={styles.businessName}>
                {business.name}
              </Text>

              <Text style={styles.category}>
                {business.category}
              </Text>
            </View>

            {business.isVerified && (
              <Text style={styles.verified}>✓ Verified</Text>
            )}
          </View>

          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: getStatusColor(business.status),
                },
              ]}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: getStatusColor(business.status),
                },
              ]}
            >
              {getStatusLabel(business.status)}
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About Business</Text>

          <Text style={styles.description}>
            {business.description || "No description available."}
          </Text>

          <Text style={styles.sectionTitle}>
            Contact Information
          </Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Phone Number</Text>
            <Text style={styles.infoValue}>
              {business.phoneNumber || "Not provided"}
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>WhatsApp Number</Text>
            <Text style={styles.infoValue}>
              {business.whatsappNumber || "Not provided"}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Business Location</Text>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Address</Text>
            <Text style={styles.infoValue}>
              {business.address || "Not provided"}
            </Text>
          </View>

          <View style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>
              Business Verification
            </Text>

            <Text style={styles.noticeDescription}>
              Your business must be approved by a BizShare
              administrator before it can receive a verified badge.
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.deleteButton,
              deleting && styles.disabledButton,
            ]}
            onPress={handleDeleteBusiness}
            disabled={deleting || uploadingImage}
            activeOpacity={0.8}
          >
            {deleting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.deleteButtonText}>
                Delete Business
              </Text>
            )}
          </TouchableOpacity>

          <View style={{ height: 35 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#777777",
  },
  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  headerBack: {
    width: 35,
  },
  headerBackText: {
    fontSize: 34,
    color: "#172B24",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#172B24",
  },
  editHeaderButton: {
    backgroundColor: "#159B62",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
  },
  editHeaderText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  cover: {
    height: 190,
    backgroundColor: "#EAF6EE",
    alignItems: "center",
    justifyContent: "center",
  },
  coverImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  coverIcon: {
    fontSize: 65,
  },
  coverUploadButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    backgroundColor: "#172B24",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9,
  },
  coverUploadText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  content: {
    padding: 20,
  },
  logoSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  logoImage: {
    width: 85,
    height: 85,
    borderRadius: 16,
    backgroundColor: "#EAF6EE",
  },
  logoPlaceholder: {
    width: 85,
    height: 85,
    borderRadius: 16,
    backgroundColor: "#EAF6EE",
    alignItems: "center",
    justifyContent: "center",
  },
  logoPlaceholderText: {
    fontSize: 38,
  },
  logoUploadButton: {
    marginLeft: 15,
    backgroundColor: "#159B62",
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 9,
  },
  logoUploadText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleContainer: {
    flex: 1,
  },
  businessName: {
    fontSize: 23,
    fontWeight: "800",
    color: "#172B24",
  },
  category: {
    fontSize: 14,
    color: "#888888",
    marginTop: 6,
  },
  verified: {
    fontSize: 12,
    color: "#159B62",
    fontWeight: "700",
    marginLeft: 8,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFF8E8",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 17,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: "#EEEEEE",
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B24",
    marginTop: 20,
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: "#666666",
    lineHeight: 23,
  },
  infoCard: {
    backgroundColor: "#F8FAF8",
    borderRadius: 13,
    padding: 15,
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 14,
    color: "#172B24",
    fontWeight: "600",
  },
  noticeCard: {
    backgroundColor: "#EAF6EE",
    borderRadius: 14,
    padding: 17,
    marginTop: 25,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#173D2C",
  },
  noticeDescription: {
    fontSize: 12,
    color: "#668071",
    lineHeight: 19,
    marginTop: 7,
  },
  deleteButton: {
    backgroundColor: "#DC2626",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 25,
  },
  deleteButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#172B24",
  },
  backButton: {
    backgroundColor: "#159B62",
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  backButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
