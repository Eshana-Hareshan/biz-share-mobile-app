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
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import {
  getListingById,
  updateListing,
  uploadListingImages,
  ListingData,
} from "@/services/firebase/listing.service";

import { getMyBusinesses } from "@/services/firebase/business.service";
import CategoryPicker from "@/components/category-picker";
import { useAppTheme } from "@/context/theme-context";

const MAX_LISTING_PHOTOS = 3;

export default function EditListingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();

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

  const [selectedImages, setSelectedImages] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!id || typeof id !== "string") {
          throw new Error("Invalid listing ID.");
        }

        const [listing, businessData] = await Promise.all([
          getListingById(id),
          getMyBusinesses(),
        ]);

        if (!mounted) return;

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

        const initialPhotos =
          Array.isArray(listing.imageURLs) && listing.imageURLs.length > 0
            ? listing.imageURLs.filter(Boolean).slice(0, MAX_LISTING_PHOTOS)
            : listing.imageURL
              ? [listing.imageURL]
              : [];
        setSelectedImages(initialPhotos);
      } catch (error: any) {
        if (mounted) {
          Alert.alert(
            "Error",
            error.message || "Unable to load listing."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  const selectImages = async () => {
    const remaining = MAX_LISTING_PHOTOS - selectedImages.length;
    if (remaining <= 0) {
      Alert.alert(
        "Photo Limit Reached",
        `You can upload up to ${MAX_LISTING_PHOTOS} photos per listing.`
      );
      return;
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow photo library access to select images."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.75,
      });

      if (!result.canceled && result.assets.length > 0) {
        const newUris = result.assets.map((asset) => asset.uri);
        setSelectedImages((prev) =>
          [...prev, ...newUris].slice(0, MAX_LISTING_PHOTOS)
        );
      }
    } catch {
      Alert.alert("Error", "Unable to select images.");
    }
  };

  const handleRemoveImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleTypeChange = (nextType: "PRODUCT" | "SERVICE") => {
    if (nextType !== type) {
      setType(nextType);
      setCategory("");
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
      await uploadListingImages(id as string, selectedImages);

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
      <SafeAreaView
        style={[styles.center, { backgroundColor: colors.background }]}
      >
        <StatusBar barStyle={colors.statusBarStyle} />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Loading listing...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={25} color={colors.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Edit Listing
        </Text>

        <View style={{ width: 25 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.photoHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Listing Photos (Up to {MAX_LISTING_PHOTOS})
          </Text>
          <Text style={[styles.photoCounter, { color: colors.primary }]}>
            {selectedImages.length}/{MAX_LISTING_PHOTOS}
          </Text>
        </View>

        <View style={styles.photosGrid}>
          {selectedImages.map((uri, index) => (
            <View
              key={`${uri}-${index}`}
              style={[
                styles.photoSlot,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Image source={{ uri }} style={styles.previewImage} />

              {index === 0 && (
                <View
                  style={[
                    styles.primaryBadge,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text style={styles.primaryBadgeText}>Cover</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.slotRemoveBtn}
                onPress={() => handleRemoveImage(index)}
              >
                <Ionicons name="close" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ))}

          {selectedImages.length < MAX_LISTING_PHOTOS && (
            <TouchableOpacity
              style={[
                styles.addPhotoSlot,
                {
                  borderColor: colors.primary,
                  backgroundColor: colors.primarySoft,
                },
              ]}
              onPress={selectImages}
            >
              <Ionicons
                name="camera-outline"
                size={26}
                color={colors.primary}
              />
              <Text style={[styles.addPhotoText, { color: colors.primary }]}>
                Add Photo
              </Text>
              <Text style={[styles.addPhotoSub, { color: colors.textMuted }]}>
                {selectedImages.length}/{MAX_LISTING_PHOTOS}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Business</Text>

        <View style={styles.businessContainer}>
          {businesses.map((business) => {
            const selected = businessId === business.id;
            return (
              <TouchableOpacity
                key={business.id}
                style={[
                  styles.businessOption,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                  selected && {
                    borderColor: colors.primary,
                    backgroundColor: colors.primarySoft,
                  },
                ]}
                onPress={() => setBusinessId(business.id)}
              >
                <Text
                  style={[
                    styles.businessText,
                    { color: colors.textSecondary },
                    selected && {
                      color: colors.primary,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {business.name}
                </Text>

                {selected && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>
          Listing Type
        </Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.border },
              type === "PRODUCT" && {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => handleTypeChange("PRODUCT")}
          >
            <Text
              style={[
                styles.buttonText,
                { color: colors.textSecondary },
                type === "PRODUCT" && { color: colors.primary },
              ]}
            >
              Product
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.border },
              type === "SERVICE" && {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => handleTypeChange("SERVICE")}
          >
            <Text
              style={[
                styles.buttonText,
                { color: colors.textSecondary },
                type === "SERVICE" && { color: colors.primary },
              ]}
            >
              Service
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Title</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Enter product or service name"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={[styles.label, { color: colors.text }]}>Category</Text>
        <CategoryPicker
          listingType={type}
          selectedCategory={category}
          onSelectCategory={setCategory}
          placeholder={
            type === "PRODUCT"
              ? "Select a product category"
              : "Select a service category"
          }
        />

        <Text style={[styles.label, { color: colors.text }]}>Description</Text>
        <TextInput
          style={[
            styles.input,
            styles.descriptionInput,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Describe your product or service"
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <Text style={[styles.label, { color: colors.text }]}>Price (LKR)</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Enter price"
          placeholderTextColor={colors.textMuted}
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Availability
        </Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.border },
              availability === "AVAILABLE" && {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => setAvailability("AVAILABLE")}
          >
            <Text
              style={[
                styles.buttonText,
                { color: colors.textSecondary },
                availability === "AVAILABLE" && { color: colors.primary },
              ]}
            >
              Available
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.border },
              availability === "UNAVAILABLE" && {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => setAvailability("UNAVAILABLE")}
          >
            <Text
              style={[
                styles.buttonText,
                { color: colors.textSecondary },
                availability === "UNAVAILABLE" && { color: colors.primary },
              ]}
            >
              Unavailable
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.saveButton,
            { backgroundColor: colors.primary },
            saving && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save Changes</Text>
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
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
  },
  content: {
    padding: 20,
  },
  photoHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  photoCounter: {
    fontSize: 12,
    fontWeight: "800",
  },
  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },
  photoSlot: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  previewImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  primaryBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  primaryBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  slotRemoveBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  addPhotoSlot: {
    width: "31%",
    aspectRatio: 1,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addPhotoText: {
    fontSize: 11,
    fontWeight: "700",
  },
  addPhotoSub: {
    fontSize: 10,
    fontWeight: "600",
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 9,
    marginTop: 15,
  },
  businessContainer: {
    gap: 9,
  },
  businessOption: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  businessText: {
    fontSize: 13,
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
    alignItems: "center",
  },
  buttonText: {
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
  },
  descriptionInput: {
    height: 110,
  },
  saveButton: {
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
