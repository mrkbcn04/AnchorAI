import { Ionicons, Feather } from "@expo/vector-icons"; // Added Feather
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useState, useEffect, useRef } from "react";
import {
  LayoutAnimation,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
  useWindowDimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import RenderHtml from "react-native-render-html";
import { useTheme } from "../../../context/ThemeContext";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const APP_COLOR = "#DF475A"; // Updated to match new UI
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const CACHE_KEY = "@cached_faqs";

interface FAQItem {
  _id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
}

const FAQSkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => {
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
  const borderColor = isDarkMode ? "#334155" : "#E5E7EB";

  return (
    <Animated.View style={{ opacity: shimmer, marginTop: 10 }}>
      {[1, 2].map((section) => (
        <View key={section} style={{ marginBottom: 20 }}>
          <View
            style={{
              height: 24,
              width: 140,
              borderRadius: 6,
              backgroundColor: baseColor,
              marginBottom: 12,
            }}
          />
          {[1, 2, 3].map((item) => (
            <View
              key={item}
              style={{
                height: 56,
                width: "100%",
                borderRadius: 12,
                backgroundColor: isDarkMode ? "transparent" : "#FFFFFF",
                borderWidth: 1,
                borderColor: borderColor,
                marginBottom: 10,
              }}
            />
          ))}
        </View>
      ))}
    </Animated.View>
  );
};

const FAQAccordion = ({
  question,
  answer,
  textColor,
  subTextColor,
  borderColor,
}: {
  question: string;
  answer: string;
  textColor: string;
  subTextColor: string;
  borderColor: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  const { width } = useWindowDimensions();

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  const htmlBaseStyle = { color: subTextColor, fontSize: 14, lineHeight: 22 };

  const tagsStyles = {
    p: { marginBottom: 10, marginTop: 0 },
    ul: { marginLeft: 15, marginBottom: 10 },
    ol: { marginLeft: 15, marginBottom: 10 },
    li: { marginBottom: 4 },
    b: { fontWeight: "bold" },
    strong: { fontWeight: "bold" },
  };

  return (
    <View style={[styles.accordionContainer, { borderColor }]}>
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <Text style={[styles.questionText, { color: textColor }]}>
          {question}
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={APP_COLOR}
        />
      </TouchableOpacity>
      {expanded && (
        <View style={styles.accordionBody}>
          <RenderHtml
            contentWidth={width - 80}
            source={{ html: answer }}
            baseStyle={htmlBaseStyle}
            tagsStyles={tagsStyles as any}
          />
        </View>
      )}
    </View>
  );
};

export default function AccountFaqsScreen() {
  const { isDarkMode } = useTheme();
  const scrollViewRef = useRef<ScrollView>(null);

  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showStickyButton, setShowStickyButton] = useState(false);

  useEffect(() => {
    const loadFaqsData = async () => {
      try {
        const cachedData = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          setFaqs(parsed);
          setLoading(false);
        }
      } catch (e) {
        console.error("Failed to load cached faqs", e);
      }

      try {
        const res = await fetch(`${API_URL}/api/faqs`, {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        const data = await res.json();

        if (data.success && data.data) {
          const reversedFaqs = data.data.reverse();
          setFaqs(reversedFaqs);
          await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(reversedFaqs));
        }
      } catch (err) {
        console.error("Failed to fetch fresh FAQs:", err);
      } finally {
        setLoading(false);
      }
    };

    loadFaqsData();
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

  const bgColor = isDarkMode ? "#0F172A" : "#FFFEFB"; // Updated light mode color
  const textColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const subTextColor = isDarkMode ? "#94A3B8" : "#6B7280";
  const borderColor = isDarkMode ? "#334155" : "#E5E7EB";

  const groupedFaqs = faqs.reduce(
    (acc, faq) => {
      const category = faq.category || "General";
      if (!acc[category]) acc[category] = [];
      acc[category].push(faq);
      return acc;
    },
    {} as Record<string, FAQItem[]>,
  );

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
          <Text style={styles.supportLabel}>HELP & SUPPORT</Text>
          <Text style={[styles.title, { color: textColor }]}>FAQs</Text>
          <Text style={styles.subHeader}>
            Everything you need to know about AnchorAI.
          </Text>
        </View>

        {loading && faqs.length === 0 ? (
          <FAQSkeleton isDarkMode={isDarkMode} />
        ) : Object.keys(groupedFaqs).length > 0 ? (
          Object.keys(groupedFaqs).map((category, index) => (
            <View key={category} style={{ marginTop: index === 0 ? 0 : 20 }}>
              <Text style={[styles.categoryTitle, { color: textColor }]}>
                {category}
              </Text>
              {groupedFaqs[category].map((item) => (
                <FAQAccordion
                  key={item._id}
                  question={item.question}
                  answer={item.answer}
                  textColor={textColor}
                  subTextColor={subTextColor}
                  borderColor={borderColor}
                />
              ))}
            </View>
          ))
        ) : (
          <Text
            style={{
              textAlign: "center",
              color: textColor,
              marginTop: 40,
              fontStyle: "italic",
            }}
          >
            No FAQs currently available.
          </Text>
        )}

        {/* Scroll to Top Button */}
        {!loading && faqs.length > 0 && (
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
  supportLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#9CA3AF",
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: { fontSize: 32, fontWeight: "900", marginBottom: 6 },
  subHeader: { fontSize: 14, color: "#9CA3AF", fontWeight: "500" },
  categoryTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    marginTop: 10,
  },
  accordionContainer: {
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  accordionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  questionText: { flex: 1, fontSize: 15, fontWeight: "600", paddingRight: 12 },
  accordionBody: { paddingHorizontal: 16, paddingBottom: 16 },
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
