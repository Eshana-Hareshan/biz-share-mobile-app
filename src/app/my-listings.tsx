
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import {
  getMyListings,
  deleteListing,
  updateListingStatus,
  Listing,
} from "@/services/firebase/listing.service";

type ListingStatus = "ACTIVE" | "SOLD" | "UNAVAILABLE";

export default function MyListingsScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadListings = async () => {
    try {
      const data = await getMyListings();
      setListings(data as Listing[]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load your listings."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadListings();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadListings();
  };

  const openListingDetails = (listingId: string) => {
    router.push({
      pathname: "/listing-details",
      params: { id: listingId },
    });
  };

  const handleStatusChange = (
    listing: Listing,
    newStatus: ListingStatus
  ) => {
    if (listing.status === newStatus) {
      return;
    }

    const statusLabels: Record<ListingStatus, string> = {
      ACTIVE: "Active",
      SOLD: "Sold",
      UNAVAILABLE: "Unavailable",
    };

    Alert.alert(
      "Change Listing Status",
      `Change "${listing.title}" to ${statusLabels[newStatus]}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              setUpdatingId(listing.id);

              await updateListingStatus(
                listing.id,
                newStatus
              );

              setListings((previous) =>
                previous.map((item) =>
                  item.id === listing.id
                    ? { ...item, status: newStatus }
                    : item
                )
              );

              Alert.alert(
                "Success",
                `Listing status changed to ${statusLabels[newStatus]}.`
              );
            } catch (error: any) {
              Alert.alert(
                "Error",
                error.message || "Unable to update listing status."
              );
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  };

  const handleDelete = (listing: Listing) => {
    Alert.alert(
      "Delete Listing",
      `Are you sure you want to delete "${listing.title}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteListing(listing.id);

              setListings((previous) =>
                previous.filter((item) => item.id !== listing.id)
              );

              Alert.alert(
                "Success",
                "Listing deleted successfully."
              );
            } catch (error: any) {
              Alert.alert(
                "Error",
                error.message || "Failed to delete listing."
              );
            }
          },
        },
      ]
    );
  };

  const getStatusStyle = (status: ListingStatus) => {
    switch (status) {
      case "ACTIVE":
        return styles.activeStatus;
      case "SOLD":
        return styles.soldStatus;
      case "UNAVAILABLE":
        return styles.unavailableStatus;
      default:
        return styles.activeStatus;
    }
  };

  const getStatusLabel = (status: ListingStatus) => {
    switch (status) {
      case "ACTIVE":
        return "ACTIVE";
      case "SOLD":
        return "SOLD";
      case "UNAVAILABLE":
        return "UNAVAILABLE";
      default:
        return status;
    }
  };

  const renderListing = ({ item }: { item: Listing }) => {
    const status = item.status as ListingStatus;
    const isUpdating = updatingId === item.id;

    return (
      <View style={styles.card}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openListingDetails(item.id)}
        >
          {item.imageURL ? (
            <Image
              source={{ uri: item.imageURL }}
              style={styles.listingImage}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="image-outline"
                size={38}
                color="#999"
              />
            </View>
          )}

          <View style={styles.cardContent}>
            <View style={styles.topRow}>
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>
                  {item.type}
                </Text>
              </View>

              <Text
                style={[
                  styles.availability,
                  item.availability === "AVAILABLE"
                    ? styles.available
                    : styles.unavailable,
                ]}
              >
                {item.availability}
              </Text>
            </View>

            <Text style={styles.title}>
              {item.title}
            </Text>

            <Text style={styles.businessName}>
              {item.businessName}
            </Text>

            <Text style={styles.price}>
              LKR {Number(item.price).toLocaleString("en-LK")}
            </Text>

            <Text style={styles.category}>
              {item.category}
            </Text>

            <View style={styles.detailsHint}>
              <Text style={styles.detailsHintText}>
                View listing details
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color="#159B62"
              />
            </View>
          </View>
        </TouchableOpacity>

        {/* Listing Status */}
        <View style={styles.statusSection}>
          <Text style={styles.statusHeading}>
            Listing Status
          </Text>

          <View
            style={[
              styles.currentStatus,
              getStatusStyle(status),
            ]}
          >
            <Text style={styles.currentStatusText}>
              {getStatusLabel(status)}
            </Text>
          </View>

          <Text style={styles.changeStatusLabel}>
            Change status:
          </Text>

          <View style={styles.statusOptions}>
            <TouchableOpacity
              disabled={isUpdating}
              style={[
                styles.statusButton,
                styles.activeButton,
                status === "ACTIVE" && styles.selectedActive,
              ]}
              onPress={() =>
                handleStatusChange(item, "ACTIVE")
              }
            >
              <Text style={styles.activeButtonText}>
                Active
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isUpdating}
              style={[
                styles.statusButton,
                styles.soldButton,
                status === "SOLD" && styles.selectedSold,
              ]}
              onPress={() =>
                handleStatusChange(item, "SOLD")
              }
            >
              <Text style={styles.soldButtonText}>
                Sold
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isUpdating}
              style={[
                styles.statusButton,
                styles.unavailableButton,
                status === "UNAVAILABLE" &&
                  styles.selectedUnavailable,
              ]}
              onPress={() =>
                handleStatusChange(item, "UNAVAILABLE")
              }
            >
              <Text style={styles.unavailableButtonText}>
                Unavailable
              </Text>
            </TouchableOpacity>
          </View>

          {isUpdating && (
            <View style={styles.updatingRow}>
              <ActivityIndicator
                size="small"
                color="#159B62"
              />
              <Text style={styles.updatingText}>
                Updating status...
              </Text>
            </View>
          )}
        </View>

        {/* Edit and Delete Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              router.push({
                pathname: "/edit-listing",
                params: { id: item.id },
              })
            }
          >
            <Ionicons
              name="create-outline"
              size={18}
              color="#2563EB"
            />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item)}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color="#DC2626"
            />
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>
          Loading your listings...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color="#111827"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          My Listings
        </Text>

        <TouchableOpacity
          onPress={() => router.push("/create-listing")}
          style={styles.addButton}
        >
          <Ionicons
            name="add"
            size={25}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>
          Your Products and Services
        </Text>

        <Text style={styles.summaryCount}>
          {listings.length}{" "}
          {listings.length === 1 ? "listing" : "listings"}
        </Text>
      </View>

      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={renderListing}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="cube-outline"
              size={65}
              color="#9CA3AF"
            />

            <Text style={styles.emptyTitle}>
              No Listings Yet
            </Text>

            <Text style={styles.emptyDescription}>
              Your products and services will appear here.
            </Text>

            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push("/create-listing")}
            >
              <Text style={styles.createButtonText}>
                Create Your First Listing
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748B",
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 21,
    fontWeight: "700",
    color: "#111827",
    marginLeft: 12,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
  },
  summary: {
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  summaryCount: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 5,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    flexGrow: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  listingImage: {
    width: "100%",
    height: 190,
    resizeMode: "cover",
  },
  imagePlaceholder: {
    width: "100%",
    height: 150,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  cardContent: {
    padding: 15,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  typeBadge: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  typeText: {
    color: "#1D4ED8",
    fontSize: 11,
    fontWeight: "700",
  },
  availability: {
    fontSize: 11,
    fontWeight: "700",
  },
  available: {
    color: "#16A34A",
  },
  unavailable: {
    color: "#DC2626",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  businessName: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 5,
  },
  price: {
    fontSize: 17,
    fontWeight: "700",
    color: "#2563EB",
    marginTop: 12,
  },
  category: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
  },
  detailsHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 4,
  },
  detailsHintText: {
    fontSize: 12,
    color: "#159B62",
    fontWeight: "600",
  },
  statusSection: {
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  statusHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 9,
  },
  currentStatus: {
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 7,
    marginBottom: 13,
  },
  currentStatusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  activeStatus: {
    backgroundColor: "#DCFCE7",
  },
  soldStatus: {
    backgroundColor: "#DBEAFE",
  },
  unavailableStatus: {
    backgroundColor: "#FEE2E2",
  },
  changeStatusLabel: {
    color: "#64748B",
    fontSize: 12,
    marginBottom: 9,
  },
  statusOptions: {
    flexDirection: "row",
    gap: 7,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
  },
  activeButton: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  selectedActive: {
    backgroundColor: "#DCFCE7",
    borderColor: "#16A34A",
    borderWidth: 2,
  },
  activeButtonText: {
    color: "#15803D",
    fontSize: 11,
    fontWeight: "700",
  },
  soldButton: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  selectedSold: {
    backgroundColor: "#DBEAFE",
    borderColor: "#2563EB",
    borderWidth: 2,
  },
  soldButtonText: {
    color: "#1D4ED8",
    fontSize: 11,
    fontWeight: "700",
  },
  unavailableButton: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  selectedUnavailable: {
    backgroundColor: "#FEE2E2",
    borderColor: "#DC2626",
    borderWidth: 2,
  },
  unavailableButtonText: {
    color: "#B91C1C",
    fontSize: 10,
    fontWeight: "700",
  },
  updatingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 8,
  },
  updatingText: {
    fontSize: 12,
    color: "#64748B",
  },
  actionRow: {
    flexDirection: "row",
    marginHorizontal: 15,
    marginBottom: 15,
    gap: 12,
  },
  editButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 11,
    borderRadius: 9,
    backgroundColor: "#EFF6FF",
    gap: 6,
  },
  editText: {
    color: "#2563EB",
    fontWeight: "600",
  },
  deleteButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 11,
    borderRadius: 9,
    backgroundColor: "#FEF2F2",
    gap: 6,
  },
  deleteText: {
    color: "#DC2626",
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingVertical: 70,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#111827",
    marginTop: 18,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
  },
  createButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 22,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
});
