import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/services/firebase/config";
import {
  BusinessLocation,
  deleteBusiness,
  uploadBusinessImage,
} from "@/services/firebase/business.service";
import {
  Listing,
  getListingsByBusinessId,
} from "@/services/firebase/listing.service";
import {
  RatingItem,
  RatingSummary,
  StarValue,
  getRatingsForBusiness,
} from "@/services/firebase/rating.service";
import StarRating from "@/components/star-rating";
import { extractBusinessCoordinates } from "@/utils/location";
import { useAppTheme } from "@/context/theme-context";

interface Business {
  id: string;
  name: string;
  category: string;
  description: string;
  phoneNumber: string;
  whatsappNumber: string;
  address: string;
  location?: BusinessLocation | null;
  latitude?: number | null;
  longitude?: number | null;
  averageRating?: number;
  totalRatings?: number;
  totalStars?: number;
  status: string;
  isVerified: boolean;
  ownerId: string;
  logoURL?: string | null;
  coverURL?: string | null;
}

type ListingFilterTab = "ALL" | "PRODUCT" | "SERVICE";

export default function BusinessDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();

  const [business, setBusiness] = useState<Business | null>(null);
  const [businessListings, setBusinessListings] = useState<Listing[]>([]);
  const [businessRatings, setBusinessRatings] = useState<RatingItem[]>([]);
  const [listingTab, setListingTab] = useState<ListingFilterTab>("ALL");

  const [ratingSummary, setRatingSummary] = useState<RatingSummary>({
    averageRating: 0,
    totalRatings: 0,
    totalStars: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadBusiness = useCallback(async () => {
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

      const loadedBusiness = {
        id: snapshot.id,
        ...snapshot.data(),
      } as Business;

      setBusiness(loadedBusiness);

      // Load listings and ratings independently so a ratings error never hides products & services
      const [listingsResult, ratingsResult] = await Promise.allSettled([
        getListingsByBusinessId(id, loadedBusiness.name),
        getRatingsForBusiness(id),
      ]);

      if (listingsResult.status === "fulfilled") {
        setBusinessListings(listingsResult.value);
      } else {
        console.log("Load business listings error:", listingsResult.reason);
        setBusinessListings([]);
      }

      if (ratingsResult.status === "fulfilled") {
        setBusinessRatings(ratingsResult.value.ratings);
        setRatingSummary(ratingsResult.value.summary);
      } else {
        console.log("Load business ratings error:", ratingsResult.reason);
        setBusinessRatings([]);
        setRatingSummary({
          averageRating: Number(loadedBusiness.averageRating || 0),
          totalRatings: Number(loadedBusiness.totalRatings || 0),
          totalStars: Number(loadedBusiness.totalStars || 0),
          distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        });
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load business details."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadBusiness();
    }, [loadBusiness])
  );

  const filteredBusinessListings = useMemo(() => {
    if (listingTab === "ALL") return businessListings;
    return businessListings.filter(
      (item) => (item.type || item.listingType) === listingTab
    );
  }, [businessListings, listingTab]);

  const productCount = useMemo(
    () =>
      businessListings.filter(
        (item) => (item.type || item.listingType) !== "SERVICE"
      ).length,
    [businessListings]
  );

  const serviceCount = useMemo(
    () =>
      businessListings.filter(
        (item) => (item.type || item.listingType) === "SERVICE"
      ).length,
    [businessListings]
  );

  const handleChooseImage = async (imageType: "logo" | "cover") => {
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
          [imageType === "logo" ? "logoURL" : "coverURL"]: imageURL,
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
        return colors.primary;
      case "REJECTED":
        return colors.danger;
      default:
        return colors.warning;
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

  const handleOpenInMaps = async () => {
    if (!business) return;

    const coordinates = extractBusinessCoordinates(business);
    if (!coordinates) return;

    const url = `https://www.google.com/maps/search/?api=1&query=${coordinates.latitude},${coordinates.longitude}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open Google Maps.");
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <StatusBar barStyle={colors.statusBarStyle} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading business details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <StatusBar barStyle={colors.statusBarStyle} />
        <View style={styles.center}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Business Not Found
          </Text>

          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.primary }]}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = Boolean(
    auth.currentUser?.uid && business.ownerId === auth.currentUser.uid
  );

  const coordinates = extractBusinessCoordinates(business);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerBack}
        >
          <Text style={[styles.headerBackText, { color: colors.text }]}>‹</Text>
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Business Details
        </Text>

        {isOwner ? (
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/edit-business",
                params: { id: business.id },
              })
            }
            style={[
              styles.editHeaderButton,
              { backgroundColor: colors.primary },
            ]}
            activeOpacity={0.8}
          >
            <Text style={styles.editHeaderText}>Edit</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Business Cover Image */}
        <View style={[styles.cover, { backgroundColor: colors.primarySoft }]}>
          {business.coverURL ? (
            <Image
              source={{ uri: business.coverURL }}
              style={styles.coverImage}
            />
          ) : (
            <Text style={styles.coverIcon}>🏪</Text>
          )}

          {isOwner && (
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
          )}
        </View>

        <View style={styles.content}>
          {/* Business Logo */}
          <View style={styles.logoSection}>
            {business.logoURL ? (
              <Image
                source={{ uri: business.logoURL }}
                style={[
                  styles.logoImage,
                  { backgroundColor: colors.primarySoft },
                ]}
              />
            ) : (
              <View
                style={[
                  styles.logoPlaceholder,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text style={styles.logoPlaceholderText}>🏪</Text>
              </View>
            )}

            {isOwner && (
              <TouchableOpacity
                style={[
                  styles.logoUploadButton,
                  { backgroundColor: colors.primary },
                ]}
                onPress={() => handleChooseImage("logo")}
                disabled={uploadingImage}
                activeOpacity={0.8}
              >
                <Text style={styles.logoUploadText}>
                  {uploadingImage ? "Uploading..." : "Upload Logo"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <Text style={[styles.businessName, { color: colors.text }]}>
                {business.name}
              </Text>

              <Text style={[styles.category, { color: colors.textMuted }]}>
                {business.category}
              </Text>
            </View>

            {business.isVerified && (
              <Text style={[styles.verified, { color: colors.primary }]}>
                ✓ Verified
              </Text>
            )}
          </View>

          <View
            style={[
              styles.statusContainer,
              { backgroundColor: colors.warningSoft },
            ]}
          >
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

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            About Business
          </Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {business.description || "No description available."}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Contact Information
          </Text>

          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
              Phone Number
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {business.phoneNumber || "Not provided"}
            </Text>
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
              WhatsApp Number
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {business.whatsappNumber || "Not provided"}
            </Text>
          </View>

          {/* Business Location */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Business Location
          </Text>

          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
              Address
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {business.location?.address ||
                business.address ||
                "Location unavailable"}
            </Text>

            {business.location?.city || business.location?.country ? (
              <Text
                style={[styles.locationCityMeta, { color: colors.primary }]}
              >
                {[business.location.city, business.location.country]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
            ) : null}
          </View>

          {coordinates ? (
            <TouchableOpacity
              style={[
                styles.openMapsButton,
                { backgroundColor: colors.primarySoft },
              ]}
              onPress={handleOpenInMaps}
              activeOpacity={0.8}
            >
              <Ionicons
                name="navigate-outline"
                size={18}
                color={colors.primary}
              />
              <Text style={[styles.openMapsText, { color: colors.primary }]}>
                Open Business Location in Google Maps
              </Text>
            </TouchableOpacity>
          ) : (
            <View
              style={[
                styles.locationUnavailableCard,
                { backgroundColor: colors.surface },
              ]}
            >
              <Ionicons
                name="location-outline"
                size={20}
                color={colors.textMuted}
              />
              <Text
                style={[
                  styles.locationUnavailableText,
                  { color: colors.textMuted },
                ]}
              >
                Map location is not available for this business.
              </Text>
            </View>
          )}

          {/* Business Overall Rating */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Overall Rating
          </Text>

          <View
            style={[
              styles.ratingSummaryCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.ratingScoreBox,
                { borderRightColor: colors.border },
              ]}
            >
              <Text style={[styles.ratingAverageText, { color: colors.text }]}>
                {ratingSummary.totalRatings > 0
                  ? ratingSummary.averageRating.toFixed(1)
                  : "0.0"}
              </Text>

              <Text style={[styles.ratingOutOf, { color: colors.textMuted }]}>
                / 5
              </Text>

              <StarRating rating={ratingSummary.averageRating} size={15} />

              <Text
                style={[styles.ratingTotalText, { color: colors.primary }]}
              >
                {ratingSummary.totalRatings}{" "}
                {ratingSummary.totalRatings === 1 ? "review" : "reviews"}
              </Text>
            </View>

            <View style={styles.ratingDistBox}>
              {([5, 4, 3, 2, 1] as StarValue[]).map((star) => {
                const count = ratingSummary.distribution[star] || 0;
                const percent =
                  ratingSummary.totalRatings > 0
                    ? (count / ratingSummary.totalRatings) * 100
                    : 0;

                return (
                  <View key={star} style={styles.distRow}>
                    <Text
                      style={[styles.distLabel, { color: colors.textSecondary }]}
                    >
                      {star}★
                    </Text>

                    <View
                      style={[
                        styles.distTrack,
                        { backgroundColor: colors.border },
                      ]}
                    >
                      <View
                        style={[styles.distFill, { width: `${percent}%` }]}
                      />
                    </View>

                    <Text
                      style={[styles.distCount, { color: colors.textMuted }]}
                    >
                      {count}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {businessRatings.length > 0 && (
            <View style={styles.recentReviewsBox}>
              <Text
                style={[
                  styles.recentReviewsHeading,
                  { color: colors.textSecondary },
                ]}
              >
                Recent Reviews Across Products & Services
              </Text>

              {businessRatings.slice(0, 5).map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.reviewMiniCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.reviewMiniHeader}>
                    <Text
                      style={[styles.reviewMiniAuthor, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.userName || "BizShare User"}
                    </Text>

                    <StarRating rating={item.rating} size={13} />
                  </View>

                  {item.listingTitle ? (
                    <Text
                      style={[
                        styles.reviewMiniListing,
                        { color: colors.primary },
                      ]}
                      numberOfLines={1}
                    >
                      For: {item.listingTitle}
                    </Text>
                  ) : null}

                  {item.review ? (
                    <Text
                      style={[
                        styles.reviewMiniText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {item.review}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {/* Products & Services by this Business */}
          <View style={styles.listingsSectionHeader}>
            <Text style={[styles.sectionTitleInline, { color: colors.text }]}>
              Products & Services ({businessListings.length})
            </Text>

            {isOwner && business.status === "APPROVED" && (
              <TouchableOpacity
                style={[
                  styles.addListingPill,
                  { backgroundColor: colors.primarySoft },
                ]}
                onPress={() => router.push("/create-listing")}
              >
                <Ionicons name="add" size={15} color={colors.primary} />
                <Text
                  style={[styles.addListingPillText, { color: colors.primary }]}
                >
                  Add
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {businessListings.length > 0 && (
            <View style={styles.listingFilterRow}>
              {(
                [
                  { key: "ALL", label: `All (${businessListings.length})` },
                  { key: "PRODUCT", label: `Products (${productCount})` },
                  { key: "SERVICE", label: `Services (${serviceCount})` },
                ] as { key: ListingFilterTab; label: string }[]
              ).map((tab) => {
                const active = listingTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      styles.listingFilterPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceAlt,
                      },
                    ]}
                    onPress={() => setListingTab(tab.key)}
                  >
                    <Text
                      style={[
                        styles.listingFilterText,
                        {
                          color: active ? "#FFFFFF" : colors.textSecondary,
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {filteredBusinessListings.length === 0 ? (
            <View
              style={[
                styles.locationUnavailableCard,
                { backgroundColor: colors.surface },
              ]}
            >
              <Ionicons
                name="cube-outline"
                size={20}
                color={colors.textMuted}
              />
              <Text
                style={[
                  styles.locationUnavailableText,
                  { color: colors.textMuted },
                ]}
              >
                {businessListings.length === 0
                  ? "No active products or services listed yet."
                  : `No ${listingTab === "PRODUCT" ? "products" : "services"} listed yet.`}
              </Text>
            </View>
          ) : (
            filteredBusinessListings.map((listing) => {
              const listingType =
                listing.type || listing.listingType || "PRODUCT";
              return (
                <TouchableOpacity
                  key={listing.id}
                  style={[
                    styles.listingRowCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/listing-details",
                      params: { id: listing.id },
                    })
                  }
                >
                  {listing.imageURL ? (
                    <Image
                      source={{ uri: listing.imageURL }}
                      style={[
                        styles.listingRowImage,
                        { backgroundColor: colors.surfaceAlt },
                      ]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.listingRowPlaceholder,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text style={{ fontSize: 22 }}>
                        {listingType === "SERVICE" ? "🛠️" : "📦"}
                      </Text>
                    </View>
                  )}

                  <View style={styles.listingRowInfo}>
                    <Text
                      style={[styles.listingRowTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {listing.title}
                    </Text>

                    <Text
                      style={[
                        styles.listingRowCategory,
                        { color: colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {listingType} • {listing.category}
                    </Text>

                    <View style={styles.listingRowBottom}>
                      <Text
                        style={[
                          styles.listingRowPrice,
                          { color: colors.primary },
                        ]}
                      >
                        Rs. {Number(listing.price || 0).toLocaleString("en-LK")}
                      </Text>

                      <Text style={styles.listingRowRating}>
                        ★ {Number(listing.averageRating || 0).toFixed(1)} (
                        {listing.totalRatings || 0})
                      </Text>
                    </View>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })
          )}

          {isOwner && (
            <>
              <View
                style={[
                  styles.noticeCard,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text
                  style={[styles.noticeTitle, { color: colors.primaryText }]}
                >
                  Business Verification
                </Text>

                <Text
                  style={[
                    styles.noticeDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  Your business must be approved by a BizShare administrator
                  before it can receive a verified badge.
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
            </>
          )}

          <View style={{ height: 35 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
  },
  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
  },
  headerBack: {
    width: 35,
  },
  headerBackText: {
    fontSize: 34,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  editHeaderButton: {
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
  },
  logoPlaceholder: {
    width: 85,
    height: 85,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  logoPlaceholderText: {
    fontSize: 38,
  },
  logoUploadButton: {
    marginLeft: 15,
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
  },
  category: {
    fontSize: 14,
    marginTop: 6,
  },
  verified: {
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 8,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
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
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 20,
    marginBottom: 12,
  },
  listingsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitleInline: {
    fontSize: 16,
    fontWeight: "800",
  },
  addListingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addListingPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  listingFilterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  listingFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  listingFilterText: {
    fontSize: 11,
    fontWeight: "700",
  },
  description: {
    fontSize: 14,
    lineHeight: 23,
  },
  infoCard: {
    borderRadius: 13,
    padding: 15,
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 12,
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  locationCityMeta: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 5,
  },
  openMapsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  openMapsText: {
    fontSize: 13,
    fontWeight: "700",
  },
  locationUnavailableCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  locationUnavailableText: {
    flex: 1,
    fontSize: 13,
  },
  ratingSummaryCard: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    gap: 16,
    marginBottom: 14,
  },
  ratingScoreBox: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 92,
    borderRightWidth: 1,
    paddingRight: 12,
  },
  ratingAverageText: {
    fontSize: 28,
    fontWeight: "800",
  },
  ratingOutOf: {
    fontSize: 11,
    marginBottom: 6,
  },
  ratingTotalText: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 7,
  },
  ratingDistBox: {
    flex: 1,
    justifyContent: "center",
    gap: 5,
  },
  distRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  distLabel: {
    width: 24,
    fontSize: 11,
    fontWeight: "700",
  },
  distTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    overflow: "hidden",
  },
  distFill: {
    height: "100%",
    backgroundColor: "#F59E0B",
    borderRadius: 4,
  },
  distCount: {
    width: 22,
    fontSize: 11,
    textAlign: "right",
  },
  recentReviewsBox: {
    marginBottom: 10,
  },
  recentReviewsHeading: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  reviewMiniCard: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 12,
    marginBottom: 8,
  },
  reviewMiniHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  reviewMiniAuthor: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewMiniListing: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 3,
  },
  reviewMiniText: {
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  listingRowCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 13,
    padding: 10,
    marginBottom: 10,
    gap: 12,
  },
  listingRowImage: {
    width: 64,
    height: 64,
    borderRadius: 10,
  },
  listingRowPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  listingRowInfo: {
    flex: 1,
  },
  listingRowTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  listingRowCategory: {
    fontSize: 11,
    marginTop: 3,
  },
  listingRowBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  listingRowPrice: {
    fontSize: 13,
    fontWeight: "700",
  },
  listingRowRating: {
    fontSize: 11,
    fontWeight: "700",
    color: "#D97706",
  },
  noticeCard: {
    borderRadius: 14,
    padding: 17,
    marginTop: 25,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  noticeDescription: {
    fontSize: 12,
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
  },
  backButton: {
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
