import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useAppTheme } from "@/context/theme-context";
import { getAllPosts } from "@/services/firebase/post.service";
import { getAllListings } from "@/services/firebase/listing.service";
import { BizShareLoader } from "@/components/animated-icon";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  targetPath?: string;
  targetParams?: Record<string, string>;
  unread: boolean;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async () => {
    try {
      const [postsResult, listingsResult] = await Promise.allSettled([
        getAllPosts(),
        getAllListings(),
      ]);

      const feed: NotificationItem[] = [];

      if (postsResult.status === "fulfilled") {
        (postsResult.value as any[]).slice(0, 5).forEach((post, idx) => {
          const date = post.createdAt?.toDate
            ? post.createdAt.toDate().toLocaleDateString("en-LK", {
                day: "numeric",
                month: "short",
              })
            : "Recently";
          feed.push({
            id: `post_${post.id}`,
            title: `${post.businessName || "A business"} shared a post`,
            message:
              post.caption || "Check out the latest business update on Home.",
            timeLabel: date,
            icon: "megaphone-outline",
            targetPath: post.businessId ? "/business-details" : "/(tabs)",
            targetParams: post.businessId ? { id: post.businessId } : undefined,
            unread: idx < 2,
          });
        });
      }

      if (listingsResult.status === "fulfilled") {
        (listingsResult.value as any[]).slice(0, 5).forEach((listing, idx) => {
          feed.push({
            id: `listing_${listing.id}`,
            title: `New ${listing.type === "SERVICE" ? "Service" : "Product"}: ${listing.title}`,
            message: `${listing.businessName || "Local Business"} • Rs. ${Number(
              listing.price || 0
            ).toLocaleString("en-LK")}`,
            timeLabel: listing.category || "Listing",
            icon:
              listing.type === "SERVICE"
                ? "construct-outline"
                : "cube-outline",
            targetPath: "/listing-details",
            targetParams: { id: listing.id },
            unread: idx === 0,
          });
        });
      }

      setItems(feed);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [])
  );

  const markAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  const handleOpenItem = (item: NotificationItem) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, unread: false } : entry
      )
    );

    if (item.targetPath) {
      router.push({
        pathname: item.targetPath as any,
        params: item.targetParams,
      });
    }
  };

  const unreadCount = items.filter((i) => i.unread).length;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar barStyle={colors.statusBarStyle} />

      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Notifications
          </Text>
          {unreadCount > 0 && (
            <View
              style={[styles.unreadPill, { backgroundColor: colors.primarySoft }]}
            >
              <Text style={[styles.unreadPillText, { color: colors.primary }]}>
                {unreadCount} new
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={() => router.push("/settings")}
        >
          <Ionicons name="settings-outline" size={19} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadNotifications();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {unreadCount > 0 && (
          <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
            <Ionicons
              name="checkmark-done-outline"
              size={16}
              color={colors.primary}
            />
            <Text style={[styles.markAllText, { color: colors.primary }]}>
              Mark all as read
            </Text>
          </TouchableOpacity>
        )}

        {loading ? (
          <BizShareLoader
            label="Loading notifications..."
            textColor={colors.textMuted}
          />
        ) : items.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="notifications-off-outline"
                size={32}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              You&apos;re all caught up
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              New business posts, product launches, and service updates will
              appear here.
            </Text>
          </View>
        ) : (
          items.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.notificationCard,
                {
                  backgroundColor: item.unread
                    ? colors.primarySoft
                    : colors.card,
                  borderColor: item.unread ? colors.primary : colors.border,
                },
              ]}
              activeOpacity={0.82}
              onPress={() => handleOpenItem(item)}
            >
              <View
                style={[
                  styles.itemIconBox,
                  {
                    backgroundColor: item.unread
                      ? colors.primary
                      : colors.surfaceAlt,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.unread ? "#FFFFFF" : colors.primary}
                />
              </View>

              <View style={styles.itemBody}>
                <View style={styles.itemTopRow}>
                  <Text
                    style={[styles.itemTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <Text style={[styles.itemTime, { color: colors.textMuted }]}>
                    {item.timeLabel}
                  </Text>
                </View>

                <Text
                  style={[styles.itemMessage, { color: colors.textSecondary }]}
                  numberOfLines={2}
                >
                  {item.message}
                </Text>
              </View>

              {item.unread && (
                <View
                  style={[
                    styles.unreadDot,
                    { backgroundColor: colors.primary },
                  ]}
                />
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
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
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  unreadPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  unreadPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  markAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 5,
    marginBottom: 12,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: "700",
  },
  notificationCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  itemIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  itemBody: {
    flex: 1,
  },
  itemTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  itemTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  itemTime: {
    fontSize: 10,
    fontWeight: "600",
  },
  itemMessage: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  emptyCard: {
    marginTop: 32,
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 6,
  },
});
