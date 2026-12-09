
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc } from "firebase/firestore";

import { getListingById } from "@/services/firebase/listing.service";
import { db } from "@/services/firebase/config";

export default function ListingDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [listing, setListing] = useState<any>(null);
  const [business, setBusiness] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDetails();
  }, [id]);

  const loadDetails = async () => {
    try {
      setLoading(true);

      if (!id || typeof id !== "string") {
        throw new Error("Invalid listing ID.");
      }

      const listingData: any = await getListingById(id);
      setListing(listingData);

      if (listingData.businessId) {
        const businessRef = doc(
          db,
          "businesses",
          listingData.businessId
        );

        const businessSnapshot = await getDoc(businessRef);

        if (businessSnapshot.exists()) {
          setBusiness(businessSnapshot.data());
        }
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load listing details."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCall = async () => {
    if (!business?.phoneNumber) {
      Alert.alert("Unavailable", "Business phone number is not available.");
      return;
    }

    try {
      await Linking.openURL(`tel:${business.phoneNumber}`);
    } catch {
      Alert.alert("Error", "Unable to open the phone application.");
    }
  };

  const handleWhatsApp = async () => {
    if (!business?.whatsappNumber) {
      Alert.alert(
        "Unavailable",
        "WhatsApp number is not available."
      );
      return;
    }

    let phone = String(business.whatsappNumber).replace(/\D/g, "");

    // Convert a Sri Lankan number beginning with 0 to country code 94.
    if (phone.startsWith("0")) {
      phone = "94" + phone.substring(1);
    }

    const message = encodeURIComponent(
      `Hello, I am interested in ${listing?.title}.`
    );

    const url = `https://wa.me/${phone}?text=${message}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open WhatsApp.");
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#159B62" />
        <Text style={styles.loadingText}>
          Loading listing details...
        </Text>
      </SafeAreaView>
    );
  }

  if (!listing) {
    return (
      <SafeAreaView style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={55}
          color="#999999"
        />

        <Text style={styles.errorTitle}>
          Listing Not Found
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isAvailable = listing.availability === "AVAILABLE";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color="#172B24"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Listing Details
        </Text>

        <View style={{ width: 35 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {listing.imageURL ? (
          <Image
            source={{ uri: listing.imageURL }}
            style={styles.productImage}
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons
              name="image-outline"
              size={65}
              color="#AAAAAA"
            />
            <Text style={styles.placeholderText}>
              No image available
            </Text>
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>
                {listing.type}
              </Text>
            </View>

            <View
              style={[
                styles.availabilityBadge,
                isAvailable
                  ? styles.availableBadge
                  : styles.unavailableBadge,
              ]}
            >
              <Text
                style={[
                  styles.availabilityText,
                  isAvailable
                    ? styles.availableText
                    : styles.unavailableText,
                ]}
              >
                {listing.availability}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>
            {listing.title}
          </Text>

          <Text style={styles.price}>
            LKR {Number(listing.price).toLocaleString("en-LK")}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>
            Description
          </Text>

          <Text style={styles.description}>
            {listing.description || "No description available."}
          </Text>

          <Text style={styles.sectionTitle}>
            Category
          </Text>

          <Text style={styles.category}>
            {listing.category}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>
            Business Information
          </Text>

          <View style={styles.businessCard}>
            <View style={styles.businessIcon}>
              <Ionicons
                name="storefront-outline"
                size={28}
                color="#159B62"
              />
            </View>

            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>
                {business?.name || listing.businessName || "Business"}
              </Text>

              <Text style={styles.businessAddress}>
                {business?.address || "Address not provided"}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            Contact Business
          </Text>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={[
                styles.contactButton,
                !business?.phoneNumber && styles.disabledButton,
              ]}
              onPress={handleCall}
              disabled={!business?.phoneNumber}
            >
              <Ionicons
                name="call-outline"
                size={21}
                color="#FFFFFF"
              />
              <Text style={styles.contactButtonText}>
                Call
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.whatsappButton,
                !business?.whatsappNumber && styles.disabledButton,
              ]}
              onPress={handleWhatsApp}
              disabled={!business?.whatsappNumber}
            >
              <Ionicons
                name="logo-whatsapp"
                size={21}
                color="#FFFFFF"
              />
              <Text style={styles.contactButtonText}>
                WhatsApp
              </Text>
            </TouchableOpacity>
          </View>

          {!business?.phoneNumber &&
            !business?.whatsappNumber && (
              <Text style={styles.noContact}>
                Contact information is not available.
              </Text>
            )}
        </View>

        <View style={{ height: 35 }} />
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
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 25,
  },
  loadingText: {
    marginTop: 12,
    color: "#888888",
  },
  errorTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 15,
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  headerButton: {
    width: 35,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172B24",
  },
  productImage: {
    width: "100%",
    height: 290,
    resizeMode: "cover",
    backgroundColor: "#F1F5F9",
  },
  imagePlaceholder: {
    height: 240,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#999999",
    marginTop: 10,
  },
  content: {
    padding: 20,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 15,
  },
  typeBadge: {
    backgroundColor: "#EAF6EE",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
  },
  typeBadgeText: {
    color: "#159B62",
    fontSize: 11,
    fontWeight: "800",
  },
  availabilityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
  },
  availableBadge: {
    backgroundColor: "#DCFCE7",
  },
  unavailableBadge: {
    backgroundColor: "#FEE2E2",
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: "700",
  },
  availableText: {
    color: "#15803D",
  },
  unavailableText: {
    color: "#DC2626",
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#172B24",
    lineHeight: 33,
  },
  price: {
    fontSize: 23,
    fontWeight: "800",
    color: "#159B62",
    marginTop: 10,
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
    marginBottom: 12,
    marginTop: 15,
  },
  description: {
    fontSize: 14,
    color: "#666666",
    lineHeight: 23,
  },
  category: {
    fontSize: 14,
    color: "#555555",
  },
  businessCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F9F7",
    padding: 15,
    borderRadius: 13,
  },
  businessIcon: {
    width: 50,
    height: 50,
    borderRadius: 13,
    backgroundColor: "#EAF6EE",
    justifyContent: "center",
    alignItems: "center",
  },
  businessInfo: {
    flex: 1,
    marginLeft: 13,
  },
  businessName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#172B24",
  },
  businessAddress: {
    fontSize: 12,
    color: "#888888",
    marginTop: 5,
  },
  contactRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 5,
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#159B62",
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
    borderRadius: 11,
    gap: 8,
  },
  whatsappButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#25D366",
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
    borderRadius: 11,
    gap: 8,
  },
  contactButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.4,
  },
  noContact: {
    color: "#999999",
    fontSize: 12,
    marginTop: 12,
  },
});
