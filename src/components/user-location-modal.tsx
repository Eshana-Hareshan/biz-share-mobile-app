import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import MapLocationPickerModal from "@/components/map-location-picker-modal";
import {
  LocationData,
  LocationPreference,
  POPULAR_LOCATIONS,
  formatShortLocation,
} from "@/utils/location";
import {
  getCurrentGPSLocation,
  searchLocationsByQuery,
} from "@/services/location.service";

interface UserLocationModalProps {
  visible: boolean;
  currentLocation: LocationData | null;
  onClose: () => void;
  onSelectLocation: (
    location: LocationData | null,
    preference: LocationPreference | null
  ) => void;
}

export default function UserLocationModal({
  visible,
  currentLocation,
  onClose,
  onSelectLocation,
}: UserLocationModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<LocationData[]>(POPULAR_LOCATIONS);
  const [searching, setSearching] = useState(false);
  const [loadingGPS, setLoadingGPS] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const handleUseGPS = async () => {
    try {
      setLoadingGPS(true);
      setGpsError(null);
      const gpsLocation = await getCurrentGPSLocation();
      onSelectLocation(gpsLocation, "gps");
      onClose();
    } catch (error: any) {
      const msg =
        error.message ||
        "Unable to retrieve your current location. Please select a location manually.";
      setGpsError(msg);
      Alert.alert("Location Access", msg);
    } finally {
      setLoadingGPS(false);
    }
  };

  const handleSearch = async () => {
    try {
      setSearching(true);
      const found = await searchLocationsByQuery(searchQuery);
      setResults(found);
    } catch {
      Alert.alert("Search Error", "Unable to search locations right now.");
    } finally {
      setSearching(false);
    }
  };

  const handlePickManual = (location: LocationData) => {
    onSelectLocation(location, "manual");
    onClose();
  };

  const handleClearLocation = () => {
    onSelectLocation(null, null);
    onClose();
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Select Your Location</Text>
              <Text style={styles.subtitle}>
                Discover nearby businesses, products, and services
              </Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={22} color="#172B24" />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {currentLocation && (
              <View style={styles.currentPill}>
                <Ionicons name="location" size={18} color="#159B62" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.currentLabel}>Selected Location</Text>
                  <Text style={styles.currentValue} numberOfLines={1}>
                    {formatShortLocation(currentLocation)}
                  </Text>
                </View>
                <TouchableOpacity onPress={handleClearLocation}>
                  <Text style={styles.clearText}>Clear</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Quick Location Actions */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.gpsButton}
                onPress={handleUseGPS}
                disabled={loadingGPS}
              >
                {loadingGPS ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="locate" size={18} color="#FFFFFF" />
                )}
                <Text style={styles.gpsButtonText}>
                  {loadingGPS ? "Locating..." : "Use Current GPS"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.mapPickButton}
                onPress={() => setShowMapPicker(true)}
              >
                <Ionicons name="map-outline" size={18} color="#159B62" />
                <Text style={styles.mapPickText}>Pick on Map</Text>
              </TouchableOpacity>
            </View>

            {gpsError && (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color="#B45309"
                />
                <Text style={styles.errorBannerText}>{gpsError}</Text>
              </View>
            )}

            {/* Manual Search */}
            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#6B7280" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search city, area, or address..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                  onSubmitEditing={handleSearch}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery("");
                      setResults(POPULAR_LOCATIONS);
                    }}
                  >
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={styles.searchBtn}
                onPress={handleSearch}
                disabled={searching}
              >
                {searching ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.searchBtnText}>Search</Text>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.listHeading}>
              {searchQuery.trim() ? "Matching Locations" : "Popular Locations"}
            </Text>

            <FlatList
              data={results}
              keyExtractor={(item, index) =>
                `${item.latitude}-${item.longitude}-${index}`
              }
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.locationRow}
                  onPress={() => handlePickManual(item)}
                >
                  <View style={styles.locationIconBox}>
                    <Ionicons
                      name="location-outline"
                      size={19}
                      color="#159B62"
                    />
                  </View>
                  <View style={styles.locationInfo}>
                    <Text style={styles.locationCity}>{item.city}</Text>
                    <Text style={styles.locationAddress} numberOfLines={2}>
                      {item.address}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No locations found. Try searching another city or picking on the
                  map.
                </Text>
              }
            />
          </View>
        </SafeAreaView>
      </Modal>

      <MapLocationPickerModal
        visible={showMapPicker}
        initialLocation={currentLocation}
        title="Choose Your Location"
        onClose={() => setShowMapPicker(false)}
        onConfirm={(loc) => {
          setShowMapPicker(false);
          handlePickManual(loc);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172B24",
  },
  subtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 3,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#F3F6F4",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  currentPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FAF4",
    borderWidth: 1,
    borderColor: "#CBEBD7",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  currentLabel: {
    fontSize: 10,
    color: "#6B7280",
    fontWeight: "600",
  },
  currentValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 2,
  },
  clearText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  gpsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#159B62",
    paddingVertical: 12,
    borderRadius: 12,
  },
  gpsButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  mapPickButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#EAF6EE",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBEBD7",
  },
  mapPickText: {
    color: "#159B62",
    fontSize: 13,
    fontWeight: "700",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: "#92400E",
    lineHeight: 17,
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7F5",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#172B24",
  },
  searchBtn: {
    backgroundColor: "#172B24",
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  listHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6B7280",
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  locationIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F0F7F2",
    alignItems: "center",
    justifyContent: "center",
  },
  locationInfo: {
    flex: 1,
  },
  locationCity: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  locationAddress: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  emptyText: {
    textAlign: "center",
    color: "#6B7280",
    fontSize: 13,
    marginTop: 30,
  },
});
