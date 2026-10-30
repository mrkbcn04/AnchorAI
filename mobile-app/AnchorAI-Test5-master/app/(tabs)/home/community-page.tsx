import { useUser } from "@clerk/clerk-expo";
import {
  Ionicons,
  MaterialCommunityIcons,
  Foundation,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useTheme } from "../../../context/ThemeContext";
import { getSocket } from "../../utils/socket";
import CommunitySortModal, {
  CommunitySortOption,
} from "../../components/CommunityPageSortModal";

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
const CACHE_KEY = "@cached_community_posts";

const getDisplayAuthorName = (item: any, fallback = "Anonymous"): string => {
  if (
    item?.isAuthorArchived ||
    String(item?.authorAdminStatus || item?.adminStatus || "")
      .trim()
      .toLowerCase() === "archived" ||
    String(item?.authorName || "")
      .trim()
      .toUpperCase() === "DEACTIVATED USER"
  ) {
    return "DEACTIVATED USER";
  }
  return item?.authorName || fallback;
};

// ─── Shared skeleton pulse block ──────────────────────────────────────────────
const SkeletonBlock = ({
  width,
  height,
  borderRadius = 10,
  style,
  isDarkMode,
}: any) => {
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

const PostCardSkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <View style={[styles.modernCommunityCard, isDarkMode && darkStyles.cardBg]}>
    <View style={styles.modernCardHeader}>
      <View style={styles.authorRow}>
        <SkeletonBlock
          width={42}
          height={42}
          borderRadius={21}
          isDarkMode={isDarkMode}
          style={{ marginRight: 12 }}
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
        width={85}
        height={28}
        borderRadius={20}
        isDarkMode={isDarkMode}
      />
    </View>
    <SkeletonBlock
      width="80%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 6 }}
    />
    <SkeletonBlock
      width="55%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 15 }}
    />
    <SkeletonBlock
      width="100%"
      height={180}
      borderRadius={16}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 15 }}
    />
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: isDarkMode ? "#334155" : "#F1F5F9",
      }}
    >
      <View style={{ flexDirection: "row", gap: 12 }}>
        <SkeletonBlock
          width={88}
          height={36}
          borderRadius={20}
          isDarkMode={isDarkMode}
        />
        <SkeletonBlock
          width={88}
          height={36}
          borderRadius={20}
          isDarkMode={isDarkMode}
        />
      </View>
      <SkeletonBlock
        width={24}
        height={24}
        borderRadius={12}
        isDarkMode={isDarkMode}
      />
    </View>
  </View>
);

export default function CommunityPage() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { user } = useUser();

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const isFetchingRef = useRef(false);

  const scrollYRef = useRef(0);
  const contentHeightRef = useRef(0);
  const layoutHeightRef = useRef(0);

  const [sortOrder, setSortOrder] = useState<CommunitySortOption>("Latest");
  const [showSortModal, setShowSortModal] = useState(false);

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

  useEffect(() => {
    const unsubscribeNet = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        setTimeout(() => {
          setPage(1);
          fetchPosts(1, false);
        }, 2000);
      }
    });

    return () => unsubscribeNet();
  }, []);

  const resolveAccountId = async () => {
    try {
      const cachedAccountId = await AsyncStorage.getItem("accountId");
      const clerkEmail = userRef.current?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;

      if (!finalEmail) return cachedAccountId;

      const res = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const rawText = await res.text();
      if (!res.ok || !rawText.trim().startsWith("{")) return cachedAccountId;
      const data = JSON.parse(rawText);

      if (data.success) {
        await AsyncStorage.setItem("accountId", String(data.data._id));
        return String(data.data._id);
      }
      return cachedAccountId;
    } catch (error) {
      return await AsyncStorage.getItem("accountId");
    }
  };

  const fetchPosts = async (pageNum = 1, showSkeletonLoader = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (showSkeletonLoader) setIsLoading(true);
    else if (pageNum > 1) setLoadingMore(true);

    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached && showSkeletonLoader && pageNum === 1) {
        const parsedCache = JSON.parse(cached).map((p: any) => ({
          ...p,
          authorName: getDisplayAuthorName(p),
        }));
        setPosts(parsedCache);
        setIsLoading(false);
      }

      const id = await resolveAccountId();
      setAccountId(id);

      const res = await fetch(`${API_URL}/community?page=${pageNum}&limit=2`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      const rawText = await res.text();

      if (!res.ok || !rawText.trim().startsWith("{")) return;
      const data = JSON.parse(rawText);

      if (data.success) {
        const mappedPosts = data.data.map((p: any) => {
          let totalComments = 0;
          if (Array.isArray(p.comments)) {
            totalComments = p.comments.reduce((acc: number, comment: any) => {
              const replyCount = Array.isArray(comment.replies)
                ? comment.replies.length
                : 0;
              return acc + 1 + replyCount;
            }, 0);
          }
          const resolvedAuthorName = getDisplayAuthorName(p);
          return {
            ...p,
            id: String(p._id),
            authorName: resolvedAuthorName,
            isAuthorArchived: resolvedAuthorName === "DEACTIVATED USER",
            likesCount: p.likes.length,
            commentsCount: totalComments,
            isLiked: id ? p.likes.includes(id) : false,
            isSaved: id ? (p.savedBy || []).includes(id) : false,
            timestamp: new Date(p.createdAt).getTime(),
            timeLabel: new Date(p.createdAt).toLocaleDateString(),
            imageUrl: p.images && p.images.length > 0 ? p.images[0] : null,
          };
        });

        if (pageNum === 1) {
          setPosts(mappedPosts);
          await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(mappedPosts));
          setHasMore(mappedPosts.length === 2);
        } else {
          setPosts((prev) => {
            const newPosts = mappedPosts.filter(
              (mp: any) => !prev.some((p) => p.id === mp.id),
            );
            if (newPosts.length < 2) setHasMore(false);
            return [...prev, ...newPosts];
          });
        }
      }
    } catch (error) {
      console.error("Error fetching community posts:", error);
    } finally {
      setIsLoading(false);
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  };

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setHasMore(true);
      fetchPosts(1, true);
    }, [user?.id]),
  );

  useEffect(() => {
    const socket = getSocket();
    const handleCommunityUpdate = () => {
      setPage(1);
      setHasMore(true);
      fetchPosts(1, false);
    };
    socket.on("community_update", handleCommunityUpdate);
    return () => {
      socket.off("community_update", handleCommunityUpdate);
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setPage(1);
    setHasMore(true);
    await fetchPosts(1, false);
    setIsRefreshing(false);
  }, []);

  const handleLoadMore = () => {
    if (
      hasMore &&
      !loadingMore &&
      !isLoading &&
      !isFetchingRef.current &&
      !isRefreshing
    ) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage, false);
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

  const handleLike = async (postId: string) => {
    if (!accountId) return;

    // Optimistic UI Update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1,
            }
          : p,
      ),
    );

    try {
      await fetch(`${API_URL}/community/${postId}/like`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });
    } catch (error) {
      console.error("Error liking post:", error);
      fetchPosts(page, false); // Revert on fail
    }
  };

  const toggleSave = async (postId: string) => {
    if (!accountId) return;

    // Optimistic UI Update
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isSaved: !p.isSaved } : p)),
    );

    try {
      const res = await fetch(`${API_URL}/community/${postId}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId }),
      });

      // Check for silent server errors (e.g., HTTP 500)
      if (!res.ok) {
        throw new Error("Server failed to save bookmark");
      }
    } catch (error) {
      console.error("Error toggling save:", error);
      // Revert state on failure to maintain sync with the database
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isSaved: !p.isSaved } : p)),
      );
    }
  };

  const sortedPosts = [...posts].sort((a, b) => {
    const nameA = getDisplayAuthorName(a);
    const nameB = getDisplayAuthorName(b);
    switch (sortOrder) {
      case "Latest":
        return b.timestamp - a.timestamp;
      case "Oldest":
        return a.timestamp - b.timestamp;
      case "MostLikes":
        return b.likesCount - a.likesCount;
      case "NameAsc":
        return nameA.localeCompare(nameB);
      case "NameDesc":
        return nameB.localeCompare(nameA);
      case "BrgyAsc":
        return a.barangay.localeCompare(b.barangay);
      case "BrgyDesc":
        return b.barangay.localeCompare(a.barangay);
      default:
        return 0;
    }
  });

  const renderCreatePostBar = () => (
    <View style={[styles.createPostContainer, isDarkMode && darkStyles.cardBg]}>
      <TouchableOpacity
        style={[styles.actionIconBtn, isDarkMode && darkStyles.inputBg]}
        onPress={() => safePush("/(tabs)/home/community-page-manage-post")}
        activeOpacity={0.8}
      >
        <Foundation name="page-multiple" size={20} color="#3B82F6" />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.createPostInput, isDarkMode && darkStyles.inputBg]}
        onPress={() => safePush("/(tabs)/home/community-page-new-post")}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.createPostPlaceholder,
            isDarkMode && darkStyles.textMuted,
          ]}
        >
          Create a post?
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.actionIconBtn,
          isDarkMode && darkStyles.darkAccentWrapper,
        ]}
        onPress={() => safePush("/(tabs)/home/community-page-saved-post")}
        activeOpacity={0.8}
      >
        <Ionicons name="bookmark" size={20} color="#C53646" />
      </TouchableOpacity>
    </View>
  );

  const renderPost = ({ item }: { item: any }) => {
    const postAuthorName = getDisplayAuthorName(item);
    return (
      <TouchableOpacity
        style={[styles.modernCommunityCard, isDarkMode && darkStyles.cardBg]}
        activeOpacity={0.9}
        onPress={() =>
          safePush({
            pathname: "/(tabs)/home/community-page-single",
            params: { id: item.id },
          })
        }
      >
        <View style={styles.modernCardHeader}>
          <View style={styles.authorRow}>
            <View
              style={[
                styles.avatarPlaceholder,
                isDarkMode && darkStyles.inputBg,
              ]}
            >
              <Text
                style={[
                  styles.avatarInitial,
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                {postAuthorName ? postAuthorName.charAt(0) : "?"}
              </Text>
            </View>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text
                style={[styles.authorName, isDarkMode && darkStyles.textLight]}
                numberOfLines={1}
              >
                {postAuthorName}
              </Text>
              <Text
                style={[styles.timeText, isDarkMode && darkStyles.textMuted]}
              >
                {item.timeLabel}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.locationPill,
              isDarkMode && darkStyles.darkAccentWrapper,
            ]}
          >
            <Ionicons name="location" size={12} color="#DE4A5B" />
            <Text
              style={styles.locationPillText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {item.barangay}
            </Text>
          </View>
        </View>
        <Text style={[styles.modernTitle, isDarkMode && darkStyles.textLight]}>
          {item.title}
        </Text>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.modernImage}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.modernImageContainer,
              isDarkMode && darkStyles.inputBg,
            ]}
          >
            <MaterialCommunityIcons
              name="image-multiple-outline"
              size={32}
              color="#A0A0A0"
            />
          </View>
        )}
        <View
          style={[
            styles.modernInteractionRow,
            isDarkMode && darkStyles.borderTopDark,
          ]}
        >
          <View style={styles.softButtonRow}>
            <TouchableOpacity
              style={[
                styles.softButtonRed,
                isDarkMode && darkStyles.darkAccentWrapper,
                !item.isLiked && {
                  backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                },
              ]}
              onPress={() => handleLike(String(item.id))}
            >
              <Ionicons
                name={item.isLiked ? "heart" : "heart-outline"}
                size={18}
                color={
                  item.isLiked ? "#DE4A5B" : isDarkMode ? "#94A3B8" : "#888"
                }
              />
              <Text
                style={[
                  styles.softButtonTextRed,
                  !item.isLiked && { color: isDarkMode ? "#94A3B8" : "#888" },
                ]}
              >
                {item.likesCount}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.softButtonBlue,
                isDarkMode && darkStyles.darkBlueWrapper,
              ]}
              onPress={() =>
                safePush({
                  pathname: "/(tabs)/home/community-page-single",
                  params: { id: item.id },
                })
              }
            >
              <Ionicons name="chatbubble-outline" size={18} color="#007BFF" />
              <Text style={styles.softButtonTextBlue}>
                {item.commentsCount}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => toggleSave(String(item.id))}>
            <Ionicons
              name={item.isSaved ? "bookmark" : "bookmark-outline"}
              size={22}
              color={item.isSaved ? "#C53646" : isDarkMode ? "#64748B" : "#888"}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (loadingMore)
      return (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <Text
            style={{
              color: isDarkMode ? "#94A3B8" : "#64748B",
              fontFamily: "Gabarito",
            }}
          >
            Fetching more posts...
          </Text>
        </View>
      );
    if (!hasMore && posts.length > 0)
      return (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <Text
            style={{
              color: isDarkMode ? "#94A3B8" : "#64748B",
              fontWeight: "bold",
              fontFamily: "Gabarito",
            }}
          >
            -- END --
          </Text>
        </View>
      );
    if (hasMore && posts.length > 0)
      return (
        <TouchableOpacity
          style={{ paddingVertical: 20, alignItems: "center" }}
          onPress={handleLoadMore}
          activeOpacity={0.7}
        >
          <Text
            style={{
              color: isDarkMode ? "#94A3B8" : "#64748B",
              fontFamily: "Gabarito",
              fontWeight: "bold",
            }}
          >
            -- TAP TO LOAD MORE --
          </Text>
        </TouchableOpacity>
      );
    return null;
  };

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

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

      <View style={[styles.header, isDarkMode && darkStyles.container]}>
        <TouchableOpacity
          style={[styles.iconButton, isDarkMode && darkStyles.cardBg]}
          onPress={safeBack}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}>
          Community Board
        </Text>
        <TouchableOpacity
          style={[styles.iconButton, isDarkMode && darkStyles.cardBg]}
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
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={["#3B82F6"]}
              tintColor="#3B82F6"
            />
          }
        >
          {renderCreatePostBar()}
          <PostCardSkeleton isDarkMode={isDarkMode} />
          <PostCardSkeleton isDarkMode={isDarkMode} />
        </ScrollView>
      ) : (
        <FlatList
          data={sortedPosts}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={renderCreatePostBar}
          renderItem={renderPost}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          onScrollEndDrag={handleScrollEndDrag}
          scrollEventThrottle={16}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={["#DE4A5B"]}
              tintColor="#DE4A5B"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="bulletin-board"
                size={48}
                color={isDarkMode ? "#475569" : "#CBD5E1"}
              />
              <Text
                style={[styles.emptyText, isDarkMode && darkStyles.textMuted]}
              >
                No approved posts found.
              </Text>
            </View>
          }
        />
      )}
      <CommunitySortModal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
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
    paddingBottom: 15,
    paddingTop: 50,
    backgroundColor: "transparent",
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EFEFEF",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#111" },
  listContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 120 },

  createPostContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  actionIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  createPostInput: {
    flex: 1,
    height: 42,
    backgroundColor: "#F1F5F9",
    borderRadius: 21,
    justifyContent: "center",
    paddingHorizontal: 16,
    marginHorizontal: 10,
  },
  createPostPlaceholder: { color: "#64748B", fontSize: 14, fontWeight: "500" },

  modernCommunityCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#EFEFEF",
    marginBottom: 20,
  },
  modernCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F0F4F8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarInitial: { fontSize: 16, fontWeight: "bold", color: "#64748B" },
  authorName: { fontSize: 15, fontWeight: "bold", color: "#1E293B" },
  timeText: { fontSize: 12, color: "#94A3B8", marginTop: 2 },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    maxWidth: "50%",
    flexShrink: 1,
  },
  locationPillText: {
    fontSize: 11,
    color: "#DE4A5B",
    fontWeight: "bold",
    marginLeft: 4,
    flexShrink: 1,
  },
  modernTitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "#334155",
    marginBottom: 15,
  },
  modernImageContainer: {
    height: 180,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  modernImage: {
    width: "100%",
    height: 180,
    borderRadius: 16,
    marginBottom: 15,
    resizeMode: "cover",
  },
  modernInteractionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 15,
  },
  softButtonRow: { flexDirection: "row" },
  softButtonRed: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 12,
  },
  softButtonTextRed: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#DE4A5B",
    marginLeft: 6,
  },
  softButtonBlue: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F7FF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  softButtonTextBlue: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#007BFF",
    marginLeft: 6,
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
  darkAccentWrapper: { backgroundColor: "#2A161A" },
  darkBlueWrapper: { backgroundColor: "#172554" },
  borderTopDark: { borderTopColor: "#334155" },
});
