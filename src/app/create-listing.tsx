
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { getMyBusinesses } from "@/services/firebase/business.service";
import {
  createListing,
  uploadListingImage,
} from "@/services/firebase/listing.service";

interface Business {
  id: string;
  name: string;
  status: string;
}

export default function CreateListingScreen() {
  const router = useRouter();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [type, setType] = useState<"PRODUCT" | "SERVICE">("PRODUCT");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [availability, setAvailability] = useState<
    "AVAILABLE" | "UNAVAILABLE"
  >("AVAILABLE");

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    try {
      const data = await getMyBusinesses();

      const approvedBusinesses = (data as Business[]).filter(
        (business) => business.status === "APPROVED"
      );

      setBusinesses(approvedBusinesses);

      if (approvedBusinesses.length > 0) {
        setBusinessId(approvedBusinesses[0].id);
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Unable to load your businesses."
      );
    } finally {
      setLoadingBusinesses(false);
    }
  };

  const handleChooseImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow BizShare to access your photos."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error: any) {
      Alert.alert(
        "Image Error",
        error.message || "Unable to select image."
      );
    }
  };

  const handleCreateListing = async () => {
    if (!businessId) {
      Alert.alert("Required", "Please select a business.");
      return;
    }

    if (!title.trim()) {
      Alert.alert("Required", "Please enter a title.");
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

    if (!price.trim() || isNaN(Number(price)) || Number(price) < 0) {
      Alert.alert("Invalid Price", "Please enter a valid price.");
      return;
    }

    try {
      setSaving(true);

      const listingId = await createListing({
        businessId,
        type,
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        price: Number(price),
        availability,
      });

      if (selectedImage) {
        await uploadListingImage(listingId, selectedImage);
      }

      Alert.alert(
        "Success",
        "Your listing has been created successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Creation Failed",
        error.message || "Unable to create listing."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={23} color="#172B24" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Add Product or Service</Text>

        <View style={styles.headerSpace} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Create a Listing</Text>

        <Text style={styles.subheading}>
          Show customers what your business offers.
        </Text>

        {/* Business Selection */}
        <Text style={styles.label}>Select Business *</Text>

        {loadingBusinesses ? (
          <ActivityIndicator color="#159B62" />
        ) : businesses.length === 0 ? (
          <View style={styles.warningCard}>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color="#D97706"
            />
            <Text style={styles.warningText}>
              You need an approved business before creating a listing.
            </Text>

            <TouchableOpacity
              onPress={() => router.push("/my-businesses")}
            >
              <Text style={styles.warningLink}>View My Businesses</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.businessOptions}>
            {businesses.map((business) => (
              <TouchableOpacity
                key={business.id}
                style={[
                  styles.businessOption,
                  businessId === business.id &&
                    styles.selectedBusiness,
                ]}
                onPress={() => setBusinessId(business.id)}
              >
                <Ionicons
                  name={
                    businessId === business.id
                      ? "radio-button-on"
                      : "radio-button-off"
                  }
                  size={20}
                  color="#159B62"
                />
                <Text style={styles.businessOptionText}>
                  {business.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Listing Type */}
        <Text style={styles.label}>Listing Type *</Text>

        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "PRODUCT" && styles.selectedType,
            ]}
            onPress={() => setType("PRODUCT")}
          >
            <Ionicons
              name="cube-outline"
              size={20}
              color={type === "PRODUCT" ? "#FFFFFF" : "#159B62"}
            />
            <Text
              style={[
                styles.typeText,
                type === "PRODUCT" && styles.selectedTypeText,
              ]}
            >
              Product
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "SERVICE" && styles.selectedType,
            ]}
            onPress={() => setType("SERVICE")}
          >
            <Ionicons
              name="construct-outline"
              size={20}
              color={type === "SERVICE" ? "#FFFFFF" : "#159B62"}
            />
            <Text
              style={[
                styles.typeText,
                type === "SERVICE" && styles.selectedTypeText,
              ]}
            >
              Service
            </Text>
          </TouchableOpacity>
        </View>

        {/* Title */}
        <Text style={styles.label}>Title *</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter product or service name"
          placeholderTextColor="#9CA3AF"
          value={title}
          onChangeText={setTitle}
        />

        {/* Category */}
        <Text style={styles.label}>Category *</Text>

        <TextInput
          style={styles.input}
          placeholder="Example: Clothing, Food, Repair"
          placeholderTextColor="#9CA3AF"
          value={category}
          onChangeText={setCategory}
        />

        {/* Description */}
        <Text style={styles.label}>Description *</Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your product or service"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        {/* Price */}
        <Text style={styles.label}>Price (LKR) *</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter price"
          placeholderTextColor="#9CA3AF"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        {/* Availability */}
        <Text style={styles.label}>Availability</Text>

        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              availability === "AVAILABLE" && styles.selectedType,
            ]}
            onPress={() => setAvailability("AVAILABLE")}
          >
            <Text
              style={[
                styles.typeText,
                availability === "AVAILABLE" &&
                  styles.selectedTypeText,
              ]}
            >
              Available
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              availability === "UNAVAILABLE" && styles.selectedType,
            ]}
            onPress={() => setAvailability("UNAVAILABLE")}
          >
            <Text
              style={[
                styles.typeText,
                availability === "UNAVAILABLE" &&
                  styles.selectedTypeText,
              ]}
            >
              Unavailable
            </Text>
          </TouchableOpacity>
        </View>

        {/* Image */}
        <Text style={styles.label}>Listing Image</Text>

        <TouchableOpacity
          style={styles.imagePicker}
          onPress={handleChooseImage}
        >
          {selectedImage ? (
            <Image
              source={{ uri: selectedImage }}
              style={styles.previewImage}
            />
          ) : (
            <>
              <Ionicons
                name="cloud-upload-outline"
                size={35}
                color="#159B62"
              />
              <Text style={styles.imagePickerText}>
                Upload Product or Service Image
              </Text>
              <Text style={styles.imageHint}>
                Choose an image from your gallery
              </Text>
            </>
          )}
        </TouchableOpacity>

        {selectedImage && (
          <TouchableOpacity
            style={styles.removeImageButton}
            onPress={() => setSelectedImage(null)}
          >
            <Ionicons name="trash-outline" size={17} color="#DC2626" />
            <Text style={styles.removeImageText}>Remove Image</Text>
          </TouchableOpacity>
        )}

        {/* Submit */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (saving || loadingBusinesses || businesses.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={handleCreateListing}
          disabled={
            saving || loadingBusinesses || businesses.length === 0
          }
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.submitButtonText}>
                Create Listing
              </Text>
              <Ionicons
                name="arrow-forward"
                size={19}
                color="#FFFFFF"
              />
            </>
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
  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    width: 40,
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    color: "#172B24",
  },
  headerSpace: {
    width: 40,
  },
  content: {
    padding: 20,
  },
  heading: {
    fontSize: 23,
    fontWeight: "800",
    color: "#172B24",
  },
  subheading: {
    fontSize: 13,
    color: "#888888",
    marginTop: 7,
    marginBottom: 25,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 10,
    marginTop: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: "#172B24",
    backgroundColor: "#FFFFFF",
  },
  textArea: {
    height: 110,
    paddingTop: 13,
  },
  businessOptions: {
    gap: 9,
  },
  businessOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    gap: 10,
  },
  selectedBusiness: {
    borderColor: "#159B62",
    backgroundColor: "#EAF6EE",
  },
  businessOptionText: {
    fontSize: 14,
    color: "#172B24",
    fontWeight: "600",
  },
  warningCard: {
    backgroundColor: "#FFFBEB",
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  warningText: {
    fontSize: 13,
    color: "#92400E",
    lineHeight: 19,
    marginTop: 7,
  },
  warningLink: {
    color: "#159B62",
    fontWeight: "700",
    marginTop: 10,
  },
  typeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#159B62",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  selectedType: {
    backgroundColor: "#159B62",
  },
  typeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#159B62",
  },
  selectedTypeText: {
    color: "#FFFFFF",
  },
  imagePicker: {
    height: 180,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#159B62",
    borderRadius: 14,
    backgroundColor: "#F7FCF8",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imagePickerText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#159B62",
    marginTop: 10,
  },
  imageHint: {
    fontSize: 11,
    color: "#888888",
    marginTop: 5,
  },
  removeImageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
  },
  removeImageText: {
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: "#159B62",
    borderRadius: 13,
    padding: 16,
    marginTop: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  disabledButton: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
