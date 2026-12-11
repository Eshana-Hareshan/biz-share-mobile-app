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
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { getMyBusinesses } from "@/services/firebase/business.service";
import {
  createListing,
  uploadListingImages,
} from "@/services/firebase/listing.service";
import CategoryPicker from "@/components/category-picker";
import { useAppTheme } from "@/context/theme-context";

interface Business {
  id: string;
  name: string;
  status: string;
}

const MAX_LISTING_PHOTOS = 3;

export default function CreateListingScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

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

  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getMyBusinesses();
        if (!mounted) return;

        const approvedBusinesses = (data as Business[]).filter(
          (business) => business.status === "APPROVED"
        );

        setBusinesses(approvedBusinesses);

        if (approvedBusinesses.length > 0) {
          setBusinessId(approvedBusinesses[0].id);
        }
      } catch (error: any) {
        if (mounted) {
          Alert.alert(
            "Error",
            error.message || "Unable to load your businesses."
          );
        }
      } finally {
        if (mounted) {
          setLoadingBusinesses(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleChooseImages = async () => {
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
          "Please allow BizShare to access your photos."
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
    } catch (error: any) {
      Alert.alert(
        "Image Error",
        error.message || "Unable to select images."
      );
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

      if (selectedImages.length > 0) {
        await uploadListingImages(listingId, selectedImages);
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
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={23} color={colors.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Add Product or Service
        </Text>

        <View style={styles.headerSpace} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.heading, { color: colors.text }]}>
          Create a Listing
        </Text>

        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Show customers what your business offers.
        </Text>

        {/* Business Selection */}
        <Text style={[styles.label, { color: colors.text }]}>
          Select Business *
        </Text>

        {loadingBusinesses ? (
          <ActivityIndicator color={colors.primary} />
        ) : businesses.length === 0 ? (
          <View
            style={[
              styles.warningCard,
              {
                backgroundColor: colors.warningSoft,
                borderColor: colors.warning,
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={colors.warning}
            />
            <Text style={[styles.warningText, { color: colors.warning }]}>
              You need an approved business before creating a listing.
            </Text>

            <TouchableOpacity onPress={() => router.push("/my-businesses")}>
              <Text style={[styles.warningLink, { color: colors.primary }]}>
                View My Businesses
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.businessOptions}>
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
                  <Ionicons
                    name={selected ? "radio-button-on" : "radio-button-off"}
                    size={20}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.businessOptionText,
                      { color: colors.text },
                    ]}
                  >
                    {business.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Listing Type */}
        <Text style={[styles.label, { color: colors.text }]}>
          Listing Type *
        </Text>

        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.primary },
              type === "PRODUCT" && { backgroundColor: colors.primary },
            ]}
            onPress={() => handleTypeChange("PRODUCT")}
          >
            <Ionicons
              name="cube-outline"
              size={20}
              color={type === "PRODUCT" ? "#FFFFFF" : colors.primary}
            />
            <Text
              style={[
                styles.typeText,
                { color: colors.primary },
                type === "PRODUCT" && styles.selectedTypeText,
              ]}
            >
              Product
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.primary },
              type === "SERVICE" && { backgroundColor: colors.primary },
            ]}
            onPress={() => handleTypeChange("SERVICE")}
          >
            <Ionicons
              name="construct-outline"
              size={20}
              color={type === "SERVICE" ? "#FFFFFF" : colors.primary}
            />
            <Text
              style={[
                styles.typeText,
                { color: colors.primary },
                type === "SERVICE" && styles.selectedTypeText,
              ]}
            >
              Service
            </Text>
          </TouchableOpacity>
        </View>

        {/* Title */}
        <Text style={[styles.label, { color: colors.text }]}>Title *</Text>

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

        {/* Category */}
        <Text style={[styles.label, { color: colors.text }]}>Category *</Text>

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

        {/* Description */}
        <Text style={[styles.label, { color: colors.text }]}>
          Description *
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.textArea,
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

        {/* Price */}
        <Text style={[styles.label, { color: colors.text }]}>
          Price (LKR) *
        </Text>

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

        {/* Availability */}
        <Text style={[styles.label, { color: colors.text }]}>
          Availability
        </Text>

        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.primary },
              availability === "AVAILABLE" && {
                backgroundColor: colors.primary,
              },
            ]}
            onPress={() => setAvailability("AVAILABLE")}
          >
            <Text
              style={[
                styles.typeText,
                { color: colors.primary },
                availability === "AVAILABLE" && styles.selectedTypeText,
              ]}
            >
              Available
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              { borderColor: colors.primary },
              availability === "UNAVAILABLE" && {
                backgroundColor: colors.primary,
              },
            ]}
            onPress={() => setAvailability("UNAVAILABLE")}
          >
            <Text
              style={[
                styles.typeText,
                { color: colors.primary },
                availability === "UNAVAILABLE" && styles.selectedTypeText,
              ]}
            >
              Unavailable
            </Text>
          </TouchableOpacity>
        </View>

        {/* Up to 3 Photos */}
        <View style={styles.photoHeaderRow}>
          <Text style={[styles.label, { color: colors.text, marginTop: 18 }]}>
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
              <Image source={{ uri }} style={styles.slotPreviewImage} />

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
              onPress={handleChooseImages}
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

        {/* Submit */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            { backgroundColor: colors.primary },
            (saving || loadingBusinesses || businesses.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={handleCreateListing}
          disabled={saving || loadingBusinesses || businesses.length === 0}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.submitButtonText}>Create Listing</Text>
              <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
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
  },
  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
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
  },
  subheading: {
    fontSize: 13,
    marginTop: 7,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 18,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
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
    borderRadius: 12,
    gap: 10,
  },
  businessOptionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  warningCard: {
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
  },
  warningText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  warningLink: {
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
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  typeText: {
    fontSize: 14,
    fontWeight: "700",
  },
  selectedTypeText: {
    color: "#FFFFFF",
  },
  photoHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  photoCounter: {
    fontSize: 12,
    fontWeight: "800",
    marginTop: 10,
  },
  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photoSlot: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  slotPreviewImage: {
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
  submitButton: {
    borderRadius: 13,
    padding: 16,
    marginTop: 28,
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
