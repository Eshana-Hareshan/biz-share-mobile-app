
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { getMyBusinesses } from "@/services/firebase/business.service";

interface Business {
  id: string;
  name: string;
  category: string;
  description: string;
  address: string;
  status: string;
  isVerified: boolean;
  logoURL?: string | null;
  coverURL?: string | null;
}

export default function MyBusinessesScreen() {
  const router = useRouter();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBusinesses = async () => {
    try {
      const data = await getMyBusinesses();
      setBusinesses(data as Business[]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load your businesses."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadBusinesses();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadBusinesses();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "#159B62";
      case "REJECTED":
        return "#DC2626";
      default:
        return "#D97706";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "Approved";
      case "REJECTED":
        return "Rejected";
      default:
        return "Pending Approval";
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Businesses</Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/create-business")}
        >
          <Ionicons name="add" size={25} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#159B62" />
          <Text style={styles.loadingText}>Loading businesses...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["#159B62"]}
            />
          }
        >
          <Text style={styles.subtitle}>
            Manage the businesses you have created on BizShare.
          </Text>

          {businesses.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="storefront-outline"
                  size={42}
                  color="#159B62"
                />
              </View>

              <Text style={styles.emptyTitle}>No Businesses Yet</Text>

              <Text style={styles.emptyDescription}>
                Create your first business and start sharing it with
                the BizShare community.
              </Text>

              <TouchableOpacity
                style={styles.createButton}
                onPress={() => router.push("/create-business")}
              >
                <Text style={styles.createButtonText}>
                  Create Business
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.countText}>
                {businesses.length}{" "}
                {businesses.length === 1 ? "Business" : "Businesses"}
              </Text>

              {businesses.map((business) => (
                <TouchableOpacity
                  key={business.id}
                  style={styles.businessCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: "/business-details",
                      params: { id: business.id },
                    })
                  }
                >
                  <View style={styles.cardTop}>
                    {/* Business Logo */}
                    <View style={styles.businessIcon}>
                      {business.logoURL ? (
                        <Image
                          source={{ uri: business.logoURL }}
                          style={styles.businessLogo}
                        />
                      ) : (
                        <Ionicons
                          name="storefront-outline"
                          size={26}
                          color="#159B62"
                        />
                      )}
                    </View>

                    <View style={styles.businessInfo}>
                      <Text
                        style={styles.businessName}
                        numberOfLines={1}
                      >
                        {business.name}
                      </Text>

                      <Text style={styles.category}>
                        {business.category}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color="#9CA3AF"
                    />
                  </View>

                  <Text style={styles.description} numberOfLines={2}>
                    {business.description}
                  </Text>

                  <View style={styles.addressRow}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color="#6B7280"
                    />

                    <Text style={styles.address}>
                      {business.address}
                    </Text>
                  </View>

                  <View style={styles.cardBottom}>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            getStatusColor(business.status) + "18",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: getStatusColor(
                              business.status
                            ),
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

                    {business.isVerified && (
                      <Ionicons
                        name="checkmark-circle"
                        size={21}
                        color="#159B62"
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#111827",
  },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#159B62",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 21,
    marginBottom: 22,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 14,
  },
  countText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 14,
  },
  businessCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  businessIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#E8F7EF",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  businessLogo: {
    width: "100%",
    height: "100%",
    borderRadius: 14,
    resizeMode: "cover",
  },
  businessInfo: {
    flex: 1,
    marginLeft: 13,
  },
  businessName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  category: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#4B5563",
    marginBottom: 12,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  address: {
    fontSize: 13,
    color: "#6B7280",
    marginLeft: 5,
    flex: 1,
  },
  cardBottom: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    marginTop: 25,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E8F7EF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 22,
  },
  createButton: {
    backgroundColor: "#159B62",
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 10,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
