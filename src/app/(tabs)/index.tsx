import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { auth } from "@/services/firebase/config";
import { getAllListings } from "@/services/firebase/listing.service";
import { getAllApprovedBusinesses } from "@/services/firebase/business.service";
import {
  getAllPosts,
  togglePostLike,
  addPostComment,
  getPostComments,
} from "@/services/firebase/post.service";
import { useAppTheme } from "@/context/theme-context";
import { BizShareLoader } from "@/components/animated-icon";

const CARD_GAP = 12;

type HomeListingFilter = "ALL" | "PRODUCT" | "SERVICE";

export default function HomeScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const { colors, autoSwipePosts, autoSwipeIntervalSec } = useAppTheme();

  const cardWidth = Math.max(260, screenWidth - 40);
  const snapInterval = cardWidth + CARD_GAP;

  const [posts, setPosts] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [listingTypeFilter, setListingTypeFilter] =
    useState<HomeListingFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Post carousel & interaction state
  const postsListRef = useRef<FlatList<any>>(null);
  const [currentPostIndex, setCurrentPostIndex] = useState(0);
  const [autoPlayPaused, setAutoPlayPaused] = useState(false);
  const [isDraggingPosts, setIsDraggingPosts] = useState(false);

  const [processingPosts, setProcessingPosts] = useState<string[]>([]);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, any[]>>(
    {}
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(
    {}
  );
  const [loadingComments, setLoadingComments] = useState<string[]>([]);

  const currentUserId = auth.currentUser?.uid;

  const loadHomeData = async () => {
    try {
      const [postData, listingData, businessData] = await Promise.all([
        getAllPosts(),
        getAllListings(),
        getAllApprovedBusinesses(),
      ]);

      setPosts(postData as any[]);
      setListings(listingData as any[]);
      setBusinesses(businessData as any[]);
    } catch (error) {
      console.log("Load home data error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [])
  );

  // Auto-refresh when the next post expires
  useEffect(() => {
    if (posts.length === 0) return;

    const now = Date.now();
    const futureExpiries = posts
      .map((post) => {
        if (!post.expiresAt) return null;
        return post.expiresAt.toMillis
          ? post.expiresAt.toMillis()
          : new Date(post.expiresAt).getTime();
      })
      .filter(
        (time): time is number =>
          time !== null && !Number.isNaN(time) && time > now
      );

    if (futureExpiries.length === 0) return;

    const nextExpiry = Math.min(...futureExpiries);
    const timer = setTimeout(() => {
      loadHomeData();
    }, nextExpiry - now + 1000);

    return () => clearTimeout(timer);
  }, [posts]);

  const onRefresh = () => {
    setRefreshing(true);
    loadHomeData();
  };

  const businessMap = useMemo(() => {
    const map: Record<string, any> = {};
    for (const biz of businesses) {
      map[biz.id] = biz;
    }
    return map;
  }, [businesses]);

  const searchText = search.toLowerCase().trim();

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (!searchText) return true;
      return (
        post.caption?.toLowerCase().includes(searchText) ||
        post.businessName?.toLowerCase().includes(searchText)
      );
    });
  }, [posts, searchText]);

  const filteredListings = useMemo(() => {
    return listings.filter((listing) => {
      const matchesType =
        listingTypeFilter === "ALL" ||
        (listing.type || listing.listingType) === listingTypeFilter;

      const matchesSearch =
        !searchText ||
        listing.title?.toLowerCase().includes(searchText) ||
        listing.category?.toLowerCase().includes(searchText) ||
        listing.businessName?.toLowerCase().includes(searchText) ||
        listing.description?.toLowerCase().includes(searchText);

      return matchesType && matchesSearch;
    });
  }, [listings, searchText, listingTypeFilter]);

  const activePostIndex =
    filteredPosts.length > 0
      ? Math.min(currentPostIndex, filteredPosts.length - 1)
      : 0;

  useEffect(() => {
    if (currentPostIndex >= filteredPosts.length && filteredPosts.length > 0) {
      postsListRef.current?.scrollToOffset({
        offset: activePostIndex * snapInterval,
        animated: false,
      });
    }
  }, [filteredPosts.length, currentPostIndex, activePostIndex, snapInterval]);

  // Auto-swipe to next post
  useEffect(() => {
    if (
      !autoSwipePosts ||
      autoPlayPaused ||
      isDraggingPosts ||
      expandedPostId !== null ||
      filteredPosts.length <= 1
    ) {
      return;
    }

    const intervalMs = Math.max(2000, autoSwipeIntervalSec * 1000);
    const timer = setInterval(() => {
      setCurrentPostIndex((prev) => {
        const nextIndex = (prev + 1) % filteredPosts.length;
        postsListRef.current?.scrollToOffset({
          offset: nextIndex * snapInterval,
          animated: true,
        });
        return nextIndex;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [
    autoSwipePosts,
    autoPlayPaused,
    isDraggingPosts,
    expandedPostId,
    filteredPosts.length,
    autoSwipeIntervalSec,
    snapInterval,
  ]);

  const handlePostsMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / snapInterval);
    const clamped = Math.max(0, Math.min(index, filteredPosts.length - 1));
    setCurrentPostIndex(clamped);
    setIsDraggingPosts(false);
  };

  const scrollToPostIndex = (index: number) => {
    if (filteredPosts.length === 0) return;
    const wrapped =
      ((index % filteredPosts.length) + filteredPosts.length) %
      filteredPosts.length;
    setCurrentPostIndex(wrapped);
    postsListRef.current?.scrollToOffset({
      offset: wrapped * snapInterval,
      animated: true,
    });
  };

  const updatePostLocally = (postId: string, updates: Record<string, any>) => {
    setPosts((previous) =>
      previous.map((post) =>
        post.id === postId ? { ...post, ...updates } : post
      )
    );
  };

  const handlePostLike = async (postId: string) => {
    if (!auth.currentUser) {
      Alert.alert("Login required", "Please log in to like posts.");
      return;
    }

    const post = posts.find((item) => item.id === postId);
    if (!post || processingPosts.includes(postId)) return;

    setProcessingPosts((prev) => [...prev, postId]);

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
      Alert.alert("Like failed", error.message || "Please try again.");
    } finally {
      setProcessingPosts((prev) => prev.filter((id) => id !== postId));
    }
  };

  const openComments = async (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }

    setExpandedPostId(postId);
    setLoadingComments((prev) =>
      prev.includes(postId) ? prev : [...prev, postId]
    );

    try {
      const comments = await getPostComments(postId);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: comments,
      }));
      updatePostLocally(postId, { commentsCount: comments.length });
    } catch (error: any) {
      Alert.alert("Error", error.message || "Unable to load comments.");
    } finally {
      setLoadingComments((prev) => prev.filter((id) => id !== postId));
    }
  };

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

    if (processingPosts.includes(postId)) return;
    setProcessingPosts((prev) => [...prev, postId]);

    try {
      await addPostComment(postId, text);
      const updatedComments = await getPostComments(postId);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: updatedComments,
      }));
      updatePostLocally(postId, { commentsCount: updatedComments.length });
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    } catch (error: any) {
      Alert.alert("Comment failed", error.message || "Please try again.");
    } finally {
      setProcessingPosts((prev) => prev.filter((id) => id !== postId));
    }
  };

  const openListingDetails = (listingId: string) => {
    router.push({
      pathname: "/listing-details",
      params: { id: listingId },
    });
  };

  const openBusinessDetails = (businessId: string) => {
    router.push({
      pathname: "/business-details",
      params: { id: businessId },
    });
  };

  const formatPrice = (price: number) => {
    return `Rs. ${Number(price || 0).toLocaleString("en-LK")}`;
  };

  const formatPostDate = (timestamp: any) => {
    if (!timestamp?.toDate) return "Just now";
    return timestamp.toDate().toLocaleDateString("en-LK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const renderPostCard = ({ item: post }: { item: any }) => {
    const postBusiness = businessMap[post.businessId];
    const liked =
      Boolean(currentUserId) && (post.likedBy || []).includes(currentUserId);
    const processing = processingPosts.includes(post.id);
    const comments = commentsByPost[post.id] || [];
    const isExpanded = expandedPostId === post.id;

    return (
      <View
        style={[
          styles.postCard,
          {
            width: cardWidth,
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.postHeader}
          activeOpacity={0.8}
          onPress={() => {
            if (post.businessId) openBusinessDetails(post.businessId);
          }}
        >
          {postBusiness?.logoURL ? (
            <Image
              source={{ uri: postBusiness.logoURL }}
              style={[
                styles.postAvatar,
                { backgroundColor: colors.primarySoft },
              ]}
            />
          ) : (
            <View
              style={[
                styles.postBusinessIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={styles.postBusinessIconText}>🏪</Text>
            </View>
          )}

          <View style={styles.postHeaderInfo}>
            <Text
              style={[styles.postBusinessName, { color: colors.text }]}
              numberOfLines={1}
            >
              {post.businessName || "BizShare Business"}
            </Text>
            <Text style={[styles.postDate, { color: colors.textMuted }]}>
              {formatPostDate(post.createdAt)}
            </Text>
          </View>

          {postBusiness?.isVerified && (
            <View
              style={[
                styles.verifiedPill,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={[styles.postVerified, { color: colors.primary }]}>
                ✓ Verified
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {post.caption ? (
          <Text style={[styles.postCaption, { color: colors.textSecondary }]}>
            {post.caption}
          </Text>
        ) : null}

        {post.imageURL ? (
          <Image
            source={{ uri: post.imageURL }}
            style={[styles.postImage, { backgroundColor: colors.surfaceAlt }]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.postNoImageBanner,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Ionicons
              name="megaphone-outline"
              size={30}
              color={colors.primary}
            />
            <Text
              style={[styles.postNoImageText, { color: colors.primaryText }]}
            >
              Business Update
            </Text>
          </View>
        )}

        <View style={[styles.postActions, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={[
              styles.postActionButton,
              { backgroundColor: colors.surfaceAlt },
              liked && styles.postLiked,
            ]}
            disabled={processing}
            onPress={() => handlePostLike(post.id)}
          >
            <Text style={styles.postActionIcon}>{liked ? "♥" : "♡"}</Text>
            <Text
              style={[
                styles.postActionText,
                { color: colors.textSecondary },
                liked && styles.postLikedText,
              ]}
            >
              {post.likesCount || 0} Likes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.postActionButton,
              { backgroundColor: colors.surfaceAlt },
            ]}
            onPress={() => openComments(post.id)}
          >
            <Text style={styles.postActionIcon}>💬</Text>
            <Text
              style={[styles.postActionText, { color: colors.textSecondary }]}
            >
              {isExpanded ? "Hide" : `${post.commentsCount ?? 0} Comments`}
            </Text>
          </TouchableOpacity>

          {post.businessId && (
            <TouchableOpacity
              style={[
                styles.visitBizButton,
                { backgroundColor: colors.primarySoft },
              ]}
              onPress={() => openBusinessDetails(post.businessId)}
            >
              <Text style={[styles.visitBizText, { color: colors.primary }]}>
                View Shop
              </Text>
            </TouchableOpacity>
          )}

          {processing && (
            <ActivityIndicator size="small" color={colors.primary} />
          )}
        </View>

        {isExpanded && (
          <View
            style={[
              styles.commentsSection,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Text style={[styles.commentsTitle, { color: colors.text }]}>
              Comments
            </Text>

            {loadingComments.includes(post.id) ? (
              <ActivityIndicator color={colors.primary} />
            ) : comments.length === 0 ? (
              <Text style={[styles.noComments, { color: colors.textMuted }]}>
                No comments yet. Be the first to comment.
              </Text>
            ) : (
              comments.map((comment) => (
                <View key={comment.id} style={styles.commentItem}>
                  {comment.userAvatar ? (
                    <Image
                      source={{ uri: comment.userAvatar }}
                      style={[
                        styles.commentAvatar,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.commentAvatarPlaceholder,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text>👤</Text>
                    </View>
                  )}

                  <View
                    style={[
                      styles.commentContent,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <Text
                      style={[styles.commentUser, { color: colors.text }]}
                    >
                      {comment.userName}
                    </Text>
                    <Text
                      style={[
                        styles.commentText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {comment.text}
                    </Text>
                  </View>
                </View>
              ))
            )}

            <View style={styles.commentInputRow}>
              <TextInput
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Write a comment..."
                placeholderTextColor={colors.textMuted}
                value={commentDrafts[post.id] || ""}
                onChangeText={(value) =>
                  setCommentDrafts((prev) => ({
                    ...prev,
                    [post.id]: value,
                  }))
                }
                multiline
              />

              <TouchableOpacity
                style={[
                  styles.sendCommentButton,
                  { backgroundColor: colors.primary },
                ]}
                disabled={processing}
                onPress={() => handleAddComment(post.id)}
              >
                <Text style={styles.sendCommentText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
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
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header with upper-right Notifications Bell Icon */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.logo, { color: colors.text }]}>
              Biz<Text style={{ color: colors.primary }}>Share</Text>
            </Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>
              Latest updates, products & services
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.bellButton,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => router.push("/notifications")}
          >
            <Ionicons
              name="notifications-outline"
              size={22}
              color={colors.primary}
            />
            {(posts.length > 0 || listings.length > 0) && (
              <View
                style={[styles.bellDot, { backgroundColor: colors.danger }]}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.inputBg, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={19}
            color={colors.textMuted}
            style={styles.searchIcon}
          />

          <TextInput
            placeholder="Search posts, products, services..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={[styles.clearSearch, { color: colors.textMuted }]}>
                ✕
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Main Posts Auto-Swipe Feed */}
        <View style={styles.postsHeroSection}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Latest Posts
              </Text>
              <Text
                style={[styles.sectionSubtitle, { color: colors.textMuted }]}
              >
                {filteredPosts.length > 1 && autoSwipePosts && !autoPlayPaused
                  ? `Auto-swiping every ${autoSwipeIntervalSec}s • Swipe to browse`
                  : "Updates from businesses on BizShare"}
              </Text>
            </View>

            {filteredPosts.length > 1 && (
              <TouchableOpacity
                style={[
                  styles.autoPlayPill,
                  { backgroundColor: colors.primarySoft },
                ]}
                onPress={() => setAutoPlayPaused((prev) => !prev)}
              >
                <Ionicons
                  name={!autoSwipePosts || autoPlayPaused ? "play" : "pause"}
                  size={13}
                  color={colors.primary}
                />
                <Text style={[styles.autoPlayText, { color: colors.primary }]}>
                  {activePostIndex + 1}/{filteredPosts.length}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <BizShareLoader
              label="Loading posts..."
              textColor={colors.textMuted}
            />
          ) : filteredPosts.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={styles.emptyIcon}>📝</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No posts yet
              </Text>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Business posts and updates will appear here.
              </Text>
            </View>
          ) : (
            <>
              <FlatList
                ref={postsListRef}
                data={filteredPosts}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={snapInterval}
                snapToAlignment="start"
                decelerationRate="fast"
                contentContainerStyle={styles.postsCarouselContent}
                ItemSeparatorComponent={() => (
                  <View style={{ width: CARD_GAP }} />
                )}
                onScrollBeginDrag={() => setIsDraggingPosts(true)}
                onScrollEndDrag={() => setIsDraggingPosts(false)}
                onMomentumScrollEnd={handlePostsMomentumEnd}
                getItemLayout={(_, index) => ({
                  length: snapInterval,
                  offset: snapInterval * index,
                  index,
                })}
                renderItem={renderPostCard}
              />

              {filteredPosts.length > 1 && (
                <View style={styles.paginationRow}>
                  <TouchableOpacity
                    style={[
                      styles.pageNavBtn,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                    onPress={() => scrollToPostIndex(activePostIndex - 1)}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>

                  <View style={styles.dotsRow}>
                    {filteredPosts.slice(0, 10).map((post, idx) => {
                      const active = idx === activePostIndex;
                      return (
                        <TouchableOpacity
                          key={post.id}
                          onPress={() => scrollToPostIndex(idx)}
                          style={[
                            styles.dot,
                            {
                              backgroundColor: active
                                ? colors.primary
                                : colors.border,
                              width: active ? 18 : 7,
                            },
                          ]}
                        />
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.pageNavBtn,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                    onPress={() => scrollToPostIndex(activePostIndex + 1)}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>

        {/* All Products & Services swiping to bottom */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {search ? "Matching products & services" : "Products & Services"}
              </Text>
              <Text
                style={[styles.sectionSubtitle, { color: colors.textMuted }]}
              >
                Swipe down to explore all {filteredListings.length} listings
              </Text>
            </View>

            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/discover",
                  params: { tab: "All" },
                })
              }
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>
                Discover ›
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick All / Products / Services Filter Pills */}
          <View style={styles.listingFilterChips}>
            {(
              [
                { key: "ALL", label: "All" },
                { key: "PRODUCT", label: "Products" },
                { key: "SERVICE", label: "Services" },
              ] as { key: HomeListingFilter; label: string }[]
            ).map((opt) => {
              const active = listingTypeFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceAlt,
                    },
                  ]}
                  onPress={() => setListingTypeFilter(opt.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? "#FFFFFF" : colors.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {loading ? (
            <BizShareLoader
              label="Loading products & services..."
              textColor={colors.textMuted}
            />
          ) : filteredListings.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No listings found
              </Text>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Try another search or switch between All, Products, and
                Services.
              </Text>
            </View>
          ) : (
            <View style={styles.productGrid}>
              {filteredListings.map((listing) => {
                const thumbUri =
                  listing.imageURL ||
                  (Array.isArray(listing.imageURLs)
                    ? listing.imageURLs[0]
                    : null);
                const photoCount = Array.isArray(listing.imageURLs)
                  ? listing.imageURLs.length
                  : thumbUri
                    ? 1
                    : 0;

                return (
                  <TouchableOpacity
                    key={listing.id}
                    style={[
                      styles.productCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    activeOpacity={0.85}
                    onPress={() => openListingDetails(listing.id)}
                  >
                    {thumbUri ? (
                      <Image
                        source={{ uri: thumbUri }}
                        style={[
                          styles.productImage,
                          { backgroundColor: colors.surfaceAlt },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.imagePlaceholder,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text style={styles.placeholderIcon}>
                          {listing.type === "SERVICE" ? "🛠️" : "📦"}
                        </Text>
                      </View>
                    )}

                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.typeBadgeText}>
                        {listing.type === "SERVICE" ? "SERVICE" : "PRODUCT"}
                      </Text>
                    </View>

                    {photoCount > 1 && (
                      <View style={styles.photoCountBadge}>
                        <Ionicons
                          name="images-outline"
                          size={10}
                          color="#FFFFFF"
                        />
                        <Text style={styles.photoCountText}>{photoCount}</Text>
                      </View>
                    )}

                    <View style={styles.productDetails}>
                      <Text
                        style={[styles.productName, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        {listing.title}
                      </Text>

                      <Text
                        style={[
                          styles.categoryMicro,
                          { color: colors.primary },
                        ]}
                        numberOfLines={1}
                      >
                        {listing.category}
                      </Text>

                      <Text
                        style={[
                          styles.productBusiness,
                          { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        {listing.businessName}
                      </Text>

                      <View style={styles.ratingRow}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text
                          style={[
                            styles.ratingText,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {listing.totalRatings > 0
                            ? `${Number(listing.averageRating || 0).toFixed(1)} (${listing.totalRatings})`
                            : "New"}
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.productPrice,
                          { color: colors.primary },
                        ]}
                      >
                        {formatPrice(listing.price)}
                      </Text>

                      <Text
                        style={[
                          styles.availability,
                          listing.availability === "AVAILABLE"
                            ? { color: colors.primary }
                            : { color: colors.danger },
                        ]}
                      >
                        {listing.availability === "AVAILABLE"
                          ? "Available"
                          : "Unavailable"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 96,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 12,
    marginTop: 2,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  bellDot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  searchContainer: {
    marginHorizontal: 20,
    marginTop: 10,
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  clearSearch: {
    fontSize: 16,
    paddingHorizontal: 5,
  },
  postsHeroSection: {
    marginTop: 18,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 3,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: "700",
  },
  autoPlayPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  autoPlayText: {
    fontSize: 11,
    fontWeight: "700",
  },
  postsCarouselContent: {
    paddingHorizontal: 20,
  },
  postCard: {
    borderRadius: 18,
    borderWidth: 1,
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
  },
  postBusinessIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },
  postBusinessIconText: {
    fontSize: 20,
  },
  postHeaderInfo: {
    flex: 1,
    marginLeft: 11,
  },
  postBusinessName: {
    fontSize: 14,
    fontWeight: "700",
  },
  postDate: {
    fontSize: 10,
    marginTop: 3,
  },
  verifiedPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  postVerified: {
    fontSize: 11,
    fontWeight: "700",
  },
  postCaption: {
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  postImage: {
    width: "100%",
    height: 245,
  },
  postNoImageBanner: {
    height: 110,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  postNoImageText: {
    fontSize: 13,
    fontWeight: "700",
  },
  postActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
    borderTopWidth: 1,
  },
  postActionButton: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
  },
  postLiked: {
    backgroundColor: "#FCE8ED",
  },
  postActionIcon: {
    fontSize: 15,
    color: "#E11D48",
  },
  postActionText: {
    fontSize: 11,
    fontWeight: "600",
  },
  postLikedText: {
    color: "#E11D48",
  },
  visitBizButton: {
    marginLeft: "auto",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 16,
  },
  visitBizText: {
    fontSize: 11,
    fontWeight: "700",
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 12,
    paddingHorizontal: 20,
  },
  pageNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  commentsSection: {
    borderTopWidth: 1,
    padding: 14,
  },
  commentsTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
  },
  noComments: {
    fontSize: 11,
    marginBottom: 10,
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 11,
  },
  commentAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  commentAvatarPlaceholder: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  commentContent: {
    flex: 1,
    marginLeft: 9,
    borderRadius: 11,
    padding: 9,
  },
  commentUser: {
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 3,
  },
  commentText: {
    fontSize: 12,
    lineHeight: 17,
  },
  commentInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  commentInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 80,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12,
  },
  sendCommentButton: {
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  sendCommentText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  listingFilterChips: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  productCard: {
    width: "48%",
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 15,
    overflow: "hidden",
    position: "relative",
  },
  productImage: {
    width: "100%",
    height: 128,
  },
  imagePlaceholder: {
    width: "100%",
    height: 128,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderIcon: {
    fontSize: 38,
  },
  typeBadge: {
    position: "absolute",
    top: 9,
    left: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  typeBadgeText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "700",
  },
  photoCountBadge: {
    position: "absolute",
    top: 9,
    right: 9,
    backgroundColor: "rgba(0,0,0,0.62)",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  photoCountText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },
  productDetails: {
    padding: 11,
  },
  productName: {
    fontSize: 12,
    fontWeight: "700",
  },
  categoryMicro: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 3,
  },
  productBusiness: {
    fontSize: 10,
    marginTop: 3,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    flexWrap: "wrap",
  },
  ratingText: {
    fontSize: 10,
    fontWeight: "700",
  },
  productPrice: {
    fontSize: 13,
    fontWeight: "800",
    marginTop: 6,
  },
  availability: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 4,
  },
  emptyContainer: {
    marginHorizontal: 20,
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyIcon: {
    fontSize: 38,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
  },
  emptyText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 7,
  },
});
