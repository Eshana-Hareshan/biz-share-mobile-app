
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useIncomingShare } from "expo-sharing";

import {
  LocationData,
  hasValidCoordinates,
} from "@/utils/location";

const PENDING_LOCATION_KEY = "bizshare_pending_business_location";

// Extract coordinates from different Google Maps URL formats.
function extractCoordinates(text: string) {
  const decodedTexts = [text];

  try {
    decodedTexts.push(decodeURIComponent(text));
  } catch {
    // Keep the original text if decoding fails.
  }

  try {
    decodedTexts.push(decodeURIComponent(decodedTexts[1] || text));
  } catch {
    // Ignore decoding errors.
  }

  const patterns = [
    // Google Maps: @6.9271,79.8612
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,

    // Google Maps: !3d6.9271!4d79.8612
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i,

    // Google Maps: ?q=6.9271,79.8612
    /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)[,%2C]+(-?\d+(?:\.\d+)?)/i,

    // Geo URI: geo:6.9271,79.8612
    /geo:(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,

    // Direct coordinates: 6.9271, 79.8612
    /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/,
  ];

  for (const value of decodedTexts) {
    for (const pattern of patterns) {
      const match = value.match(pattern);

      if (!match) continue;

      const latitude = Number(match[1]);
      const longitude = Number(match[2]);

      if (hasValidCoordinates(latitude, longitude)) {
        return {
          latitude,
          longitude,
        };
      }
    }
  }

  return null;
}

// Try to expand shortened Google Maps links.
async function resolveSharedText(text: string): Promise<string> {
  const urls = text.match(/https?:\/\/[^\s]+/gi) || [];

  for (const rawUrl of urls) {
    const url = rawUrl.replace(/[),.;]+$/, "");

    const isShortGoogleMapsLink =
      url.includes("maps.app.goo.gl") ||
      url.includes("goo.gl/maps");

    if (!isShortGoogleMapsLink) continue;

    try {
      console.log("Expanding Google Maps link:", url);

      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
      });

      const finalUrl = response.url || url;
      const responseText = await response.text();

      console.log("Expanded Google Maps URL:", finalUrl);

      return `${text}\n${finalUrl}\n${responseText}`;
    } catch (networkError) {
      console.log(
        "Google Maps link expansion failed:",
        networkError
      );
    }
  }

  return text;
}

export default function HandleShareScreen() {
  const router = useRouter();

  const {
    sharedPayloads,
    isResolving,
    error,
    clearSharedPayloads,
  } = useIncomingShare();

  const [locationText, setLocationText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Read shared information from Google Maps or another app.
  useEffect(() => {
    console.log(
      "GOOGLE MAPS SHARED DATA:",
      JSON.stringify(sharedPayloads, null, 2)
    );

    const rawText = sharedPayloads
      .map((item) => item.value || "")
      .filter(Boolean)
      .join("\n");

    console.log("RAW SHARED LOCATION TEXT:", rawText);

    setLocationText(rawText);
  }, [sharedPayloads]);

  // Save coordinates and return to the business form.
  const handleContinue = async () => {
    if (!locationText.trim()) {
      Alert.alert(
        "No Location Found",
        "Please select a location in Google Maps and share it with BizShare."
      );
      return;
    }

    try {
      setIsProcessing(true);

      console.log("Processing shared location:", locationText);

      // First, check the original shared information.
      let coordinates = extractCoordinates(locationText);

      // If coordinates are missing, try expanding a shortened URL.
      if (!coordinates) {
        console.log("Direct coordinates not found. Trying URL expansion.");

        const expandedText = await resolveSharedText(locationText);

        console.log("EXPANDED SHARED DATA:", expandedText);

        coordinates = extractCoordinates(expandedText);
      }

      if (!coordinates) {
        console.log("COORDINATES NOT FOUND.");

        Alert.alert(
          "Coordinates Not Found",
          "Google Maps did not provide coordinates that BizShare could read. Please try sharing the selected map location again. If the problem continues, send me the terminal output showing GOOGLE MAPS SHARED DATA."
        );

        return;
      }

      console.log("EXTRACTED COORDINATES:", coordinates);

      const location: LocationData = {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        address: "Selected location from Google Maps",
        city: "",
        country: "",
      };

      await AsyncStorage.setItem(
        PENDING_LOCATION_KEY,
        JSON.stringify(location)
      );

      clearSharedPayloads();

      Alert.alert(
        "Location Received",
        `Your selected coordinates have been saved.\n\nLatitude: ${coordinates.latitude}\nLongitude: ${coordinates.longitude}`,
        [
          {
            text: "Continue",
            onPress: async () => {
              const returnRoute = await AsyncStorage.getItem(
                "bizshare_location_return_route"
              );

              if (returnRoute) {
                await AsyncStorage.removeItem(
                  "bizshare_location_return_route"
                );

                router.replace(returnRoute as any);
              } else {
                router.replace("/create-business");
              }
            },
          },
        ]
      );
    } catch (processingError) {
      console.log("Save Shared Location Error:", processingError);

      Alert.alert(
        "Error",
        "Unable to process or save the selected location. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = () => {
    clearSharedPayloads();
    router.replace("/create-business");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          Business Location
        </Text>

        <Text style={styles.subtitle}>
          BizShare received content shared from another app.
          Check the information below before using the location.
        </Text>

        {isResolving || isProcessing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color="#159B62"
            />

            <Text style={styles.loadingText}>
              {isProcessing
                ? "Processing shared location..."
                : "Receiving shared location..."}
            </Text>
          </View>
        ) : (
          <>
            {error ? (
              <Text style={styles.error}>
                {error.message}
              </Text>
            ) : null}

            <View style={styles.locationBox}>
              <Text style={styles.label}>
                Shared Location Information
              </Text>

              <Text style={styles.locationText}>
                {locationText ||
                  "No shared location received yet."}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.continueButton,
                !locationText.trim() && styles.disabledButton,
              ]}
              onPress={handleContinue}
              disabled={!locationText.trim()}
            >
              <Text style={styles.buttonText}>
                Use This Location
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  content: {
    flexGrow: 1,
    padding: 22,
    justifyContent: "center",
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#172B24",
  },

  subtitle: {
    fontSize: 14,
    color: "#888888",
    marginTop: 8,
    marginBottom: 25,
    lineHeight: 21,
  },

  loadingContainer: {
    alignItems: "center",
    marginVertical: 30,
  },

  loadingText: {
    marginTop: 12,
    color: "#526158",
    fontSize: 13,
  },

  locationBox: {
    backgroundColor: "#F5F9F6",
    borderWidth: 1,
    borderColor: "#E1EAE3",
    borderRadius: 13,
    padding: 16,
    minHeight: 130,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#263C32",
    marginBottom: 12,
  },

  locationText: {
    fontSize: 13,
    color: "#526158",
    lineHeight: 21,
  },

  error: {
    color: "#D32F2F",
    marginBottom: 12,
  },

  continueButton: {
    backgroundColor: "#159B62",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 25,
  },

  disabledButton: {
    opacity: 0.5,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  cancelButton: {
    padding: 15,
    alignItems: "center",
    marginTop: 8,
  },

  cancelText: {
    color: "#777777",
    fontSize: 14,
    fontWeight: "600",
  },
});
