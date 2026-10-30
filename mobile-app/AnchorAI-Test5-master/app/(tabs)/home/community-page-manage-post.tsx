import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import {
  Alert,
  Animated,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";
import { getSocket } from "../../utils/socket";
import ManagePostsSortModal, {
  ManagePostsSortOption,
} from "../../components/CommunityManageSortModal";
import CommunityDeleteMyPost from "../../components/CommunityDeleteMyPost";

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

const ManageCardSkeleton = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <View style={[styles.manageCard, isDarkMode && darkStyles.cardBg]}>
    <View style={[styles.cardHeader, { marginBottom: 12 }]}>
      <SkeletonBlock
        width={110}
        height={26}
        borderRadius={20}
        isDarkMode={isDarkMode}
      />
      <SkeletonBlock
        width={70}
        height={12}
        borderRadius={5}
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
      style={{ marginBottom: 14 }}
    />
    <SkeletonBlock
      width="100%"
      height={180}
      borderRadius={16}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 16 }}
    />
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderTopWidth: 1,
        borderTopColor: isDarkMode ? "#334155" : "#F1F5F9",
        paddingTop: 12,
      }}
    >
      <View style={{ flexDirection: "row", gap: 12 }}>
        <SkeletonBlock
          width={40}
          height={22}
          borderRadius={11}
          isDarkMode={isDarkMode}
        />
        <SkeletonBlock
          width={40}
          height={22}
          borderRadius={11}
          isDarkMode={isDarkMode}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <SkeletonBlock
          width={72}
          height={34}
          borderRadius={16}
          isDarkMode={isDarkMode}
        />
        <SkeletonBlock
          width={82}
          height={34}
          borderRadius={16}
          isDarkMode={isDarkMode}
        />
      </View>
    </View>
  </View>
);

export default function ManagePostsPage() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { user } = useUser();

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [postToDelete, setPostToDelete] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<ManagePostsSortOption>("Latest");
  const [showSortModal, setShowSortModal] = useState(false);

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

  const resolveAccountId = async () => {
    const clerkEmail = user?.primaryEmailAddress?.emailAddress;
    const cachedEmail = await AsyncStorage.getItem("userEmail");
    const finalEmail = clerkEmail || cachedEmail || null;
    const cachedAccountId = await AsyncStorage.getItem("accountId");

    if (!finalEmail) return cachedAccountId;

    try {
      const res = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const rawText = await res.text();
      const data = JSON.parse(rawText);
      if (data.success) {
        await AsyncStorage.setItem("accountId", String(data.data._id));
        return String(data.data._id);
      }
      return cachedAccountId;
    } catch (error) {
      return cachedAccountId;
    }
  };

  const fetchMyPosts = async () => {
    setIsLoading(true);
    try {
      const id = await resolveAccountId();
      if (!id) {
        setIsLoading(false);
        return;
      }
      setAccountId(id);

      const res = await fetch(`${API_URL}/community/me?accountId=${id}`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });
      const rawText = await res.text();
      const data = JSON.parse(rawText);

      if (data.success) {
        const mapped = data.data.map((p: any) => ({
          ...p,
          id: String(p._id),
          timeLabel: new Date(p.createdAt).toLocaleDateString(),
          timestamp: new Date(p.createdAt).getTime(),
          likesCount: p.likes ? p.likes.length : 0,
          commentsCount: p.comments ? p.comments.length : 0,
          barangay: p.barangay || "Unknown Location",
          status: p.status || "pending",
          imageUrl: p.images && p.images.length > 0 ? p.images[0] : null,
        }));
        setMyPosts(mapped);
      }
    } catch (error) {
      console.error("Failed to fetch my posts", error);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyPosts();
    }, [user]),
  );

  useEffect(() => {
    const socket = getSocket();
    const handleCommunityUpdate = () => fetchMyPosts();
    socket.on("community_update", handleCommunityUpdate);
    return () => {
      socket.off("community_update", handleCommunityUpdate);
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchMyPosts();
    setIsRefreshing(false);
  };

  const promptDeletePost = (id: string) => {
    setPostToDelete(id);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!accountId || !postToDelete) return;
    const id = postToDelete;
    setShowDeleteModal(false);
    setPostToDelete(null);

    const netInfo = await NetInfo.fetch();
    let isSuccess = false;

    if (netInfo.isConnected) {
      try {
        const res = await fetch(`${API_URL}/community/${id}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ accountId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            isSuccess = true;
          } else {
            Alert.alert("Delete Failed", data.error || "An error occurred.");
            return;
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          Alert.alert(
            "Server Error",
            errData.error || "Server unreachable or returned an error.",
          );
          return;
        }
      } catch (error) {
        console.log("Delete fetch failed, queuing offline delete.");
      }
    }

    if (isSuccess) {
      setMyPosts((prev) => prev.filter((p) => p.id !== id));
    } else {
      const queueStr = await AsyncStorage.getItem("pending-community-deletes");
      let queue = queueStr ? JSON.parse(queueStr) : [];

      const isDuplicate = queue.some((item: any) => item.postId === id);
      if (!isDuplicate) {
        queue.push({ accountId, postId: id });
        await AsyncStorage.setItem(
          "pending-community-deletes",
          JSON.stringify(queue),
        );
      }

      Alert.alert(
        "Offline Mode",
        "You are currently offline. Your post will be deleted when you reconnect.",
      );
      setMyPosts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const sortedPosts = [...myPosts].sort((a, b) => {
    switch (sortOrder) {
      case "Latest":
        return b.timestamp - a.timestamp;
      case "Oldest":
        return a.timestamp - b.timestamp;
      case "MostLikes":
        return b.likesCount - a.likesCount;
      case "TitleAsc":
        return a.title.localeCompare(b.title);
      case "TitleDesc":
        return b.title.localeCompare(a.title);
      default:
        return 0;
    }
  });

  const renderStatusBadge = (status: string) => {
    const s = (status || "pending").toLowerCase();
    if (s === "approved") {
      return (
        <View style={[styles.statusPill, { backgroundColor: "#DCFCE7" }]}>
          <Ionicons name="checkmark-circle" size={12} color="#16A34A" />
          <Text style={[styles.statusText, { color: "#16A34A" }]}>
            Approved
          </Text>
        </View>
      );
    }
    if (s === "rejected") {
      return (
        <View style={[styles.statusPill, { backgroundColor: "#FEE2E2" }]}>
          <Ionicons name="close-circle" size={12} color="#DC2626" />
          <Text style={[styles.statusText, { color: "#DC2626" }]}>
            Rejected
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.statusPill, { backgroundColor: "#FEF3C7" }]}>
        <Ionicons name="time" size={12} color="#D97706" />
        <Text style={[styles.statusText, { color: "#D97706" }]}>Pending</Text>
      </View>
    );
  };

  const renderMyPost = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.manageCard, isDarkMode && darkStyles.cardBg]}
      activeOpacity={0.9}
      onPress={() =>
        safePush({
          pathname: "/(tabs)/home/community-page-single",
          params: { id: String(item.id), source: "manage" },
        })
      }
    >
      <View style={styles.cardHeader}>
        <View style={{ flexDirection: "row", gap: 8, flexShrink: 1 }}>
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
          {renderStatusBadge(item.status)}
        </View>
        <Text style={[styles.timeText, isDarkMode && darkStyles.textMuted]}>
          {item.timeLabel}
        </Text>
      </View>
      <Text style={[styles.postTitle, isDarkMode && darkStyles.textLight]}>
        {item.title}
      </Text>
      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
      )}
      <View style={[styles.bottomRow, isDarkMode && darkStyles.borderTopDark]}>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="heart" size={16} color="#DE4A5B" />
            <Text style={[styles.statText, isDarkMode && darkStyles.textMuted]}>
              {item.likesCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="chatbubble" size={16} color="#007BFF" />
            <Text style={[styles.statText, isDarkMode && darkStyles.textMuted]}>
              {item.commentsCount}
            </Text>
          </View>
        </View>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.editButton,
              isDarkMode && darkStyles.darkBlueWrapper,
            ]}
            onPress={() =>
              safePush({
                pathname: "/(tabs)/home/community-page-edit-post",
                params: { id: String(item.id) },
              })
            }
          >
            <Ionicons name="pencil" size={16} color="#3B82F6" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.deleteButton,
              isDarkMode && darkStyles.darkAccentWrapper,
            ]}
            onPress={() => promptDeletePost(String(item.id))}
          >
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderSkeletonList = () => (
    <View style={styles.listContent}>
      <ManageCardSkeleton isDarkMode={isDarkMode} />
      <ManageCardSkeleton isDarkMode={isDarkMode} />
      <ManageCardSkeleton isDarkMode={isDarkMode} />
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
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
          style={[styles.iconButton, isDarkMode && darkStyles.cardBg]}
          onPress={safeBack}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDarkMode ? "#F8FAFC" : "#333"}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isDarkMode && darkStyles.textLight]}>
          Manage Posts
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
        renderSkeletonList()
      ) : (
        <FlatList
          data={sortedPosts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMyPost}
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
              <Ionicons
                name="document-text-outline"
                size={48}
                color="#CBD5E1"
              />
              <Text
                style={[styles.emptyText, isDarkMode && darkStyles.textMuted]}
              >
                You haven't posted anything yet.
              </Text>
            </View>
          }
        />
      )}
      <ManagePostsSortModal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
      />
      <CommunityDeleteMyPost
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F6F8" },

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
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#0F172A" },
  listContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 120 },
  manageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    maxWidth: "55%",
  },
  locationPillText: {
    fontSize: 11,
    color: "#DE4A5B",
    fontWeight: "bold",
    marginLeft: 4,
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  statusText: { fontSize: 11, fontWeight: "bold" },
  timeText: { fontSize: 12, color: "#94A3B8" },
  postTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    lineHeight: 22,
    marginBottom: 12,
  },
  postImage: {
    width: "100%",
    height: 180,
    borderRadius: 16,
    marginBottom: 16,
    resizeMode: "cover",
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 12,
  },
  statsContainer: { flexDirection: "row", alignItems: "center", gap: 12 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  actionButtons: { flexDirection: "row", alignItems: "center" },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
  },
  editText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#3B82F6",
    marginLeft: 4,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#EF4444",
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
  darkAccentWrapper: { backgroundColor: "#2A161A" },
  darkBlueWrapper: { backgroundColor: "#172554" },
  borderTopDark: { borderTopColor: "#334155" },
});
