
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import { getAllListings } from "@/services/firebase/listing.service";
import { getAllApprovedBusinesses } from "@/services/firebase/business.service";

const categories = [
  { id: "1", name: "Food", icon: "🍔" },
  { id: "2", name: "Fashion", icon: "👕" },
  { id: "3", name: "Technology", icon: "💻" },
  { id: "4", name: "Beauty", icon: "💄" },
  { id: "5", name: "Services", icon: "🛠️" },
  { id: "6", name: "Other", icon: "📦" },
];

export default function HomeScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHomeData = async () => {
    try {
      const [listingData, businessData] = await Promise.all([
        getAllListings(),
        getAllApprovedBusinesses(),
      ]);

      setListings(listingData as any[]);
      setBusinesses(businessData as any[]);
    } catch (error) {
      console.log("Load home data error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadHomeData();
  };

  const filteredListings = listings.filter((listing) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      listing.title?.toLowerCase().includes(searchText) ||
      listing.category?.toLowerCase().includes(searchText) ||
      listing.businessName?.toLowerCase().includes(searchText) ||
      listing.description?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      listing.category?.toLowerCase().includes(
        selectedCategory.toLowerCase()
      ) ||
      (selectedCategory === "Services" && listing.type === "SERVICE");

    return matchesSearch && matchesCategory;
  });

  const filteredBusinesses = businesses.filter((business) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      business.name?.toLowerCase().includes(searchText) ||
      business.category?.toLowerCase().includes(searchText) ||
      business.address?.toLowerCase().includes(searchText) ||
      business.description?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      business.category?.toLowerCase().includes(
        selectedCategory.toLowerCase()
      );

    return matchesSearch && matchesCategory;
  });

  const openListingDetails = (listingId: string) => {
    router.push({
      pathname: "/listing-details",
      params: { id: listingId },
    });
  };

  const openBusinessDetails = (businessId: string) => {
    router.push({
      pathname: "/business-details",
      params: { id: businessId },
    });
  };

  const formatPrice = (price: number) => {
    return `Rs. ${Number(price || 0).toLocaleString("en-LK")}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              Biz<Text style={styles.logoHighlight}>Share</Text>
            </Text>
            <Text style={styles.tagline}>Create. Share. Discover.</Text>
          </View>

          <TouchableOpacity style={styles.notificationButton}>
            <Text style={styles.notificationIcon}>♧</Text>
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        {/* Welcome */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Discover something</Text>
          <Text style={styles.welcomeTitle}>
            <Text style={styles.greenText}>great today.</Text>
          </Text>
          <Text style={styles.welcomeSubtitle}>
            Explore businesses and products around you.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            placeholder="Search businesses, products..."
            placeholderTextColor="#999999"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Categories</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={styles.categoryItem}
              onPress={() => setSelectedCategory("All")}
            >
              <View
                style={[
                  styles.categoryIconContainer,
                  selectedCategory === "All" && styles.selectedCategory,
                ]}
              >
                <Text style={styles.categoryIcon}>🌟</Text>
              </View>
              <Text style={styles.categoryName}>All</Text>
            </TouchableOpacity>

            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryItem}
                onPress={() =>
                  setSelectedCategory(
                    selectedCategory === category.name
                      ? "All"
                      : category.name
                  )
                }
              >
                <View
                  style={[
                    styles.categoryIconContainer,
                    selectedCategory === category.name &&
                      styles.selectedCategory,
                  ]}
                >
                  <Text style={styles.categoryIcon}>{category.icon}</Text>
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Featured Businesses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Featured businesses</Text>
              <Text style={styles.sectionSubtitle}>
                Discover approved businesses
              </Text>
            </View>

            <Text style={styles.resultCount}>
              {filteredBusinesses.length} businesses
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator
              size="small"
              color="#159B62"
              style={styles.businessLoader}
            />
          ) : filteredBusinesses.length === 0 ? (
            <Text style={styles.noBusinesses}>
              No approved businesses found.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {filteredBusinesses.map((business) => (
                <TouchableOpacity
                  key={business.id}
                  style={styles.businessCard}
                  activeOpacity={0.85}
                  onPress={() => openBusinessDetails(business.id)}
                >
                  {business.coverURL || business.logoURL ? (
                    <Image
                      source={{
                        uri: business.coverURL || business.logoURL,
                      }}
                      style={styles.businessImage}
                    />
                  ) : (
                    <View style={styles.businessImagePlaceholder}>
                      <Text style={styles.businessPlaceholderIcon}>🏪</Text>
                    </View>
                  )}

                  <View style={styles.businessDetails}>
                    <View style={styles.businessNameRow}>
                      <Text
                        style={styles.businessName}
                        numberOfLines={1}
                      >
                        {business.name}
                      </Text>

                      {business.isVerified && (
                        <Text style={styles.verifiedBadge}>✓</Text>
                      )}
                    </View>

                    <Text style={styles.businessCategory}>
                      {business.category}
                    </Text>

                    <Text
                      style={styles.businessLocation}
                      numberOfLines={1}
                    >
                      📍 {business.address || "Location not provided"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Products and Services */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                {search || selectedCategory !== "All"
                  ? "Search results"
                  : "Discover products & services"}
              </Text>

              <Text style={styles.sectionSubtitle}>
                Explore listings shared by businesses
              </Text>
            </View>

            <Text style={styles.resultCount}>
              {filteredListings.length} items
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color="#159B62" />
              <Text style={styles.loadingText}>Loading listings...</Text>
            </View>
          ) : filteredListings.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No listings found</Text>
              <Text style={styles.emptyText}>
                Try another search or check back later for new products and
                services.
              </Text>
            </View>
          ) : (
            <View style={styles.productGrid}>
              {filteredListings.map((listing) => (
                <TouchableOpacity
                  key={listing.id}
                  style={styles.productCard}
                  activeOpacity={0.85}
                  onPress={() => openListingDetails(listing.id)}
                >
                  {listing.imageURL ? (
                    <Image
                      source={{ uri: listing.imageURL }}
                      style={styles.productImage}
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Text style={styles.placeholderIcon}>
                        {listing.type === "SERVICE" ? "🛠️" : "📦"}
                      </Text>
                    </View>
                  )}

                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>
                      {listing.type === "SERVICE" ? "SERVICE" : "PRODUCT"}
                    </Text>
                  </View>

                  <View style={styles.productDetails}>
                    <Text style={styles.productName} numberOfLines={2}>
                      {listing.title}
                    </Text>

                    <Text style={styles.productBusiness} numberOfLines={1}>
                      {listing.businessName}
                    </Text>

                    <Text style={styles.productPrice}>
                      {formatPrice(listing.price)}
                    </Text>

                    <Text
                      style={[
                        styles.availability,
                        listing.availability === "AVAILABLE"
                          ? styles.availableText
                          : styles.unavailableText,
                      ]}
                    >
                      {listing.availability === "AVAILABLE"
                        ? "Available"
                        : "Unavailable"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 30 }} />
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
    paddingTop: 12,
    paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 27,
    fontWeight: "800",
    color: "#172B24",
  },
  logoHighlight: {
    color: "#159B62",
  },
  tagline: {
    fontSize: 11,
    color: "#888888",
    marginTop: 2,
    letterSpacing: 0.5,
  },
  notificationButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#F1F7F3",
    justifyContent: "center",
    alignItems: "center",
  },
  notificationIcon: {
    fontSize: 24,
    color: "#173D2C",
  },
  notificationDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E85D5D",
  },
  welcomeSection: {
    paddingHorizontal: 20,
    marginTop: 8,
  },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: "#172B24",
  },
  greenText: {
    color: "#159B62",
  },
  welcomeSubtitle: {
    color: "#888888",
    fontSize: 13,
    marginTop: 9,
  },
  searchContainer: {
    marginHorizontal: 20,
    marginTop: 23,
    height: 54,
    backgroundColor: "#F5F7F5",
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  searchIcon: {
    fontSize: 27,
    color: "#777777",
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#172B24",
  },
  clearSearch: {
    fontSize: 18,
    color: "#777777",
    paddingHorizontal: 5,
  },
  section: {
    marginTop: 29,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#172B24",
  },
  sectionSubtitle: {
    color: "#999999",
    fontSize: 11,
    marginTop: 4,
  },
  resultCount: {
    color: "#159B62",
    fontSize: 12,
    fontWeight: "600",
  },
  categoryItem: {
    alignItems: "center",
    marginLeft: 20,
    width: 65,
  },
  categoryIconContainer: {
    width: 57,
    height: 57,
    borderRadius: 18,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },
  selectedCategory: {
    borderWidth: 2,
    borderColor: "#159B62",
    backgroundColor: "#E5F5EB",
  },
  categoryIcon: {
    fontSize: 25,
  },
  categoryName: {
    fontSize: 11,
    color: "#555555",
    marginTop: 8,
  },
  businessCard: {
    width: 265,
    marginLeft: 20,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEEEEE",
    overflow: "hidden",
  },
  businessImage: {
    width: "100%",
    height: 135,
    backgroundColor: "#EAF1EC",
  },
  businessImagePlaceholder: {
    width: "100%",
    height: 135,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },
  businessPlaceholderIcon: {
    fontSize: 42,
  },
  businessDetails: {
    padding: 12,
  },
  businessNameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  businessName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
    flex: 1,
  },
  verifiedBadge: {
    color: "#159B62",
    fontSize: 13,
    fontWeight: "800",
    marginLeft: 5,
  },
  businessCategory: {
    fontSize: 11,
    color: "#888888",
    marginTop: 6,
  },
  businessLocation: {
    fontSize: 11,
    color: "#777777",
    marginTop: 7,
  },
  businessLoader: {
    marginVertical: 25,
  },
  noBusinesses: {
    textAlign: "center",
    color: "#999999",
    fontSize: 12,
    paddingVertical: 20,
  },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  productCard: {
    width: "48%",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
    marginBottom: 15,
    overflow: "hidden",
    position: "relative",
  },
  productImage: {
    width: "100%",
    height: 125,
    backgroundColor: "#F1F4F1",
  },
  imagePlaceholder: {
    width: "100%",
    height: 125,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderIcon: {
    fontSize: 38,
  },
  typeBadge: {
    position: "absolute",
    top: 9,
    left: 9,
    backgroundColor: "#159B62",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  typeBadgeText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "700",
  },
  productDetails: {
    padding: 10,
  },
  productName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#172B24",
  },
  productBusiness: {
    fontSize: 10,
    color: "#999999",
    marginTop: 5,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: "#159B62",
    marginTop: 8,
  },
  availability: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 6,
  },
  availableText: {
    color: "#159B62",
  },
  unavailableText: {
    color: "#D9534F",
  },
  centerContent: {
    paddingVertical: 45,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    color: "#888888",
    fontSize: 12,
  },
  emptyContainer: {
    marginHorizontal: 20,
    padding: 30,
    backgroundColor: "#F7F9F7",
    borderRadius: 16,
    alignItems: "center",
  },
  emptyIcon: {
    fontSize: 38,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 12,
  },
  emptyText: {
    fontSize: 12,
    color: "#888888",
    textAlign: "center",
    lineHeight: 19,
    marginTop: 7,
  },
});
