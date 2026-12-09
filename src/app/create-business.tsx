
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import {
  createBusiness,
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

export default function CreateBusinessScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [address, setAddress] = useState("");

  const [loading, setLoading] = useState(false);

  const handleCreateBusiness = async () => {
    if (
      !name.trim() ||
      !category ||
      !description.trim() ||
      !phoneNumber.trim() ||
      !address.trim()
    ) {
      Alert.alert(
        "Missing Information",
        "Please complete all required fields."
      );
      return;
    }

    if (!/^\+?[0-9]{9,15}$/.test(phoneNumber.trim())) {
      Alert.alert(
        "Invalid Phone Number",
        "Please enter a valid phone number."
      );
      return;
    }

    const whatsapp = whatsappNumber.trim();

    if (
      whatsapp &&
      !/^\+?[0-9]{9,15}$/.test(whatsapp)
    ) {
      Alert.alert(
        "Invalid WhatsApp Number",
        "Please enter a valid WhatsApp number."
      );
      return;
    }

    try {
      setLoading(true);

      await createBusiness({
        name: name.trim(),
        category,
        description: description.trim(),
        phoneNumber: phoneNumber.trim(),
        whatsappNumber: whatsapp,
        address: address.trim(),
      });

      Alert.alert(
        "Business Created",
        "Your business has been submitted for admin approval.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.log("Create Business Error:", error);

      Alert.alert(
        "Creation Failed",
        error.message || "Unable to create your business."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>‹ Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Create Business</Text>

          <Text style={styles.subtitle}>
            Tell customers about your business.
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Business Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter business name"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Business Category *</Text>

          <View style={styles.categoryContainer}>
            {categories.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  category === item &&
                    styles.selectedCategory,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item &&
                      styles.selectedCategoryText,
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
            placeholder="Describe your business..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />

          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            placeholder="+94771234567"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>WhatsApp Number</Text>
          <TextInput
            style={styles.input}
            placeholder="+94771234567"
            value={whatsappNumber}
            onChangeText={setWhatsappNumber}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Business Address *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Enter your business address"
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleCreateBusiness}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>
                Create Business
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.note}>
            Your business will be submitted for admin verification.
          </Text>
        </View>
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
    padding: 20,
  },
  backButton: {
    color: "#159B62",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 22,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#172B24",
  },
  subtitle: {
    color: "#888888",
    fontSize: 13,
    marginTop: 7,
  },
  form: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#263C32",
    marginBottom: 9,
    marginTop: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5EAE6",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    color: "#172B24",
    backgroundColor: "#FAFCFA",
  },
  textArea: {
    minHeight: 100,
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  categoryButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E1E8E2",
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
  },
  selectedCategory: {
    backgroundColor: "#159B62",
    borderColor: "#159B62",
  },
  categoryText: {
    fontSize: 12,
    color: "#526158",
  },
  selectedCategoryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  submitButton: {
    backgroundColor: "#159B62",
    padding: 17,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 30,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  note: {
    textAlign: "center",
    color: "#888888",
    fontSize: 11,
    marginTop: 15,
  },
});
