import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  BackHandler,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

// MAKE SURE THESE PATHS MATCH WHERE YOU SAVED THE COMPONENTS
import ExitGuestMode from "../../../components/ExitGuestMode";
import WelcomeGuestMode from "../../../components/WelcomeGuestMode";
import { useTheme } from "../../../../context/ThemeContext";

const { width } = Dimensions.get("window");

const SCREEN_PADDING = 20;
const GAP = 12;
const HALF_WIDTH = (width - SCREEN_PADDING * 2 - GAP) / 2;
const HAZARD_CARD_WIDTH = (width - 40 - 15) / 2;
const GUIDE_CARD_WIDTH = (width - 40 - 20) / 3;

const HEADER_EDGE = "#9A1F2E";
const HEADER_EDGE_DEPTH = 6;

const palette = {
  light: {
    bg: "#F7F5F7",
    surface: "#FFFFFF",
    border: "#EDE8EC",
    text: "#1C1B20",
    textMuted: "#6E6A74",
    accent: "#C53646",
    accentText: "#C53646",
    accentSoft: "#FDECEE",
    blueSoft: "#EAF3FF",
    blue: "#1F6FEB",
    hazardFace: "#FFFFFF",
    hazardBorder: "#F6D0D5",
    hazardEdge: "#E9A3AC",
    hazardChip: "#ffffff",
    hazardIcon: "#C53646",
    headerShadow: "#9CA3AF",
    bgCircle: "rgba(197, 54, 70, 0.07)",
    bgCircleAlt: "rgba(197, 54, 70, 0.04)",
  },
  dark: {
    bg: "#0B1120",
    surface: "#1E293B",
    border: "#334155",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    accent: "#C53646",
    accentText: "#F0707F",
    accentSoft: "#2A161A",
    blueSoft: "#13243D",
    blue: "#6AAEFF",
    hazardFace: "#1E293B",
    hazardBorder: "#4A2A33",
    hazardEdge: "#7A2A36",
    hazardChip: "#ac344005",
    hazardIcon: "#ffffff",
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

type Colors = typeof palette.light;

// --- HELPERS ---
const getMaterialIcon = (iconName: string) => {
  switch (iconName) {
    case "IconPolice":
      return "police-badge";
    case "IconMedical":
      return "hospital-building";
    case "IconFire":
      return "fire";
    case "IconAlert":
      return "phone";
    case "IconHome":
      return "home-variant";
    case "IconLightning":
      return "lightbulb-on-outline";
    case "IconWater":
      return "water";
    case "IconEarthquake":
      return "image-broken-variant";
    case "IconStorm":
      return "weather-hurricane";
    case "IconRun":
      return "run";
    case "IconShield":
      return "shield-home-outline";
    case "IconClock":
      return "clock-time-four-outline";
    case "IconFirstAid":
      return "medical-bag";
    default:
      return "alert-circle-outline";
  }
};

const getHotlineTheme = (cat: string = "") => {
  const c = cat.toLowerCase();
  if (c.includes("law") || c.includes("police"))
    return { accent: "#D93A4D", tintLight: "#FFECEE", tintDark: "#2F171B" };
  if (c.includes("fire"))
    return { accent: "#D93A4D", tintLight: "#FFECEE", tintDark: "#2F171B" };
  if (c.includes("medical") || c.includes("health"))
    return { accent: "#D93A4D", tintLight: "#FFECEE", tintDark: "#2F171B" };
  return { accent: "#D93A4D", tintLight: "#FFECEE", tintDark: "#2F171B" };
};

// --- CUSTOM UI COMPONENTS ---
type BouncyButtonProps = {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  borderColor?: string;
  depth?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children: ReactNode;
};

const BouncyButton = ({
  onPress,
  faceColor,
  edgeColor,
  borderColor,
  depth = 6,
  radius = 20,
  style,
  faceStyle,
  accessibilityLabel,
  children,
}: BouncyButtonProps) => {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.97],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[{ paddingBottom: depth }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            borderWidth: borderColor ? 2 : 0,
            borderColor: borderColor,
            transform: [{ translateY }, { scale }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

const SectionHeader = ({
  title,
  textColor,
}: {
  title: string;
  textColor: string;
}) => (
  <View style={styles.sectionHeaderRow}>
    <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
  </View>
);

// --- STATIC GUEST DATA ---
const guestHazards = [
  {
    id: 1,
    title: "Structural",
    icon: "IconHome",
    route: "/(guest-mode)/(tabs)/guest-home/guest-structural-info-page",
  },
  {
    id: 2,
    title: "Fire/Electrical",
    icon: "IconLightning",
    route: "/(guest-mode)/(tabs)/guest-home/guest-fire-electrical-info-page",
  },
];

const guestGuides = [
  {
    id: 1,
    title: "Evacuation Tips",
    icon: "IconRun",
    route: "/(guest-mode)/(tabs)/guest-home/guest-evacuation-tips-page",
  },
  {
    id: 2,
    title: "Safety Preparation",
    icon: "IconShield",
    route: "/(guest-mode)/(tabs)/guest-home/guest-safety-preparation-page",
  },
  {
    id: 3,
    title: "Before, During, \n& After",
    icon: "IconClock",
    route: "/(guest-mode)/(tabs)/guest-home/guest-before-during-after-page",
  },
];

const guestHotlines = [
  {
    id: 1,
    title: "SJDM Police Station",
    category: "Police",
    hotline: "0916-432-0401",
    icon: "IconPolice",
    route: "/(guest-mode)/(tabs)/guest-home/guest-police-hotline-page",
  },
  {
    id: 2,
    title: "Bureau of Fire Protection",
    category: "Fire",
    hotline: "0932-373-2444",
    icon: "IconFire",
    route: "/(guest-mode)/(tabs)/guest-home/guest-fire-hotline-page",
  },
  {
    id: 3,
    title: "City Health Office",
    category: "Medical",
    hotline: "0956-986-9417",
    icon: "IconMedical",
    route: "/(guest-mode)/(tabs)/guest-home/guest-health-hotline-page",
  },
  {
    id: 4,
    title: "National Emergency",
    category: "Alert",
    hotline: "911",
    icon: "IconAlert",
    route: "/(guest-mode)/(tabs)/guest-home/guest-national-hotline-page",
  },
];

export default function HomeIndex() {
  const router = useRouter();
  const lastBackPress = useRef(0);
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  // --- MODAL STATES ---
  const [showExitModal, setShowExitModal] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  // --- DYNAMIC STATE ---
  const [greeting, setGreeting] = useState("Good morning!");
  const [locationName, setLocationName] = useState("Locating...");
  const displayName = "Guest";

  // --- SHOW WELCOME MODAL ON MOUNT ---
  useEffect(() => {
    const checkWelcomeModal = async () => {
      try {
        const hasSeenWelcome = await AsyncStorage.getItem(
          "hasSeenGuestWelcome",
        );
        if (hasSeenWelcome !== "true") {
          setShowWelcomeModal(true);
          await AsyncStorage.setItem("hasSeenGuestWelcome", "true");
        }
      } catch (error) {
        console.log("Error checking welcome modal status:", error);
      }
    };
    checkWelcomeModal();
  }, []);

  // --- TIME-BASED GREETING ---
  useEffect(() => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) setGreeting("Good morning!");
    else if (currentHour < 18) setGreeting("Good afternoon!");
    else setGreeting("Good evening!");
  }, []);

  // --- FETCH LOCATION DIRECTLY ---
  useEffect(() => {
    fetchLocationSilently();
  }, []);

  const fetchLocationSilently = async () => {
    try {
      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== "granted") {
        const requested = await Location.requestForegroundPermissionsAsync();
        status = requested.status;
      }
      if (status !== "granted") {
        setLocationName("Location access denied");
        return;
      }
      let location = await Location.getCurrentPositionAsync({});
      let geocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      if (geocode.length > 0) {
        const { city, subregion, region } = geocode[0];
        setLocationName(
          `${city || subregion || "Unknown City"}, ${region || "Unknown Region"}`,
        );
      } else {
        setLocationName("Location unavailable");
      }
    } catch (error) {
      console.log("Error getting location silently", error);
      setLocationName("Location unavailable");
    }
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const currentTime = Date.now();
        if (currentTime - lastBackPress.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPress.current = currentTime;
        if (Platform.OS === "android")
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, []),
  );

  const handleConfirmExit = () => {
    setShowExitModal(false);
    AsyncStorage.removeItem("hasSeenGuestWelcome");
    router.replace("/");
  };

  // --- ANIMATIONS ---
  const scrollY = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;
  const [isStickyVisible, setIsStickyVisible] = useState(false);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ).start();
    };

    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);

    const listenerId = scrollY.addListener(({ value }) =>
      setIsStickyVisible(value >= 80),
    );
    return () => scrollY.removeListener(listenerId);
  }, [pulseAnim]);

  const stickyHeaderOpacity = scrollY.interpolate({
    inputRange: [80, 120],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const stickyHeaderTranslateY = scrollY.interpolate({
    inputRange: [80, 120],
    outputRange: [-20, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <ExitGuestMode
        visible={showExitModal}
        onCancel={() => setShowExitModal(false)}
        onConfirm={handleConfirmExit}
      />
      <WelcomeGuestMode
        visible={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
      />

      {/* PAGE BACKGROUND CIRCLES */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: c.bgCircle,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: c.bgCircleAlt,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: c.bgCircle,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      {/* STICKY HEADER */}
      <Animated.View
        pointerEvents={isStickyVisible ? "box-none" : "none"}
        style={[
          styles.stickyHeader,
          {
            shadowColor: c.headerShadow,
            opacity: stickyHeaderOpacity,
            transform: [{ translateY: stickyHeaderTranslateY }],
          },
        ]}
      >
        <View style={styles.stickyHeaderContent}>
          <Text style={styles.stickyHeaderTitle}>Welcome, {displayName}</Text>
          <TouchableOpacity
            style={styles.stickyHelpButton}
            onPress={() => setShowExitModal(true)}
          >
            <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
      >
        {/* HEADER SECTION */}
        <View
          style={[styles.headerShadowWrap, { shadowColor: c.headerShadow }]}
        >
          <View style={styles.headerContainer}>
            <View style={styles.headerBackground}>
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle1,
                  { transform: [{ translateY: circle1Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle2,
                  { transform: [{ translateY: circle2Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle3,
                  { transform: [{ translateY: circle3Anim }] },
                ]}
              />
            </View>

            <TouchableOpacity
              style={styles.exitGuestButton}
              onPress={() => setShowExitModal(true)}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            >
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              <Text style={styles.exitGuestText}>Exit Guest Mode</Text>
            </TouchableOpacity>

            <View style={styles.headerTopRow}>
              <View style={styles.headerTextBlock}>
                <Text style={styles.greetingText}>{greeting}</Text>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  Welcome, {displayName}
                </Text>
                <View style={styles.headerLocationPill}>
                  <Ionicons name="location" size={13} color="#FFFFFF" />
                  <Text style={styles.headerLocationText} numberOfLines={1}>
                    {locationName}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* HAZARDS SECTION */}
        <View style={styles.scrollableSectionContainer}>
          <View style={[styles.sectionHeaderRow, { paddingHorizontal: 20 }]}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>
              Hazards
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 15 }}
          >
            {guestHazards.map((hazard) => (
              <BouncyButton
                key={hazard.id}
                onPress={() => router.push(hazard.route as any)}
                faceColor={c.hazardFace}
                edgeColor={c.hazardEdge}
                borderColor={c.hazardBorder}
                depth={7}
                radius={22}
                style={{ width: HAZARD_CARD_WIDTH }}
                faceStyle={styles.hazardFace}
              >
                <View
                  style={[styles.hazardChip, { backgroundColor: c.hazardChip }]}
                >
                  <MaterialCommunityIcons
                    name={getMaterialIcon(hazard.icon) as any}
                    size={42}
                    color={c.hazardIcon}
                  />
                </View>
                <Text
                  style={[styles.hazardTitle, { color: c.text }]}
                  numberOfLines={1}
                >
                  {hazard.title}
                </Text>
              </BouncyButton>
            ))}
          </ScrollView>
        </View>

        {/* SAFETY GUIDE SECTION */}
        <View style={styles.scrollableSectionContainer}>
          <View style={[styles.sectionHeaderRow, { paddingHorizontal: 20 }]}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>
              Safety Guide
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
          >
            {guestGuides.map((guide) => (
              <BouncyButton
                key={guide.id}
                onPress={() => router.push(guide.route as any)}
                faceColor="#D8404F"
                edgeColor="#9A1F2E"
                depth={6}
                radius={20}
                style={{ width: GUIDE_CARD_WIDTH }}
                faceStyle={styles.guideFace}
              >
                <View style={styles.guideChip}>
                  <MaterialCommunityIcons
                    name={getMaterialIcon(guide.icon) as any}
                    size={26}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={styles.guideText} numberOfLines={2}>
                  {guide.title}
                </Text>
              </BouncyButton>
            ))}
          </ScrollView>
        </View>

        {/* EMERGENCY HOTLINES SECTION */}
        <View style={styles.sectionContainer}>
          <SectionHeader title="Emergency Hotlines" textColor={c.text} />
          <View style={styles.hotlineGrid}>
            {guestHotlines.map((hotline) => {
              const theme = getHotlineTheme(hotline.category);
              return (
                <BouncyButton
                  key={hotline.id}
                  onPress={() => router.push(hotline.route as any)}
                  faceColor={isDarkMode ? theme.tintDark : theme.tintLight}
                  edgeColor={theme.accent}
                  borderColor={`${theme.accent}40`}
                  depth={6}
                  radius={20}
                  style={{ width: HALF_WIDTH }}
                  faceStyle={styles.hotlineFace}
                >
                  <View style={styles.hotlineTopRow}>
                    <View
                      style={[
                        styles.hotlineChip,
                        { backgroundColor: theme.accent },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={getMaterialIcon(hotline.icon) as any}
                        size={20}
                        color="#FFFFFF"
                      />
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={c.textMuted}
                    />
                  </View>
                  <Text
                    style={[styles.hotlineLabel, { color: c.textMuted }]}
                    numberOfLines={2}
                  >
                    {hotline.title}
                  </Text>
                  <Text style={[styles.hotlineNumber, { color: c.text }]}>
                    {hotline.hotline}
                  </Text>
                </BouncyButton>
              );
            })}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 20 },

  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 320, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 640, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90 + HEADER_EDGE_DEPTH,
    backgroundColor: "#C53646",
    borderBottomWidth: HEADER_EDGE_DEPTH,
    borderBottomColor: HEADER_EDGE,
    zIndex: 100,
    justifyContent: "flex-end",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 12,
  },
  stickyHeaderContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 15,
  },
  stickyHeaderTitle: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  stickyHelpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },

  headerShadowWrap: {
    backgroundColor: HEADER_EDGE,
    paddingBottom: HEADER_EDGE_DEPTH,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
  },
  headerContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingTop: 50,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 24,
    overflow: "hidden",
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  bgCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  circle1: { width: 140, height: 140, top: -40, left: -40 },
  circle2: { width: 90, height: 90, top: 50, right: "30%" },
  circle3: { width: 180, height: 180, top: -60, right: -50 },

  exitGuestButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    zIndex: 2,
    paddingVertical: 5,
  },
  exitGuestText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "bold",
    marginLeft: 4,
  },

  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
    zIndex: 1,
  },
  headerTextBlock: { flex: 1, zIndex: 1 },
  greetingText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: "Gabarito",
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  headerLocationPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  headerLocationText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    marginLeft: 5,
    flexShrink: 1,
  },

  sectionContainer: { marginTop: 28, paddingHorizontal: SCREEN_PADDING },
  scrollableSectionContainer: { marginTop: 28 },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: -0.3,
  },

  hazardFace: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  hazardChip: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  hazardTitle: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 2,
    textAlign: "center",
  },

  guideFace: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  guideChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  guideText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 16,
  },

  hotlineGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP,
    rowGap: 8,
  },
  hotlineFace: { padding: 12 },
  hotlineTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  hotlineChip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  hotlineLabel: {
    fontFamily: "Gabarito",
    fontSize: 11,
    lineHeight: 15,
    height: 34,
    marginBottom: 6,
    includeFontPadding: false,
  },
  hotlineNumber: {
    fontFamily: "Gabarito",
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "bold",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
});
