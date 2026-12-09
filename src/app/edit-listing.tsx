
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import {
  getListingById,
  updateListing,
  uploadListingImage,
  ListingData,
} from "@/services/firebase/listing.service";

import { getMyBusinesses } from "@/services/firebase/business.service";

export default function EditListingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [businessId, setBusinessId] = useState("");
  const [businesses, setBusinesses] = useState<any[]>([]);

  const [type, setType] = useState<"PRODUCT" | "SERVICE">("PRODUCT");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [availability, setAvailability] = useState<
    "AVAILABLE" | "UNAVAILABLE"
  >("AVAILABLE");

  const [imageURL, setImageURL] = useState<string | null>(null);
  const [newImageUri, setNewImageUri] = useState<string | null>(null);

  useEffect(() => {
    loadListing();
  }, [id]);

  const loadListing = async () => {
    try {
      setLoading(true);

      if (!id || typeof id !== "string") {
        throw new Error("Invalid listing ID.");
      }

      const [listing, businessData] = await Promise.all([
        getListingById(id),
        getMyBusinesses(),
      ]);

      const approvedBusinesses = businessData.filter(
        (business: any) => business.status === "APPROVED"
      );

      setBusinesses(approvedBusinesses);

      setBusinessId(listing.businessId || "");
      setType(listing.type || "PRODUCT");
      setTitle(listing.title || "");
      setCategory(listing.category || "");
      setDescription(listing.description || "");
      setPrice(String(listing.price ?? ""));
      setAvailability(listing.availability || "AVAILABLE");
      setImageURL(listing.imageURL || null);

    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load listing."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow photo library access to select an image."
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.7,
        });

      if (!result.canceled && result.assets.length > 0) {
        setNewImageUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert("Error", "Unable to select image.");
    }
  };

  const handleSave = async () => {
    if (!businessId) {
      Alert.alert("Error", "Please select a business.");
      return;
    }

    if (!title.trim()) {
      Alert.alert("Required", "Please enter a listing title.");
      return;
    }

    if (!category.trim()) {
      Alert.alert("Required", "Please enter a category.");
      return;
    }

    if (!description.trim()) {
      Alert.alert("Required", "Please enter a description.");
      return;
    }

    const numericPrice = Number(price);

    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      Alert.alert("Invalid Price", "Please enter a valid price.");
      return;
    }

    try {
      setSaving(true);

      const listingData: ListingData = {
        businessId,
        type,
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        price: numericPrice,
        availability,
      };

      await updateListing(id as string, listingData);

      if (newImageUri) {
        await uploadListingImage(id as string, newImageUri);
      }

      Alert.alert(
        "Success",
        "Your listing has been updated successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Update Failed",
        error.message || "Unable to update listing."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#159B62" />
        <Text style={styles.loadingText}>Loading listing...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={25} color="#172B24" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Edit Listing</Text>

        <View style={{ width: 25 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.sectionTitle}>Listing Image</Text>

        <TouchableOpacity
          style={styles.imageContainer}
          onPress={selectImage}
          activeOpacity={0.8}
        >
          {newImageUri || imageURL ? (
            <Image
              source={{ uri: newImageUri || imageURL || "" }}
              style={styles.previewImage}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="camera-outline"
                size={40}
                color="#159B62"
              />
              <Text style={styles.imagePlaceholderText}>
                Add Listing Image
              </Text>
            </View>
          )}

          <View style={styles.imageEditIcon}>
            <Ionicons name="camera" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <Text style={styles.label}>Business</Text>

        <View style={styles.businessContainer}>
          {businesses.map((business) => (
            <TouchableOpacity
              key={business.id}
              style={[
                styles.businessOption,
                businessId === business.id &&
                  styles.selectedOption,
              ]}
              onPress={() => setBusinessId(business.id)}
            >
              <Text
                style={[
                  styles.businessText,
                  businessId === business.id &&
                    styles.selectedText,
                ]}
              >
                {business.name}
              </Text>

              {businessId === business.id && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="#159B62"
                />
              )}
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Listing Type</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "PRODUCT" && styles.activeButton,
            ]}
            onPress={() => setType("PRODUCT")}
          >
            <Text
              style={[
                styles.buttonText,
                type === "PRODUCT" && styles.activeButtonText,
              ]}
            >
              Product
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "SERVICE" && styles.activeButton,
            ]}
            onPress={() => setType("SERVICE")}
          >
            <Text
              style={[
                styles.buttonText,
                type === "SERVICE" && styles.activeButtonText,
              ]}
            >
              Service
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter product or service name"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Category</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter category"
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.descriptionInput]}
          placeholder="Describe your product or service"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <Text style={styles.label}>Price (LKR)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter price"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Availability</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              availability === "AVAILABLE" && styles.activeButton,
            ]}
            onPress={() => setAvailability("AVAILABLE")}
          >
            <Text
              style={[
                styles.buttonText,
                availability === "AVAILABLE" &&
                  styles.activeButtonText,
              ]}
            >
              Available
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              availability === "UNAVAILABLE" && styles.activeButton,
            ]}
            onPress={() => setAvailability("UNAVAILABLE")}
          >
            <Text
              style={[
                styles.buttonText,
                availability === "UNAVAILABLE" &&
                  styles.activeButtonText,
              ]}
            >
              Unavailable
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              Save Changes
            </Text>
          )}
        </TouchableOpacity>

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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 12,
    color: "#888888",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172B24",
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 12,
  },
  imageContainer: {
    height: 190,
    borderRadius: 15,
    overflow: "hidden",
    backgroundColor: "#EAF6EE",
    marginBottom: 22,
    position: "relative",
  },
  previewImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  imagePlaceholderText: {
    color: "#159B62",
    marginTop: 8,
    fontWeight: "600",
  },
  imageEditIcon: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: "#159B62",
    justifyContent: "center",
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 9,
    marginTop: 15,
  },
  businessContainer: {
    gap: 9,
  },
  businessOption: {
    padding: 14,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectedOption: {
    borderColor: "#159B62",
    backgroundColor: "#EAF6EE",
  },
  businessText: {
    color: "#444444",
    fontSize: 13,
  },
  selectedText: {
    color: "#159B62",
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    alignItems: "center",
  },
  activeButton: {
    backgroundColor: "#EAF6EE",
    borderColor: "#159B62",
  },
  buttonText: {
    color: "#666666",
    fontWeight: "600",
  },
  activeButtonText: {
    color: "#159B62",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: "#172B24",
    backgroundColor: "#FFFFFF",
  },
  descriptionInput: {
    height: 110,
  },
  saveButton: {
    backgroundColor: "#159B62",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 28,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
