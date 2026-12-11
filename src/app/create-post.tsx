
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";

import { getMyBusinesses } from "@/services/firebase/business.service";
import {
  createPost,
  uploadPostImage,
} from "@/services/firebase/post.service";

export default function CreatePostScreen() {
  const router = useRouter();

  const [businesses, setBusinesses] = useState<any[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState("");
  const [caption, setCaption] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);

  const [expiryDate, setExpiryDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date;
  });

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    try {
      const data = await getMyBusinesses();

      const approvedBusinesses = data.filter(
        (business: any) => business.status === "APPROVED"
      );

      setBusinesses(approvedBusinesses);

      if (approvedBusinesses.length > 0) {
        setSelectedBusiness(approvedBusinesses[0].id);
      }
    } catch (error) {
      console.log("Business loading error:", error);
      Alert.alert("Error", "Could not load your businesses.");
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow gallery access to select a post image."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.log("Image picker error:", error);
      Alert.alert("Error", "Could not select image.");
    }
  };

  const removeImage = () => {
    setImageUri(null);
  };

  const handleExpiryDateChange = (
    event: any,
    selectedDate?: Date
  ) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event.type === "dismissed" || !selectedDate) {
      return;
    }

    setExpiryDate(selectedDate);
  };

  const handleCreatePost = async () => {
    if (!selectedBusiness) {
      Alert.alert("Select business", "Please select a business.");
      return;
    }

    if (!caption.trim() && !imageUri) {
      Alert.alert(
        "Empty post",
        "Please write something or select an image."
      );
      return;
    }

    const selectedExpiry = new Date(expiryDate);
    selectedExpiry.setHours(23, 59, 59, 999);

    if (selectedExpiry.getTime() <= Date.now()) {
      Alert.alert(
        "Invalid expiry date",
        "Please select a future date."
      );
      return;
    }

    try {
      setSaving(true);

      const postId = await createPost({
        businessId: selectedBusiness,
        caption: caption.trim(),
        expiresAt: expiryDate,
      });

      if (imageUri) {
        await uploadPostImage(postId, imageUri);
      }

      Alert.alert("Success", "Your post has been published!", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.log("Post creation error:", error);

      Alert.alert(
        "Post creation failed",
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={23} color="#172B24" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Create Post</Text>

          <View style={{ width: 40 }} />
        </View>

        <View style={styles.intro}>
          <Text style={styles.title}>Share something new.</Text>
          <Text style={styles.subtitle}>
            Let people know what is happening in your business.
          </Text>
        </View>

        {/* Business selection */}
        <View style={styles.section}>
          <Text style={styles.label}>Select your business</Text>

          {loading ? (
            <ActivityIndicator color="#159B62" />
          ) : businesses.length === 0 ? (
            <View style={styles.emptyBusiness}>
              <Text style={styles.emptyBusinessText}>
                You don't have any approved businesses yet.
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/my-businesses")}
              >
                <Text style={styles.createBusinessLink}>
                  View My Businesses
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            businesses.map((business) => (
              <TouchableOpacity
                key={business.id}
                style={[
                  styles.businessOption,
                  selectedBusiness === business.id &&
                    styles.selectedBusiness,
                ]}
                onPress={() => setSelectedBusiness(business.id)}
              >
                <View style={styles.businessIcon}>
                  <Ionicons
                    name="storefront-outline"
                    size={21}
                    color="#159B62"
                  />
                </View>

                <View style={styles.businessDetails}>
                  <Text style={styles.businessName}>
                    {business.name}
                  </Text>
                  <Text style={styles.businessCategory}>
                    {business.category}
                  </Text>
                </View>

                <Ionicons
                  name={
                    selectedBusiness === business.id
                      ? "radio-button-on"
                      : "radio-button-off"
                  }
                  size={22}
                  color={
                    selectedBusiness === business.id
                      ? "#159B62"
                      : "#AAAAAA"
                  }
                />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Caption */}
        <View style={styles.section}>
          <Text style={styles.label}>What's happening?</Text>

          <TextInput
            style={styles.captionInput}
            placeholder="Write something about your business..."
            placeholderTextColor="#999999"
            multiline
            textAlignVertical="top"
            maxLength={1000}
            value={caption}
            onChangeText={setCaption}
          />

          <Text style={styles.characterCount}>
            {caption.length}/1000
          </Text>
        </View>

        {/* Post image */}
        <View style={styles.section}>
          <Text style={styles.label}>Post image</Text>

          {imageUri ? (
            <View style={styles.previewContainer}>
              <Image
                source={{ uri: imageUri }}
                style={styles.previewImage}
              />

              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={removeImage}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.imagePicker}
              onPress={pickImage}
            >
              <Ionicons
                name="image-outline"
                size={40}
                color="#159B62"
              />

              <Text style={styles.imagePickerTitle}>
                Add a photo
              </Text>

              <Text style={styles.imagePickerDescription}>
                Choose an image from your gallery
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Expiry date */}
        <View style={styles.section}>
          <Text style={styles.label}>Post expiry date</Text>

          <TouchableOpacity
            style={styles.datePickerButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons
              name="calendar-outline"
              size={22}
              color="#159B62"
            />

            <View style={styles.dateDetails}>
              <Text style={styles.dateTitle}>
                {formatDate(expiryDate)}
              </Text>

              <Text style={styles.dateDescription}>
                Your post will disappear from Discover on this date.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color="#888888"
            />
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={expiryDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              minimumDate={new Date()}
              onChange={handleExpiryDateChange}
            />
          )}

          <Text style={styles.expiryNote}>
            After expiry, the post disappears from Discover.
            Only you can see it in your Expired Posts section.
          </Text>
        </View>

        {/* Publish button */}
        <TouchableOpacity
          style={[
            styles.publishButton,
            (loading || saving || businesses.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={handleCreatePost}
          disabled={loading || saving || businesses.length === 0}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.publishButtonText}>
                Publish Post
              </Text>

              <Ionicons
                name="arrow-forward"
                size={19}
                color="#FFFFFF"
              />
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 35 }} />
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
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#172B24",
  },
  intro: {
    paddingHorizontal: 20,
    paddingTop: 25,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    color: "#172B24",
  },
  subtitle: {
    fontSize: 12,
    color: "#888888",
    lineHeight: 19,
    marginTop: 7,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 27,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 12,
  },
  businessOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 13,
    marginBottom: 10,
  },
  selectedBusiness: {
    borderColor: "#159B62",
    backgroundColor: "#F0F8F2",
  },
  businessIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#E5F4E9",
    alignItems: "center",
    justifyContent: "center",
  },
  businessDetails: {
    flex: 1,
    marginLeft: 12,
  },
  businessName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
  },
  businessCategory: {
    fontSize: 11,
    color: "#888888",
    marginTop: 4,
  },
  emptyBusiness: {
    padding: 18,
    backgroundColor: "#F7F9F7",
    borderRadius: 13,
  },
  emptyBusinessText: {
    fontSize: 12,
    color: "#777777",
  },
  createBusinessLink: {
    color: "#159B62",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 10,
  },
  captionInput: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: "#E6EAE6",
    borderRadius: 14,
    padding: 15,
    fontSize: 13,
    color: "#172B24",
    backgroundColor: "#FAFBFA",
  },
  characterCount: {
    fontSize: 10,
    color: "#999999",
    textAlign: "right",
    marginTop: 7,
  },
  imagePicker: {
    height: 180,
    borderWidth: 1,
    borderColor: "#CFE5D5",
    borderStyle: "dashed",
    borderRadius: 15,
    backgroundColor: "#F5FAF6",
    justifyContent: "center",
    alignItems: "center",
  },
  imagePickerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 10,
  },
  imagePickerDescription: {
    fontSize: 11,
    color: "#999999",
    marginTop: 5,
  },
  previewContainer: {
    position: "relative",
  },
  previewImage: {
    width: "100%",
    height: 260,
    borderRadius: 15,
    backgroundColor: "#F0F0F0",
  },
  removeImageButton: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#D9534F",
    justifyContent: "center",
    alignItems: "center",
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderWidth: 1,
    borderColor: "#DDE9DF",
    borderRadius: 14,
    backgroundColor: "#F7FBF8",
  },
  dateDetails: {
    flex: 1,
    marginLeft: 12,
  },
  dateTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  dateDescription: {
    fontSize: 11,
    color: "#888888",
    marginTop: 5,
  },
  expiryNote: {
    fontSize: 11,
    color: "#888888",
    lineHeight: 17,
    marginTop: 10,
  },
  publishButton: {
    marginHorizontal: 20,
    marginTop: 30,
    height: 53,
    borderRadius: 14,
    backgroundColor: "#159B62",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  disabledButton: {
    opacity: 0.5,
  },
  publishButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
