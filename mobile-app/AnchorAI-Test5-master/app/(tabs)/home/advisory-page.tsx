import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Linking,
  useWindowDimensions,
} from "react-native";
import RenderHtml from "react-native-render-html";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../../context/ThemeContext";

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

// Extremely robust parser that rebuilds the UI perfectly even if the string gets flattened
const parseEmergencyBody = (body: string) => {
  const cleanStr = body.replace(/\s+/g, " ").trim();

  if (cleanStr.includes("📍 Location:")) {
    const locationMatch = cleanStr.match(/📍 Location:\s*(.*?)(?=📈)/);
    const magnitudeMatch = cleanStr.match(/📈 Magnitude:\s*([\d.]+)/);
    const timeMatch = cleanStr.match(/🕒 Time:\s*(.*?)(?=Please stay safe)/);
    const safetyMatch = cleanStr.match(/(Please stay safe.*?)(?=ℹ️|$)/);
    const sourceMatch = cleanStr.match(/ℹ️ Source:\s*(.*)/);

    return [
      "⚠️ SEISMIC ACTIVITY DETECTED",
      "",
      `📍 Location: ${locationMatch ? locationMatch[1].trim() : "Unknown"}`,
      `📈 Magnitude: ${magnitudeMatch ? magnitudeMatch[1] : "Unknown"}`,
      `🕒 Time: ${timeMatch ? timeMatch[1].trim() : "Unknown"}`,
      "",
      safetyMatch
        ? safetyMatch[1].trim()
        : "Please stay safe and follow evacuation protocols if necessary.",
      "",
      sourceMatch
        ? `ℹ️ Source: ${sourceMatch[1].trim()}`
        : "ℹ️ Source: PHIVOLCS",
    ];
  }

  return body.split("\n").map((line) => line.trim());
};

// Safely converts plain text to simple HTML spacing if not already HTML
const formatContentForHtml = (text: string) => {
  if (!text) return "";
  if (!/<[a-z][\s\S]*>/i.test(text)) {
    return text.replace(/\n/g, "<br>");
  }
  return text;
};

// ---------------------------------------------------------------------------
// THEME TOKENS
// ---------------------------------------------------------------------------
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
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

export default function AdvisoryPage() {
  const router = useRouter();
  const { title, category, description, date } = useLocalSearchParams();
  const { width } = useWindowDimensions();

  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  let formattedDate = "Recently";
  if (date) {
    const d = new Date(date as string);
    if (!isNaN(d.getTime())) {
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      formattedDate = formatter
        .format(d)
        .replace(", ", " - ")
        .replace(" AM", "AM")
        .replace(" PM", "PM");
    }
  }

  const isEmergency = category === "Emergency Alert";
  const descStr =
    (description as string) ||
    "No additional details provided for this advisory.";
  const displayTitle = ((title as string) || "Advisory Title").replace(
    /Mag/g,
    "M",
  );

  // HTML Check to determine rendering path
  const hasHtml = /<[a-z][\s\S]*>/i.test(descStr);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "Emergency Alert":
        return (
          <Ionicons
            name="warning"
            size={14}
            color={isDarkMode ? "#FCA5A5" : "#B91C1C"}
          />
        );
      case "Update":
        return (
          <Ionicons name="settings-outline" size={14} color={c.accentText} />
        );
      case "Maintenance":
        return (
          <MaterialCommunityIcons
            name="wrench-outline"
            size={14}
            color={c.accentText}
          />
        );
      default:
        return (
          <Ionicons
            name="information-circle-outline"
            size={14}
            color={c.accentText}
          />
        );
    }
  };

  const handleBack = withPreventDoubleTap(() => {
    router.back();
  });

  // Render HTML Tag Styles
  const tagsStyles = {
    body: {
      fontFamily: "Gabarito",
      fontSize: 16,
      lineHeight: 26,
      color: c.text,
    },
    a: { color: "#3b82f6", textDecorationLine: "underline" as const },
    p: { marginVertical: 4 },
    ul: { marginVertical: 4 },
    li: { marginVertical: 2 },
  };

  const emergencyTagsStyles = {
    body: {
      fontFamily: "Gabarito",
      fontSize: 15,
      lineHeight: 24,
      color: isDarkMode ? "#F3F4F6" : "#1F2937",
    },
    a: { color: "#60a5fa", textDecorationLine: "underline" as const },
    p: { marginVertical: 4 },
    ul: { marginVertical: 4 },
    li: { marginVertical: 2 },
  };

  const renderersProps = {
    a: {
      onPress: (_: any, href: string) => {
        Linking.openURL(href).catch((err) =>
          console.error("Couldn't load page", err),
        );
      },
    },
  };

  // --- BACKGROUND CIRCLE ANIMATIONS ---
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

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
              onPress={handleBack}
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Advisory Details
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
            styles.card,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              shadowOpacity: isDarkMode ? 0 : 0.07,
            },
          ]}
        >
          <View style={styles.titleSection}>
            <Text style={[styles.title, { color: c.text }]}>
              {displayTitle}
            </Text>
            <View style={styles.metaRow}>
              <View
                style={[
                  styles.categoryBadge,
                  { backgroundColor: c.accentSoft },
                  isEmergency && styles.emergencyBadge,
                  isDarkMode && isEmergency && darkStyles.darkEmergencyBadge,
                ]}
              >
                {getCategoryIcon(category as string)}
                <Text
                  style={[
                    styles.categoryText,
                    { color: c.accentText },
                    isEmergency && styles.emergencyBadgeText,
                    isDarkMode &&
                      isEmergency &&
                      darkStyles.darkEmergencyBadgeText,
                  ]}
                  numberOfLines={1}
                >
                  {category || "General"}
                </Text>
              </View>
              <View style={styles.dotSeparator} />
              <Text
                style={[styles.dateText, { color: c.textMuted }]}
                numberOfLines={1}
              >
                {formattedDate}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: c.border }]} />

          <View style={styles.bodySection}>
            {isEmergency && !hasHtml ? (
              // Pure text auto-generated emergency alert fallback
              <View
                style={[
                  styles.emDetailContainer,
                  isDarkMode && darkStyles.emDetailContainer,
                ]}
              >
                {parseEmergencyBody(descStr).map((line, index) => {
                  if (line === "")
                    return <View key={index} style={{ height: 10 }} />;
                  let lineStyle: any = styles.emDetailListItem;
                  let darkLineStyle: any = darkStyles.emDetailListItem;
                  if (line.includes("⚠️") || line.includes("🚨")) {
                    lineStyle = styles.emDetailHeader;
                    darkLineStyle = darkStyles.emDetailHeader;
                  } else if (line.startsWith("ℹ️")) {
                    lineStyle = styles.emDetailSource;
                    darkLineStyle = darkStyles.emDetailSource;
                  } else if (
                    !line.startsWith("📍") &&
                    !line.startsWith("📈") &&
                    !line.startsWith("🕒")
                  ) {
                    lineStyle = styles.emDetailMessage;
                    darkLineStyle = darkStyles.emDetailMessage;
                  }

                  return (
                    <Text
                      key={index}
                      style={[lineStyle, isDarkMode && darkLineStyle]}
                    >
                      {line}
                    </Text>
                  );
                })}
              </View>
            ) : isEmergency && hasHtml ? (
              // Formatted manual HTML emergency alert
              <View
                style={[
                  styles.emDetailContainer,
                  isDarkMode && darkStyles.emDetailContainer,
                ]}
              >
                <RenderHtml
                  contentWidth={width - 80}
                  source={{ html: descStr }}
                  tagsStyles={emergencyTagsStyles}
                  renderersProps={renderersProps}
                />
              </View>
            ) : (
              // Standard Advisory (HTML or formatted text)
              <RenderHtml
                contentWidth={width - 40}
                source={{ html: formatContentForHtml(descStr) }}
                tagsStyles={tagsStyles}
                renderersProps={renderersProps}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 260, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 560, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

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
    paddingRight: 42,
  },

  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
    overflow: "hidden",
  },
  titleSection: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 20 },
  title: {
    fontFamily: "Gabarito",
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 16,
    lineHeight: 32,
  },
  metaRow: { flexDirection: "row", alignItems: "center" },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    flexShrink: 0,
  },
  emergencyBadge: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  categoryText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  emergencyBadgeText: { color: "#B91C1C" },
  dotSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D1D1",
    marginHorizontal: 10,
  },
  dateText: { fontFamily: "Gabarito", fontSize: 13, flexShrink: 1 },
  divider: { height: 1, marginHorizontal: 20 },
  bodySection: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 25 },

  emDetailContainer: {
    backgroundColor: "#FEF2F2",
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#EF4444",
    alignItems: "flex-start",
  },
  emDetailHeader: {
    fontSize: 17,
    fontWeight: "800",
    color: "#B91C1C",
    fontFamily: "Gabarito",
    marginBottom: 10,
    textAlign: "left",
  },
  emDetailListItem: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1F2937",
    fontFamily: "Gabarito",
    lineHeight: 24,
    textAlign: "left",
    marginBottom: 6,
  },
  emDetailMessage: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
    fontFamily: "Gabarito",
    lineHeight: 24,
    textAlign: "left",
    marginTop: 8,
    marginBottom: 8,
  },
  emDetailSource: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#B91C1C",
    fontFamily: "Gabarito",
    textAlign: "left",
    marginTop: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});

const darkStyles = StyleSheet.create({
  darkEmergencyBadge: {
    backgroundColor: "#3B1219",
    borderColor: "#7F1D1D",
    borderWidth: 1,
  },
  darkEmergencyBadgeText: { color: "#FCA5A5" },
  emDetailContainer: { backgroundColor: "#2A0E12", borderLeftColor: "#DC2626" },
  emDetailHeader: { color: "#FCA5A5" },
  emDetailListItem: { color: "#F3F4F6" },
  emDetailMessage: { color: "#D1D5DB" },
  emDetailSource: { color: "#FCA5A5" },
});
