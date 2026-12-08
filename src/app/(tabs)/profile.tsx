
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "@/context/auth-context";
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
    icon: "⚙️",
    title: "Settings",
    subtitle: "Account and preferences",
  },
  {
    id: "5",
    icon: "❓",
    title: "Help & Support",
    subtitle: "Get assistance",
  },
  {
    id: "6",
    icon: "ℹ️",
    title: "About BizShare",
    subtitle: "Learn more about us",
  },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Load user profile from Firestore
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

  // Open Edit Profile screen
  const handleEditProfile = () => {
    router.push("/edit-profile");
  };

  // Logout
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
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Profile</Text>

          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => Alert.alert("Settings", "Settings will be available soon.")}
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Information */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={{
                uri:
                  profile?.photoURL ||
                  user?.photoURL ||
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300",
              }}
              style={styles.avatar}
            />

            <View style={styles.onlineIndicator} />
          </View>

          {profileLoading ? (
            <ActivityIndicator
              size="small"
              color="#159B62"
              style={styles.profileLoader}
            />
          ) : (
            <>
              <Text style={styles.userName}>
                {profile?.name || user?.displayName || "BizShare User"}
              </Text>

              <Text style={styles.userEmail}>
                {profile?.email || user?.email || "No email available"}
              </Text>
            </>
          )}

          <TouchableOpacity
            style={styles.editButton}
            onPress={handleEditProfile}
          >
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>00</Text>
            <Text style={styles.statLabel}>Businesses</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statNumber}>00</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statNumber}>00</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
        </View>

        {/* Account Menu */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>My Account</Text>

          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.menuItem}
              onPress={() =>
                Alert.alert(item.title, "This feature will be available soon.")
              }
            >
              <View style={styles.menuIconContainer}>
                <Text style={styles.menuIcon}>{item.icon}</Text>
              </View>

              <View style={styles.menuContent}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={[
            styles.logoutButton,
            loggingOut && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color="#D9534F" />
          ) : (
            <>
              <Text style={styles.logoutIcon}>↪</Text>
              <Text style={styles.logoutText}>Log Out</Text>
            </>
          )}
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.version}>BizShare v1.0.0</Text>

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
    paddingBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: "#172B24",
  },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#F0F7F2",
    alignItems: "center",
    justifyContent: "center",
  },
  settingsIcon: {
    fontSize: 23,
    color: "#159B62",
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
    backgroundColor: "#EAF6EE",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#159B62",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  profileLoader: {
    marginTop: 15,
  },
  userName: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172B24",
    marginTop: 13,
  },
  userEmail: {
    fontSize: 12,
    color: "#999999",
    marginTop: 5,
  },
  editButton: {
    marginTop: 14,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#EAF6EE",
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#159B62",
  },
  statsContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 10,
    paddingVertical: 19,
    borderRadius: 15,
    backgroundColor: "#F6F8F6",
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
    color: "#172B24",
  },
  statLabel: {
    fontSize: 11,
    color: "#888888",
    marginTop: 5,
  },
  statDivider: {
    width: 1,
    height: 35,
    backgroundColor: "#E2E8E3",
  },
  menuSection: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F1F1",
  },
  menuIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#F0F7F2",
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
    color: "#172B24",
  },
  menuSubtitle: {
    fontSize: 10,
    color: "#999999",
    marginTop: 4,
  },
  arrow: {
    fontSize: 25,
    color: "#AAAAAA",
  },
  logoutButton: {
    marginHorizontal: 20,
    marginTop: 25,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F0DADA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutIcon: {
    fontSize: 19,
    color: "#D9534F",
    marginRight: 9,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#D9534F",
  },
  version: {
    textAlign: "center",
    fontSize: 10,
    color: "#AAAAAA",
    marginTop: 18,
  },
});
