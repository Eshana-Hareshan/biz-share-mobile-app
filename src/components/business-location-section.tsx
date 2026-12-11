
import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

import {
  LocationData,
  hasValidCoordinates,
} from "@/utils/location";

interface BusinessLocationSectionProps {
  location: LocationData | null;
  onChangeLocation: (location: LocationData | null) => void;
}

export default function BusinessLocationSection({
  location,
  onChangeLocation,
}: BusinessLocationSectionProps) {
  const [loading, setLoading] = useState(false);

  // Get the phone's current GPS location.
  const handleGetCurrentLocation = async () => {
    try {
      setLoading(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location Permission Required",
          "Please allow BizShare to access your device location."
        );
        return;
      }

      const enabled = await Location.hasServicesEnabledAsync();

      if (!enabled) {
        Alert.alert(
          "GPS Disabled",
          "Please turn on your phone's location services and try again."
        );
        return;
      }

      const currentPosition =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const latitude = currentPosition.coords.latitude;
      const longitude = currentPosition.coords.longitude;

      if (!hasValidCoordinates(latitude, longitude)) {
        throw new Error("Unable to get valid GPS coordinates.");
      }

      // Get a readable address from the coordinates.
      let readableAddress = "Current GPS Location";
      let city = "";
      let country = "";

      try {
        const results = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        if (results.length > 0) {
          const result = results[0];

          readableAddress = [
            result.name,
            result.street,
            result.subregion,
            result.city,
          ]
            .filter(Boolean)
            .filter(
              (value, index, array) =>
                array.indexOf(value) === index
            )
            .join(", ") || "Current GPS Location";

          city = result.city || result.subregion || "";
          country = result.country || "";
        }
      } catch (geocodeError) {
        console.log("Reverse Geocoding Error:", geocodeError);
      }

      const newLocation: LocationData = {
        latitude,
        longitude,
        address: readableAddress,
        city,
        country,
      };

      onChangeLocation(newLocation);

      Alert.alert(
        "Location Selected",
        `Your current location has been selected successfully.\n\nLatitude: ${latitude.toFixed(6)}\nLongitude: ${longitude.toFixed(6)}`
      );
    } catch (error: any) {
      console.log("Get GPS Location Error:", error);

      Alert.alert(
        "Location Error",
        error.message ||
          "Unable to get your current location. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Remove the selected location.
  const handleRemoveLocation = () => {
    Alert.alert(
      "Remove Location",
      "Are you sure you want to remove the selected business location?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => onChangeLocation(null),
        },
      ]
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>
          Business Location (Optional)
        </Text>

        <Text style={styles.optionalTag}>
          Optional
        </Text>
      </View>

      <Text style={styles.helperText}>
        Use your phone's GPS to select your current business
        location. This helps nearby customers discover your business.
      </Text>

      {location ? (
        <View style={styles.selectedCard}>
          <View style={styles.selectedHeader}>
            <Ionicons
              name="checkmark-circle"
              size={22}
              color="#159B62"
            />

            <Text style={styles.selectedTitle}>
              Location Selected
            </Text>
          </View>

          <View style={styles.addressRow}>
            <Ionicons
              name="location"
              size={17}
              color="#159B62"
            />

            <Text style={styles.addressText}>
              {location.address || "Current GPS Location"}
            </Text>
          </View>

          <Text style={styles.coordinates}>
            Latitude: {location.latitude.toFixed(6)}
            {"\n"}
            Longitude: {location.longitude.toFixed(6)}
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.gpsButton}
              onPress={handleGetCurrentLocation}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#159B62"
                />
              ) : (
                <>
                  <Ionicons
                    name="navigate-outline"
                    size={17}
                    color="#159B62"
                  />

                  <Text style={styles.gpsButtonText}>
                    Update GPS
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.removeButton}
              onPress={handleRemoveLocation}
              disabled={loading}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color="#DC2626"
              />

              <Text style={styles.removeButtonText}>
                Remove
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <TouchableOpacity
            style={styles.gpsMainButton}
            activeOpacity={0.8}
            onPress={handleGetCurrentLocation}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons
                  name="navigate"
                  size={20}
                  color="#FFFFFF"
                />

                <Text style={styles.gpsMainButtonText}>
                  Use Current GPS Location
                </Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.note}>
            Your location is optional. You can add it now or later.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#263C32",
  },

  optionalTag: {
    fontSize: 11,
    fontWeight: "600",
    color: "#159B62",
    backgroundColor: "#EAF6EE",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },

  helperText: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 10,
    lineHeight: 18,
  },

  emptyCard: {
    backgroundColor: "#FAFCFA",
    borderWidth: 1,
    borderColor: "#E5EAE6",
    borderRadius: 12,
    padding: 14,
  },

  gpsMainButton: {
    backgroundColor: "#159B62",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  gpsMainButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  note: {
    color: "#888888",
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },

  selectedCard: {
    borderWidth: 1,
    borderColor: "#CBEBD7",
    borderRadius: 12,
    backgroundColor: "#F7FCF8",
    padding: 14,
  },

  selectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },

  selectedTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#159B62",
  },

  addressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },

  addressText: {
    flex: 1,
    fontSize: 13,
    color: "#263C32",
    lineHeight: 19,
  },

  coordinates: {
    fontSize: 11,
    color: "#777777",
    lineHeight: 18,
    marginTop: 10,
    marginLeft: 24,
  },

  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },

  gpsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EAF6EE",
    paddingVertical: 10,
    borderRadius: 9,
  },

  gpsButtonText: {
    color: "#159B62",
    fontSize: 12,
    fontWeight: "700",
  },

  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
  },

  removeButtonText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700",
  },
});
