
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function CreateScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Create</Text>
          <Text style={styles.subtitle}>
            Grow your business with BizShare.
          </Text>
        </View>

        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>
            Bring your business to life.
          </Text>
          <Text style={styles.welcomeDescription}>
            Create your business profile, showcase your products,
            and connect with new customers.
          </Text>
          <Text style={styles.welcomeIcon}>🚀</Text>
        </View>

        <Text style={styles.sectionTitle}>
          What would you like to create?
        </Text>

        {/* Create Business */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/create-business")}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.actionIcon}>🏪</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Create a Business</Text>
            <Text style={styles.actionDescription}>
              Build your business profile and reach more customers.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* My Businesses */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/my-businesses")}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.actionIcon}>🏢</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>My Businesses</Text>
            <Text style={styles.actionDescription}>
              View and manage the businesses you have created.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Add Product or Service */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/create-listing")}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.actionIcon}>📦</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>
              Add Product or Service
            </Text>
            <Text style={styles.actionDescription}>
              Showcase what your business offers.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* My Listings */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push("/my-listings")}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.actionIcon}>🛍️</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>My Listings</Text>
            <Text style={styles.actionDescription}>
              View, edit, and manage your products and services.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Create Post */}
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() =>
            alert("Post creation will be available soon.")
          }
        >
          <View style={styles.iconContainer}>
            <Text style={styles.actionIcon}>📝</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Create a Post</Text>
            <Text style={styles.actionDescription}>
              Share updates, offers, and promotions.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 BizShare tip</Text>
          <Text style={styles.tipDescription}>
            Start by creating your business profile. You can then
            add products, services, and posts to your business.
          </Text>
        </View>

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
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: "#172B24",
  },
  subtitle: {
    fontSize: 13,
    color: "#888888",
    marginTop: 7,
  },
  welcomeCard: {
    marginHorizontal: 20,
    padding: 22,
    borderRadius: 20,
    backgroundColor: "#EAF6EE",
    minHeight: 160,
    justifyContent: "center",
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#173D2C",
    width: "75%",
  },
  welcomeDescription: {
    fontSize: 12,
    color: "#668071",
    lineHeight: 19,
    marginTop: 10,
    width: "78%",
  },
  welcomeIcon: {
    position: "absolute",
    right: 17,
    top: 35,
    fontSize: 43,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#172B24",
    marginHorizontal: 20,
    marginTop: 30,
    marginBottom: 15,
  },
  actionCard: {
    marginHorizontal: 20,
    marginBottom: 13,
    padding: 15,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: "#EAF6EE",
    alignItems: "center",
    justifyContent: "center",
  },
  actionIcon: {
    fontSize: 25,
  },
  actionContent: {
    flex: 1,
    marginLeft: 13,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  actionDescription: {
    fontSize: 11,
    color: "#888888",
    lineHeight: 17,
    marginTop: 5,
  },
  arrow: {
    fontSize: 27,
    color: "#159B62",
    marginLeft: 8,
  },
  tipCard: {
    marginHorizontal: 20,
    marginTop: 15,
    padding: 17,
    borderRadius: 15,
    backgroundColor: "#F7F8F7",
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
  },
  tipDescription: {
    fontSize: 12,
    color: "#777777",
    lineHeight: 19,
    marginTop: 8,
  },
});
