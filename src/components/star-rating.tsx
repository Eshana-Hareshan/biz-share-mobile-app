import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface StarRatingProps {
  rating: number;
  size?: number;
  editable?: boolean;
  onChange?: (rating: number) => void;
  color?: string;
}

export default function StarRating({
  rating,
  size = 18,
  editable = false,
  onChange,
  color = "#F59E0B",
}: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <View style={styles.row}>
      {stars.map((star) => {
        const iconName =
          rating >= star
            ? "star"
            : rating >= star - 0.5
              ? "star-half"
              : "star-outline";

        if (editable && onChange) {
          return (
            <TouchableOpacity
              key={star}
              onPress={() => onChange(star)}
              activeOpacity={0.7}
              style={styles.touchableStar}
            >
              <Ionicons
                name={rating >= star ? "star" : "star-outline"}
                size={size}
                color={rating >= star ? color : "#D1D5DB"}
              />
            </TouchableOpacity>
          );
        }

        return (
          <Ionicons
            key={star}
            name={iconName}
            size={size}
            color={iconName === "star-outline" ? "#D1D5DB" : color}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  touchableStar: {
    padding: 3,
  },
});
