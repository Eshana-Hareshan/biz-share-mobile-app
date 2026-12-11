import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
  Modal,
  StatusBar,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc } from "firebase/firestore";

import { getListingById } from "@/services/firebase/listing.service";
import { db } from "@/services/firebase/config";
import {
  RatingItem,
  RatingSummary,
  getRatingsForListing,
} from "@/services/firebase/rating.service";
import RatingSection from "@/components/rating-section";
import StarRating from "@/components/star-rating";
import { findCategoryByName } from "@/constants/categories";
import { useAppTheme } from "@/context/theme-context";
import { BizShareLoader } from "@/components/animated-icon";

export default function ListingDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { colors } = useAppTheme();

  const [listing, setListing] = useState<any>(null);
  const [business, setBusiness] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [fullViewerVisible, setFullViewerVisible] = useState(false);
  const [fullViewerIndex, setFullViewerIndex] = useState(0);
  const fullGalleryRef = useRef<FlatList<string>>(null);

  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary>({
    averageRating: 0,
    totalRatings: 0,
    totalStars: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [userRating, setUserRating] = useState<RatingItem | null>(null);
  const [loadingRatings, setLoadingRatings] = useState(false);

  const loadListingRatings = useCallback(
    async (listingId: string, fallbackListing?: any) => {
      try {
        setLoadingRatings(true);
        const res = await getRatingsForListing(listingId, fallbackListing);
        setRatings(res.ratings);
        setRatingSummary(res.summary);
        setUserRating(res.userRating);
      } catch {
        // Fallback silently to listing aggregate fields if ratings cannot be queried
        const total = Number(fallbackListing?.totalRatings || 0);
        const avg = Number(fallbackListing?.averageRating || 0);
        setRatings([]);
        setUserRating(null);
        setRatingSummary({
          averageRating: avg,
          totalRatings: total,
          totalStars: Number(fallbackListing?.totalStars ?? avg * total),
          distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        });
      } finally {
        setLoadingRatings(false);
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!id || typeof id !== "string") {
          throw new Error("Invalid listing ID.");
        }

        const listingData: any = await getListingById(id);
        if (!mounted) return;
        setListing(listingData);

        await Promise.all([
          listingData.businessId
            ? getDoc(doc(db, "businesses", listingData.businessId)).then(
                (businessSnapshot) => {
                  if (mounted && businessSnapshot.exists()) {
                    setBusiness({
                      id: businessSnapshot.id,
                      ...businessSnapshot.data(),
                    });
                  }
                }
              )
            : Promise.resolve(),
          loadListingRatings(id, listingData),
        ]);
      } catch (error: any) {
        if (mounted) {
          Alert.alert(
            "Error",
            error.message || "Unable to load listing details."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, loadListingRatings]);

  const photos = useMemo<string[]>(() => {
    if (!listing) return [];
    if (Array.isArray(listing.imageURLs) && listing.imageURLs.length > 0) {
      return listing.imageURLs.filter(Boolean);
    }
    return listing.imageURL ? [listing.imageURL] : [];
  }, [listing]);

  const openFullViewer = (index: number) => {
    setFullViewerIndex(index);
    setFullViewerVisible(true);
    setTimeout(() => {
      fullGalleryRef.current?.scrollToIndex({ index, animated: false });
    }, 50);
  };

  const handleGalleryMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    setActivePhotoIndex(Math.max(0, Math.min(idx, photos.length - 1)));
  };

  const handleFullViewerMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    setFullViewerIndex(Math.max(0, Math.min(idx, photos.length - 1)));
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
      Alert.alert("Unavailable", "WhatsApp number is not available.");
      return;
    }

    let phone = String(business.whatsappNumber).replace(/\D/g, "");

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
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.background }]}
      >
        <StatusBar barStyle={colors.statusBarStyle} />
        <BizShareLoader
          label="Loading listing details..."
          textColor={colors.textMuted}
        />
      </SafeAreaView>
    );
  }

  if (!listing) {
    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.background }]}
      >
        <StatusBar barStyle={colors.statusBarStyle} />
        <Ionicons
          name="alert-circle-outline"
          size={55}
          color={colors.textMuted}
        />

        <Text style={[styles.errorTitle, { color: colors.text }]}>
          Listing Not Found
        </Text>

        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.primary }]}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isAvailable = listing.availability === "AVAILABLE";
  const categoryMeta = findCategoryByName(listing.category, listing.type);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={25} color={colors.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Listing Details
        </Text>

        <View style={{ width: 35 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Swipeable Photo Gallery (tap any photo to view full photo) */}
        {photos.length > 0 ? (
          <View style={styles.galleryContainer}>
            <FlatList
              data={photos}
              keyExtractor={(uri, index) => `${uri}-${index}`}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleGalleryMomentumEnd}
              renderItem={({ item: uri, index }) => (
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => openFullViewer(index)}
                  style={{ width: screenWidth }}
                >
                  <Image
                    source={{ uri }}
                    style={[
                      styles.productImage,
                      {
                        width: screenWidth,
                        backgroundColor: colors.surfaceAlt,
                      },
                    ]}
                  />
                </TouchableOpacity>
              )}
            />

            <View style={styles.galleryOverlayRow}>
              {photos.length > 1 && (
                <View style={styles.photoCounterPill}>
                  <Text style={styles.photoCounterText}>
                    {activePhotoIndex + 1} / {photos.length}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.expandPhotoBtn}
                onPress={() => openFullViewer(activePhotoIndex)}
              >
                <Ionicons name="expand-outline" size={14} color="#FFFFFF" />
                <Text style={styles.expandPhotoText}>Full Photo</Text>
              </TouchableOpacity>
            </View>

            {photos.length > 1 && (
              <View style={styles.galleryDots}>
                {photos.map((uri, idx) => (
                  <View
                    key={`${uri}-dot-${idx}`}
                    style={[
                      styles.galleryDot,
                      idx === activePhotoIndex && styles.galleryDotActive,
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View
            style={[
              styles.imagePlaceholder,
              { backgroundColor: colors.surfaceAlt },
            ]}
          >
            <Ionicons
              name="image-outline"
              size={65}
              color={colors.textMuted}
            />
            <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
              No image available
            </Text>
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={[styles.typeBadgeText, { color: colors.primary }]}>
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

          <Text style={[styles.title, { color: colors.text }]}>
            {listing.title}
          </Text>

          <View style={styles.inlineRatingRow}>
            <StarRating rating={ratingSummary.averageRating} size={16} />
            <Text
              style={[
                styles.inlineRatingText,
                { color: colors.textSecondary },
              ]}
            >
              {ratingSummary.totalRatings > 0
                ? `${ratingSummary.averageRating.toFixed(1)} / 5 (${ratingSummary.totalRatings} ${
                    ratingSummary.totalRatings === 1 ? "review" : "reviews"
                  })`
                : "No reviews yet"}
            </Text>
          </View>

          <Text style={[styles.price, { color: colors.primary }]}>
            LKR {Number(listing.price).toLocaleString("en-LK")}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Description
          </Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {listing.description || "No description available."}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Category
          </Text>

          <Text style={[styles.category, { color: colors.text }]}>
            {categoryMeta?.icon ? `${categoryMeta.icon} ` : ""}
            {listing.category}
          </Text>
          {categoryMeta?.description ? (
            <Text
              style={[
                styles.categoryDescription,
                { color: colors.textMuted },
              ]}
            >
              {categoryMeta.description}
            </Text>
          ) : null}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Business Information
          </Text>

          <TouchableOpacity
            style={[
              styles.businessCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            activeOpacity={0.8}
            onPress={() => {
              if (listing.businessId) {
                router.push({
                  pathname: "/business-details",
                  params: { id: listing.businessId },
                });
              }
            }}
          >
            <View
              style={[
                styles.businessIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="storefront-outline"
                size={28}
                color={colors.primary}
              />
            </View>

            <View style={styles.businessInfo}>
              <Text style={[styles.businessName, { color: colors.text }]}>
                {business?.name || listing.businessName || "Business"}
              </Text>

              <Text
                style={[styles.businessAddress, { color: colors.textMuted }]}
              >
                {business?.address || "Address not provided"}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Contact Business
          </Text>

          <View style={styles.contactRow}>
            <TouchableOpacity
              style={[
                styles.contactButton,
                { backgroundColor: colors.primary },
                !business?.phoneNumber && styles.disabledButton,
              ]}
              onPress={handleCall}
              disabled={!business?.phoneNumber}
            >
              <Ionicons name="call-outline" size={21} color="#FFFFFF" />
              <Text style={styles.contactButtonText}>Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.whatsappButton,
                !business?.whatsappNumber && styles.disabledButton,
              ]}
              onPress={handleWhatsApp}
              disabled={!business?.whatsappNumber}
            >
              <Ionicons name="logo-whatsapp" size={21} color="#FFFFFF" />
              <Text style={styles.contactButtonText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {!business?.phoneNumber && !business?.whatsappNumber && (
            <Text style={[styles.noContact, { color: colors.textMuted }]}>
              Contact information is not available.
            </Text>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <RatingSection
            listingId={listing.id}
            listingType={listing.type === "SERVICE" ? "SERVICE" : "PRODUCT"}
            ownerId={listing.ownerId}
            summary={ratingSummary}
            ratings={ratings}
            userRating={userRating}
            loading={loadingRatings}
            onRatingChanged={() => loadListingRatings(listing.id, listing)}
          />
        </View>

        <View style={{ height: 35 }} />
      </ScrollView>

      {/* Full-Screen Photo Viewer Modal */}
      <Modal
        visible={fullViewerVisible}
        transparent={false}
        animationType="fade"
        onRequestClose={() => setFullViewerVisible(false)}
      >
        <SafeAreaView style={styles.fullViewerContainer}>
          <StatusBar barStyle="light-content" />

          <View style={styles.fullViewerHeader}>
            <Text style={styles.fullViewerCounter}>
              {fullViewerIndex + 1} / {photos.length}
            </Text>

            <TouchableOpacity
              style={styles.fullViewerCloseBtn}
              onPress={() => setFullViewerVisible(false)}
            >
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <FlatList
            ref={fullGalleryRef}
            data={photos}
            keyExtractor={(uri, index) => `full-${uri}-${index}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleFullViewerMomentumEnd}
            getItemLayout={(_, index) => ({
              length: screenWidth,
              offset: screenWidth * index,
              index,
            })}
            renderItem={({ item: uri }) => (
              <View
                style={[
                  styles.fullImageSlide,
                  {
                    width: screenWidth,
                    height: screenHeight - 130,
                  },
                ]}
              >
                <Image
                  source={{ uri }}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
              </View>
            )}
          />

          {photos.length > 1 && (
            <View style={styles.fullViewerDots}>
              {photos.map((uri, idx) => (
                <View
                  key={`full-dot-${uri}-${idx}`}
                  style={[
                    styles.galleryDot,
                    idx === fullViewerIndex && styles.galleryDotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  errorTitle: {
    fontSize: 19,
    fontWeight: "700",
    marginTop: 15,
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 35,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  galleryContainer: {
    position: "relative",
  },
  productImage: {
    height: 300,
    resizeMode: "cover",
  },
  galleryOverlayRow: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  photoCounterPill: {
    backgroundColor: "rgba(0,0,0,0.62)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  photoCounterText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  expandPhotoBtn: {
    marginLeft: "auto",
    backgroundColor: "rgba(0,0,0,0.65)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
  },
  expandPhotoText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  galleryDots: {
    position: "absolute",
    bottom: 18,
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
  },
  galleryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  galleryDotActive: {
    width: 18,
    backgroundColor: "#FFFFFF",
  },
  imagePlaceholder: {
    height: 240,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
  },
  typeBadgeText: {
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
    lineHeight: 33,
  },
  inlineRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  inlineRatingText: {
    fontSize: 13,
    fontWeight: "600",
  },
  price: {
    fontSize: 23,
    fontWeight: "800",
    marginTop: 10,
  },
  divider: {
    height: 1,
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 15,
  },
  description: {
    fontSize: 14,
    lineHeight: 23,
  },
  category: {
    fontSize: 14,
    fontWeight: "600",
  },
  categoryDescription: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  businessCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  businessIcon: {
    width: 50,
    height: 50,
    borderRadius: 13,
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
  },
  businessAddress: {
    fontSize: 12,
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
    fontSize: 12,
    marginTop: 12,
  },
  fullViewerContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  fullViewerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  fullViewerCounter: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  fullViewerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullImageSlide: {
    alignItems: "center",
    justifyContent: "center",
  },
  fullImage: {
    width: "100%",
    height: "100%",
  },
  fullViewerDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 16,
  },
});
