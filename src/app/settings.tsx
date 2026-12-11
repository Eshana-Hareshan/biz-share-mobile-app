import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import {
  AutoSwipeIntervalSec,
  ThemeMode,
  useAppTheme,
} from "@/context/theme-context";
import {
  loadUserSelectedLocation,
  saveUserSelectedLocation,
} from "@/services/location.service";
import UserLocationModal from "@/components/user-location-modal";
import {
  LocationData,
  LocationPreference,
  formatShortLocation,
} from "@/utils/location";

const THEME_OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { mode: "light", label: "Light", icon: "sunny-outline" },
  { mode: "dark", label: "Dark", icon: "moon-outline" },
  { mode: "system", label: "System", icon: "phone-portrait-outline" },
];

const SWIPE_INTERVALS: AutoSwipeIntervalSec[] = [3, 5, 8];

export default function SettingsScreen() {
  const router = useRouter();
  const {
    themeMode,
    isDark,
    colors,
    autoSwipePosts,
    autoSwipeIntervalSec,
    notificationsEnabled,
    nearbyUpdatesEnabled,
    setThemeMode,
    toggleLightDark,
    setAutoSwipePosts,
    setAutoSwipeIntervalSec,
    setNotificationsEnabled,
    setNearbyUpdatesEnabled,
    resetSettings,
  } = useAppTheme();

  const [savedLocation, setSavedLocation] = useState<LocationData | null>(null);
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  const loadLocation = async () => {
    try {
      const state = await loadUserSelectedLocation();
      setSavedLocation(state.location);
    } catch {
      // ignore
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadLocation();
    }, [])
  );

  const handleSelectLocation = async (
    loc: LocationData | null,
    pref: LocationPreference | null
  ) => {
    setSavedLocation(loc);
    await saveUserSelectedLocation(loc, pref);
  };

  const handleResetSettings = () => {
    Alert.alert(
      "Reset Settings",
      "Restore all appearance and feed preferences to their defaults?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await resetSettings();
            Alert.alert("Done", "Settings restored to default values.");
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Settings
        </Text>

        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Appearance */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name={isDark ? "moon" : "sunny"}
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Dark Mode
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                {isDark ? "Dark theme is active" : "Light theme is active"}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleLightDark}
              trackColor={{ false: "#D1D5DB", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <Text style={[styles.subFieldLabel, { color: colors.textSecondary }]}>
            Theme Preference
          </Text>
          <View style={styles.segmentRow}>
            {THEME_OPTIONS.map((option) => {
              const active = themeMode === option.mode;
              return (
                <TouchableOpacity
                  key={option.mode}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setThemeMode(option.mode)}
                >
                  <Ionicons
                    name={option.icon}
                    size={16}
                    color={active ? "#FFFFFF" : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? "#FFFFFF" : colors.textSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Home Feed */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          HOME FEED
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="play-forward-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Auto-Swipe Posts
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                Automatically advance to the next post on Home
              </Text>
            </View>
            <Switch
              value={autoSwipePosts}
              onValueChange={setAutoSwipePosts}
              trackColor={{ false: "#D1D5DB", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {autoSwipePosts && (
            <>
              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />
              <Text
                style={[
                  styles.subFieldLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Auto-Swipe Speed
              </Text>
              <View style={styles.segmentRow}>
                {SWIPE_INTERVALS.map((sec) => {
                  const active = autoSwipeIntervalSec === sec;
                  return (
                    <TouchableOpacity
                      key={sec}
                      style={[
                        styles.segmentBtn,
                        {
                          backgroundColor: active
                            ? colors.primary
                            : colors.surfaceAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setAutoSwipeIntervalSec(sec)}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? "#FFFFFF" : colors.textSecondary,
                          },
                        ]}
                      >
                        {sec} sec
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </View>

        {/* Discovery & Location */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          DISCOVERY & LOCATION
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={styles.row}
            onPress={() => setLocationModalVisible(true)}
          >
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="location-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Discovery Location
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {savedLocation
                  ? formatShortLocation(savedLocation)
                  : "Not selected (Nearby Businesses hidden)"}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          {savedLocation && (
            <>
              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />
              <TouchableOpacity
                style={styles.row}
                onPress={() => handleSelectLocation(null, null)}
              >
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={19}
                    color={colors.danger}
                  />
                </View>
                <View style={styles.rowTextWrap}>
                  <Text style={[styles.rowTitle, { color: colors.danger }]}>
                    Clear Selected Location
                  </Text>
                  <Text
                    style={[styles.rowSubtitle, { color: colors.textMuted }]}
                  >
                    Hide location-based nearby businesses
                  </Text>
                </View>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          NOTIFICATIONS
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="notifications-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Push Notifications
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                Alerts for comments, likes, and account activity
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: "#D1D5DB", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <View style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="pricetag-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Nearby Offers & Updates
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                Updates from businesses near your location
              </Text>
            </View>
            <Switch
              value={nearbyUpdatesEnabled}
              onValueChange={setNearbyUpdatesEnabled}
              trackColor={{ false: "#D1D5DB", true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Account & Quick Links */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          ACCOUNT & MANAGEMENT
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push("/edit-profile")}
          >
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="person-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Edit Profile
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                Update your name and profile photo
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push("/my-businesses")}
          >
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="storefront-outline"
                size={19}
                color={colors.primary}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Manage Businesses
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                View, edit, or verify your businesses
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <TouchableOpacity style={styles.row} onPress={handleResetSettings}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.warningSoft },
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={19}
                color={colors.warning}
              />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Reset Preferences
              </Text>
              <Text
                style={[styles.rowSubtitle, { color: colors.textMuted }]}
              >
                Restore default theme and feed settings
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          BizShare v1.0.0
        </Text>
      </ScrollView>

      <UserLocationModal
        visible={locationModalVisible}
        currentLocation={savedLocation}
        onClose={() => setLocationModalVisible(false)}
        onSelectLocation={handleSelectLocation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  headerRightSpacer: {
    width: 38,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  rowSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  subFieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "700",
  },
  versionText: {
    textAlign: "center",
    fontSize: 11,
    marginTop: 18,
  },
});
