import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import StarRating from "@/components/star-rating";
import { auth } from "@/services/firebase/config";
import {
  RatingItem,
  RatingSummary,
  StarValue,
  deleteUserRating,
  submitOrUpdateRating,
} from "@/services/firebase/rating.service";
import { useAppTheme } from "@/context/theme-context";

interface RatingSectionProps {
  listingId: string;
  listingType: "PRODUCT" | "SERVICE";
  ownerId?: string;
  summary: RatingSummary;
  ratings: RatingItem[];
  userRating: RatingItem | null;
  loading?: boolean;
  onRatingChanged: () => Promise<void> | void;
}

export default function RatingSection({
  listingId,
  listingType,
  ownerId,
  summary,
  ratings,
  userRating,
  loading = false,
  onRatingChanged,
}: RatingSectionProps) {
  const { colors } = useAppTheme();
  const currentUid = auth.currentUser?.uid;
  const isOwner = Boolean(currentUid && ownerId && currentUid === ownerId);

  const [selectedStars, setSelectedStars] = useState<number>(
    userRating?.rating ?? 0
  );
  const [reviewText, setReviewText] = useState(userRating?.review || "");
  const [isEditing, setIsEditing] = useState(!userRating);
  const [submitting, setSubmitting] = useState(false);

  const userRatingSyncKey = userRating
    ? `${userRating.id}|${userRating.rating}|${userRating.review}`
    : "none";
  const [prevUserRatingSyncKey, setPrevUserRatingSyncKey] =
    useState(userRatingSyncKey);

  if (userRatingSyncKey !== prevUserRatingSyncKey) {
    setPrevUserRatingSyncKey(userRatingSyncKey);
    if (userRating) {
      setSelectedStars(userRating.rating);
      setReviewText(userRating.review || "");
      setIsEditing(false);
    } else {
      setSelectedStars(0);
      setReviewText("");
      setIsEditing(true);
    }
  }

  const handleSubmit = async () => {
    if (!auth.currentUser) {
      Alert.alert("Login Required", "Please log in to submit a rating.");
      return;
    }

    if (isOwner) {
      Alert.alert("Not Allowed", "You cannot rate your own listing.");
      return;
    }

    if (selectedStars < 1 || selectedStars > 5) {
      Alert.alert("Rating Required", "Please select 1 to 5 stars.");
      return;
    }

    try {
      setSubmitting(true);
      await submitOrUpdateRating({
        listingId,
        rating: selectedStars,
        review: reviewText,
      });
      await onRatingChanged();
      setIsEditing(false);
      Alert.alert(
        "Thank You!",
        userRating
          ? "Your rating has been updated."
          : "Your rating has been submitted."
      );
    } catch (error: any) {
      Alert.alert("Error", error.message || "Unable to save your rating.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Rating",
      "Are you sure you want to remove your rating?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSubmitting(true);
              await deleteUserRating(listingId);
              await onRatingChanged();
              setSelectedStars(0);
              setReviewText("");
              setIsEditing(true);
            } catch (error: any) {
              Alert.alert(
                "Error",
                error.message || "Unable to delete rating."
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Recently";
    if (typeof timestamp?.toDate === "function") {
      return timestamp.toDate().toLocaleDateString("en-LK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    if (typeof timestamp === "number") {
      return new Date(timestamp).toLocaleDateString("en-LK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    return "Recently";
  };

  const reviewHeading =
    listingType === "SERVICE" ? "Customer Reviews" : "User Reviews";

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Ratings & Reviews
      </Text>

      {/* Aggregate Summary Card */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View
          style={[styles.scoreColumn, { borderRightColor: colors.border }]}
        >
          <Text style={[styles.averageNumber, { color: colors.text }]}>
            {summary.totalRatings > 0
              ? summary.averageRating.toFixed(1)
              : "0.0"}
          </Text>
          <Text style={[styles.outOfText, { color: colors.textMuted }]}>
            out of 5
          </Text>
          <StarRating rating={summary.averageRating} size={16} />
          <Text style={[styles.totalReviewsText, { color: colors.primary }]}>
            Total Reviews: {summary.totalRatings}
          </Text>
        </View>

        <View style={styles.distributionColumn}>
          {([5, 4, 3, 2, 1] as StarValue[]).map((star) => {
            const count = summary.distribution[star] || 0;
            const percent =
              summary.totalRatings > 0
                ? (count / summary.totalRatings) * 100
                : 0;

            return (
              <View key={star} style={styles.distRow}>
                <Text
                  style={[styles.distStarLabel, { color: colors.textSecondary }]}
                >
                  {star}★
                </Text>
                <View
                  style={[styles.distTrack, { backgroundColor: colors.border }]}
                >
                  <View style={[styles.distFill, { width: `${percent}%` }]} />
                </View>
                <Text style={[styles.distCount, { color: colors.textMuted }]}>
                  {count}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Interactive Rating Form */}
      {isOwner ? (
        <View
          style={[styles.ownerNotice, { backgroundColor: colors.surfaceAlt }]}
        >
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={colors.textMuted}
          />
          <Text
            style={[styles.ownerNoticeText, { color: colors.textSecondary }]}
          >
            You cannot rate your own listing.
          </Text>
        </View>
      ) : userRating && !isEditing ? (
        <View
          style={[
            styles.existingRatingCard,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primary,
            },
          ]}
        >
          <View style={styles.existingHeader}>
            <Text style={[styles.existingTitle, { color: colors.text }]}>
              Your Rating
            </Text>
            <View style={styles.existingActions}>
              <TouchableOpacity
                style={[
                  styles.editChip,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setIsEditing(true)}
              >
                <Ionicons
                  name="create-outline"
                  size={14}
                  color={colors.primary}
                />
                <Text style={[styles.editChipText, { color: colors.primary }]}>
                  Edit
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.deleteChip,
                  { backgroundColor: colors.dangerSoft },
                ]}
                onPress={handleDelete}
                disabled={submitting}
              >
                <Ionicons
                  name="trash-outline"
                  size={14}
                  color={colors.danger}
                />
              </TouchableOpacity>
            </View>
          </View>
          <StarRating rating={userRating.rating} size={20} />
          {userRating.review ? (
            <Text
              style={[styles.existingReview, { color: colors.textSecondary }]}
            >
              {userRating.review}
            </Text>
          ) : (
            <Text style={[styles.noReviewNote, { color: colors.textMuted }]}>
              No written review added.
            </Text>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {userRating
              ? "Edit Your Rating"
              : `Rate this ${listingType === "SERVICE" ? "Service" : "Product"}`}
          </Text>

          <View style={styles.starInputRow}>
            <StarRating
              rating={selectedStars}
              size={30}
              editable
              onChange={setSelectedStars}
            />
            {selectedStars > 0 && (
              <Text
                style={[styles.selectedStarLabel, { color: colors.primary }]}
              >
                {selectedStars} / 5
              </Text>
            )}
          </View>

          <TextInput
            style={[
              styles.reviewInput,
              {
                borderColor: colors.border,
                color: colors.text,
                backgroundColor: colors.surface,
              },
            ]}
            placeholder="Write an optional review..."
            placeholderTextColor={colors.textMuted}
            value={reviewText}
            onChangeText={setReviewText}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <View style={styles.formButtonsRow}>
            {userRating && (
              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  { backgroundColor: colors.surfaceAlt },
                ]}
                onPress={() => {
                  setSelectedStars(userRating.rating);
                  setReviewText(userRating.review || "");
                  setIsEditing(false);
                }}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: colors.primary },
                submitting && styles.disabledButton,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {userRating ? "Update Rating" : "Submit Rating"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Reviews List */}
      <Text style={[styles.reviewsHeading, { color: colors.text }]}>
        {reviewHeading} ({ratings.length})
      </Text>

      {loading ? (
        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={styles.loader}
        />
      ) : ratings.length === 0 ? (
        <View
          style={[styles.emptyReviews, { backgroundColor: colors.surface }]}
        >
          <Ionicons
            name="chatbubble-outline"
            size={28}
            color={colors.textMuted}
          />
          <Text style={[styles.emptyReviewsText, { color: colors.textMuted }]}>
            No reviews yet. Be the first to share your experience!
          </Text>
        </View>
      ) : (
        ratings.map((item) => {
          const isEdited =
            item.updatedAt?.toMillis?.() &&
            item.createdAt?.toMillis?.() &&
            item.updatedAt.toMillis() > item.createdAt.toMillis() + 2000;

          return (
            <View
              key={item.id}
              style={[
                styles.reviewCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.reviewHeader}>
                {item.userAvatar ? (
                  <Image
                    source={{ uri: item.userAvatar }}
                    style={[
                      styles.avatar,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  />
                ) : (
                  <View
                    style={[
                      styles.avatarPlaceholder,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Ionicons name="person" size={16} color={colors.primary} />
                  </View>
                )}

                <View style={styles.reviewerInfo}>
                  <Text
                    style={[styles.reviewerName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.userName || "BizShare User"}
                  </Text>
                  <Text
                    style={[styles.reviewDate, { color: colors.textMuted }]}
                  >
                    {formatDate(item.updatedAt || item.createdAt)}
                    {isEdited ? " • Edited" : ""}
                  </Text>
                </View>

                <StarRating rating={item.rating} size={14} />
              </View>

              {item.review ? (
                <Text
                  style={[styles.reviewBody, { color: colors.textSecondary }]}
                >
                  {item.review}
                </Text>
              ) : null}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  summaryCard: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    gap: 16,
    marginBottom: 16,
  },
  scoreColumn: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 100,
    borderRightWidth: 1,
    paddingRight: 14,
  },
  averageNumber: {
    fontSize: 30,
    fontWeight: "800",
  },
  outOfText: {
    fontSize: 11,
    marginBottom: 6,
  },
  totalReviewsText: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 8,
  },
  distributionColumn: {
    flex: 1,
    justifyContent: "center",
    gap: 5,
  },
  distRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  distStarLabel: {
    width: 24,
    fontSize: 11,
    fontWeight: "700",
  },
  distTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    overflow: "hidden",
  },
  distFill: {
    height: "100%",
    backgroundColor: "#F59E0B",
    borderRadius: 4,
  },
  distCount: {
    width: 22,
    fontSize: 11,
    textAlign: "right",
  },
  ownerNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  ownerNoticeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  existingRatingCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
  },
  existingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  existingTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  existingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  editChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  deleteChip: {
    padding: 6,
    borderRadius: 8,
  },
  existingReview: {
    fontSize: 13,
    marginTop: 8,
    lineHeight: 19,
  },
  noReviewNote: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 6,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    marginBottom: 18,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 10,
  },
  starInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  selectedStarLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    minHeight: 78,
  },
  formButtonsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: "center",
  },
  cancelButtonText: {
    fontWeight: "700",
    fontSize: 13,
  },
  submitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  reviewsHeading: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 10,
  },
  loader: {
    marginVertical: 16,
  },
  emptyReviews: {
    alignItems: "center",
    paddingVertical: 22,
    borderRadius: 12,
  },
  emptyReviewsText: {
    marginTop: 8,
    fontSize: 12,
    textAlign: "center",
  },
  reviewCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    marginBottom: 10,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewerInfo: {
    flex: 1,
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: "700",
  },
  reviewDate: {
    fontSize: 11,
    marginTop: 2,
  },
  reviewBody: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 9,
  },
});
