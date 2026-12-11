import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export interface NativeMapViewProps {
  latitude: number;
  longitude: number;
  onSelectCoordinate?: (latitude: number, longitude: number) => void;
  interactive?: boolean;
  markerTitle?: string;
  style?: ViewStyle;
}

export default function NativeMapView({
  latitude,
  longitude,
  markerTitle = "Selected Location",
  style,
}: NativeMapViewProps) {
  return (
    <View style={[styles.fallback, style]}>
      <Ionicons name="map-outline" size={34} color="#159B62" />
      <Text style={styles.title}>{markerTitle}</Text>
      <Text style={styles.coords}>
        {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </Text>
      <Text style={styles.hint}>
        Interactive Google Maps preview is available on Android and iOS devices.
        Use search above to pick an address.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    width: "100%",
    height: "100%",
    backgroundColor: "#F0F7F2",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "700",
    color: "#172B24",
  },
  coords: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#159B62",
  },
  hint: {
    marginTop: 6,
    fontSize: 11,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 16,
  },
});
