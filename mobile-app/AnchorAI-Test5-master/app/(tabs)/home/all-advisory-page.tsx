import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState, useRef, useEffect } from "react";
import {
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";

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

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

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

type Colors = typeof palette.light;
type Category =
  | "All"
  | "Emergency Alert"
  | "Update"
  | "Maintenance"
  | "General";

interface Advisory {
  id: string;
  title: string;
  category: Exclude<Category, "All">;
  description: string;
  rawDescription: string;
  date: Date;
  isRead: boolean;
}

export default function AllAdvisoryPage() {
  const router = useRouter();
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [activeFilter, setActiveFilter] = useState<Category>("All");
  const [sortOrder, setSortOrder] = useState<"latest" | "oldest">("latest");

  // Pagination states
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const scrollYRef = useRef(0);
  const contentHeightRef = useRef(0);
  const layoutHeightRef = useRef(0);

  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const safeBack = withPreventDoubleTap(() => router.back());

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

  // --- FETCH ADVISORIES WITH PAGINATION ---
  const fetchAdvisories = async (
    pageNum: number,
    filter: Category,
    sort: "latest" | "oldest",
    isInitialLoad = false,
  ) => {
    if (isInitialLoad) setIsLoading(true);
    else if (!isRefreshing) setLoadingMore(true);

    try {
      // 1. Load from cache only on first page initial load
      if (pageNum === 1 && isInitialLoad && !isRefreshing) {
        const cachedAdvisories = await AsyncStorage.getItem(
          "@cached_all_advisories",
        );
        const storedRead = await AsyncStorage.getItem("@read_advisories");
        const readIds = storedRead ? JSON.parse(storedRead) : [];

        if (cachedAdvisories) {
          const parsed = JSON.parse(cachedAdvisories);
          const mapped = parsed.map((a: any) => ({
            ...a,
            date: new Date(a.date),
            isRead: readIds.includes(a.id),
          }));
          setAdvisories(mapped);
          setIsLoading(false);
        }
      }

      // 2. Fetch paginated data from backend API
      const res = await fetch(
        `${API_URL}/api/advisories?page=${pageNum}&limit=10&category=${encodeURIComponent(
          filter,
        )}&sort=${sort}`,
        {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        },
      );

      if (res.ok) {
        const data = await res.json();
        const stored = await AsyncStorage.getItem("@read_advisories");
        const readIds = stored ? JSON.parse(stored) : [];

        const formatted: Advisory[] = (data.advisories || []).map((a: any) => {
          const rawBody = a.body || "No details provided.";

          return {
            id: a._id,
            title: (a.subject || "Advisory").replace(/Mag/g, "M"),
            rawDescription: rawBody,
            // Stripping HTML tags before trimming spaces for the preview snippet
            description: rawBody
              .replace(/<[^>]*>?/gm, "")
              .replace(/[ \t]+/g, " ")
              .trim(),
            category: a.category || "General",
            date: new Date(a.createdAt || Date.now()),
            isRead: readIds.includes(a._id),
          };
        });

        if (pageNum === 1) {
          setAdvisories(formatted);
          await AsyncStorage.setItem(
            "@cached_all_advisories",
            JSON.stringify(formatted),
          );
          setHasMore(formatted.length === 10);
        } else {
          setAdvisories((prev) => {
            const newItems = formatted.filter(
              (item) => !prev.some((p) => p.id === item.id),
            );
            if (newItems.length < 10) setHasMore(false);
            return [...prev, ...newItems];
          });
        }
      }
    } catch (e) {
      console.log("Offline mode or network error: using current advisories.");
    } finally {
      setIsLoading(false);
      setLoadingMore(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setHasMore(true);
      fetchAdvisories(1, activeFilter, sortOrder, true);
    }, [activeFilter, sortOrder]),
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setPage(1);
    setHasMore(true);
    await fetchAdvisories(1, activeFilter, sortOrder, false);
    setIsRefreshing(false);
  }, [activeFilter, sortOrder]);

  const handleLoadMore = () => {
    if (hasMore && !loadingMore && !isLoading && !isRefreshing) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchAdvisories(nextPage, activeFilter, sortOrder, false);
    }
  };

  const handleScroll = (event: any) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
    contentHeightRef.current = event.nativeEvent.contentSize.height;
    layoutHeightRef.current = event.nativeEvent.layoutMeasurement.height;
  };

  const handleScrollEndDrag = () => {
    const maxScroll = contentHeightRef.current - layoutHeightRef.current;
    if (scrollYRef.current > maxScroll + 45) {
      handleLoadMore();
    }
  };

  const handleFilterChange = (cat: Category) => {
    if (cat === activeFilter) return;
    setActiveFilter(cat);
    setPage(1);
    setHasMore(true);
  };

  const handleSortChange = () => {
    const nextSort = sortOrder === "latest" ? "oldest" : "latest";
    setSortOrder(nextSort);
    setPage(1);
    setHasMore(true);
  };

  const handleMarkAllAsRead = async () => {
    const unread = advisories.filter((a) => !a.isRead);
    if (unread.length === 0) return;

    const unreadIds = unread.map((a) => a.id);
    setAdvisories((prev) => prev.map((a) => ({ ...a, isRead: true })));

    try {
      const stored = await AsyncStorage.getItem("@read_advisories");
      const readIds = stored ? JSON.parse(stored) : [];
      const combined = Array.from(new Set([...readIds, ...unreadIds]));
      await AsyncStorage.setItem("@read_advisories", JSON.stringify(combined));
    } catch (e) {
      console.log("Failed to save read advisories", e);
    }
  };

  const handlePressAdvisory = withPreventDoubleTap(
    async (advisory: Advisory) => {
      setAdvisories((prev) =>
        prev.map((item) =>
          item.id === advisory.id ? { ...item, isRead: true } : item,
        ),
      );

      try {
        const stored = await AsyncStorage.getItem("@read_advisories");
        const readIds = stored ? JSON.parse(stored) : [];
        if (!readIds.includes(advisory.id)) {
          readIds.push(advisory.id);
          await AsyncStorage.setItem(
            "@read_advisories",
            JSON.stringify(readIds),
          );
        }
      } catch (e) {
        console.log("Failed to save read advisory", e);
      }

      router.push({
        pathname: "/(tabs)/home/advisory-page",
        params: {
          title: advisory.title,
          category: advisory.category,
          description: advisory.rawDescription || advisory.description,
          date: advisory.date.toISOString(),
        },
      });
    },
  );

  const getIconForCategory = (category: string) => {
    switch (category) {
      case "Emergency Alert":
        return <Ionicons name="warning" size={28} color="#DE4A5B" />;
      case "Update":
        return (
          <Ionicons name="settings-outline" size={28} color={c.accentText} />
        );
      case "Maintenance":
        return (
          <MaterialCommunityIcons
            name="wrench-outline"
            size={28}
            color={c.accentText}
          />
        );
      default:
        return (
          <Ionicons
            name="information-circle-outline"
            size={28}
            color={c.accentText}
          />
        );
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const renderAdvisoryItem = ({ item }: { item: Advisory }) => (
    <Pressable
      style={({ pressed }) => [
        styles.advisoryItem,
        { backgroundColor: c.surface, borderColor: c.border },
        pressed && { transform: [{ scale: 0.985 }] },
      ]}
      onPress={() => handlePressAdvisory(item)}
    >
      <View
        style={[
          styles.advisoryIconWrapper,
          { backgroundColor: c.accentSoft },
          item.category === "Emergency Alert" && styles.emergencyIconWrapper,
        ]}
      >
        {getIconForCategory(item.category)}
      </View>
      <View style={styles.advisoryContent}>
        <View style={styles.advisoryContentHeader}>
          <Text
            style={[styles.advisoryItemTitle, { color: c.text }]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={[styles.advisoryTime, { color: c.textMuted }]}>
            {formatDate(item.date)}
          </Text>
        </View>
        <View
          style={[
            styles.categoryCapsule,
            { backgroundColor: c.accentSoft },
            item.category === "Emergency Alert" && styles.emergencyCapsule,
          ]}
        >
          <Text
            style={[
              styles.categoryCapsuleText,
              { color: c.accentText },
              item.category === "Emergency Alert" &&
                styles.emergencyCapsuleText,
            ]}
          >
            {item.category}
          </Text>
        </View>
        <Text
          style={[styles.advisoryItemDesc, { color: c.textMuted }]}
          numberOfLines={2}
        >
          {item.description}
        </Text>
      </View>
      {!item.isRead && <View style={styles.advisoryDot} />}
    </Pressable>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(
            [
              "All",
              "Emergency Alert",
              "Update",
              "Maintenance",
              "General",
            ] as Category[]
          ).map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.filterPill,
                { backgroundColor: c.border },
                activeFilter === cat && styles.filterPillActive,
              ]}
              onPress={() => handleFilterChange(cat)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: c.textMuted },
                  activeFilter === cat && styles.filterTextActive,
                ]}
              >
                {cat === "Emergency Alert" ? "Emergency" : cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.sortContainer}>
        <Text style={[styles.resultCount, { color: c.textMuted }]}>
          {advisories.length} loaded
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 15 }}>
          <TouchableOpacity onPress={handleMarkAllAsRead}>
            <Text
              style={{
                fontFamily: "Gabarito",
                fontSize: 13,
                color: c.textMuted,
                fontWeight: "600",
              }}
            >
              Mark all read
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={handleSortChange}
          >
            <Text style={[styles.sortText, { color: c.accentText }]}>
              Sort: {sortOrder === "latest" ? "Latest" : "Oldest"}
            </Text>
            <Ionicons
              name={sortOrder === "latest" ? "arrow-down" : "arrow-up"}
              size={16}
              color={c.accentText}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerContainer}>
          <Text style={[styles.footerText, { color: c.textMuted }]}>
            Fetching more advisories...
          </Text>
        </View>
      );
    }
    if (!hasMore && advisories.length > 0) {
      return (
        <View style={styles.footerContainer}>
          <Text style={[styles.endText, { color: c.textMuted }]}>
            -- END --
          </Text>
        </View>
      );
    }
    if (hasMore && advisories.length > 0) {
      return (
        <TouchableOpacity
          style={styles.footerContainer}
          onPress={handleLoadMore}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.footerText,
              { color: c.textMuted, fontWeight: "bold" },
            ]}
          >
            -- TAP TO LOAD MORE --
          </Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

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
              All Advisories
            </Text>
          </View>
        </View>
      </View>

      {isLoading && !isRefreshing ? (
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#C53646" />
        </View>
      ) : (
        <FlatList
          data={advisories}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderHeader}
          renderItem={renderAdvisoryItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          onScrollEndDrag={handleScrollEndDrag}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              progressViewOffset={10}
              title="Pull hard to refresh..."
              colors={["#C53646"]}
              tintColor="#C53646"
            />
          }
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <Text
              style={{
                textAlign: "center",
                color: c.textMuted,
                marginTop: 50,
                fontFamily: "Gabarito",
              }}
            >
              No advisories found.
            </Text>
          }
        />
      )}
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
    paddingRight: 42, // balances the back button width
  },

  filterContainer: { paddingHorizontal: 20, paddingVertical: 15 },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },
  filterPillActive: { backgroundColor: "#C53646" },
  filterText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
  },
  filterTextActive: { color: "#FFFFFF" },

  sortContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  resultCount: { fontFamily: "Gabarito", fontSize: 14 },
  sortButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  sortText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
  },

  listContainer: { paddingBottom: 100 },
  advisoryItem: {
    flexDirection: "row",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20,
    alignItems: "center",
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  advisoryIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  emergencyIconWrapper: {
    backgroundColor: "#FEF2F2",
  },
  advisoryContent: { flex: 1 },
  advisoryContentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  advisoryItemTitle: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "bold",
    flex: 1,
    marginRight: 10,
  },
  advisoryTime: { fontFamily: "Gabarito", fontSize: 11 },
  categoryCapsule: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  emergencyCapsule: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  categoryCapsuleText: {
    fontFamily: "Gabarito",
    fontSize: 11,
    fontWeight: "bold",
  },
  emergencyCapsuleText: {
    color: "#B91C1C",
  },
  advisoryItemDesc: {
    fontFamily: "Gabarito",
    fontSize: 12,
    lineHeight: 17,
  },
  advisoryDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#DE4A5B",
    marginLeft: 10,
  },
  footerContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: {
    fontFamily: "Gabarito",
    fontSize: 13,
  },
  endText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
  },
});
