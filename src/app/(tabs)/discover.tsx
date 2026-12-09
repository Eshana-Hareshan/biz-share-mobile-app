
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import { auth } from "@/services/firebase/config";

import {
  getAllListings,
  toggleListingReaction,
  toggleListingFavorite,
} from "@/services/firebase/listing.service";

import { getAllApprovedBusinesses } from "@/services/firebase/business.service";

import {
  getAllPosts,
  togglePostLike,
  addPostComment,
  getPostComments,
} from "@/services/firebase/post.service";

const categories = [
  { id: "1", name: "All", icon: "🌟" },
  { id: "2", name: "Food", icon: "🍔" },
  { id: "3", name: "Fashion", icon: "👕" },
  { id: "4", name: "Technology", icon: "💻" },
  { id: "5", name: "Beauty", icon: "💄" },
  { id: "6", name: "Services", icon: "🛠️" },
  { id: "7", name: "Other", icon: "📦" },
];

export default function DiscoverScreen() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedTab, setSelectedTab] = useState("All");

  const [listings, setListings] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [processingListings, setProcessingListings] = useState<string[]>([]);
  const [processingPosts, setProcessingPosts] = useState<string[]>([]);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, any[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [loadingComments, setLoadingComments] = useState<string[]>([]);

  const currentUserId = auth.currentUser?.uid;

  // Load Discover data
  const loadDiscoverData = async () => {
    try {
      const [listingData, businessData, postData] = await Promise.all([
        getAllListings(),
        getAllApprovedBusinesses(),
        getAllPosts(),
      ]);

      setListings(listingData as any[]);
      setBusinesses(businessData as any[]);
      setPosts(postData as any[]);
    } catch (error) {
      console.log("Discover loading error:", error);
      Alert.alert("Error", "Unable to load Discover data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDiscoverData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDiscoverData();
  };

  // Update listing locally
  const updateListingLocally = (
    listingId: string,
    updates: Record<string, any>
  ) => {
    setListings((previous) =>
      previous.map((item) =>
        item.id === listingId ? { ...item, ...updates } : item
      )
    );
  };

  // Update post locally
  const updatePostLocally = (
    postId: string,
    updates: Record<string, any>
  ) => {
    setPosts((previous) =>
      previous.map((post) =>
        post.id === postId ? { ...post, ...updates } : post
      )
    );
  };

  // Prevent duplicate processing
  const startProcessing = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    let allowed = false;

    setter((previous) => {
      if (previous.includes(id)) return previous;

      allowed = true;
      return [...previous, id];
    });

    return allowed;
  };

  const finishProcessing = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((previous) => previous.filter((item) => item !== id));
  };

  // Listing thumbs up and thumbs down
  const handleListingReaction = async (
    listingId: string,
    reaction: "LIKE" | "DISLIKE"
  ) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to react to listings.");
      return;
    }

    const listing = listings.find((item) => item.id === listingId);
    if (!listing) return;

    if (!startProcessing(listingId, setProcessingListings)) return;

    try {
      const result = await toggleListingReaction(listingId, reaction);

      const likedBy: string[] = listing.likedBy || [];
      const dislikedBy: string[] = listing.dislikedBy || [];

      const updatedLikedBy = result.liked
        ? [...likedBy.filter((id) => id !== currentUserId), currentUserId]
        : likedBy.filter((id) => id !== currentUserId);

      const updatedDislikedBy = result.disliked
        ? [...dislikedBy.filter((id) => id !== currentUserId), currentUserId]
        : dislikedBy.filter((id) => id !== currentUserId);

      updateListingLocally(listingId, {
        likedBy: updatedLikedBy,
        dislikedBy: updatedDislikedBy,
        likesCount: result.likesCount,
        dislikesCount: result.dislikesCount,
      });
    } catch (error: any) {
      console.log("Listing reaction error:", error);
      Alert.alert("Reaction failed", error.message || "Please try again.");
    } finally {
      finishProcessing(listingId, setProcessingListings);
    }
  };

  // Listing favorite
  const handleListingFavorite = async (listingId: string) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to save favorites.");
      return;
    }

    const listing = listings.find((item) => item.id === listingId);
    if (!listing) return;

    if (!startProcessing(listingId, setProcessingListings)) return;

    try {
      const result = await toggleListingFavorite(listingId);

      const oldFavorites: string[] = listing.favoritedBy || [];

      const updatedFavorites = result.favorited
        ? [...oldFavorites.filter((id) => id !== currentUserId), currentUserId]
        : oldFavorites.filter((id) => id !== currentUserId);

      updateListingLocally(listingId, {
        favoritedBy: updatedFavorites,
        favoritesCount: result.favoritesCount,
      });
    } catch (error: any) {
      console.log("Listing favorite error:", error);
      Alert.alert("Favorite failed", error.message || "Please try again.");
    } finally {
      finishProcessing(listingId, setProcessingListings);
    }
  };

  // Post heart like
  const handlePostLike = async (postId: string) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to like posts.");
      return;
    }

    const post = posts.find((item) => item.id === postId);
    if (!post) return;

    if (!startProcessing(postId, setProcessingPosts)) return;

    try {
      const result = await togglePostLike(postId);

      const oldLikedBy: string[] = post.likedBy || [];

      const updatedLikedBy = result.liked
        ? [...oldLikedBy.filter((id) => id !== currentUserId), currentUserId]
        : oldLikedBy.filter((id) => id !== currentUserId);

      updatePostLocally(postId, {
        likedBy: updatedLikedBy,
        likesCount: result.likesCount,
      });
    } catch (error: any) {
      console.log("Post like error:", error);
      Alert.alert("Like failed", error.message || "Please try again.");
    } finally {
      finishProcessing(postId, setProcessingPosts);
    }
  };

  // Load post comments
  const openComments = async (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }

    setExpandedPostId(postId);

    setLoadingComments((previous) =>
      previous.includes(postId) ? previous : [...previous, postId]
    );

    try {
      const comments = await getPostComments(postId);

      setCommentsByPost((previous) => ({
        ...previous,
        [postId]: comments,
      }));

      // Keep the displayed comment count in sync
      updatePostLocally(postId, {
        commentsCount: comments.length,
      });
    } catch (error: any) {
      console.log("Comments loading error:", error);
      Alert.alert("Error", error.message || "Unable to load comments.");
    } finally {
      setLoadingComments((previous) =>
        previous.filter((id) => id !== postId)
      );
    }
  };

  // Submit a comment
  const handleAddComment = async (postId: string) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to comment.");
      return;
    }

    const text = (commentDrafts[postId] || "").trim();

    if (!text) {
      Alert.alert("Empty comment", "Please enter a comment.");
      return;
    }

    if (!startProcessing(postId, setProcessingPosts)) return;

    try {
      await addPostComment(postId, text);

      const updatedComments = await getPostComments(postId);

      setCommentsByPost((previous) => ({
        ...previous,
        [postId]: updatedComments,
      }));

      // Update comment count immediately
      updatePostLocally(postId, {
        commentsCount: updatedComments.length,
      });

      setCommentDrafts((previous) => ({
        ...previous,
        [postId]: "",
      }));
    } catch (error: any) {
      console.log("Add comment error:", error);
      Alert.alert("Comment failed", error.message || "Please try again.");
    } finally {
      finishProcessing(postId, setProcessingPosts);
    }
  };

  // Search and filters
  const searchText = search.toLowerCase().trim();

  const filteredPosts = posts.filter((post) => {
    return (
      !searchText ||
      post.caption?.toLowerCase().includes(searchText) ||
      post.businessName?.toLowerCase().includes(searchText)
    );
  });

  const filteredListings = listings.filter((listing) => {
    const matchesSearch =
      !searchText ||
      listing.title?.toLowerCase().includes(searchText) ||
      listing.category?.toLowerCase().includes(searchText) ||
      listing.businessName?.toLowerCase().includes(searchText) ||
      listing.description?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      listing.category?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
      (selectedCategory === "Services" && listing.type === "SERVICE") ||
      (selectedCategory === "Other" &&
        !["food", "fashion", "technology", "beauty", "services"].some(
          (category) => listing.category?.toLowerCase().includes(category)
        ));

    const matchesTab =
      selectedTab === "All" ||
      (selectedTab === "Products" && listing.type === "PRODUCT") ||
      (selectedTab === "Services" && listing.type === "SERVICE");

    return matchesSearch && matchesCategory && matchesTab;
  });

  const filteredBusinesses = businesses.filter((business) => {
    const matchesSearch =
      !searchText ||
      business.name?.toLowerCase().includes(searchText) ||
      business.category?.toLowerCase().includes(searchText) ||
      business.address?.toLowerCase().includes(searchText) ||
      business.description?.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      business.category?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
      (selectedCategory === "Other" &&
        !["food", "fashion", "technology", "beauty", "services"].some(
          (category) => business.category?.toLowerCase().includes(category)
        ));

    return matchesSearch && matchesCategory;
  });

  const getPostBusiness = (businessId: string) =>
    businesses.find((business) => business.id === businessId);

  const formatPrice = (price: number) =>
    `Rs. ${Number(price || 0).toLocaleString("en-LK")}`;

  const formatPostDate = (timestamp: any) => {
    if (!timestamp?.toDate) return "Just now";

    return timestamp.toDate().toLocaleDateString("en-LK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const openListingDetails = (id: string) => {
    router.push({ pathname: "/listing-details", params: { id } });
  };

  const openBusinessDetails = (id: string) => {
    router.push({ pathname: "/business-details", params: { id } });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>
            Dis<Text style={styles.logoGreen}>cover</Text>
          </Text>
          <Text style={styles.subtitle}>
            Find businesses, products and services.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            placeholder="Search anything..."
            placeholderTextColor="#999999"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={styles.clearButton}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Browse categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryItem}
                onPress={() => setSelectedCategory(category.name)}
              >
                <View
                  style={[
                    styles.categoryIconContainer,
                    selectedCategory === category.name &&
                      styles.selectedCategory,
                  ]}
                >
                  <Text style={styles.categoryIcon}>{category.icon}</Text>
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Businesses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Businesses</Text>
              <Text style={styles.sectionSubtitle}>
                Explore approved businesses
              </Text>
            </View>
            <Text style={styles.count}>{filteredBusinesses.length}</Text>
          </View>

          {loading ? (
            <ActivityIndicator color="#159B62" style={styles.loader} />
          ) : filteredBusinesses.length === 0 ? (
            <Text style={styles.emptyText}>No businesses found.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {filteredBusinesses.map((business) => (
                <TouchableOpacity
                  key={business.id}
                  style={styles.businessCard}
                  onPress={() => openBusinessDetails(business.id)}
                >
                  {business.coverURL || business.logoURL ? (
                    <Image
                      source={{ uri: business.coverURL || business.logoURL }}
                      style={styles.businessImage}
                    />
                  ) : (
                    <View style={styles.businessPlaceholder}>
                      <Text style={styles.placeholderIcon}>🏪</Text>
                    </View>
                  )}

                  <View style={styles.businessInfo}>
                    <View style={styles.businessNameRow}>
                      <Text style={styles.businessName} numberOfLines={1}>
                        {business.name}
                      </Text>
                      {business.isVerified && (
                        <Text style={styles.verified}>✓</Text>
                      )}
                    </View>
                    <Text style={styles.businessCategory}>
                      {business.category}
                    </Text>
                    <Text style={styles.businessAddress} numberOfLines={1}>
                      📍 {business.address || "Location not provided"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Social Posts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Latest Posts</Text>
              <Text style={styles.sectionSubtitle}>
                Updates from businesses on BizShare
              </Text>
            </View>
            <Text style={styles.count}>{filteredPosts.length}</Text>
          </View>

          {loading ? (
            <ActivityIndicator color="#159B62" style={styles.loader} />
          ) : filteredPosts.length === 0 ? (
            <View style={styles.postEmptyContainer}>
              <Text style={styles.postEmptyIcon}>📝</Text>
              <Text style={styles.postEmptyTitle}>No posts yet</Text>
              <Text style={styles.emptyText}>
                Business updates will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.postsContainer}>
              {filteredPosts.map((post) => {
                const postBusiness = getPostBusiness(post.businessId);
                const liked =
                  currentUserId &&
                  (post.likedBy || []).includes(currentUserId);
                const processing = processingPosts.includes(post.id);
                const comments = commentsByPost[post.id] || [];

                return (
                  <View key={post.id} style={styles.postCard}>
                    <View style={styles.postHeader}>
                      {postBusiness?.logoURL ? (
                        <Image
                          source={{ uri: postBusiness.logoURL }}
                          style={styles.postAvatar}
                        />
                      ) : (
                        <View style={styles.postBusinessIcon}>
                          <Text style={styles.postBusinessIconText}>🏪</Text>
                        </View>
                      )}

                      <View style={styles.postHeaderInfo}>
                        <Text style={styles.postBusinessName}>
                          {post.businessName || "BizShare Business"}
                        </Text>
                        <Text style={styles.postDate}>
                          {formatPostDate(post.createdAt)}
                        </Text>
                      </View>

                      {postBusiness?.isVerified && (
                        <Text style={styles.postVerified}>✓</Text>
                      )}
                    </View>

                    {post.caption ? (
                      <Text style={styles.postCaption}>{post.caption}</Text>
                    ) : null}

                    {post.imageURL ? (
                      <Image
                        source={{ uri: post.imageURL }}
                        style={styles.postImage}
                        resizeMode="cover"
                      />
                    ) : null}

                    {/* Post heart like and comments */}
                    <View style={styles.postActions}>
                      <TouchableOpacity
                        style={[
                          styles.postActionButton,
                          liked && styles.postLiked,
                        ]}
                        disabled={processing}
                        onPress={() => handlePostLike(post.id)}
                      >
                        <Text style={styles.postActionIcon}>
                          {liked ? "♥" : "♡"}
                        </Text>
                        <Text
                          style={[
                            styles.postActionText,
                            liked && styles.postLikedText,
                          ]}
                        >
                          {post.likesCount || 0} Likes
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.postActionButton}
                        onPress={() => openComments(post.id)}
                      >
                        <Text style={styles.postActionIcon}>💬</Text>
                        <Text style={styles.postActionText}>
                          {expandedPostId === post.id
                            ? "Hide comments"
                            : `${post.commentsCount ?? 0} Comments`}
                        </Text>
                      </TouchableOpacity>

                      {processing && (
                        <ActivityIndicator size="small" color="#159B62" />
                      )}
                    </View>

                    {/* Comments section */}
                    {expandedPostId === post.id && (
                      <View style={styles.commentsSection}>
                        <Text style={styles.commentsTitle}>Comments</Text>

                        {loadingComments.includes(post.id) ? (
                          <ActivityIndicator color="#159B62" />
                        ) : comments.length === 0 ? (
                          <Text style={styles.noComments}>
                            No comments yet. Be the first to comment.
                          </Text>
                        ) : (
                          comments.map((comment) => (
                            <View
                              key={comment.id}
                              style={styles.commentItem}
                            >
                              {comment.userAvatar ? (
                                <Image
                                  source={{ uri: comment.userAvatar }}
                                  style={styles.commentAvatar}
                                />
                              ) : (
                                <View
                                  style={styles.commentAvatarPlaceholder}
                                >
                                  <Text>👤</Text>
                                </View>
                              )}

                              <View style={styles.commentContent}>
                                <Text style={styles.commentUser}>
                                  {comment.userName}
                                </Text>
                                <Text style={styles.commentText}>
                                  {comment.text}
                                </Text>
                              </View>
                            </View>
                          ))
                        )}

                        <View style={styles.commentInputRow}>
                          <TextInput
                            style={styles.commentInput}
                            placeholder="Write a comment..."
                            placeholderTextColor="#999999"
                            value={commentDrafts[post.id] || ""}
                            onChangeText={(value) =>
                              setCommentDrafts((previous) => ({
                                ...previous,
                                [post.id]: value,
                              }))
                            }
                            multiline
                          />

                          <TouchableOpacity
                            style={styles.sendCommentButton}
                            disabled={processing}
                            onPress={() => handleAddComment(post.id)}
                          >
                            <Text style={styles.sendCommentText}>Send</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    <View style={styles.postFooter}>
                      <Text style={styles.postBusinessLabel}>
                        Business Update
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Listings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explore listings</Text>

          <View style={styles.filterRow}>
            {["All", "Products", "Services"].map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.filterButton,
                  selectedTab === tab && styles.activeFilter,
                ]}
                onPress={() => setSelectedTab(tab)}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedTab === tab && styles.activeFilterText,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.resultText}>
            {filteredListings.length} listings found
          </Text>

          {loading ? (
            <ActivityIndicator color="#159B62" style={styles.loader} />
          ) : filteredListings.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No listings found</Text>
              <Text style={styles.emptyText}>
                Try another category or search term.
              </Text>
            </View>
          ) : (
            <View style={styles.productGrid}>
              {filteredListings.map((listing) => {
                const liked =
                  currentUserId &&
                  (listing.likedBy || []).includes(currentUserId);

                const disliked =
                  currentUserId &&
                  (listing.dislikedBy || []).includes(currentUserId);

                const favorited =
                  currentUserId &&
                  (listing.favoritedBy || []).includes(currentUserId);

                const processing = processingListings.includes(listing.id);

                return (
                  <View key={listing.id} style={styles.productCard}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => openListingDetails(listing.id)}
                    >
                      {listing.imageURL ? (
                        <Image
                          source={{ uri: listing.imageURL }}
                          style={styles.productImage}
                        />
                      ) : (
                        <View style={styles.productPlaceholder}>
                          <Text style={styles.placeholderIcon}>
                            {listing.type === "SERVICE" ? "🛠️" : "📦"}
                          </Text>
                        </View>
                      )}

                      <View style={styles.typeBadge}>
                        <Text style={styles.typeBadgeText}>
                          {listing.type === "SERVICE" ? "SERVICE" : "PRODUCT"}
                        </Text>
                      </View>

                      <View style={styles.productInfo}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {listing.title}
                        </Text>
                        <Text style={styles.productBusiness} numberOfLines={1}>
                          {listing.businessName}
                        </Text>
                        <Text style={styles.productPrice}>
                          {formatPrice(listing.price)}
                        </Text>
                        <Text
                          style={[
                            styles.availability,
                            listing.availability === "AVAILABLE"
                              ? styles.available
                              : styles.unavailable,
                          ]}
                        >
                          {listing.availability === "AVAILABLE"
                            ? "Available"
                            : "Unavailable"}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {/* Listing thumbs up, thumbs down and favorite */}
                    <View style={styles.listingActions}>
                      <TouchableOpacity
                        style={[
                          styles.listingAction,
                          liked && styles.listingLiked,
                        ]}
                        disabled={processing}
                        onPress={() =>
                          handleListingReaction(listing.id, "LIKE")
                        }
                      >
                        <Text>👍</Text>
                        <Text style={styles.listingActionCount}>
                          {listing.likesCount || 0}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.listingAction,
                          disliked && styles.listingDisliked,
                        ]}
                        disabled={processing}
                        onPress={() =>
                          handleListingReaction(listing.id, "DISLIKE")
                        }
                      >
                        <Text>👎</Text>
                        <Text style={styles.listingActionCount}>
                          {listing.dislikesCount || 0}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.listingAction,
                          favorited && styles.listingFavorited,
                        ]}
                        disabled={processing}
                        onPress={() => handleListingFavorite(listing.id)}
                      >
                        <Text style={styles.favoriteIcon}>
                          {favorited ? "♥" : "♡"}
                        </Text>
                        <Text style={styles.listingActionCount}>
                          {listing.favoritesCount || 0}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View style={{ height: 35 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: { paddingHorizontal: 20, paddingTop: 18 },
  logo: { fontSize: 28, fontWeight: "800", color: "#172B24" },
  logoGreen: { color: "#159B62" },
  subtitle: { fontSize: 12, color: "#888888", marginTop: 5 },

  searchContainer: {
    marginHorizontal: 20,
    marginTop: 22,
    height: 53,
    backgroundColor: "#F5F7F5",
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  searchIcon: { fontSize: 26, color: "#777777", marginRight: 10 },
  searchInput: { flex: 1, fontSize: 13, color: "#172B24" },
  clearButton: { fontSize: 18, color: "#777777", paddingHorizontal: 5 },

  section: { marginTop: 28 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#172B24" },
  sectionSubtitle: { fontSize: 11, color: "#999999", marginTop: 4 },

  categoryItem: { alignItems: "center", marginLeft: 18, width: 65 },
  categoryIconContainer: {
    width: 57,
    height: 57,
    borderRadius: 18,
    backgroundColor: "#F0F7F2",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedCategory: {
    borderWidth: 2,
    borderColor: "#159B62",
    backgroundColor: "#E5F5EB",
  },
  categoryIcon: { fontSize: 25 },
  categoryName: { fontSize: 11, color: "#555555", marginTop: 8 },

  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  count: { color: "#159B62", fontWeight: "700", fontSize: 13 },

  businessCard: {
    width: 260,
    marginLeft: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },
  businessImage: { width: "100%", height: 130, backgroundColor: "#EAF1EC" },
  businessPlaceholder: {
    width: "100%",
    height: 130,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderIcon: { fontSize: 38 },
  businessInfo: { padding: 12 },
  businessNameRow: { flexDirection: "row", alignItems: "center" },
  businessName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
  },
  verified: { color: "#159B62", fontWeight: "800", marginLeft: 5 },
  businessCategory: { color: "#888888", fontSize: 11, marginTop: 6 },
  businessAddress: { color: "#777777", fontSize: 11, marginTop: 7 },

  loader: { marginVertical: 25 },
  emptyText: {
    color: "#999999",
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 20,
  },

  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 15,
    gap: 9,
  },
  filterButton: {
    paddingVertical: 9,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: "#F2F5F2",
  },
  activeFilter: { backgroundColor: "#159B62" },
  filterText: { color: "#666666", fontSize: 12, fontWeight: "600" },
  activeFilterText: { color: "#FFFFFF" },
  resultText: {
    color: "#999999",
    fontSize: 11,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 12,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  productCard: {
    width: "48%",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
    marginBottom: 15,
    overflow: "hidden",
  },
  productImage: { width: "100%", height: 125, backgroundColor: "#F1F4F1" },
  productPlaceholder: {
    width: "100%",
    height: 125,
    backgroundColor: "#F0F7F2",
    justifyContent: "center",
    alignItems: "center",
  },
  typeBadge: {
    position: "absolute",
    top: 9,
    left: 9,
    backgroundColor: "#159B62",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  typeBadgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "700" },
  productInfo: { padding: 10 },
  productName: { fontSize: 12, fontWeight: "700", color: "#172B24" },
  productBusiness: { fontSize: 10, color: "#999999", marginTop: 5 },
  productPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: "#159B62",
    marginTop: 8,
  },
  availability: { fontSize: 10, fontWeight: "600", marginTop: 6 },
  available: { color: "#159B62" },
  unavailable: { color: "#D9534F" },

  emptyContainer: {
    marginHorizontal: 20,
    padding: 25,
    borderRadius: 15,
    backgroundColor: "#F7F9F7",
    alignItems: "center",
  },
  emptyIcon: { fontSize: 36 },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 10,
  },

  // Social posts
  postsContainer: { paddingHorizontal: 20 },
  postCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    marginBottom: 18,
    overflow: "hidden",
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  postAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EAF5ED",
  },
  postBusinessIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EAF5ED",
    justifyContent: "center",
    alignItems: "center",
  },
  postBusinessIconText: { fontSize: 21 },
  postHeaderInfo: { flex: 1, marginLeft: 11 },
  postBusinessName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
  },
  postDate: { fontSize: 10, color: "#999999", marginTop: 4 },
  postVerified: { fontSize: 17, fontWeight: "800", color: "#159B62" },
  postCaption: {
    fontSize: 13,
    lineHeight: 21,
    color: "#333333",
    paddingHorizontal: 14,
    paddingBottom: 13,
  },
  postImage: {
    width: "100%",
    height: 280,
    backgroundColor: "#F0F0F0",
  },
  postActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F1F1",
  },
  postActionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7F5",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    gap: 7,
  },
  postLiked: { backgroundColor: "#FCE8ED" },
  postActionIcon: { fontSize: 17, color: "#E11D48" },
  postActionText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#555555",
  },
  postLikedText: { color: "#E11D48" },
  postFooter: { paddingHorizontal: 14, paddingBottom: 12 },
  postBusinessLabel: {
    fontSize: 10,
    color: "#159B62",
    fontWeight: "600",
  },
  postEmptyContainer: {
    marginHorizontal: 20,
    padding: 25,
    borderRadius: 15,
    backgroundColor: "#F7F9F7",
    alignItems: "center",
  },
  postEmptyIcon: { fontSize: 36 },
  postEmptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#172B24",
    marginTop: 10,
  },

  // Comments
  commentsSection: {
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    padding: 14,
    backgroundColor: "#FAFCFA",
  },
  commentsTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 12,
  },
  noComments: { fontSize: 11, color: "#999999", marginBottom: 12 },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 13,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EAF5ED",
  },
  commentAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EAF5ED",
    alignItems: "center",
    justifyContent: "center",
  },
  commentContent: {
    flex: 1,
    marginLeft: 9,
    backgroundColor: "#F1F5F1",
    borderRadius: 12,
    padding: 10,
  },
  commentUser: {
    fontSize: 11,
    fontWeight: "700",
    color: "#172B24",
    marginBottom: 4,
  },
  commentText: { fontSize: 12, color: "#444444", lineHeight: 18 },
  commentInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  commentInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 90,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5EAE5",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    color: "#172B24",
  },
  sendCommentButton: {
    backgroundColor: "#159B62",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sendCommentText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  // Listing reactions
  listingActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    paddingVertical: 9,
    paddingHorizontal: 4,
  },
  listingAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 5,
    paddingVertical: 5,
    borderRadius: 10,
  },
  listingLiked: { backgroundColor: "#E4F5E9" },
  listingDisliked: { backgroundColor: "#FCE9E9" },
  listingFavorited: { backgroundColor: "#FCE8ED" },
  listingActionCount: {
    fontSize: 10,
    fontWeight: "700",
    color: "#666666",
  },
  favoriteIcon: { fontSize: 18, color: "#E11D48" },
});
