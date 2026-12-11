
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";

import { db } from "@/services/firebase/config";
import {
  updateBusiness,
  BusinessData,
} from "@/services/firebase/business.service";

import BusinessLocationSection from "@/components/business-location-section";
import { LocationData, hasValidCoordinates } from "@/utils/location";

const categories = [
  "Food & Beverages",
  "Clothing & Fashion",
  "Beauty & Personal Care",
  "Electronics",
  "Education",
  "Health & Wellness",
  "Home & Living",
  "Technology",
  "Automotive",
  "Agriculture",
  "Other",
];

const EDIT_DRAFT_KEY = "bizshare_edit_business_draft";
const PENDING_LOCATION_KEY = "bizshare_pending_business_location";
const LOCATION_RETURN_ROUTE_KEY = "bizshare_location_return_route";

interface EditBusinessDraft {
  id: string;
  name: string;
  category: string;
  description: string;
  phoneNumber: string;
  whatsappNumber: string;
  address: string;
}

export default function EditBusinessScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [address, setAddress] = useState("");
  const [mapLocation, setMapLocation] = useState<LocationData | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openingMaps, setOpeningMaps] = useState(false);

  // Restore the edit form and pending location after returning from Google Maps.
  useEffect(() => {
    const loadBusiness = async () => {
      try {
        if (!id || Array.isArray(id)) {
          throw new Error("Invalid business ID.");
        }

        const businessRef = doc(db, "businesses", id);
        const businessSnapshot = await getDoc(businessRef);

        if (!businessSnapshot.exists()) {
          throw new Error("Business not found.");
        }

        const data = businessSnapshot.data();

        setName(data.name || "");
        setCategory(data.category || "");
        setDescription(data.description || "");
        setPhoneNumber(data.phoneNumber || "");
        setWhatsappNumber(data.whatsappNumber || "");
        setAddress(data.address || "");

        let existingLocation: LocationData | null = null;

        if (
          data.location &&
          hasValidCoordinates(
            data.location.latitude,
            data.location.longitude
          )
        ) {
          existingLocation = data.location as LocationData;
        } else if (
          hasValidCoordinates(data.latitude, data.longitude)
        ) {
          existingLocation = {
            latitude: data.latitude,
            longitude: data.longitude,
            address: data.address || "Pinned Location",
            city: "",
            country: "",
          };
        }

        setMapLocation(existingLocation);

        // Restore the form draft if the user returned from Google Maps.
        const savedDraft = await AsyncStorage.getItem(EDIT_DRAFT_KEY);

        if (savedDraft) {
          const draft: EditBusinessDraft = JSON.parse(savedDraft);

          if (draft.id === id) {
            setName(draft.name);
            setCategory(draft.category);
            setDescription(draft.description);
            setPhoneNumber(draft.phoneNumber);
            setWhatsappNumber(draft.whatsappNumber);
            setAddress(draft.address);
          }
        }

        // Apply newly received coordinates, if available.
        const pendingLocation = await AsyncStorage.getItem(
          PENDING_LOCATION_KEY
        );

        if (pendingLocation) {
          const location: LocationData = JSON.parse(pendingLocation);

          if (
            hasValidCoordinates(
              location.latitude,
              location.longitude
            )
          ) {
            setMapLocation(location);

            Alert.alert(
              "Location Updated",
              `New coordinates received.\n\nLatitude: ${location.latitude}\nLongitude: ${location.longitude}`
            );
          }

          await AsyncStorage.removeItem(PENDING_LOCATION_KEY);
        }
      } catch (error: any) {
        console.log("Load Business Error:", error);

        Alert.alert(
          "Error",
          error.message || "Unable to load business."
        );
      } finally {
        setLoading(false);
      }
    };

    loadBusiness();
  }, [id]);

  // Save the current form before opening Google Maps.
  const saveEditDraft = async () => {
    if (!id || Array.isArray(id)) {
      throw new Error("Invalid business ID.");
    }

    const draft: EditBusinessDraft = {
      id,
      name,
      category,
      description,
      phoneNumber,
      whatsappNumber,
      address,
    };

    await AsyncStorage.setItem(
      EDIT_DRAFT_KEY,
      JSON.stringify(draft)
    );
  };

  // Open Google Maps to select or change the business location.
  const handleSelectMap = async () => {
    if (!address.trim()) {
      Alert.alert(
        "Business Address Required",
        "Please enter the business address before selecting a map location."
      );
      return;
    }

    try {
      setOpeningMaps(true);

      await saveEditDraft();

      if (!id || Array.isArray(id)) {
        throw new Error("Invalid business ID.");
      }

      const returnRoute = `/edit-business?id=${encodeURIComponent(id)}`;

      await AsyncStorage.setItem(
        LOCATION_RETURN_ROUTE_KEY,
        returnRoute
      );

      let searchQuery = address.trim();

      // If a location already exists, open Google Maps using its coordinates.
      if (
        mapLocation &&
        hasValidCoordinates(
          mapLocation.latitude,
          mapLocation.longitude
        )
      ) {
        searchQuery = `${mapLocation.latitude},${mapLocation.longitude}`;
      }

      const mapsUrl =
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;

      const supported = await Linking.canOpenURL(mapsUrl);

      if (!supported) {
        await Linking.openURL(mapsUrl);
      } else {
        await Linking.openURL(mapsUrl);
      }
    } catch (error: any) {
      console.log("Open Google Maps Error:", error);

      Alert.alert(
        "Unable to Open Maps",
        error.message || "Could not open Google Maps. Please try again."
      );
    } finally {
      setOpeningMaps(false);
    }
  };

  // Save business changes to Firebase.
  const handleUpdateBusiness = async () => {
    if (
      !name.trim() ||
      !category ||
      !description.trim() ||
      !phoneNumber.trim() ||
      !address.trim()
    ) {
      Alert.alert(
        "Missing Information",
        "Please fill in all required fields."
      );
      return;
    }

    const phoneRegex = /^\+?[0-9]{9,15}$/;

    if (!phoneRegex.test(phoneNumber.trim())) {
      Alert.alert("Invalid Phone", "Enter a valid phone number.");
      return;
    }

    if (
      whatsappNumber.trim() &&
      !phoneRegex.test(whatsappNumber.trim())
    ) {
      Alert.alert("Invalid WhatsApp", "Enter a valid WhatsApp number.");
      return;
    }

    if (!id || Array.isArray(id)) {
      Alert.alert("Error", "Invalid business ID.");
      return;
    }

    try {
      setSaving(true);

      const businessData: BusinessData = {
        name: name.trim(),
        category,
        description: description.trim(),
        phoneNumber: phoneNumber.trim(),
        whatsappNumber: whatsappNumber.trim(),
        address: address.trim(),
        location: mapLocation,
        latitude: mapLocation?.latitude ?? null,
        longitude: mapLocation?.longitude ?? null,
      };

      await updateBusiness(id, businessData);

      await AsyncStorage.removeItem(EDIT_DRAFT_KEY);
      await AsyncStorage.removeItem(LOCATION_RETURN_ROUTE_KEY);
      await AsyncStorage.removeItem(PENDING_LOCATION_KEY);

      Alert.alert(
        "Business Updated",
        "Your business information has been updated successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.log("Update Business Error:", error);

      Alert.alert(
        "Update Failed",
        error.message || "Unable to update business."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#159B62" />
        <Text style={styles.loadingText}>Loading business...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.title}>Edit Business</Text>

        <Text style={styles.subtitle}>
          Update your business information.
        </Text>

        <Text style={styles.label}>Business Name *</Text>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Enter business name"
        />

        <Text style={styles.label}>Category *</Text>

        <View style={styles.categoryContainer}>
          {categories.map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.categoryButton,
                category === item && styles.selectedCategory,
              ]}
              onPress={() => setCategory(item)}
            >
              <Text
                style={[
                  styles.categoryText,
                  category === item && styles.selectedCategoryText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Description *</Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Describe your business"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Phone Number *</Text>

        <TextInput
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          placeholder="Enter phone number"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>WhatsApp Number</Text>

        <TextInput
          style={styles.input}
          value={whatsappNumber}
          onChangeText={setWhatsappNumber}
          placeholder="Enter WhatsApp number"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Business Address *</Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          value={address}
          onChangeText={setAddress}
          placeholder="Enter business address"
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />

        <BusinessLocationSection
          location={mapLocation}
          address={address}
          onSelectMap={handleSelectMap}
          onChangeLocation={setMapLocation}
        />

        {openingMaps && (
          <View style={styles.mapsLoading}>
            <ActivityIndicator color="#159B62" />
            <Text style={styles.loadingText}>
              Opening Google Maps...
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleUpdateBusiness}
          disabled={saving || openingMaps}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              Save Changes
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#172B4D",
  },

  subtitle: {
    fontSize: 14,
    color: "#718096",
    marginTop: 6,
    marginBottom: 25,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#263238",
    marginBottom: 8,
    marginTop: 16,
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: "#263238",
  },

  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },

  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  categoryButton: {
    borderWidth: 1,
    borderColor: "#D8E2DC",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: "#FFFFFF",
  },

  selectedCategory: {
    backgroundColor: "#159B62",
    borderColor: "#159B62",
  },

  categoryText: {
    color: "#52616B",
    fontSize: 12,
  },

  selectedCategoryText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },

  mapsLoading: {
    alignItems: "center",
    marginTop: 15,
  },

  saveButton: {
    backgroundColor: "#159B62",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 30,
  },

  disabledButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F7F9FC",
  },

  loadingText: {
    marginTop: 12,
    color: "#718096",
  },
});
