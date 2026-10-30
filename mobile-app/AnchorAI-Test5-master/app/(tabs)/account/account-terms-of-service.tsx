import { Ionicons, Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useState, useRef } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import RenderHtml from "react-native-render-html";
import { useTheme } from "../../../context/ThemeContext";

const APP_COLOR = "#DF475A"; // Updated to match new UI
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const CACHE_KEY = "@cached_terms_of_service";

interface PolicySection {
  _id: string;
  title: string;
  content: string;
}

const PolicySkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => {
  const shimmer = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [shimmer]);

  const baseColor = isDarkMode ? "#334155" : "#E5E7EB";
  const cardBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const borderColor = isDarkMode ? "#334155" : "#E5E7EB";

  return (
    <Animated.View style={{ opacity: shimmer }}>
      {[1, 2].map((key) => (
        <View
          key={key}
          style={[styles.card, { backgroundColor: cardBgColor, borderColor }]}
        >
          <View
            style={{
              height: 22,
              width: "50%",
              borderRadius: 6,
              backgroundColor: baseColor,
              marginBottom: 16,
            }}
          />
          <View
            style={{
              height: 14,
              width: "100%",
              borderRadius: 4,
              backgroundColor: baseColor,
              marginBottom: 10,
            }}
          />
          <View
            style={{
              height: 14,
              width: "95%",
              borderRadius: 4,
              backgroundColor: baseColor,
              marginBottom: 10,
            }}
          />
          <View
            style={{
              height: 14,
              width: "90%",
              borderRadius: 4,
              backgroundColor: baseColor,
              marginBottom: 10,
            }}
          />
          <View
            style={{
              height: 14,
              width: "70%",
              borderRadius: 4,
              backgroundColor: baseColor,
            }}
          />
        </View>
      ))}
    </Animated.View>
  );
};

export default function AccountTermsOfServiceScreen() {
  const { isDarkMode } = useTheme();
  const { width } = useWindowDimensions();
  const scrollViewRef = useRef<ScrollView>(null);

  const [sections, setSections] = useState<PolicySection[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showStickyButton, setShowStickyButton] = useState(false);

  useEffect(() => {
    const loadTermsData = async () => {
      try {
        const cachedData = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          if (parsed.sections) setSections(parsed.sections);
          if (parsed.lastUpdated) setLastUpdated(parsed.lastUpdated);
          setLoading(false);
        }
      } catch (e) {
        console.error("Failed to load cached terms of service", e);
      }

      try {
        const res = await fetch(`${API_URL}/api/policies/terms`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        const data = await res.json();

        if (data.success && data.data) {
          const newSections = data.data.sections || [];
          let formattedDate = "";

          if (data.data.lastUpdated) {
            formattedDate = new Date(data.data.lastUpdated).toLocaleDateString(
              "en-US",
              {
                year: "numeric",
                month: "long",
                day: "numeric",
              },
            );
          }

          setSections(newSections);
          if (formattedDate) setLastUpdated(formattedDate);

          await AsyncStorage.setItem(
            CACHE_KEY,
            JSON.stringify({
              sections: newSections,
              lastUpdated: formattedDate,
            }),
          );
        }
      } catch (err) {
        console.error("Failed to fetch fresh terms of service", err);
      } finally {
        setLoading(false);
      }
    };

    loadTermsData();
  }, []);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;

    // Check if user has scrolled past the top back button (approx 100px)
    const isPastTop = contentOffset.y > 100;

    // Check if user has reached the bottom (allowing for the padding and inline scroll button)
    const isAtBottom =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - 200;

    // Show sticky button only if past top AND not at the bottom
    setShowStickyButton(isPastTop && !isAtBottom);
  };

  const bgColor = isDarkMode ? "#0F172A" : "#FFFEFB";
  const cardBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const textColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const borderColor = isDarkMode ? "#334155" : "#E5E7EB";

  const htmlBaseStyle = { color: textColor, fontSize: 16, lineHeight: 24 };

  const tagsStyles = {
    p: { marginBottom: 12, marginTop: 0 },
    ul: { marginLeft: 15, marginBottom: 12 },
    ol: { marginLeft: 15, marginBottom: 12 },
    li: { marginBottom: 6 },
    b: { fontWeight: "bold" },
    strong: { fontWeight: "bold" },
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgColor }]}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollContainer}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          {/* Updated Back Button */}
          <Feather name="chevron-left" size={24} color={APP_COLOR} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.agreementLabel}>LEGAL AGREEMENT</Text>
          <Text style={[styles.title, { color: textColor }]}>
            Terms of Service
          </Text>
          <Text style={styles.lastUpdated}>
            Last Updated:{" "}
            {loading && !lastUpdated
              ? "Loading..."
              : lastUpdated || "Not specified"}
          </Text>
        </View>

        {loading && sections.length === 0 ? (
          <PolicySkeleton isDarkMode={isDarkMode} />
        ) : sections.length > 0 ? (
          sections.map((sec, index) => (
            <View
              key={sec._id || index}
              style={[
                styles.card,
                { backgroundColor: cardBgColor, borderColor },
              ]}
            >
              {sec.title ? (
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  {sec.title}
                </Text>
              ) : null}
              <RenderHtml
                contentWidth={width - 40}
                source={{ html: sec.content }}
                baseStyle={htmlBaseStyle}
                tagsStyles={tagsStyles as any}
              />
            </View>
          ))
        ) : (
          <Text style={[styles.emptyText, { color: textColor }]}>
            No terms of service content available.
          </Text>
        )}

        {/* Scroll to Top Button */}
        {!loading && sections.length > 0 && (
          <TouchableOpacity
            style={styles.scrollToTopButton}
            onPress={() =>
              scrollViewRef.current?.scrollTo({ y: 0, animated: true })
            }
          >
            <Ionicons name="arrow-up" size={20} color={textColor} />
            <Text style={[styles.scrollToTopText, { color: textColor }]}>
              Scroll to Top
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Sticky Circle Button */}
      {showStickyButton && (
        <TouchableOpacity
          style={styles.stickyButton}
          onPress={() =>
            scrollViewRef.current?.scrollTo({ y: 0, animated: true })
          }
        >
          <Ionicons name="arrow-up" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, overflow: "hidden" }, // Added overflow hidden
  scrollContainer: { flex: 1, zIndex: 1 }, // Added zIndex
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 140,
    paddingTop: 60, // Changed from 70 to match new UI spacing
  },
  header: { marginBottom: 24 },
  backButton: { marginBottom: 32, alignSelf: "flex-start" },
  agreementLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#9CA3AF",
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: { fontSize: 32, fontWeight: "900", marginBottom: 6 },
  lastUpdated: { fontSize: 14, color: "#9CA3AF", fontWeight: "500" },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 12 },
  emptyText: { textAlign: "center", marginTop: 40, fontStyle: "italic" },
  scrollToTopButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    marginBottom: 40,
    paddingVertical: 12,
  },
  scrollToTopText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  stickyButton: {
    position: "absolute",
    bottom: 110,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 999,
  },
  circleLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  circle: {
    position: "absolute",
    borderRadius: 9999,
  },
  circleTopRight: {
    width: 220,
    height: 220,
    backgroundColor: CIRCLE_TINT_MED,
    top: -60,
    right: -70,
  },
  circleLeftMid: {
    width: 130,
    height: 130,
    backgroundColor: CIRCLE_TINT_SOFT,
    top: "38%",
    left: -60,
  },
  circleBottomLeft: {
    width: 60,
    height: 60,
    backgroundColor: CIRCLE_TINT_MED,
    bottom: 120,
    left: 30,
  },
  circleBottomRight: {
    width: 180,
    height: 180,
    backgroundColor: CIRCLE_TINT_SOFT,
    bottom: -70,
    right: -50,
  },
});
