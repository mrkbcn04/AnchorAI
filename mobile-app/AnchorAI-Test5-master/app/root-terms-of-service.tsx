import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState, useRef } from "react";
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import RenderHtml from "react-native-render-html";

const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

interface PolicySection {
  _id?: string;
  title: string;
  content: string;
}

const PolicySkeleton = () => {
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

  const baseColor = "#E5E7EB";

  return (
    <Animated.View style={{ opacity: shimmer }}>
      {[1, 2].map((key) => (
        <View key={key} style={{ marginBottom: 24 }}>
          {/* Simulated Title */}
          <View
            style={{
              height: 24,
              width: "50%",
              borderRadius: 6,
              backgroundColor: baseColor,
              marginBottom: 16,
            }}
          />
          {/* Simulated Paragraph Lines */}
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

export default function TermsOfServiceScreen() {
  const { width } = useWindowDimensions();
  const scrollViewRef = useRef<ScrollView>(null);
  const [sections, setSections] = useState<PolicySection[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showStickyButton, setShowStickyButton] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/policies/terms`, {
      headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setSections(data.data.sections || []);
          if (data.data.lastUpdated) {
            setLastUpdated(
              new Date(data.data.lastUpdated).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              }),
            );
          }
        }
      })
      .catch((err) => console.error("Failed to load terms of service", err))
      .finally(() => setLoading(false));
  }, []);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;

    // Show after scrolling past the back button area
    const isPastTop = contentOffset.y > 100;

    // Hide when reaching the "Acknowledge" button area
    const isAtBottom =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - 150;

    setShowStickyButton(isPastTop && !isAtBottom);
  };

  const htmlBaseStyle = {
    color: "#6B7280",
    fontSize: 16,
    lineHeight: 24,
  };

  const tagsStyles = {
    p: { marginBottom: 12, marginTop: 0 },
    ul: { marginLeft: 15, marginBottom: 12 },
    ol: { marginLeft: 15, marginBottom: 12 },
    li: { marginBottom: 6 },
    b: { fontWeight: "bold" },
    strong: { fontWeight: "bold" },
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollContainer}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Header and Back Button */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Feather name="chevron-left" size={24} color={APP_COLOR} />
          </TouchableOpacity>
          <Text style={styles.agreementLabel}>AGREEMENT</Text>
          <Text style={styles.title}>Terms of Service</Text>
          <Text style={styles.lastUpdated}>
            Last updated on {loading ? "..." : lastUpdated || "N/A"}
          </Text>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {loading ? (
            <PolicySkeleton />
          ) : sections.length > 0 ? (
            sections.map((sec, index) => (
              <View key={sec._id || index} style={{ marginBottom: 20 }}>
                {sec.title ? (
                  <Text style={styles.clauseTitle}>{sec.title}</Text>
                ) : null}
                <RenderHtml
                  contentWidth={width - 48}
                  source={{ html: sec.content }}
                  baseStyle={htmlBaseStyle}
                  tagsStyles={tagsStyles as any}
                />
              </View>
            ))
          ) : (
            <Text
              style={{
                textAlign: "center",
                color: "#6B7280",
                marginTop: 40,
                fontStyle: "italic",
              }}
            >
              No terms of service content available.
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Sticky Circle Button */}
      {showStickyButton && (
        <TouchableOpacity
          style={styles.stickyButton}
          onPress={() =>
            scrollViewRef.current?.scrollTo({ y: 0, animated: true })
          }
        >
          <Feather name="arrow-up" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFEFB",
  },
  scrollContainer: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 60,
  },
  header: {
    paddingTop: 10,
    marginBottom: 30,
  },
  backButton: {
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  agreementLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#9CA3AF",
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 4,
  },
  lastUpdated: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  content: {
    paddingRight: 10,
  },
  clauseTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginTop: 10,
    marginBottom: 10,
  },
  stickyButton: {
    position: "absolute",
    bottom: 40,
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
});
