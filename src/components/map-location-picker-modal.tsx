
import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  FlatList,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  DEFAULT_MAP_REGION,
  LocationData,
  hasValidCoordinates,
} from "@/utils/location";

import {
  getCurrentGPSLocation,
  searchLocationsByQuery,
} from "@/services/location.service";

interface MapLocationPickerModalProps {
  visible: boolean;
  initialLocation?: LocationData | null;
  title?: string;
  onClose: () => void;
  onConfirm: (location: LocationData) => void;
}

export default function MapLocationPickerModal({
  visible,
  initialLocation,
  title = "Select Business Location",
  onClose,
  onConfirm,
}: MapLocationPickerModalProps) {
  const [selectedLocation, setSelectedLocation] =
    useState<LocationData>({
      latitude: DEFAULT_MAP_REGION.latitude,
      longitude: DEFAULT_MAP_REGION.longitude,
      address: "Colombo, Sri Lanka",
      city: "Colombo",
      country: "Sri Lanka",
    });

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);

  const [searching, setSearching] = useState(false);
  const [loadingGPS, setLoadingGPS] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (!visible) return;

    if (
      initialLocation &&
      hasValidCoordinates(
        initialLocation.latitude,
        initialLocation.longitude
      )
    ) {
      setSelectedLocation(initialLocation);
    } else {
      setSelectedLocation({
        latitude: DEFAULT_MAP_REGION.latitude,
        longitude: DEFAULT_MAP_REGION.longitude,
        address: "Colombo, Sri Lanka",
        city: "Colombo",
        country: "Sri Lanka",
      });
    }

    setSearchQuery("");
    setSearchResults([]);
    setShowResults(false);
  }, [
    visible,
    initialLocation?.latitude,
    initialLocation?.longitude,
  ]);

  // Search for a location
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert(
        "Search Required",
        "Please enter a city, area, or address."
      );
      return;
    }

    try {
      setSearching(true);
      setShowResults(true);

      const results = await searchLocationsByQuery(
        searchQuery.trim()
      );

      setSearchResults(results);
    } catch {
      Alert.alert(
        "Search Error",
        "Unable to search locations right now."
      );
    } finally {
      setSearching(false);
    }
  };

  // Select a search result
  const handlePickSearchResult = (item: LocationData) => {
    setSelectedLocation(item);
    setShowResults(false);
  };

  // Get current GPS location
  const handleUseCurrentLocation = async () => {
    try {
      setLoadingGPS(true);
      setShowResults(false);

      const gpsLocation = await getCurrentGPSLocation();

      setSelectedLocation(gpsLocation);
    } catch (error: any) {
      Alert.alert(
        "Location Unavailable",
        error.message ||
          "Could not get your current location. Please try searching for a place."
      );
    } finally {
      setLoadingGPS(false);
    }
  };

  // Confirm selected location
  const handleConfirm = () => {
    if (
      !hasValidCoordinates(
        selectedLocation.latitude,
        selectedLocation.longitude
      )
    ) {
      Alert.alert(
        "Invalid Location",
        "Please select a valid location before continuing."
      );
      return;
    }

    onConfirm(selectedLocation);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={onClose}
          >
            <Ionicons
              name="close"
              size={23}
              color="#172B24"
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            {title}
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.content}>
          {/* Information */}
          <View style={styles.infoCard}>
            <Ionicons
              name="location-outline"
              size={23}
              color="#159B62"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Select Your Business Location
              </Text>

              <Text style={styles.infoDescription}>
                Search for your business address or use your
                current GPS location.
              </Text>
            </View>
          </View>

          {/* Search */}
          <Text style={styles.sectionTitle}>
            Search Location
          </Text>

          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={19}
                color="#6B7280"
              />

              <TextInput
                style={styles.searchInput}
                placeholder="Enter city, area, or address..."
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
                    setSearchResults([]);
                    setShowResults(false);
                  }}
                >
                  <Ionicons
                    name="close-circle"
                    size={19}
                    color="#9CA3AF"
                  />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.searchButton}
              onPress={handleSearch}
              disabled={searching}
            >
              {searching ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text style={styles.searchButtonText}>
                  Search
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Current GPS Location */}
          <TouchableOpacity
            style={styles.gpsButton}
            onPress={handleUseCurrentLocation}
            disabled={loadingGPS}
          >
            {loadingGPS ? (
              <ActivityIndicator
                size="small"
                color="#159B62"
              />
            ) : (
              <Ionicons
                name="locate-outline"
                size={20}
                color="#159B62"
              />
            )}

            <Text style={styles.gpsButtonText}>
              {loadingGPS
                ? "Getting current location..."
                : "Use Current Location"}
            </Text>
          </TouchableOpacity>

          {/* Search Results */}
          {showResults && (
            <View style={styles.resultsSection}>
              <View style={styles.resultsHeader}>
                <Text style={styles.resultsTitle}>
                  Search Results ({searchResults.length})
                </Text>

                <TouchableOpacity
                  onPress={() => setShowResults(false)}
                >
                  <Text style={styles.hideResultsText}>
                    Hide
                  </Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={searchResults}
                keyExtractor={(item, index) =>
                  `${item.latitude}-${item.longitude}-${index}`
                }
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.resultRow}
                    onPress={() =>
                      handlePickSearchResult(item)
                    }
                  >
                    <Ionicons
                      name="location-outline"
                      size={21}
                      color="#159B62"
                    />

                    <View style={styles.resultInfo}>
                      <Text style={styles.resultCity}>
                        {item.city || "Selected Area"}
                      </Text>

                      <Text
                        style={styles.resultAddress}
                        numberOfLines={2}
                      >
                        {item.address}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  searching ? null : (
                    <Text style={styles.emptyResults}>
                      No locations found. Try another search.
                    </Text>
                  )
                }
              />
            </View>
          )}

          {/* Selected Location */}
          <View style={styles.selectedSection}>
            <Text style={styles.sectionTitle}>
              Selected Location
            </Text>

            <View style={styles.selectedCard}>
              <View style={styles.selectedIcon}>
                <Ionicons
                  name="location"
                  size={24}
                  color="#159B62"
                />
              </View>

              <View style={styles.selectedInfo}>
                <Text style={styles.selectedAddress}>
                  {selectedLocation.address}
                </Text>

                <Text style={styles.selectedMeta}>
                  {[selectedLocation.city, selectedLocation.country]
                    .filter(Boolean)
                    .join(", ")}
                </Text>

                <Text style={styles.coordinates}>
                  Latitude: {selectedLocation.latitude.toFixed(6)}
                </Text>

                <Text style={styles.coordinates}>
                  Longitude: {selectedLocation.longitude.toFixed(6)}
                </Text>
              </View>
            </View>
          </View>

          {/* Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirm}
            >
              <Ionicons
                name="checkmark-circle"
                size={20}
                color="#FFFFFF"
              />

              <Text style={styles.confirmText}>
                Confirm Location
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#F3F6F4",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172B24",
  },
  headerSpacer: {
    width: 38,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#EAF6EE",
    padding: 15,
    borderRadius: 13,
    marginBottom: 22,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#173D2C",
  },
  infoDescription: {
    fontSize: 12,
    color: "#668071",
    lineHeight: 19,
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#172B24",
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
  },
  searchBox: {
    flex: 1,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7F5",
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#172B24",
  },
  searchButton: {
    backgroundColor: "#159B62",
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 75,
  },
  searchButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  gpsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: "#EAF6EE",
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 12,
  },
  gpsButtonText: {
    color: "#159B62",
    fontSize: 13,
    fontWeight: "700",
  },
  resultsSection: {
    flex: 1,
    marginTop: 20,
    minHeight: 100,
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  resultsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  hideResultsText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#159B62",
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  resultInfo: {
    flex: 1,
  },
  resultCity: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  resultAddress: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 3,
  },
  emptyResults: {
    textAlign: "center",
    color: "#6B7280",
    fontSize: 13,
    marginTop: 25,
  },
  selectedSection: {
    marginTop: 22,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F7FAF8",
    borderWidth: 1,
    borderColor: "#E5ECE7",
    borderRadius: 13,
    padding: 14,
    gap: 12,
  },
  selectedIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EAF6EE",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedInfo: {
    flex: 1,
  },
  selectedAddress: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
    lineHeight: 20,
  },
  selectedMeta: {
    fontSize: 12,
    color: "#159B62",
    marginTop: 4,
  },
  coordinates: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },
  footer: {
    marginTop: "auto",
    paddingTop: 20,
    gap: 10,
  },
  confirmButton: {
    backgroundColor: "#159B62",
    borderRadius: 12,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "600",
  },
});
