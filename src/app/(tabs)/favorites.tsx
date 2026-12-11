
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import {
  getMyFavoriteListings,
  toggleListingFavorite,
} from "@/services/firebase/listing.service";

import { auth } from "@/services/firebase/config";
import { useAppTheme } from "@/context/theme-context";

export default function FavoritesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = async () => {
    try {
      if (!auth.currentUser) {
        setFavorites([]);
        return;
      }

      const data = await getMyFavoriteListings();
      setFavorites(data as any[]);
    } catch (error: any) {
      console.log("Load favorites error:", error);
      Alert.alert(
        "Error",
        error.message || "Unable to load your favorites."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadFavorites();
  };

  const handleRemoveFavorite = async (listingId: string) => {
    try {
      setRemovingId(listingId);

      await toggleListingFavorite(listingId);

      setFavorites((previous) =>
        previous.filter((item) => item.id !== listingId)
      );
    } catch (error: any) {
      console.log("Remove favorite error:", error);
      Alert.alert(
        "Error",
        error.message || "Unable to remove this favorite."
      );
    } finally {
      setRemovingId(null);
    }
  };

  const openListingDetails = (listingId: string) => {
    router.push({
      pathname: "/listing-details",
      params: { id: listingId },
    });
  };

  const formatPrice = (price: number) => {
    return `Rs. ${Number(price || 0).toLocaleString("en-LK")}`;
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>
              My Favorites
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Products and services you have saved
            </Text>
          </View>

          <View style={styles.heartContainer}>
            <Text style={styles.headerHeart}>♥</Text>
          </View>
        </View>

        {/* Favorites count */}
        <View style={styles.countContainer}>
          <Text style={[styles.countText, { color: colors.textMuted }]}>
            {favorites.length} saved listings
          </Text>
        </View>

        {/* Loading */}
        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.loader}
          />
        ) : favorites.length === 0 ? (
          /* Empty state */
          <View
            style={[
              styles.emptyContainer,
              { backgroundColor: colors.surface },
            ]}
          >
            <Text style={styles.emptyIcon}>♡</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No favorites yet
            </Text>
            <Text style={[styles.emptyDescription, { color: colors.textMuted }]}>
              Save products and services by tapping the heart button
              on a listing.
            </Text>

            <TouchableOpacity
              style={[
                styles.discoverButton,
                { backgroundColor: colors.primary },
              ]}
              onPress={() => router.push("/(tabs)/discover")}
            >
              <Text style={styles.discoverButtonText}>
                Explore Listings
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Favorites list */
          <View style={styles.listContainer}>
            {favorites.map((listing) => (
              <View
                key={listing.id}
                style={[
                  styles.favoriteCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.cardMain}
                  activeOpacity={0.8}
                  onPress={() => openListingDetails(listing.id)}
                >
                  {listing.imageURL || listing.imageURLs?.[0] ? (
                    <Image
                      source={{
                        uri: listing.imageURL || listing.imageURLs?.[0],
                      }}
                      style={[
                        styles.listingImage,
                        { backgroundColor: colors.surfaceAlt },
                      ]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.imagePlaceholder,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text style={styles.placeholderIcon}>
                        {listing.type === "SERVICE" ? "🛠️" : "📦"}
                      </Text>
                    </View>
                  )}

                  <View style={styles.listingInfo}>
                    <Text
                      style={[styles.listingType, { color: colors.primary }]}
                      numberOfLines={1}
                    >
                      {listing.type === "SERVICE"
                        ? "SERVICE"
                        : "PRODUCT"}
                    </Text>

                    <Text
                      style={[styles.listingTitle, { color: colors.text }]}
                      numberOfLines={2}
                    >
                      {listing.title}
                    </Text>

                    <Text
                      style={[
                        styles.businessName,
                        { color: colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {listing.businessName || "Business"}
                    </Text>

                    <Text style={[styles.price, { color: colors.primary }]}>
                      {formatPrice(listing.price)}
                    </Text>

                    <Text
                      style={[
                        styles.availability,
                        listing.availability === "AVAILABLE"
                          ? { color: colors.primary }
                          : { color: colors.danger },
                      ]}
                    >
                      {listing.availability === "AVAILABLE"
                        ? "Available"
                        : "Unavailable"}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Remove favorite */}
                <TouchableOpacity
                  style={styles.removeButton}
                  disabled={removingId === listing.id}
                  onPress={() => handleRemoveFavorite(listing.id)}
                >
                  {removingId === listing.id ? (
                    <ActivityIndicator
                      size="small"
                      color="#E0445A"
                    />
                  ) : (
                    <Text style={styles.removeHeart}>♥</Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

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

  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#172B24",
  },

  subtitle: {
    fontSize: 12,
    color: "#888888",
    marginTop: 6,
  },

  heartContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#FCE8ED",
    alignItems: "center",
    justifyContent: "center",
  },

  headerHeart: {
    fontSize: 27,
    color: "#E0445A",
  },

  countContainer: {
    marginHorizontal: 20,
    marginTop: 25,
    marginBottom: 15,
  },

  countText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#777777",
  },

  loader: {
    marginTop: 60,
  },

  emptyContainer: {
    marginHorizontal: 20,
    marginTop: 55,
    padding: 28,
    borderRadius: 18,
    backgroundColor: "#F7F9F7",
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 65,
    color: "#E0445A",
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 15,
  },

  emptyDescription: {
    fontSize: 12,
    lineHeight: 20,
    color: "#888888",
    textAlign: "center",
    marginTop: 8,
  },

  discoverButton: {
    backgroundColor: "#159B62",
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  discoverButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  listContainer: {
    paddingHorizontal: 20,
  },

  favoriteCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 15,
    marginBottom: 14,
    padding: 10,
  },

  cardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  listingImage: {
    width: 105,
    height: 115,
    borderRadius: 12,
    backgroundColor: "#F0F4F0",
  },

  imagePlaceholder: {
    width: 105,
    height: 115,
    borderRadius: 12,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },

  placeholderIcon: {
    fontSize: 35,
  },

  listingInfo: {
    flex: 1,
    marginLeft: 12,
  },

  listingType: {
    color: "#159B62",
    fontSize: 9,
    fontWeight: "800",
    marginBottom: 5,
  },

  listingTitle: {
    color: "#172B24",
    fontSize: 13,
    fontWeight: "700",
  },

  businessName: {
    color: "#999999",
    fontSize: 10,
    marginTop: 5,
  },

  price: {
    color: "#159B62",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7,
  },

  availability: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 5,
  },

  available: {
    color: "#159B62",
  },

  unavailable: {
    color: "#D9534F",
  },

  removeButton: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: "#FCE8ED",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 5,
  },

  removeHeart: {
    fontSize: 19,
    color: "#E0445A",
  },
});
