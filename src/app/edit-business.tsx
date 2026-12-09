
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/services/firebase/config";
import {
  updateBusiness,
  BusinessData,
} from "@/services/firebase/business.service";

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

export default function EditBusinessScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [address, setAddress] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load existing business information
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
      } catch (error: any) {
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

  // Save business changes
  const handleUpdateBusiness = async () => {
    if (
      !name.trim() ||
      !category ||
      !description.trim() ||
      !phoneNumber.trim() ||
      !address.trim()
    ) {
      Alert.alert("Missing Information", "Please fill in all required fields.");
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
      };

      await updateBusiness(id, businessData);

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

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleUpdateBusiness}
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
  saveButton: {
    backgroundColor: "#159B62",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 30,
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
