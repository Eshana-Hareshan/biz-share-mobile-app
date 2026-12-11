import React, {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { BlurTargetView, BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useAppTheme } from "@/context/theme-context";

const VISIBLE_TABS: {
  name: string;
  href: "/" | "/discover" | "/create" | "/favorites" | "/profile";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    name: "index",
    href: "/",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    name: "discover",
    href: "/discover",
    label: "Discover",
    icon: "compass-outline",
    activeIcon: "compass",
  },
  {
    name: "create",
    href: "/create",
    label: "Create",
    icon: "add-circle-outline",
    activeIcon: "add-circle",
  },
  {
    name: "favorites",
    href: "/favorites",
    label: "Favorites",
    icon: "heart-outline",
    activeIcon: "heart",
  },
  {
    name: "profile",
    href: "/profile",
    label: "Profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];

const BAR_HORIZONTAL_PADDING = 6;

function resolveTabIndexFromPathname(pathname: string): number {
  const normalized = pathname === "" ? "/" : pathname;
  return VISIBLE_TABS.findIndex((tab) =>
    tab.href === "/"
      ? normalized === "/" || normalized === "/index"
      : normalized === tab.href || normalized.startsWith(`${tab.href}/`)
  );
}

interface WaterBubbleTabBarProps {
  blurTarget: React.RefObject<ComponentRef<typeof View> | null>;
}

function WaterBubbleTabBar({ blurTarget }: WaterBubbleTabBarProps) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { colors, isDark } = useAppTheme();

  const [barWidth, setBarWidth] = useState(0);
  const [lastTabIndex, setLastTabIndex] = useState(0);

  const matchedIndex = resolveTabIndexFromPathname(pathname);
  if (matchedIndex >= 0 && matchedIndex !== lastTabIndex) {
    setLastTabIndex(matchedIndex);
  }
  const activeVisibleIndex = matchedIndex >= 0 ? matchedIndex : lastTabIndex;

  const tabCount = VISIBLE_TABS.length;
  const innerWidth = Math.max(0, barWidth - BAR_HORIZONTAL_PADDING * 2);
  const tabWidth = innerWidth / tabCount;

  const bubbleX = useSharedValue(0);
  const stretchX = useSharedValue(1);
  const stretchY = useSharedValue(1);
  const dragStartX = useSharedValue(0);
  const hasInitializedBubble = useRef(false);

  const navigateToVisibleIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(targetIdx, tabCount - 1));
      const targetTab = VISIBLE_TABS[clamped];
      if (!targetTab) return;
      if (clamped !== activeVisibleIndex) {
        setLastTabIndex(clamped);
        router.navigate(targetTab.href);
      }
    },
    [activeVisibleIndex, router, tabCount]
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-8, 8])
        .onStart(() => {
          dragStartX.value = bubbleX.value;
          stretchX.value = withTiming(1.14, { duration: 100 });
          stretchY.value = withTiming(0.9, { duration: 100 });
        })
        .onUpdate((event) => {
          if (tabWidth <= 0) return;
          const maxOffset = (tabCount - 1) * tabWidth;
          const nextX = Math.max(
            0,
            Math.min(maxOffset, dragStartX.value + event.translationX)
          );
          bubbleX.value = nextX;
        })
        .onEnd((event) => {
          if (tabWidth <= 0) return;
          const projected = bubbleX.value + event.velocityX * 0.06;
          const targetIndex = Math.max(
            0,
            Math.min(tabCount - 1, Math.round(projected / tabWidth))
          );
          bubbleX.value = withSpring(targetIndex * tabWidth, {
            damping: 16,
            stiffness: 185,
            mass: 0.78,
          });
          stretchX.value = withSpring(1, { damping: 14, stiffness: 200 });
          stretchY.value = withSpring(1, { damping: 14, stiffness: 200 });
          scheduleOnRN(navigateToVisibleIndex, targetIndex);
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabWidth, tabCount, navigateToVisibleIndex]
  );

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = activeVisibleIndex * tabWidth;
    if (!hasInitializedBubble.current) {
      hasInitializedBubble.current = true;
      bubbleX.value = targetX;
      return;
    }
    bubbleX.value = withSpring(targetX, {
      damping: 16,
      stiffness: 185,
      mass: 0.78,
    });
    stretchX.value = withSequence(
      withTiming(1.16, { duration: 120 }),
      withSpring(1, { damping: 14, stiffness: 200 })
    );
    stretchY.value = withSequence(
      withTiming(0.88, { duration: 120 }),
      withSpring(1, { damping: 14, stiffness: 200 })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVisibleIndex, tabWidth]);

  const bubbleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bubbleX.value },
      { scaleX: stretchX.value },
      { scaleY: stretchY.value },
    ],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && Math.abs(nextWidth - barWidth) > 0.5) {
      setBarWidth(nextWidth);
    }
  };

  const bottomPadding = Math.max(insets.bottom, 10);
  const androidBlurMethod =
    Platform.OS === "android" ? "dimezisBlurView" : undefined;

  return (
    <View pointerEvents="box-none" style={styles.dockWrapper}>
      {/* Full-width blurred backdrop under and around the floating tabs */}
      <BlurView
        blurTarget={blurTarget}
        blurMethod={androidBlurMethod}
        intensity={72}
        tint={isDark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
        style={[
          styles.dockBlurArea,
          {
            paddingBottom: bottomPadding,
            backgroundColor: isDark
              ? "rgba(13, 21, 18, 0.52)"
              : "rgba(255, 255, 255, 0.56)",
            borderTopColor: isDark
              ? "rgba(255, 255, 255, 0.08)"
              : "rgba(23, 43, 36, 0.07)",
          },
        ]}
      >
        <GestureDetector gesture={panGesture}>
          <BlurView
            blurTarget={blurTarget}
            blurMethod={androidBlurMethod}
            intensity={88}
            tint={isDark ? "dark" : "light"}
            onLayout={handleLayout}
            style={[
              styles.pillBar,
              {
                backgroundColor: isDark
                  ? "rgba(21, 33, 28, 0.65)"
                  : "rgba(255, 255, 255, 0.72)",
                borderColor: isDark
                  ? "rgba(56, 211, 147, 0.24)"
                  : "rgba(21, 155, 98, 0.18)",
              },
            ]}
          >
            {/* Clean Animated Water Bubble (no back white dots) */}
            {tabWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.waterBubble,
                  {
                    width: tabWidth,
                    backgroundColor: isDark
                      ? "rgba(27, 181, 115, 0.26)"
                      : "rgba(21, 155, 98, 0.15)",
                    borderColor: isDark
                      ? "rgba(56, 211, 147, 0.45)"
                      : "rgba(21, 155, 98, 0.34)",
                  },
                  bubbleAnimatedStyle,
                ]}
              />
            )}

            {VISIBLE_TABS.map((tab, idx) => {
              const focused = idx === activeVisibleIndex;
              const iconColor = focused ? colors.primary : colors.textMuted;

              return (
                <Pressable
                  key={tab.name}
                  style={styles.tabItem}
                  onPress={() => navigateToVisibleIndex(idx)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={tab.label}
                >
                  <Ionicons
                    name={focused ? tab.activeIcon : tab.icon}
                    size={focused ? 22 : 20}
                    color={iconColor}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: iconColor,
                        fontWeight: focused ? "800" : "600",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </BlurView>
        </GestureDetector>
      </BlurView>
    </View>
  );
}

export default function AppTabs() {
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  return (
    <View style={styles.root}>
      <BlurTargetView ref={blurTargetRef} style={styles.root}>
        <Tabs
          tabBar={() => null}
          screenOptions={{
            headerShown: false,
            animation: "shift",
            transitionSpec: {
              animation: "timing",
              config: {
                duration: 240,
                easing: Easing.out(Easing.cubic),
              },
            },
            sceneStyleInterpolator: ({ current }) => ({
              sceneStyle: {
                opacity: current.progress.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [0.15, 1, 0.15],
                }),
                transform: [
                  {
                    translateX: current.progress.interpolate({
                      inputRange: [-1, 0, 1],
                      outputRange: [-110, 0, 110],
                    }),
                  },
                ],
              },
            }),
          }}
        >
          <Tabs.Screen name="index" options={{ title: "Home" }} />
          <Tabs.Screen name="discover" options={{ title: "Discover" }} />
          <Tabs.Screen name="create" options={{ title: "Create" }} />
          <Tabs.Screen name="favorites" options={{ title: "Favorites" }} />
          <Tabs.Screen name="profile" options={{ title: "Profile" }} />
          <Tabs.Screen name="explore" options={{ href: null }} />
        </Tabs>
      </BlurTargetView>

      <WaterBubbleTabBar blurTarget={blurTargetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dockWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  dockBlurArea: {
    paddingTop: 10,
    paddingHorizontal: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pillBar: {
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    paddingHorizontal: BAR_HORIZONTAL_PADDING,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
    shadowColor: "#0B241A",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  waterBubble: {
    position: "absolute",
    left: BAR_HORIZONTAL_PADDING,
    top: 6,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.2,
  },
  tabItem: {
    flex: 1,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
});
