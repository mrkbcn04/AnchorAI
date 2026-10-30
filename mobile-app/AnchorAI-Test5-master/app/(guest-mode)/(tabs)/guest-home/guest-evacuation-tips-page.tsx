import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { ComponentProps, useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../../../../context/ThemeContext";

type MCIName = ComponentProps<typeof MaterialCommunityIcons>["name"];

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
    row: "#F9F5F7",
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
    row: "#172033",
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

type Colors = typeof palette.light;
type SectionItem = string | { title: string; description: string };
type Section = {
  title: string;
  icon: MCIName;
  items: SectionItem[];
  tone?: "warning";
};

const SectionCard = ({
  section,
  c,
  isDarkMode,
}: {
  section: Section;
  c: Colors;
  isDarkMode: boolean;
}) => {
  const isWarning = section.tone === "warning";

  return (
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
      <View style={styles.cardHeader}>
        <View style={[styles.iconChip, { backgroundColor: c.accentSoft }]}>
          <MaterialCommunityIcons
            name={section.icon}
            size={22}
            color={c.accentText}
          />
        </View>
        <Text style={[styles.cardTitle, { color: c.text }]}>
          {section.title}
        </Text>
      </View>

      <View style={styles.rowList}>
        {section.items.map((item, index) => {
          const isObj = typeof item !== "string";
          const key = isObj ? item.title + index : item + index;

          return (
            <View
              key={key}
              style={[
                styles.row,
                { backgroundColor: isWarning ? c.accentSoft : c.row },
                isObj && styles.rowAlignTop,
              ]}
            >
              {isWarning ? (
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={c.accentText}
                  style={isObj ? styles.iconOffsetTop : undefined}
                />
              ) : (
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: c.accent },
                    isObj && styles.dotOffsetTop,
                  ]}
                />
              )}
              {isObj ? (
                <View style={styles.rowTextContainer}>
                  <Text style={[styles.rowTitle, { color: c.text }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.rowDescription, { color: c.textMuted }]}>
                    {item.description}
                  </Text>
                </View>
              ) : (
                <Text style={[styles.rowText, { color: c.text }]}>{item}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const EvacuationTipsPage = () => {
  const router = useRouter();
  const safeBack = withPreventDoubleTap(() => router.back());

  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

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

  const dynamicSections: Section[] = [
    {
      title: "Tips / Guides",
      icon: "map-marker-path",
      items: [
        {
          title: "Know Your Zones",
          description:
            "Familiarize yourself with the designated evacuation centers in your barangay before an emergency occurs.",
        },
        {
          title: "The 'Go-Bag' Rule",
          description:
            "Keep a pre-packed bag containing 3 days of water, non-perishable food, a flashlight, extra batteries, and a first-aid kit near your primary exit.",
        },
      ],
    },
  ];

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
              onPress={safeBack}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Evacuation Tips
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
            styles.descriptionCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              shadowOpacity: isDarkMode ? 0 : 0.07,
            },
          ]}
        >
          <View style={[styles.iconChip, { backgroundColor: c.accentSoft }]}>
            <MaterialCommunityIcons
              name="information-outline"
              size={22}
              color={c.accentText}
            />
          </View>
          <Text style={[styles.description, { color: c.textMuted }]}>
            An evacuation is the urgent and structured movement of people away
            from a hazardous area to a designated safe zone. Evacuating early
            and following established routes is the most effective way to
            prevent injury and loss of life during disasters like floods, fires,
            or structural collapses.
          </Text>
        </View>

        {dynamicSections.map((section) => (
          <SectionCard
            key={section.title}
            section={section}
            c={c}
            isDarkMode={isDarkMode}
          />
        ))}
      </ScrollView>
    </View>
  );
};

export default EvacuationTipsPage;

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
    paddingTop: 50,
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
  },

  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 140 },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  descriptionCard: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  description: {
    flex: 1,
    fontFamily: "Gabarito",
    fontSize: 14,
    lineHeight: 22,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: {
    fontFamily: "Gabarito",
    fontSize: 17,
    fontWeight: "bold",
    letterSpacing: -0.2,
  },
  rowList: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  rowAlignTop: { alignItems: "flex-start" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOffsetTop: { marginTop: 8 },
  iconOffsetTop: { marginTop: 2 },
  rowTextContainer: { flex: 1 },
  rowTitle: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 3,
  },
  rowDescription: { fontFamily: "Gabarito", fontSize: 13, lineHeight: 19 },
  rowText: { flex: 1, fontFamily: "Gabarito", fontSize: 14, lineHeight: 20 },
});
