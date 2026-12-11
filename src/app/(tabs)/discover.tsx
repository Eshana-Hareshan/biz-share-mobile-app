import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { auth } from "@/services/firebase/config";
import {
  getAllListings,
  toggleListingReaction,
  toggleListingFavorite,
} from "@/services/firebase/listing.service";
import { getAllApprovedBusinesses } from "@/services/firebase/business.service";
import {
  loadUserSelectedLocation,
  saveUserSelectedLocation,
} from "@/services/location.service";
import UserLocationModal from "@/components/user-location-modal";
import CategoryPicker from "@/components/category-picker";
import {
  ListingType,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
  findCategoryByName,
  matchesCategoryFilter,
} from "@/constants/categories";
import {
  LocationData,
  LocationPreference,
  calculateDistanceKm,
  extractBusinessCoordinates,
  formatDistance,
  formatShortLocation,
  getBusinessLocationText,
} from "@/utils/location";
import { useAppTheme } from "@/context/theme-context";
import { BizShareLoader } from "@/components/animated-icon";

type DiscoverTab = "All" | "Businesses" | "Products" | "Services";
type RadiusFilter = "ALL" | "NEARBY" | "5" | "10" | "25" | "50";
type SortOption = "NEAREST" | "HIGHEST_RATED" | "RECENT";

const RADIUS_OPTIONS: {
  key: RadiusFilter;
  label: string;
  maxKm: number | null;
}[] = [
  { key: "ALL", label: "All locations", maxKm: null },
  { key: "NEARBY", label: "Nearby", maxKm: 15 },
  { key: "5", label: "Within 5 km", maxKm: 5 },
  { key: "10", label: "Within 10 km", maxKm: 10 },
  { key: "25", label: "Within 25 km", maxKm: 25 },
  { key: "50", label: "Within 50 km", maxKm: 50 },
];

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: "NEAREST", label: "Nearest" },
  { key: "HIGHEST_RATED", label: "Highest Rated" },
  { key: "RECENT", label: "Recently Added" },
];

export default function DiscoverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; category?: string }>();
  const { colors } = useAppTheme();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    typeof params.category === "string" && params.category.trim()
      ? params.category
      : "All"
  );
  const [selectedTab, setSelectedTab] = useState<DiscoverTab>(
    params.tab === "Businesses" ||
      params.tab === "Products" ||
      params.tab === "Services"
      ? params.tab
      : "All"
  );
  const paramSyncKey = `${params.tab || ""}|${params.category || ""}`;
  const [prevParamSyncKey, setPrevParamSyncKey] = useState(paramSyncKey);

  if (paramSyncKey !== prevParamSyncKey) {
    setPrevParamSyncKey(paramSyncKey);
    if (
      params.tab === "All" ||
      params.tab === "Businesses" ||
      params.tab === "Products" ||
      params.tab === "Services"
    ) {
      setSelectedTab(params.tab);
    }
    if (typeof params.category === "string" && params.category.trim()) {
      setSelectedCategory(params.category);
    }
  }

  const [radiusFilter, setRadiusFilter] = useState<RadiusFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("NEAREST");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    null
  );
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  const [listings, setListings] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingListings, setProcessingListings] = useState<string[]>([]);

  const currentUserId = auth.currentUser?.uid;

  const loadDiscoverData = async () => {
    try {
      const [listingData, businessData, savedLocState] = await Promise.all([
        getAllListings(),
        getAllApprovedBusinesses(),
        loadUserSelectedLocation(),
      ]);

      setListings(listingData as any[]);
      setBusinesses(businessData as any[]);
      setSelectedLocation(savedLocState.location);
    } catch (error) {
      console.log("Discover loading error:", error);
      Alert.alert("Error", "Unable to load Discover data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDiscoverData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDiscoverData();
  };

  const handleSelectUserLocation = async (
    loc: LocationData | null,
    pref: LocationPreference | null
  ) => {
    setSelectedLocation(loc);
    await saveUserSelectedLocation(loc, pref);
  };

  const handleTabChange = (nextTab: DiscoverTab) => {
    setSelectedTab(nextTab);
    if (selectedCategory !== "All") {
      if (
        nextTab === "Products" &&
        !findCategoryByName(selectedCategory, "PRODUCT")
      ) {
        setSelectedCategory("All");
      } else if (
        nextTab === "Services" &&
        !findCategoryByName(selectedCategory, "SERVICE")
      ) {
        setSelectedCategory("All");
      }
    }
  };

  const handlePickerTypeSync = (type: ListingType | "ALL") => {
    if (type === "PRODUCT") {
      handleTabChange("Products");
    } else if (type === "SERVICE") {
      handleTabChange("Services");
    } else {
      handleTabChange("All");
    }
  };

  const updateListingLocally = (
    listingId: string,
    updates: Record<string, any>
  ) => {
    setListings((previous) =>
      previous.map((item) =>
        item.id === listingId ? { ...item, ...updates } : item
      )
    );
  };

  const startProcessing = (id: string) => {
    let allowed = false;
    setProcessingListings((previous) => {
      if (previous.includes(id)) return previous;
      allowed = true;
      return [...previous, id];
    });
    return allowed;
  };

  const finishProcessing = (id: string) => {
    setProcessingListings((previous) => previous.filter((item) => item !== id));
  };

  const handleListingReaction = async (
    listingId: string,
    reaction: "LIKE" | "DISLIKE"
  ) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to react to listings.");
      return;
    }

    const listing = listings.find((item) => item.id === listingId);
    if (!listing) return;
    if (!startProcessing(listingId)) return;

    try {
      const result = await toggleListingReaction(listingId, reaction);
      const likedBy: string[] = listing.likedBy || [];
      const dislikedBy: string[] = listing.dislikedBy || [];

      const updatedLikedBy = result.liked
        ? [...likedBy.filter((id) => id !== currentUserId), currentUserId]
        : likedBy.filter((id) => id !== currentUserId);

      const updatedDislikedBy = result.disliked
        ? [...dislikedBy.filter((id) => id !== currentUserId), currentUserId]
        : dislikedBy.filter((id) => id !== currentUserId);

      updateListingLocally(listingId, {
        likedBy: updatedLikedBy,
        dislikedBy: updatedDislikedBy,
        likesCount: result.likesCount,
        dislikesCount: result.dislikesCount,
      });
    } catch (error: any) {
      Alert.alert("Reaction failed", error.message || "Please try again.");
    } finally {
      finishProcessing(listingId);
    }
  };

  const handleListingFavorite = async (listingId: string) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to save favorites.");
      return;
    }

    const listing = listings.find((item) => item.id === listingId);
    if (!listing) return;
    if (!startProcessing(listingId)) return;

    try {
      const result = await toggleListingFavorite(listingId);
      const oldFavorites: string[] = listing.favoritedBy || [];
      const updatedFavorites = result.favorited
        ? [...oldFavorites.filter((id) => id !== currentUserId), currentUserId]
        : oldFavorites.filter((id) => id !== currentUserId);

      updateListingLocally(listingId, {
        favoritedBy: updatedFavorites,
        favoritesCount: result.favoritesCount,
      });
    } catch (error: any) {
      Alert.alert("Favorite failed", error.message || "Please try again.");
    } finally {
      finishProcessing(listingId);
    }
  };

  const businessMap = useMemo(() => {
    const map: Record<string, any> = {};
    for (const biz of businesses) {
      map[biz.id] = biz;
    }
    return map;
  }, [businesses]);

  const maxRadiusKm = useMemo(() => {
    return RADIUS_OPTIONS.find((r) => r.key === radiusFilter)?.maxKm ?? null;
  }, [radiusFilter]);

  const searchText = search.toLowerCase().trim();

  const sortComparator = useCallback(
    (a: any, b: any) => {
      if (sortBy === "NEAREST") {
        const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
        if (distA !== distB) return distA - distB;
      }

      if (sortBy === "HIGHEST_RATED") {
        const rateA = Number(a.averageRating || 0);
        const rateB = Number(b.averageRating || 0);
        if (rateA !== rateB) return rateB - rateA;
        const countA = Number(a.totalRatings || 0);
        const countB = Number(b.totalRatings || 0);
        if (countA !== countB) return countB - countA;
      }

      const timeA = a.createdAt?.toMillis?.() || 0;
      const timeB = b.createdAt?.toMillis?.() || 0;
      return timeB - timeA;
    },
    [sortBy]
  );

  const filteredBusinesses = useMemo(() => {
    return businesses
      .map((business) => {
        const coords = extractBusinessCoordinates(business);
        const distanceKm =
          selectedLocation && coords
            ? calculateDistanceKm(
                selectedLocation.latitude,
                selectedLocation.longitude,
                coords.latitude,
                coords.longitude
              )
            : null;
        return { ...business, distanceKm };
      })
      .filter((business) => {
        const matchesSearch =
          !searchText ||
          business.name?.toLowerCase().includes(searchText) ||
          business.category?.toLowerCase().includes(searchText) ||
          business.address?.toLowerCase().includes(searchText) ||
          business.location?.city?.toLowerCase().includes(searchText) ||
          business.description?.toLowerCase().includes(searchText);

        const matchesCategory = matchesCategoryFilter(
          business.category,
          selectedCategory
        );

        const matchesRadius =
          maxRadiusKm === null ||
          (selectedLocation !== null &&
            business.distanceKm !== null &&
            business.distanceKm <= maxRadiusKm);

        return matchesSearch && matchesCategory && matchesRadius;
      })
      .sort(sortComparator);
  }, [
    businesses,
    selectedLocation,
    searchText,
    selectedCategory,
    maxRadiusKm,
    sortComparator,
  ]);

  // Nearby businesses sorted strictly by distance (only shown when location is selected)
  const nearbyBusinesses = useMemo(() => {
    if (!selectedLocation) return [];
    return filteredBusinesses
      .filter((b) => b.distanceKm !== null)
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }, [filteredBusinesses, selectedLocation]);

  const filteredListings = useMemo(() => {
    return listings
      .map((listing) => {
        const parentBusiness = businessMap[listing.businessId];
        const coords = extractBusinessCoordinates(parentBusiness);
        const distanceKm =
          selectedLocation && coords
            ? calculateDistanceKm(
                selectedLocation.latitude,
                selectedLocation.longitude,
                coords.latitude,
                coords.longitude
              )
            : null;

        return {
          ...listing,
          distanceKm,
          businessLocationText: getBusinessLocationText(parentBusiness),
        };
      })
      .filter((listing) => {
        const matchesSearch =
          !searchText ||
          listing.title?.toLowerCase().includes(searchText) ||
          listing.category?.toLowerCase().includes(searchText) ||
          listing.businessName?.toLowerCase().includes(searchText) ||
          listing.businessLocationText?.toLowerCase().includes(searchText) ||
          listing.description?.toLowerCase().includes(searchText);

        const matchesCategory = matchesCategoryFilter(
          listing.category,
          selectedCategory,
          listing.type
        );

        const matchesTab =
          selectedTab === "All" ||
          (selectedTab === "Products" && listing.type === "PRODUCT") ||
          (selectedTab === "Services" && listing.type === "SERVICE");

        const matchesRadius =
          maxRadiusKm === null ||
          (selectedLocation !== null &&
            listing.distanceKm !== null &&
            listing.distanceKm <= maxRadiusKm);

        return matchesSearch && matchesCategory && matchesTab && matchesRadius;
      })
      .sort(sortComparator);
  }, [
    listings,
    businessMap,
    selectedLocation,
    searchText,
    selectedCategory,
    selectedTab,
    maxRadiusKm,
    sortComparator,
  ]);

  const activeCategoryList = useMemo(() => {
    if (selectedTab === "Products") return PRODUCT_CATEGORIES;
    if (selectedTab === "Services") return SERVICE_CATEGORIES;
    return [];
  }, [selectedTab]);

  const activeFilterCount =
    (selectedTab === "Products" || selectedTab === "Services" ? 1 : 0) +
    (selectedCategory !== "All" ? 1 : 0) +
    (radiusFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "NEAREST" ? 1 : 0);

  const formatPrice = (price: number) =>
    `Rs. ${Number(price || 0).toLocaleString("en-LK")}`;

  const openListingDetails = (id: string) => {
    router.push({ pathname: "/listing-details", params: { id } });
  };

  const openBusinessDetails = (id: string) => {
    router.push({ pathname: "/business-details", params: { id } });
  };

  const pickerListingType =
    selectedTab === "Products"
      ? "PRODUCT"
      : selectedTab === "Services"
        ? "SERVICE"
        : "ALL";

  const hasSelectedType =
    selectedTab === "Products" || selectedTab === "Services";

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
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
          <Text style={[styles.logo, { color: colors.text }]}>
            Dis<Text style={{ color: colors.primary }}>cover</Text>
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Find nearby businesses, products, and services.
          </Text>
        </View>

        {/* Location Selector */}
        <TouchableOpacity
          style={[
            styles.locationSelector,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.border,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => setLocationModalVisible(true)}
        >
          <Ionicons name="location" size={19} color={colors.primary} />
          <View style={styles.locationSelectorTextWrap}>
            <Text
              style={[
                styles.locationSelectorLabel,
                { color: colors.textMuted },
              ]}
            >
              Discovering near
            </Text>
            <Text
              style={[styles.locationSelectorValue, { color: colors.text }]}
              numberOfLines={1}
            >
              {selectedLocation
                ? formatShortLocation(selectedLocation)
                : "All locations (tap to select)"}
            </Text>
          </View>
          <Text style={[styles.locationChangeText, { color: colors.primary }]}>
            Change
          </Text>
        </TouchableOpacity>

        {/* Search + Filter Button */}
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchContainer,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="search-outline"
              size={19}
              color={colors.textMuted}
              style={{ marginRight: 8 }}
            />
            <TextInput
              placeholder="Search businesses, products, services..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Text
                  style={[styles.clearButton, { color: colors.textMuted }]}
                >
                  ✕
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterIconButton,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
              (showFilters || activeFilterCount > 0) && {
                backgroundColor: colors.primary,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => setShowFilters((prev) => !prev)}
          >
            <Ionicons
              name="options-outline"
              size={22}
              color={
                showFilters || activeFilterCount > 0 ? "#FFFFFF" : colors.text
              }
            />
            {activeFilterCount > 0 && (
              <View
                style={[styles.filterBadge, { backgroundColor: colors.text }]}
              >
                <Text
                  style={[styles.filterBadgeText, { color: colors.background }]}
                >
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Main Entity Tabs: All | Businesses | Products | Services */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.entityTabsRow}
        >
          {(["All", "Businesses", "Products", "Services"] as DiscoverTab[]).map(
            (tab) => {
              const active = selectedTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.filterButton,
                    { backgroundColor: colors.surfaceAlt },
                    active && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => handleTabChange(tab)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: colors.textSecondary },
                      active && styles.activeFilterText,
                    ]}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </ScrollView>

        {/* Expandable Filter Panel */}
        {showFilters && (
          <View
            style={[
              styles.filterPanel,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.filterPanelHeader}>
              <Text style={[styles.filterPanelTitle, { color: colors.text }]}>
                Filter & Sort
              </Text>
              {activeFilterCount > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedTab("All");
                    setSelectedCategory("All");
                    setRadiusFilter("ALL");
                    setSortBy("NEAREST");
                  }}
                >
                  <Text
                    style={[styles.resetFiltersText, { color: colors.danger }]}
                  >
                    Reset All
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text
              style={[styles.filterSubLabel, { color: colors.textSecondary }]}
            >
              1. Select Type (Product or Service)
            </Text>
            <View style={styles.typeSelectRow}>
              <TouchableOpacity
                style={[
                  styles.typeFilterCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                  selectedTab === "Products" && {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() =>
                  handleTabChange(
                    selectedTab === "Products" ? "All" : "Products"
                  )
                }
              >
                <Text style={styles.typeFilterEmoji}>📦</Text>
                <Text
                  style={[
                    styles.typeFilterText,
                    { color: colors.text },
                    selectedTab === "Products" && { color: colors.primary },
                  ]}
                >
                  Product
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeFilterCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                  selectedTab === "Services" && {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() =>
                  handleTabChange(
                    selectedTab === "Services" ? "All" : "Services"
                  )
                }
              >
                <Text style={styles.typeFilterEmoji}>🛠️</Text>
                <Text
                  style={[
                    styles.typeFilterText,
                    { color: colors.text },
                    selectedTab === "Services" && { color: colors.primary },
                  ]}
                >
                  Service
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={[styles.filterSubLabel, { color: colors.textSecondary }]}
            >
              2.{" "}
              {selectedTab === "Products"
                ? "Product Category"
                : selectedTab === "Services"
                  ? "Service Category"
                  : "Category (choose Product or Service first)"}
            </Text>
            <CategoryPicker
              listingType={pickerListingType}
              includeAllOption
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onSelectListingType={handlePickerTypeSync}
              placeholder={
                selectedTab === "Products"
                  ? "All Product Categories"
                  : selectedTab === "Services"
                    ? "All Service Categories"
                    : "Choose Product or Service first"
              }
              label="Filter by Category"
            />

            {hasSelectedType && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterCategoryChipsRow}
              >
                <TouchableOpacity
                  style={[
                    styles.smallChip,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                    selectedCategory === "All" && {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => setSelectedCategory("All")}
                >
                  <Text
                    style={[
                      styles.smallChipText,
                      { color: colors.textSecondary },
                      selectedCategory === "All" && styles.smallChipTextActive,
                    ]}
                  >
                    All {selectedTab}
                  </Text>
                </TouchableOpacity>
                {activeCategoryList.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                        active && {
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() =>
                        setSelectedCategory(active ? "All" : cat.name)
                      }
                    >
                      <Text
                        style={[
                          styles.smallChipText,
                          { color: colors.textSecondary },
                          active && styles.smallChipTextActive,
                        ]}
                      >
                        {cat.icon} {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <Text
              style={[styles.filterSubLabel, { color: colors.textSecondary }]}
            >
              Distance Radius
            </Text>
            <View style={styles.chipWrap}>
              {RADIUS_OPTIONS.map((option) => {
                const active = radiusFilter === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                      active && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    onPress={() => setRadiusFilter(option.key)}
                  >
                    <Text
                      style={[
                        styles.smallChipText,
                        { color: colors.textSecondary },
                        active && styles.smallChipTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {maxRadiusKm !== null && !selectedLocation && (
              <TouchableOpacity
                style={[
                  styles.locationWarningBanner,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                  },
                ]}
                onPress={() => setLocationModalVisible(true)}
              >
                <Ionicons
                  name="location-outline"
                  size={17}
                  color={colors.warning}
                />
                <Text
                  style={[
                    styles.locationWarningText,
                    { color: colors.warning },
                  ]}
                >
                  Select your location to filter within {maxRadiusKm} km. Tap
                  here to set location.
                </Text>
              </TouchableOpacity>
            )}

            <Text
              style={[styles.filterSubLabel, { color: colors.textSecondary }]}
            >
              Sort By
            </Text>
            <View style={styles.chipWrap}>
              {SORT_OPTIONS.map((option) => {
                const active = sortBy === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                      active && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    onPress={() => setSortBy(option.key)}
                  >
                    <Text
                      style={[
                        styles.smallChipText,
                        { color: colors.textSecondary },
                        active && styles.smallChipTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Quick Radius Strip */}
        {!showFilters && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRadiusRow}
          >
            {RADIUS_OPTIONS.map((option) => {
              const active = radiusFilter === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.radiusPill,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                    active && {
                      borderColor: colors.primary,
                      backgroundColor: colors.primarySoft,
                    },
                  ]}
                  onPress={() => {
                    if (option.maxKm !== null && !selectedLocation) {
                      setLocationModalVisible(true);
                    }
                    setRadiusFilter(option.key);
                  }}
                >
                  <Text
                    style={[
                      styles.radiusPillText,
                      { color: colors.textSecondary },
                      active && { color: colors.primary, fontWeight: "700" },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}


        {/* Nearby Businesses — ONLY shown when user has a selected location; hidden completely otherwise */}
        {selectedLocation !== null &&
          (selectedTab === "All" || selectedTab === "Businesses") &&
          nearbyBusinesses.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Nearby Businesses
                  </Text>
                  <Text
                    style={[
                      styles.sectionSubtitle,
                      { color: colors.textMuted },
                    ]}
                  >
                    Closest to {formatShortLocation(selectedLocation)}
                  </Text>
                </View>
                <Text style={[styles.count, { color: colors.primary }]}>
                  {nearbyBusinesses.length}
                </Text>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {nearbyBusinesses.slice(0, 10).map((business) => (
                  <TouchableOpacity
                    key={business.id}
                    style={[
                      styles.businessCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    activeOpacity={0.85}
                    onPress={() => openBusinessDetails(business.id)}
                  >
                    {business.coverURL || business.logoURL ? (
                      <Image
                        source={{ uri: business.coverURL || business.logoURL }}
                        style={[
                          styles.businessImage,
                          { backgroundColor: colors.surfaceAlt },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.businessPlaceholder,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.placeholderIcon}>🏪</Text>
                      </View>
                    )}

                    <View style={styles.businessInfo}>
                      <View style={styles.businessNameRow}>
                        <Text
                          style={[styles.businessName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {business.name}
                        </Text>
                        {business.isVerified && (
                          <Text
                            style={[styles.verified, { color: colors.primary }]}
                          >
                            ✓
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.businessCategory,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        {business.category}
                      </Text>

                      <View style={styles.metaLine}>
                        <View style={styles.ratingInline}>
                          <Ionicons name="star" size={12} color="#F59E0B" />
                          <Text
                            style={[
                              styles.ratingText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {business.totalRatings > 0
                              ? `${Number(business.averageRating || 0).toFixed(1)} (${business.totalRatings})`
                              : "New"}
                          </Text>
                        </View>
                        {business.distanceKm !== null && (
                          <Text
                            style={[
                              styles.distanceText,
                              { color: colors.primary },
                            ]}
                          >
                            {formatDistance(business.distanceKm)}
                          </Text>
                        )}
                      </View>

                      <Text
                        style={[
                          styles.businessAddress,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        📍 {getBusinessLocationText(business)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

        {/* Businesses Section */}
        {(selectedTab === "All" || selectedTab === "Businesses") && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Businesses
                </Text>
                <Text
                  style={[styles.sectionSubtitle, { color: colors.textMuted }]}
                >
                  Explore approved businesses
                </Text>
              </View>
              <Text style={[styles.count, { color: colors.primary }]}>
                {filteredBusinesses.length}
              </Text>
            </View>

            {loading ? (
              <BizShareLoader
                label="Loading businesses..."
                textColor={colors.textMuted}
              />
            ) : filteredBusinesses.length === 0 ? (
              <View
                style={[
                  styles.emptyContainer,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={styles.emptyIcon}>🏪</Text>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No businesses found
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Try widening your distance radius or changing filters.
                </Text>
              </View>
            ) : selectedTab === "Businesses" ? (
              <View style={styles.verticalBusinessesList}>
                {filteredBusinesses.map((business) => (
                  <TouchableOpacity
                    key={business.id}
                    style={[
                      styles.businessCardFull,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => openBusinessDetails(business.id)}
                  >
                    {business.coverURL || business.logoURL ? (
                      <Image
                        source={{ uri: business.coverURL || business.logoURL }}
                        style={[
                          styles.businessImage,
                          { backgroundColor: colors.surfaceAlt },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.businessPlaceholder,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.placeholderIcon}>🏪</Text>
                      </View>
                    )}

                    <View style={styles.businessInfo}>
                      <View style={styles.businessNameRow}>
                        <Text
                          style={[styles.businessName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {business.name}
                        </Text>
                        {business.isVerified && (
                          <Text
                            style={[styles.verified, { color: colors.primary }]}
                          >
                            ✓
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.businessCategory,
                          { color: colors.textMuted },
                        ]}
                      >
                        {business.category}
                      </Text>

                      <View style={styles.metaLine}>
                        <View style={styles.ratingInline}>
                          <Ionicons name="star" size={13} color="#F59E0B" />
                          <Text
                            style={[
                              styles.ratingText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {business.totalRatings > 0
                              ? `${Number(business.averageRating || 0).toFixed(1)} (${business.totalRatings} reviews)`
                              : "No reviews yet"}
                          </Text>
                        </View>
                        {business.distanceKm !== null && (
                          <Text
                            style={[
                              styles.distanceText,
                              { color: colors.primary },
                            ]}
                          >
                            {formatDistance(business.distanceKm)}
                          </Text>
                        )}
                      </View>

                      <Text
                        style={[
                          styles.businessAddress,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        📍 {getBusinessLocationText(business)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {filteredBusinesses.map((business) => (
                  <TouchableOpacity
                    key={business.id}
                    style={[
                      styles.businessCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => openBusinessDetails(business.id)}
                  >
                    {business.coverURL || business.logoURL ? (
                      <Image
                        source={{ uri: business.coverURL || business.logoURL }}
                        style={[
                          styles.businessImage,
                          { backgroundColor: colors.surfaceAlt },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.businessPlaceholder,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.placeholderIcon}>🏪</Text>
                      </View>
                    )}

                    <View style={styles.businessInfo}>
                      <View style={styles.businessNameRow}>
                        <Text
                          style={[styles.businessName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {business.name}
                        </Text>
                        {business.isVerified && (
                          <Text
                            style={[styles.verified, { color: colors.primary }]}
                          >
                            ✓
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.businessCategory,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        {business.category}
                      </Text>

                      <View style={styles.metaLine}>
                        <View style={styles.ratingInline}>
                          <Ionicons name="star" size={12} color="#F59E0B" />
                          <Text
                            style={[
                              styles.ratingText,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {business.totalRatings > 0
                              ? `${Number(business.averageRating || 0).toFixed(1)} (${business.totalRatings})`
                              : "New"}
                          </Text>
                        </View>
                        {business.distanceKm !== null && (
                          <Text
                            style={[
                              styles.distanceText,
                              { color: colors.primary },
                            ]}
                          >
                            {formatDistance(business.distanceKm)}
                          </Text>
                        )}
                      </View>

                      <Text
                        style={[
                          styles.businessAddress,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        📍 {getBusinessLocationText(business)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {/* Listings (Products & Services) at the bottom of Discover, swiping to bottom */}
        {selectedTab !== "Businesses" && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {selectedTab === "Products"
                    ? "Products"
                    : selectedTab === "Services"
                      ? "Services"
                      : "All Listings"}
                </Text>
                <Text
                  style={[styles.sectionSubtitle, { color: colors.textMuted }]}
                >
                  Swipe down to browse • Sorted by{" "}
                  {SORT_OPTIONS.find((s) => s.key === sortBy)?.label.toLowerCase()}
                </Text>
              </View>
              <Text style={[styles.count, { color: colors.primary }]}>
                {filteredListings.length} found
              </Text>
            </View>

            {loading ? (
              <BizShareLoader
                label="Loading listings..."
                textColor={colors.textMuted}
              />
            ) : filteredListings.length === 0 ? (
              <View
                style={[
                  styles.emptyContainer,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={styles.emptyIcon}>📦</Text>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  No listings found
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Try another category, distance radius, or search term.
                </Text>
              </View>
            ) : (
              <View style={styles.productGrid}>
                {filteredListings.map((listing) => {
                  const liked =
                    currentUserId &&
                    (listing.likedBy || []).includes(currentUserId);

                  const disliked =
                    currentUserId &&
                    (listing.dislikedBy || []).includes(currentUserId);

                  const favorited =
                    currentUserId &&
                    (listing.favoritedBy || []).includes(currentUserId);

                  const processing = processingListings.includes(listing.id);

                  const thumbUri =
                    listing.imageURL ||
                    (Array.isArray(listing.imageURLs)
                      ? listing.imageURLs[0]
                      : null);
                  const photoCount = Array.isArray(listing.imageURLs)
                    ? listing.imageURLs.length
                    : thumbUri
                      ? 1
                      : 0;

                  return (
                    <View
                      key={listing.id}
                      style={[
                        styles.productCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => openListingDetails(listing.id)}
                      >
                        {thumbUri ? (
                          <Image
                            source={{ uri: thumbUri }}
                            style={[
                              styles.productImage,
                              { backgroundColor: colors.surfaceAlt },
                            ]}
                          />
                        ) : (
                          <View
                            style={[
                              styles.productPlaceholder,
                              { backgroundColor: colors.primarySoft },
                            ]}
                          >
                            <Text style={styles.placeholderIcon}>
                              {listing.type === "SERVICE" ? "🛠️" : "📦"}
                            </Text>
                          </View>
                        )}

                        <View
                          style={[
                            styles.typeBadge,
                            { backgroundColor: colors.primary },
                          ]}
                        >
                          <Text style={styles.typeBadgeText}>
                            {listing.type === "SERVICE" ? "SERVICE" : "PRODUCT"}
                          </Text>
                        </View>

                        {photoCount > 1 && (
                          <View style={styles.photoCountBadge}>
                            <Ionicons
                              name="images-outline"
                              size={10}
                              color="#FFFFFF"
                            />
                            <Text style={styles.photoCountText}>
                              {photoCount}
                            </Text>
                          </View>
                        )}

                        <View style={styles.productInfo}>
                          <Text
                            style={[styles.productName, { color: colors.text }]}
                            numberOfLines={2}
                          >
                            {listing.title}
                          </Text>
                          <Text
                            style={[
                              styles.listingCatMicro,
                              { color: colors.primary },
                            ]}
                            numberOfLines={1}
                          >
                            {listing.category}
                          </Text>
                          <Text
                            style={[
                              styles.productBusiness,
                              { color: colors.textMuted },
                            ]}
                            numberOfLines={1}
                          >
                            {listing.businessName}
                          </Text>

                          <View style={styles.ratingInlineWrap}>
                            <Ionicons name="star" size={12} color="#F59E0B" />
                            <Text
                              style={[
                                styles.ratingText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {listing.totalRatings > 0
                                ? `${Number(listing.averageRating || 0).toFixed(1)} (${listing.totalRatings})`
                                : "No reviews"}
                            </Text>
                          </View>

                          {listing.distanceKm !== null && (
                            <Text
                              style={[
                                styles.distanceText,
                                { color: colors.primary },
                              ]}
                              numberOfLines={1}
                            >
                              📍 {formatDistance(listing.distanceKm)}
                            </Text>
                          )}

                          <Text
                            style={[
                              styles.listingLocationText,
                              { color: colors.textMuted },
                            ]}
                            numberOfLines={1}
                          >
                            {listing.businessLocationText}
                          </Text>

                          <Text
                            style={[
                              styles.productPrice,
                              { color: colors.primary },
                            ]}
                          >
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

                      <View
                        style={[
                          styles.listingActions,
                          { borderTopColor: colors.border },
                        ]}
                      >
                        <TouchableOpacity
                          style={[
                            styles.listingAction,
                            liked && styles.listingLiked,
                          ]}
                          disabled={processing}
                          onPress={() =>
                            handleListingReaction(listing.id, "LIKE")
                          }
                        >
                          <Text>👍</Text>
                          <Text
                            style={[
                              styles.listingActionCount,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {listing.likesCount || 0}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.listingAction,
                            disliked && styles.listingDisliked,
                          ]}
                          disabled={processing}
                          onPress={() =>
                            handleListingReaction(listing.id, "DISLIKE")
                          }
                        >
                          <Text>👎</Text>
                          <Text
                            style={[
                              styles.listingActionCount,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {listing.dislikesCount || 0}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.listingAction,
                            favorited && styles.listingFavorited,
                          ]}
                          disabled={processing}
                          onPress={() => handleListingFavorite(listing.id)}
                        >
                          <Text style={styles.favoriteIcon}>
                            {favorited ? "♥" : "♡"}
                          </Text>
                          <Text
                            style={[
                              styles.listingActionCount,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {listing.favoritesCount || 0}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <UserLocationModal
        visible={locationModalVisible}
        currentLocation={selectedLocation}
        onClose={() => setLocationModalVisible(false)}
        onSelectLocation={handleSelectUserLocation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 96 },
  header: { paddingHorizontal: 20, paddingTop: 14 },
  logo: { fontSize: 28, fontWeight: "900", letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 4 },

  locationSelector: {
    marginHorizontal: 20,
    marginTop: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  locationSelectorTextWrap: { flex: 1 },
  locationSelectorLabel: { fontSize: 10, fontWeight: "600" },
  locationSelectorValue: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 1,
  },
  locationChangeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 14,
    gap: 10,
  },
  searchContainer: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontSize: 13 },
  clearButton: { fontSize: 16, paddingHorizontal: 4 },
  filterIconButton: {
    width: 50,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    fontSize: 9,
    fontWeight: "800",
  },

  entityTabsRow: {
    paddingHorizontal: 20,
    marginTop: 14,
    gap: 8,
  },
  filterButton: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  filterText: { fontSize: 12, fontWeight: "700" },
  activeFilterText: { color: "#FFFFFF" },

  filterPanel: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterPanelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  filterPanelTitle: { fontSize: 15, fontWeight: "800" },
  resetFiltersText: { fontSize: 12, fontWeight: "700" },
  filterSubLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 8,
  },
  typeSelectRow: {
    flexDirection: "row",
    gap: 10,
  },
  typeFilterCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  typeFilterEmoji: {
    fontSize: 18,
  },
  typeFilterText: {
    fontSize: 13,
    fontWeight: "700",
  },
  filterCategoryChipsRow: {
    gap: 8,
    paddingTop: 10,
    paddingBottom: 2,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  smallChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  smallChipText: { fontSize: 12, fontWeight: "600" },
  smallChipTextActive: { color: "#FFFFFF" },

  locationWarningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  locationWarningText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },

  quickRadiusRow: {
    paddingHorizontal: 20,
    marginTop: 12,
    gap: 8,
  },
  radiusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  radiusPillText: {
    fontSize: 11,
    fontWeight: "600",
  },

  section: { marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  sectionSubtitle: { fontSize: 11, marginTop: 3 },
  seeAllCategoriesText: {
    fontSize: 12,
    fontWeight: "700",
    maxWidth: 150,
  },

  twoStepTypeRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
  },
  twoStepTypeCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    gap: 10,
  },
  twoStepTypeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  twoStepTypeTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  twoStepTypeSub: {
    fontSize: 11,
    marginTop: 2,
  },

  categoryItem: { alignItems: "center", marginLeft: 18, width: 72 },
  categoryIconContainer: {
    width: 55,
    height: 55,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryIcon: { fontSize: 24 },
  categoryName: {
    fontSize: 10,
    marginTop: 7,
    textAlign: "center",
  },

  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  count: { fontWeight: "700", fontSize: 13 },

  verticalBusinessesList: { paddingHorizontal: 20, gap: 14 },
  businessCardFull: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  businessCard: {
    width: 260,
    marginLeft: 20,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  businessImage: { width: "100%", height: 130 },
  businessPlaceholder: {
    width: "100%",
    height: 130,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderIcon: { fontSize: 38 },
  businessInfo: { padding: 12 },
  businessNameRow: { flexDirection: "row", alignItems: "center" },
  businessName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  verified: { fontWeight: "800", marginLeft: 5 },
  businessCategory: { fontSize: 11, marginTop: 4 },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  ratingInline: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingInlineWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },
  ratingText: { fontSize: 11, fontWeight: "700" },
  distanceText: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
  },
  businessAddress: { fontSize: 11, marginTop: 5 },

  emptyText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  productCard: {
    width: "48%",
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 15,
    overflow: "hidden",
  },
  productImage: { width: "100%", height: 125 },
  productPlaceholder: {
    width: "100%",
    height: 125,
    justifyContent: "center",
    alignItems: "center",
  },
  typeBadge: {
    position: "absolute",
    top: 9,
    left: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  typeBadgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "700" },
  photoCountBadge: {
    position: "absolute",
    top: 9,
    right: 9,
    backgroundColor: "rgba(0,0,0,0.62)",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  photoCountText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },
  productInfo: { padding: 10 },
  productName: { fontSize: 12, fontWeight: "700" },
  listingCatMicro: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 3,
  },
  productBusiness: { fontSize: 10, marginTop: 3 },
  listingLocationText: { fontSize: 10, marginTop: 3 },
  productPrice: {
    fontSize: 13,
    fontWeight: "800",
    marginTop: 6,
  },
  availability: { fontSize: 10, fontWeight: "600", marginTop: 5 },

  emptyContainer: {
    marginHorizontal: 20,
    padding: 25,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyIcon: { fontSize: 36 },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 10,
  },

  listingActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
  },
  listingAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 5,
    paddingVertical: 5,
    borderRadius: 10,
  },
  listingLiked: { backgroundColor: "#E4F5E9" },
  listingDisliked: { backgroundColor: "#FCE9E9" },
  listingFavorited: { backgroundColor: "#FCE8ED" },
  listingActionCount: {
    fontSize: 10,
    fontWeight: "700",
  },
  favoriteIcon: { fontSize: 18, color: "#E11D48" },
});
