import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";

// IMPORT THEME CONTEXT
import { useTheme } from "../../../context/ThemeContext";
import CallConfirmationModal from "@/app/components/CallConfirmationModal";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

// ---------------------------------------------------------------------------
// THEME TOKENS
// ---------------------------------------------------------------------------
const HEADER_EDGE = "#9A1F2E"; // solid darker-red edge under the header
const HEADER_EDGE_DEPTH = 6;

const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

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
    headerShadow: "#9CA3AF",
    bgCircle: "rgba(197, 54, 70, 0.07)",
    bgCircleAlt: "rgba(197, 54, 70, 0.04)",
    divider: "#F0F0F0",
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
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
    divider: "#334155",
  },
};

export default function NationalHotlinePage() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const safeBack = withPreventDoubleTap(() => router.back());

  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  // Dynamic Data from Backend via Params (with Fallbacks)
  const tileName = (params.tileName as string) || "National Emergency";
  const phoneNumber = (params.contactNumber as string) || "911";
  const displayPhone = (params.displayPhone as string) || "911";
  const address = (params.address as string) || "Republic of the Philippines";
  const category = (params.category as string) || "General Emergency";
  const rawPhoto = params.photo as string;
  const [showCallConfirmation, setShowCallConfirmation] = React.useState(false);

  let parsedPhotoUrl = null;
  if (rawPhoto) {
    try {
      const parsed = JSON.parse(rawPhoto);
      if (Array.isArray(parsed) && parsed.length > 0) {
        parsedPhotoUrl = parsed[0];
      } else {
        parsedPhotoUrl = rawPhoto;
      }
    } catch {
      parsedPhotoUrl = rawPhoto.split(",")[0].trim();
    }
  }

  const handleCall = withPreventDoubleTap(() => setShowCallConfirmation(true));

  const confirmCall = async () => {
    setShowCallConfirmation(false);
    await AsyncStorage.setItem("phoneCallPermissionAsked", "true");
    Linking.openURL(`tel:${phoneNumber}`);
  };

  // --- Background Circle Animations ---
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  // --- Bouncy 3D Call Button Animation ---
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handleButtonPressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };

  const handleButtonPressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  const buttonTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BUTTON_DEPTH],
  });

  useEffect(() => {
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
  }, [circle1Anim, circle2Anim, circle3Anim]);

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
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

      {/* HEADER: solid edge + light-gray shadow */}
      <View style={[styles.headerShadowWrap, { shadowColor: c.headerShadow }]}>
        <View style={styles.headerContainer}>
          <View pointerEvents="none" style={styles.headerBackground}>
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle1,
                { transform: [{ translateY: circle1Anim }] },
              ]}
            />
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle2,
                { transform: [{ translateY: circle2Anim }] },
              ]}
            />
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle3,
                { transform: [{ translateY: circle3Anim }] },
              ]}
            />
          </View>

          <View style={styles.headerRow}>
            <Pressable
              onPress={safeBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>

            <Text style={styles.headerTitle} numberOfLines={1}>
              Emergency Hotline
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.imageCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              shadowOpacity: isDarkMode ? 0 : 0.07,
            },
          ]}
        >
          <Image
            source={
              parsedPhotoUrl
                ? { uri: parsedPhotoUrl }
                : require("../../../assets/images/anchorai-high-resolution-logo.png")
            }
            style={styles.heroImage}
          />
        </View>

        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: c.text }]}>{tileName}</Text>
          <View style={[styles.badge, { backgroundColor: c.accentSoft }]}>
            <Text style={[styles.badgeText, { color: c.accentText }]}>
              {category}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              shadowOpacity: isDarkMode ? 0 : 0.07,
            },
          ]}
        >
          <View style={styles.infoRow}>
            <View style={[styles.iconBox, { backgroundColor: c.accentSoft }]}>
              <Ionicons name="call" size={20} color={c.accentText} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: c.textMuted }]}>
                Hotline Number
              </Text>
              <Text style={[styles.infoValue, { color: c.accentText }]}>
                {displayPhone}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: c.divider }]} />

          <View style={styles.infoRow}>
            <View style={[styles.iconBox, { backgroundColor: c.accentSoft }]}>
              <Ionicons name="location" size={20} color={c.accentText} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: c.textMuted }]}>
                Coverage
              </Text>
              <Text style={[styles.infoValueSub, { color: c.text }]}>
                {address}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: c.divider }]} />

          {/* 3D BOUNCY CALL BUTTON */}
          <View style={styles.callButtonWrapper}>
            <View style={styles.callButtonBase} />
            <Animated.View
              style={[
                styles.callButtonCap,
                { transform: [{ translateY: buttonTranslateY }] },
              ]}
            >
              <Pressable
                onPress={handleCall}
                onPressIn={handleButtonPressIn}
                onPressOut={handleButtonPressOut}
                style={styles.callButtonPressable}
              >
                <LinearGradient
                  colors={["#3ED65D", "#28A745", "#1E7D34"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.callButton}
                >
                  <Ionicons name="call" size={22} color="#FFFFFF" />
                  <Text style={styles.callButtonText}>CALL NOW</Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </ScrollView>

      <CallConfirmationModal
        visible={showCallConfirmation}
        displayPhone={displayPhone}
        tileName={tileName}
        onConfirm={confirmCall}
        onCancel={() => setShowCallConfirmation(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // page background circles
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 260, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 560, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

  // header
  headerShadowWrap: {
    backgroundColor: HEADER_EDGE,
    paddingBottom: HEADER_EDGE_DEPTH,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
    zIndex: 10,
  },
  headerContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingTop: Platform.OS === "android" ? 50 : 60,
    paddingBottom: 22,
    paddingHorizontal: 20,
    overflow: "hidden",
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  headerCircle1: { width: 140, height: 140, top: -40, left: -40 },
  headerCircle2: { width: 90, height: 90, top: 40, right: "30%" },
  headerCircle3: { width: 180, height: 180, top: -60, right: -50 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    flex: 1,
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    textAlign: "center",
    paddingRight: 42, // balances the back button width to center text strictly
  },

  scrollContent: { paddingBottom: 120, paddingTop: 24 },
  imageCard: {
    height: 220,
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  heroImage: { width: "100%", height: "100%", resizeMode: "cover" },

  titleContainer: { paddingHorizontal: 20, marginBottom: 20 },
  title: {
    fontFamily: "Gabarito",
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    fontWeight: "bold",
    textTransform: "uppercase",
  },

  infoCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  infoRow: { flexDirection: "row", alignItems: "center" },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  infoTextContainer: { flex: 1 },
  infoLabel: {
    fontFamily: "Gabarito",
    fontSize: 12,
    marginBottom: 4,
  },
  infoValue: {
    fontFamily: "Gabarito",
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  infoValueSub: {
    fontFamily: "Gabarito",
    fontSize: 15,
    lineHeight: 22,
  },
  divider: { height: 1, marginVertical: 20 },

  // --- 3D Bouncy Call Button ---
  callButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 10,
  },
  callButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: "#166528", // Darker green for the depth shadow
  },
  callButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  callButtonPressable: {
    flex: 1,
    borderRadius: 9999,
  },
  callButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  callButtonText: {
    fontFamily: "Gabarito",
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});
