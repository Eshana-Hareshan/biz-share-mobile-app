
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { getMyExpiredPosts } from "@/services/firebase/post.service";

interface ExpiredPost {
  id: string;
  businessName?: string;
  caption?: string;
  imageURL?: string | null;
  expiresAt?: any;
}

const formatDate = (timestamp: any) => {
  if (!timestamp) return "Unknown date";

  const date = timestamp.toDate
    ? timestamp.toDate()
    : new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export default function ExpiredPostsScreen() {
  const router = useRouter();

  const [posts, setPosts] = useState<ExpiredPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadExpiredPosts = async () => {
    try {
      const result = await getMyExpiredPosts();
      setPosts(result as ExpiredPost[]);
    } catch (error) {
      console.log("Expired posts loading error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadExpiredPosts();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadExpiredPosts();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Expired Posts</Text>
          <Text style={styles.headerSubtitle}>
            Posts that are no longer visible to others
          </Text>
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoIcon}>ℹ️</Text>
        <Text style={styles.infoText}>
          Only you can see your expired posts. They will be
          automatically deleted one year after their expiry date.
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#159B62" />
          <Text style={styles.loadingText}>Loading expired posts...</Text>
        </View>
      ) : posts.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>🕒</Text>
          <Text style={styles.emptyTitle}>No Expired Posts</Text>
          <Text style={styles.emptyText}>
            Your expired business posts will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["#159B62"]}
            />
          }
        >
          <Text style={styles.countText}>
            {posts.length} expired {posts.length === 1 ? "post" : "posts"}
          </Text>

          {posts.map((post) => (
            <View key={post.id} style={styles.postCard}>
              {post.imageURL ? (
                <Image
                  source={{ uri: post.imageURL }}
                  style={styles.postImage}
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.placeholderIcon}>📝</Text>
                </View>
              )}

              <View style={styles.postContent}>
                <Text style={styles.businessName}>
                  {post.businessName || "My Business"}
                </Text>

                <Text style={styles.caption} numberOfLines={3}>
                  {post.caption || "No caption"}
                </Text>

                <View style={styles.expiredRow}>
                  <Text style={styles.expiredLabel}>Expired on</Text>
                  <Text style={styles.expiredDate}>
                    {formatDate(post.expiresAt)}
                  </Text>
                </View>

                <View style={styles.statusContainer}>
                  <Text style={styles.statusText}>EXPIRED</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F0F7F2",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 32,
    lineHeight: 36,
    color: "#159B62",
  },
  headerContent: {
    marginLeft: 13,
    flex: 1,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#172B24",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#888888",
    marginTop: 3,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 10,
    padding: 13,
    borderRadius: 12,
    backgroundColor: "#F0F7F2",
  },
  infoIcon: {
    fontSize: 19,
    marginRight: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#416653",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 35,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 12,
    color: "#888888",
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172B24",
  },
  emptyText: {
    fontSize: 12,
    color: "#999999",
    textAlign: "center",
    marginTop: 7,
    lineHeight: 19,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  countText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#888888",
    marginBottom: 12,
  },
  postCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    overflow: "hidden",
    marginBottom: 16,
  },
  postImage: {
    width: "100%",
    height: 180,
    backgroundColor: "#F3F3F3",
  },
  imagePlaceholder: {
    height: 130,
    backgroundColor: "#F6F8F6",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderIcon: {
    fontSize: 35,
  },
  postContent: {
    padding: 15,
  },
  businessName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#172B24",
  },
  caption: {
    fontSize: 12,
    color: "#666666",
    lineHeight: 18,
    marginTop: 7,
  },
  expiredRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
  },
  expiredLabel: {
    fontSize: 11,
    color: "#999999",
  },
  expiredDate: {
    fontSize: 11,
    fontWeight: "700",
    color: "#D9534F",
  },
  statusContainer: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF0F0",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    marginTop: 12,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#D9534F",
  },
});
