import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { useAppTheme } from "@/context/theme-context";
import { logoutUser } from "@/services/firebase/auth.service";
import {
  getUserProfile,
  UserProfile,
} from "@/services/firebase/user.service";

const menuItems = [
  {
    id: "1",
    icon: "🏪",
    title: "My Businesses",
    subtitle: "Manage your businesses",
  },
  {
    id: "2",
    icon: "📦",
    title: "My Products & Services",
    subtitle: "Manage your listings",
  },
  {
    id: "3",
    icon: "📊",
    title: "Business Analytics",
    subtitle: "View your business performance",
  },
  {
    id: "4",
    icon: "🕒",
    title: "Expired Posts",
    subtitle: "View your expired business posts",
  },
  {
    id: "5",
    icon: "⚙️",
    title: "Settings",
    subtitle: "Theme, feed & app preferences",
  },
  {
    id: "6",
    icon: "❓",
    title: "Help & Support",
    subtitle: "Get assistance",
  },
  {
    id: "7",
    icon: "ℹ️",
    title: "About BizShare",
    subtitle: "Learn more about us",
  },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useAppTheme();

  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const loadProfile = async () => {
    try {
      const userProfile = await getUserProfile();
      setProfile(userProfile);
    } catch (error) {
      console.log("Profile loading error:", error);
    } finally {
      setProfileLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setProfileLoading(true);
      loadProfile();
    }, [])
  );

  const handleOpenSettings = () => {
    router.push("/settings");
  };

  const handleMenuPress = (item: (typeof menuItems)[number]) => {
    if (item.title === "Settings") {
      handleOpenSettings();
      return;
    }

    if (item.title === "Expired Posts") {
      router.push("/expired-posts");
      return;
    }

    if (item.title === "My Businesses") {
      router.push("/my-businesses");
      return;
    }

    if (item.title === "My Products & Services") {
      router.push("/my-listings");
      return;
    }

    if (item.title === "About BizShare") {
      Alert.alert(
        "About BizShare",
        "BizShare helps you discover local businesses, products, services, and community updates."
      );
      return;
    }

    Alert.alert(item.title, "This feature will be available soon.");
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out of BizShare?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              setLoggingOut(true);
              await logoutUser();
            } catch (error) {
              console.log("Logout error:", error);
              Alert.alert(
                "Logout Failed",
                "Unable to log out. Please try again."
              );
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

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
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            My Profile
          </Text>

          <TouchableOpacity
            style={[
              styles.settingsButton,
              { backgroundColor: colors.primarySoft },
            ]}
            onPress={handleOpenSettings}
          >
            <Text style={[styles.settingsIcon, { color: colors.primary }]}>
              ⚙
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={{
                uri:
                  profile?.photoURL ||
                  user?.photoURL ||
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300",
              }}
              style={[
                styles.avatar,
                { backgroundColor: colors.primarySoft },
              ]}
            />

            <View
              style={[
                styles.onlineIndicator,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.background,
                },
              ]}
            />
          </View>

          {profileLoading ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={styles.profileLoader}
            />
          ) : (
            <>
              <Text style={[styles.userName, { color: colors.text }]}>
                {profile?.name || user?.displayName || "BizShare User"}
              </Text>

              <Text style={[styles.userEmail, { color: colors.textMuted }]}>
                {profile?.email || user?.email || "No email available"}
              </Text>
            </>
          )}

          {/* <TouchableOpacity
            style={[
              styles.editButton,
              { backgroundColor: colors.primarySoft },
            ]}
            onPress={handleEditProfile}
          >
            <Text style={[styles.editButtonText, { color: colors.primary }]}>
              Edit Profile
            </Text>
          </TouchableOpacity> */}
        </View>

        <View
          style={[
            styles.statsContainer,
            { backgroundColor: colors.surface },
          ]}
        >
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.text }]}>00</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              Businesses
            </Text>
          </View>

          <View
            style={[styles.statDivider, { backgroundColor: colors.border }]}
          />

          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.text }]}>00</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              Followers
            </Text>
          </View>

          <View
            style={[styles.statDivider, { backgroundColor: colors.border }]}
          />

          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.text }]}>00</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              Following
            </Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            My Account
          </Text>

          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                { borderBottomColor: colors.border },
              ]}
              onPress={() => handleMenuPress(item)}
            >
              <View
                style={[
                  styles.menuIconContainer,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text style={styles.menuIcon}>{item.icon}</Text>
              </View>

              <View style={styles.menuContent}>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text
                  style={[styles.menuSubtitle, { color: colors.textMuted }]}
                >
                  {item.subtitle}
                </Text>
              </View>

              <Text style={[styles.arrow, { color: colors.textMuted }]}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.logoutButton,
            { borderColor: colors.dangerSoft, backgroundColor: colors.surface },
            loggingOut && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <>
              <Text style={[styles.logoutIcon, { color: colors.danger }]}>
                ↪
              </Text>
              <Text style={[styles.logoutText, { color: colors.danger }]}>
                Log Out
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={[styles.version, { color: colors.textMuted }]}>
          BizShare v1.0.0
        </Text>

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
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: "800",
  },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsIcon: {
    fontSize: 23,
  },
  profileSection: {
    alignItems: "center",
    paddingVertical: 20,
  },
  avatarContainer: {
    position: "relative",
  },
  avatar: {
    width: 95,
    height: 95,
    borderRadius: 48,
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 3,
  },
  profileLoader: {
    marginTop: 15,
  },
  userName: {
    fontSize: 19,
    fontWeight: "800",
    marginTop: 13,
  },
  userEmail: {
    fontSize: 12,
    marginTop: 5,
  },
  editButton: {
    marginTop: 14,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 10,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statsContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 10,
    paddingVertical: 19,
    borderRadius: 15,
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statNumber: {
    fontSize: 19,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 11,
    marginTop: 5,
  },
  statDivider: {
    width: 1,
    height: 35,
  },
  menuSection: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  menuIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  menuIcon: {
    fontSize: 20,
  },
  menuContent: {
    flex: 1,
    marginLeft: 13,
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  menuSubtitle: {
    fontSize: 10,
    marginTop: 4,
  },
  arrow: {
    fontSize: 25,
  },
  logoutButton: {
    marginHorizontal: 20,
    marginTop: 25,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutIcon: {
    fontSize: 19,
    marginRight: 9,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "700",
  },
  version: {
    textAlign: "center",
    fontSize: 10,
    marginTop: 18,
  },
});
