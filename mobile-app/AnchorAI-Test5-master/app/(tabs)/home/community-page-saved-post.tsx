import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";
import { getSocket } from "../../utils/socket";
import CommunitySavedPostSortModal, {
  SavedPostSortOption,
} from "../../components/CommunitySavedPostSortModal";
import CommunityRemoveSavedPost from "../../components/CommunityRemoveSavedPost";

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

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

const SkeletonBlock = ({
  width,
  height,
  borderRadius = 10,
  style,
  isDarkMode,
}: {
  width?: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
  isDarkMode: boolean;
}) => {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [anim]);
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
          opacity: anim,
        },
        style,
      ]}
    />
  );
};

const SavedCardSkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <View style={[styles.savedCard, isDarkMode && darkStyles.cardBg]}>
    <View style={styles.savedHeader}>
      <View style={styles.authorRow}>
        <SkeletonBlock
          width={36}
          height={36}
          borderRadius={18}
          isDarkMode={isDarkMode}
          style={{ marginRight: 10 }}
        />
        <View>
          <SkeletonBlock
            width={110}
            height={13}
            borderRadius={6}
            isDarkMode={isDarkMode}
            style={{ marginBottom: 6 }}
          />
          <SkeletonBlock
            width={70}
            height={10}
            borderRadius={5}
            isDarkMode={isDarkMode}
          />
        </View>
      </View>
      <SkeletonBlock
        width={20}
        height={20}
        borderRadius={10}
        isDarkMode={isDarkMode}
      />
    </View>
    <SkeletonBlock
      width="85%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 6 }}
    />
    <SkeletonBlock
      width="60%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 14 }}
    />
    <SkeletonBlock
      width={110}
      height={24}
      borderRadius={12}
      isDarkMode={isDarkMode}
    />
  </View>
);

export default function SavedPostsPage() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { user } = useUser();

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [savedPosts, setSavedPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);

  const [sortOrder, setSortOrder] = useState<SavedPostSortOption>("Latest");
  const [showSortModal, setShowSortModal] = useState(false);

  // ✅ New Modal States
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [postToRemove, setPostToRemove] = useState<string | null>(null);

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

  const circleColors = isDarkMode
    ? {
        c1: "rgba(240, 112, 127, 0.10)",
        c2: "rgba(148, 163, 184, 0.07)",
        c3: "rgba(240, 112, 127, 0.08)",
      }
    : {
        c1: "rgba(222, 74, 91, 0.07)",
        c2: "rgba(222, 74, 91, 0.04)",
        c3: "rgba(222, 74, 91, 0.06)",
      };

  const fetchSavedPosts = async () => {
    setIsLoading(true);
    try {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;
      if (!finalEmail) return;

      const accountRes = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const accountRaw = await accountRes.text();

      if (!accountRes.ok || !accountRaw.trim().startsWith("{")) return;

      const accountData = JSON.parse(accountRaw);
      if (!accountData.success) return;

      const id = accountData.data._id;
      setAccountId(id);

      const res = await fetch(`${API_URL}/community/saved?accountId=${id}`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      const dataRaw = await res.text();
      const data = JSON.parse(dataRaw);

      if (data.success) {
        const mapped = data.data.map((p: any) => ({
          ...p,
          id: String(p._id),
          timeLabel: new Date(p.createdAt).toLocaleDateString(),
          timestamp: new Date(p.createdAt).getTime(),
          likesCount: p.likes ? p.likes.length : 0,
          authorName: p.authorName || "Unknown",
          barangay: p.barangay || "Unknown",
        }));
        setSavedPosts(mapped);
      }
    } catch (error) {
      console.error("Failed to fetch saved posts", error);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSavedPosts();
    }, [user]),
  );

  useEffect(() => {
    const socket = getSocket();
    const handleCommunityUpdate = () => fetchSavedPosts();
    socket.on("community_update", handleCommunityUpdate);
    return () => {
      socket.off("community_update", handleCommunityUpdate);
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchSavedPosts();
    setIsRefreshing(false);
  };

  // ✅ Triggers modal opening
  const promptRemovePost = (postId: string) => {
    setPostToRemove(postId);
    setShowRemoveModal(true);
  };

  // ✅ Executes the removal when confirmed in the modal
  const handleConfirmRemove = async () => {
    if (!accountId || !postToRemove) return;

    const previousPosts = [...savedPosts];
    setSavedPosts((prev) => prev.filter((p) => p.id !== postToRemove));
    setShowRemoveModal(false);
    setPostToRemove(null);

    try {
      const res = await fetch(`${API_URL}/community/${postToRemove}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });
      const data = await res.json();

      if (!data.success) {
        setSavedPosts(previousPosts);
      }
    } catch (error) {
      console.error("Error unsaving post:", error);
      setSavedPosts(previousPosts);
    }
  };

  const sortedPosts = [...savedPosts].sort((a, b) => {
    switch (sortOrder) {
      case "Latest":
        return b.timestamp - a.timestamp;
      case "Oldest":
        return a.timestamp - b.timestamp;
      case "MostLikes":
        return b.likesCount - a.likesCount;
      case "NameAsc":
        return a.authorName.localeCompare(b.authorName);
      case "NameDesc":
        return b.authorName.localeCompare(a.authorName);
      case "BrgyAsc":
        return a.barangay.localeCompare(b.barangay);
      case "BrgyDesc":
        return b.barangay.localeCompare(a.barangay);
      default:
        return 0;
    }
  });

  const renderSavedPost = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.savedCard, isDarkMode && darkStyles.cardBg]}
      activeOpacity={0.7}
      onPress={() =>
        safePush({
          pathname: "/(tabs)/home/community-page-single",
          params: { id: item.id },
        })
      }
    >
      <View style={styles.savedHeader}>
        <View style={styles.authorRow}>
          <View
            style={[styles.avatarPlaceholder, isDarkMode && darkStyles.inputBg]}
          >
            <Text
              style={[styles.avatarInitial, isDarkMode && darkStyles.textMuted]}
            >
              {item.authorName.charAt(0)}
            </Text>
          </View>
          <View>
            <Text
              style={[styles.authorName, isDarkMode && darkStyles.textLight]}
            >
              {item.authorName}
            </Text>
            <Text style={[styles.timeText, isDarkMode && darkStyles.textMuted]}>
              {item.timeLabel}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.removeIconBtn,
            isDarkMode && darkStyles.removeIconBtnDark,
          ]}
          onPress={() => promptRemovePost(item.id)}
        >
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <Text style={[styles.postTitle, isDarkMode && darkStyles.textLight]}>
        {item.title}
      </Text>

      <View
        style={[
          styles.locationPill,
          isDarkMode && darkStyles.darkAccentWrapper,
        ]}
      >
        <Ionicons name="location" size={12} color="#DE4A5B" />
        <Text style={styles.locationPillText}>{item.barangay}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderSkeletonList = () => (
    <View style={styles.listContent}>
      <SavedCardSkeleton isDarkMode={isDarkMode} />
      <SavedCardSkeleton isDarkMode={isDarkMode} />
      <SavedCardSkeleton isDarkMode={isDarkMode} />
      <SavedCardSkeleton isDarkMode={isDarkMode} />
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      {/* BACKGROUND CIRCLES (theme-aware, behind all content) */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: circleColors.c1,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: circleColors.c2,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: circleColors.c3,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, isDarkMode && darkStyles.cardBg]}
          onPress={safeBack}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}>
          Saved Posts
        </Text>
        <TouchableOpacity
          style={[styles.backButton, isDarkMode && darkStyles.cardBg]}
          onPress={() => setShowSortModal(true)}
        >
          <MaterialCommunityIcons
            name="sort-variant"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        renderSkeletonList()
      ) : (
        <FlatList
          data={sortedPosts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderSavedPost}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              progressViewOffset={50}
              title="Pull hard to refresh..."
              colors={["#DE4A5B"]}
              tintColor="#DE4A5B"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="bookmark-outline" size={48} color="#CBD5E1" />
              <Text
                style={[styles.emptyText, isDarkMode && darkStyles.textMuted]}
              >
                No saved posts found.
              </Text>
            </View>
          }
        />
      )}

      {/* MODALS */}
      <CommunitySavedPostSortModal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
      />

      <CommunityRemoveSavedPost
        visible={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
        onConfirm={handleConfirmRemove}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F6F8" },

  // background circles
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 240, height: 240, top: -60, right: -90 },
  pageCircle2: { width: 190, height: 190, top: 420, left: -80 },
  pageCircle3: { width: 260, height: 260, bottom: -100, right: -70 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EFEFEF",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#0F172A" },
  listContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 120 },
  savedCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  savedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  authorRow: { flexDirection: "row", alignItems: "center" },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F0F4F8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarInitial: { fontSize: 14, fontWeight: "bold", color: "#64748B" },
  authorName: { fontSize: 14, fontWeight: "bold", color: "#1E293B" },
  timeText: { fontSize: 12, color: "#94A3B8" },
  postTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    lineHeight: 22,
    marginBottom: 12,
  },
  removeIconBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#FEF2F2",
  },
  locationPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  locationPillText: {
    fontSize: 11,
    color: "#DE4A5B",
    fontWeight: "bold",
    marginLeft: 4,
  },
  emptyState: { alignItems: "center", justifyContent: "center", marginTop: 60 },
  emptyText: { fontSize: 14, color: "#94A3B8", marginTop: 12 },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  cardBg: {
    backgroundColor: "#1E293B",
    borderColor: "#334155",
    borderWidth: 1,
  },
  inputBg: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderWidth: 1,
  },
  removeIconBtnDark: {
    backgroundColor: "#3F1D24",
  },
  darkAccentWrapper: { backgroundColor: "#2A161A" },
});
