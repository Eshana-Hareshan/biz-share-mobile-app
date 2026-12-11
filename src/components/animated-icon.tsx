import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeOut,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export function AnimatedSplashOverlay() {
  const [readyToHide, setReadyToHide] = useState(false);
  const [visible, setVisible] = useState(true);

  const pulse = useSharedValue(1);
  const progress = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 450, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 450, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    progress.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });

    const timer = setTimeout(() => {
      setReadyToHide(true);
    }, 950);

    return () => clearTimeout(timer);
  }, [pulse, progress]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const barAnimatedStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  if (!visible) return null;

  const exitKeyframe = new Keyframe({
    0: {
      opacity: 1,
      transform: [{ scale: 1 }],
    },
    100: {
      opacity: 0,
      transform: [{ scale: 1.06 }],
      easing: Easing.out(Easing.cubic),
    },
  });

  if (readyToHide) {
    return (
      <Animated.View
        entering={undefined}
        exiting={FadeOut}
        style={styles.splashOverlay}
      >
        <Animated.View
          entering={exitKeyframe.duration(380).withCallback((finished) => {
            "worklet";
            if (finished) {
              scheduleOnRN(setVisible, false);
            }
          })}
          style={styles.splashInner}
        >
          <View style={styles.logoCard}>
            <Ionicons name="storefront" size={42} color="#159B62" />
          </View>
          <Text style={styles.brandWordmark}>
            Biz<Text style={styles.brandAccent}>Share</Text>
          </Text>
          <Text style={styles.brandTagline}>
            Discover Local Businesses & Services
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: "100%" }]} />
          </View>
        </Animated.View>
      </Animated.View>
    );
  }

  return (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().catch(() => {});
      }}
      style={styles.splashOverlay}
    >
      <View style={styles.bubbleDecorTop} />
      <View style={styles.bubbleDecorBottom} />

      <View style={styles.splashInner}>
        <Animated.View style={[styles.logoCard, logoAnimatedStyle]}>
          <Ionicons name="storefront" size={42} color="#159B62" />
        </Animated.View>

        <Text style={styles.brandWordmark}>
          Biz<Text style={styles.brandAccent}>Share</Text>
        </Text>
        <Text style={styles.brandTagline}>
          Discover Local Businesses & Services
        </Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, barAnimatedStyle]} />
        </View>
      </View>
    </View>
  );
}

/**
 * Compact branded BizShare loading indicator for screen loading states.
 */
export function BizShareLoader({
  label = "Loading...",
  textColor = "#6B7280",
}: {
  label?: string;
  textColor?: string;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 550, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [pulse]);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.95 + pulse.value * 0.12 }],
    opacity: 0.65 + pulse.value * 0.35,
  }));

  return (
    <View style={styles.inlineLoaderWrap}>
      <Animated.View style={[styles.inlineLogoBadge, badgeAnimatedStyle]}>
        <Ionicons name="storefront" size={24} color="#FFFFFF" />
      </Animated.View>
      <Text style={styles.inlineBrand}>
        Biz<Text style={styles.inlineBrandAccent}>Share</Text>
      </Text>
      <Text style={[styles.inlineLabel, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0E291F",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    overflow: "hidden",
  },
  bubbleDecorTop: {
    position: "absolute",
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(21, 155, 98, 0.22)",
  },
  bubbleDecorBottom: {
    position: "absolute",
    bottom: -90,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(27, 181, 115, 0.16)",
  },
  splashInner: {
    alignItems: "center",
    paddingHorizontal: 32,
  },
  logoCard: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  brandWordmark: {
    fontSize: 34,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 18,
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: "#38D393",
  },
  brandTagline: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.78)",
    marginTop: 6,
    fontWeight: "500",
  },
  progressTrack: {
    width: 150,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    marginTop: 22,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: "#38D393",
  },
  inlineLoaderWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 28,
  },
  inlineLogoBadge: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: "#159B62",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#159B62",
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  inlineBrand: {
    fontSize: 17,
    fontWeight: "800",
    color: "#159B62",
    marginTop: 10,
  },
  inlineBrandAccent: {
    color: "#1BB573",
  },
  inlineLabel: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "500",
  },
});
