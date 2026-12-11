
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAppTheme } from "@/context/theme-context";

export default function CreateScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const actions = [
    {
      icon: "🏪",
      title: "Create a Business",
      description: "Build your business profile and reach more customers.",
      route: "/create-business",
    },
    {
      icon: "🏢",
      title: "My Businesses",
      description: "View and manage the businesses you have created.",
      route: "/my-businesses",
    },
    {
      icon: "📦",
      title: "Add Product or Service",
      description: "Showcase what your business offers.",
      route: "/create-listing",
    },
    {
      icon: "🛍️",
      title: "My Listings",
      description: "View, edit, and manage your products and services.",
      route: "/my-listings",
    },
  ];

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Create</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Grow your business with BizShare.
          </Text>
        </View>

        <View
          style={[
            styles.welcomeCard,
            { backgroundColor: colors.primarySoft },
          ]}
        >
          <Text style={[styles.welcomeTitle, { color: colors.primaryText }]}>
            Bring your business to life.
          </Text>

          <Text
            style={[
              styles.welcomeDescription,
              { color: colors.textSecondary },
            ]}
          >
            Create your business profile, showcase your products,
            and connect with new customers.
          </Text>

          <Text style={styles.welcomeIcon}>🚀</Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          What would you like to create?
        </Text>

        {actions.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.actionCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => router.push(item.route as any)}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={styles.actionIcon}>{item.icon}</Text>
            </View>

            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text
                style={[
                  styles.actionDescription,
                  { color: colors.textMuted },
                ]}
              >
                {item.description}
              </Text>
            </View>

            <Text style={[styles.arrow, { color: colors.primary }]}>›</Text>
          </TouchableOpacity>
        ))}

        {/* Create Post */}
        <TouchableOpacity
          style={[
            styles.actionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => router.push("/create-post")}
        >
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Text style={styles.actionIcon}>📝</Text>
          </View>

          <View style={styles.actionContent}>
            <Text style={[styles.actionTitle, { color: colors.text }]}>
              Create a Post
            </Text>
            <Text
              style={[styles.actionDescription, { color: colors.textMuted }]}
            >
              Share updates, offers, photos, and promotions.
            </Text>
          </View>

          <Text style={[styles.arrow, { color: colors.primary }]}>›</Text>
        </TouchableOpacity>

        <View style={[styles.tipCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.tipTitle, { color: colors.text }]}>
            💡 BizShare tip
          </Text>
          <Text style={[styles.tipDescription, { color: colors.textMuted }]}>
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
