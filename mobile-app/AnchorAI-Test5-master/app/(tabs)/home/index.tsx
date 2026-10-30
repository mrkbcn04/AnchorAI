import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { useFocusEffect, useRouter } from "expo-router";
import React, {
  ComponentProps,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  AppState,
  BackHandler,
  Dimensions,
  Image,
  Platform,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  Pressable,
  View,
  StyleProp,
  ViewStyle,
  DeviceEventEmitter,
  ScrollView,
  RefreshControl,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";

// --- CUSTOM MODALS ---
import MissedNotificationCatcher from "../../components/MissedNotificationCatcher";
import NotificationPermission from "../../components/NotificationPermission";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import CommunityPolicyModal from "../../components/CommunityPolicyModal";
import CommunityLockedModal from "../../components/CommunityLockedModal";

// ⚡ IMPORT SOCKET SINGLETON
import { getSocket } from "../../utils/socket";

// IMPORT THEME CONTEXT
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

const { width } = Dimensions.get("window");

const SCREEN_PADDING = 20;
const GAP = 12;
const HALF_WIDTH = (width - SCREEN_PADDING * 2 - GAP) / 2;
const HAZARD_CARD_WIDTH = (width - 40 - 15) / 2;
const GUIDE_CARD_WIDTH = (width - 40 - 20) / 3;

const HEADER_EDGE = "#9A1F2E";
const HEADER_EDGE_DEPTH = 6;

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const COMMUNITY_API_URL = `${API_URL}/api`;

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
    blueSoft: "#EAF3FF",
    blue: "#1F6FEB",
    hazardFace: "#FFFFFF",
    hazardBorder: "#F6D0D5",
    hazardEdge: "#E9A3AC",
    hazardChip: "#ffffff",
    hazardIcon: "#C53646",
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
    blueSoft: "#13243D",
    blue: "#6AAEFF",
    hazardFace: "#1E293B",
    hazardBorder: "#4A2A33",
    hazardEdge: "#7A2A36",
    hazardChip: "#ac344005",
    hazardIcon: "#ffffff",
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

type Colors = typeof palette.light;

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Strips HTML tags, entity codes, and markdown artifacts to display
 * clean, readable plain text in card snippets and previews.
 */
const cleanFormattedText = (rawText: string = ""): string => {
  if (!rawText || typeof rawText !== "string") return "";

  return rawText
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, " ")
    .replace(/<br\s*[\/]?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&bull;/gi, "•")
    .replace(/[*_~`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

const formatBannerDate = (isoDate: string): string => {
  if (!isoDate) return "Unknown Date";
  const date = new Date(isoDate);
  if (isNaN(date.getTime())) return "Unknown Date";
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return formatter
    .format(date)
    .replace(", ", " - ")
    .replace(" AM", "AM")
    .replace(" PM", "PM");
};

const getTimeLabel = (dateString: string) => {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "Recently";
  const now = new Date();
  const diffInHours = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60),
  );
  if (diffInHours < 1) return "Just now";
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const getMaterialIcon = (iconName: string) => {
  switch (iconName) {
    case "IconPolice":
      return "police-badge";
    case "IconMedical":
      return "hospital-building";
    case "IconFire":
      return "fire";
    case "IconAlert":
      return "phone";
    case "IconHome":
      return "home-variant";
    case "IconLightning":
      return "lightbulb-on-outline";
    case "IconWater":
      return "water";
    case "IconEarthquake":
      return "image-broken-variant";
    case "IconStorm":
      return "weather-hurricane";
    case "IconRun":
      return "run";
    case "IconShield":
      return "shield-home-outline";
    case "IconClock":
      return "clock-time-four-outline";
    case "IconFirstAid":
      return "medical-bag";
    default:
      return "alert-circle-outline";
  }
};

const getHotlineTheme = (cat: string = "") => {
  const c = cat.toLowerCase();
  if (c.includes("law") || c.includes("police"))
    return { accent: "#2F6FED", tintLight: "#EAF1FF", tintDark: "#16233F" };
  if (c.includes("fire"))
    return { accent: "#F26B21", tintLight: "#FFF0E6", tintDark: "#33200F" };
  if (c.includes("medical") || c.includes("health"))
    return { accent: "#1FA971", tintLight: "#E6F8F0", tintDark: "#10291F" };
  return { accent: "#D93A4D", tintLight: "#FFECEE", tintDark: "#2F171B" };
};

// ---------------------------------------------------------------------------
// COMPONENTS
// ---------------------------------------------------------------------------
type BouncyButtonProps = {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  borderColor?: string;
  depth?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children: ReactNode;
};

const BouncyButton = ({
  onPress,
  faceColor,
  edgeColor,
  borderColor,
  depth = 6,
  radius = 20,
  style,
  faceStyle,
  accessibilityLabel,
  children,
}: BouncyButtonProps) => {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.97],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[{ paddingBottom: depth }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            borderWidth: borderColor ? 2 : 0,
            borderColor: borderColor,
            transform: [{ translateY }, { scale }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

const SectionHeader = ({
  title,
  textColor,
  actionLabel,
  actionColor,
  onAction,
}: {
  title: string;
  textColor: string;
  actionLabel?: string;
  actionColor?: string;
  onAction?: () => void;
}) => (
  <View style={styles.sectionHeaderRow}>
    <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
    {actionLabel ? (
      <TouchableOpacity
        onPress={onAction}
        style={styles.seeAllButton}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={[styles.seeAllText, { color: actionColor }]}>
          {actionLabel}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={actionColor} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const SkeletonBlock = ({
  width: w,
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
          width: w,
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

const SkeletonLoader = ({
  width: w,
  height,
  borderRadius = 10,
  style,
  isDarkMode,
}: any) => (
  <SkeletonBlock
    width={w}
    height={height}
    borderRadius={borderRadius}
    style={style}
    isDarkMode={isDarkMode}
  />
);

const CommunityCardSkeleton = ({
  isDarkMode,
  c,
}: {
  isDarkMode: boolean;
  c: Colors;
}) => (
  <View
    style={[
      styles.communityCard,
      { backgroundColor: c.surface, borderColor: c.border },
    ]}
  >
    <View style={styles.communityHeader}>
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
            width={100}
            height={13}
            borderRadius={6}
            isDarkMode={isDarkMode}
            style={{ marginBottom: 6 }}
          />
          <SkeletonBlock
            width={60}
            height={10}
            borderRadius={5}
            isDarkMode={isDarkMode}
          />
        </View>
      </View>
      <SkeletonBlock
        width={80}
        height={26}
        borderRadius={13}
        isDarkMode={isDarkMode}
      />
    </View>

    <SkeletonBlock
      width="90%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 6 }}
    />
    <SkeletonBlock
      width="65%"
      height={14}
      borderRadius={6}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 15 }}
    />

    <SkeletonBlock
      width="100%"
      height={160}
      borderRadius={15}
      isDarkMode={isDarkMode}
      style={{ marginBottom: 15 }}
    />

    <View style={{ flexDirection: "row", gap: 10 }}>
      <SkeletonBlock
        width={80}
        height={34}
        borderRadius={20}
        isDarkMode={isDarkMode}
      />
      <SkeletonBlock
        width={80}
        height={34}
        borderRadius={20}
        isDarkMode={isDarkMode}
      />
    </View>
  </View>
);

interface CommunityPost {
  _id: string;
  authorName: string;
  isAuthorArchived?: boolean;
  authorAdminStatus?: string;
  barangay: string;
  title: string;
  description: string;
  images: string[];
  likes: string[];
  comments: any[];
  createdAt: string;
  timeLabel?: string;
  commentsCount?: number;
}

export default function HomeIndex() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const lastBackPress = useRef(0);
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const [isOffline, setIsOffline] = useState(false);
  const [showOfflineAlert, setShowOfflineAlert] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // MODAL STATES
  const [showCommunityPolicyModal, setShowCommunityPolicyModal] =
    useState(false);
  const [lockedModalVisible, setLockedModalVisible] = useState(false);
  const [lockedModalContent, setLockedModalContent] = useState({
    title: "",
    message: "",
  });

  const [pendingRouteAction, setPendingRouteAction] = useState<
    (() => void) | null
  >(null);

  const [isEligibleLocally, setIsEligibleLocally] = useState<boolean | null>(
    null,
  );
  const [isCheckingAge, setIsCheckingAge] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false);
    });
    return () => unsubscribe();
  }, []);

  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [isCheckingPermissions, setIsCheckingPermissions] = useState(true);
  const [isFetchingData, setIsFetchingData] = useState(true);

  const [greeting, setGreeting] = useState("Good morning!");
  const [locationName, setLocationName] = useState("Locating...");
  const [rawUserName, setRawUserName] = useState<string | null>(null);
  const [cachedUserName, setCachedUserName] = useState<string | null>(null);

  const [recentAdvisories, setRecentAdvisories] = useState<any[]>([]);
  const [hotlines, setHotlines] = useState<any[]>([]);
  const [hazards, setHazards] = useState<any[]>([]);
  const [safetyGuides, setSafetyGuides] = useState<any[]>([]);

  // Scroll Hint States
  const [showHazardScrollHint, setShowHazardScrollHint] = useState(true);
  const [showGuideScrollHint, setShowGuideScrollHint] = useState(true);

  const [latestCommunityPost, setLatestCommunityPost] =
    useState<CommunityPost | null>(null);
  const [isFetchingCommunity, setIsFetchingCommunity] = useState(true);

  const isSyncing = useRef(false);

  const metadata = user?.unsafeMetadata || {};
  const displayName =
    user?.firstName ||
    (metadata.username as string) ||
    rawUserName ||
    cachedUserName ||
    "User";

  useEffect(() => {
    const currentHour = new Date().getHours();
    if (currentHour < 12) setGreeting("Good morning!");
    else if (currentHour < 18) setGreeting("Good afternoon!");
    else setGreeting("Good evening!");
  }, []);

  useEffect(() => {
    const loadCache = async () => {
      try {
        const storedName = await AsyncStorage.getItem("cached_first_name");
        if (storedName) setCachedUserName(storedName);
      } catch (e) {
        console.log("Failed to load cached name");
      }
    };
    loadCache();
  }, []);

  useEffect(() => {
    if (user) {
      if (user.firstName)
        AsyncStorage.setItem("cached_first_name", user.firstName);
      AsyncStorage.setItem("cached_clerk_uid", user.id);
      if (user.primaryEmailAddress?.emailAddress) {
        AsyncStorage.setItem(
          "userEmail",
          user.primaryEmailAddress.emailAddress,
        );
      }
      return;
    }

    const fetchRawUser = async () => {
      try {
        const email = await AsyncStorage.getItem("userEmail");
        const token = await AsyncStorage.getItem("userToken");
        if (email && token) {
          const response = await fetch(`${API_URL}/api/get-user`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ email }),
          });
          if (response.ok) {
            const data = await response.json();
            const bestName = data.firstName || data.username;
            if (bestName) {
              setRawUserName(bestName);
              await AsyncStorage.setItem("cached_first_name", bestName);
            }
          }
        }
      } catch (error) {
        console.log("Error fetching raw user data:", error);
      }
    };

    if (isLoaded && !user) fetchRawUser();
  }, [isLoaded, user]);

  useEffect(() => {
    checkInitialPermissions();
  }, []);

  const checkInitialPermissions = async () => {
    try {
      const { status: notifStatus } = await Notifications.getPermissionsAsync();
      let hasAskedNotif = await AsyncStorage.getItem("hasAskedNotification");

      if (notifStatus === "granted") {
        hasAskedNotif = "true";
        await AsyncStorage.setItem("hasAskedNotification", "true");
      }

      if (hasAskedNotif !== "true") {
        setShowNotificationModal(true);
      } else {
        fetchLocationSilently();
        setIsCheckingPermissions(false);
      }
    } catch (error) {
      console.log("Error checking permission status:", error);
      setIsCheckingPermissions(false);
    }
  };

  const handleNotificationResponse = async (allowed: boolean) => {
    setShowNotificationModal(false);
    await AsyncStorage.setItem("hasAskedNotification", "true");

    if (allowed) {
      try {
        const { status } = await Notifications.requestPermissionsAsync();
        await AsyncStorage.setItem(
          "togo_notification_enabled",
          status === "granted" ? "true" : "false",
        );
        if (status === "granted" && Platform.OS === "android") {
          ToastAndroid.show("Notifications enabled!", ToastAndroid.SHORT);
        }
      } catch (error) {
        console.error("Error requesting notif permissions:", error);
      }
    } else {
      await AsyncStorage.setItem("togo_notification_enabled", "false");
    }

    DeviceEventEmitter.emit("notificationPermissionResolved");

    fetchLocationSilently();
    setIsCheckingPermissions(false);
  };

  const fetchLocationSilently = async () => {
    try {
      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationName("Location access denied");
        return;
      }
      let location = await Location.getCurrentPositionAsync({});
      let geocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      if (geocode.length > 0) {
        const { city, subregion, region } = geocode[0];
        const locality = city || subregion || "Unknown City";
        const province = region || "Unknown Region";
        setLocationName(`${locality}, ${province}`);
      } else {
        setLocationName("Location unavailable");
      }
    } catch (error) {
      console.log("Error getting location silently", error);
      setLocationName("Location unavailable");
    }
  };

  const processAppHomeContent = useCallback((allContent: any[]) => {
    setHotlines(
      allContent
        .filter((s: any) => s.category === "Emergency Hotlines")
        .map((h: any) => ({
          ...h,
          displayPhone:
            h.contactNumber?.length === 11
              ? h.contactNumber.replace(/(\d{4})(\d{3})(\d{4})/, "$1-$2-$3")
              : h.contactNumber,
        })),
    );
    setHazards(allContent.filter((s: any) => s.category === "Hazards"));
    setSafetyGuides(
      allContent.filter((s: any) => s.category === "Safety Guide"),
    );
  }, []);

  const fetchLatestCommunityPost = useCallback(async () => {
    try {
      const res = await fetch(`${COMMUNITY_API_URL}/community`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });

      const rawText = await res.text();

      if (!res.ok || !rawText.trim().startsWith("{")) {
        console.warn(
          "[Home] /api/community returned non-JSON:",
          rawText.slice(0, 100),
        );
        return;
      }

      const data = JSON.parse(rawText);

      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const sorted = [...data.data].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        const post = sorted[0];

        let totalComments = 0;
        if (Array.isArray(post.comments)) {
          totalComments = post.comments.reduce((acc: number, comment: any) => {
            const replyCount = Array.isArray(comment.replies)
              ? comment.replies.length
              : 0;
            return acc + 1 + replyCount;
          }, 0);
        }

        const resolvedAuthorName = getDisplayAuthorName(post);
        const processedPost: CommunityPost = {
          ...post,
          authorName: resolvedAuthorName,
          isAuthorArchived: resolvedAuthorName === "DEACTIVATED USER",
          timeLabel: getTimeLabel(post.createdAt),
          commentsCount: totalComments,
        };

        setLatestCommunityPost(processedPost);

        await AsyncStorage.setItem(
          "@cached_latest_community_post",
          JSON.stringify(processedPost),
        );
      } else {
        setLatestCommunityPost(null);
      }
    } catch (error) {
      console.log("Failed to fetch latest community post:", error);
    } finally {
      setIsFetchingCommunity(false);
    }
  }, []);

  const syncNetworkData = useCallback(async () => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    try {
      const advRes = await fetch(`${API_URL}/api/advisories`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });

      if (advRes.ok) {
        const data = await advRes.json();
        const stored = await AsyncStorage.getItem("@read_advisories");
        const readIds = stored ? JSON.parse(stored) : [];

        const formatted = (data.advisories || []).slice(0, 2).map((a: any) => {
          const safeDate = a.createdAt
            ? new Date(a.createdAt).toISOString()
            : new Date().toISOString();
          const rawBody = a.body || "No details provided.";
          return {
            id: a._id,
            title: cleanFormattedText(a.subject || "Advisory"),
            rawDescription: rawBody,
            description: cleanFormattedText(rawBody),
            category: a.category || "General",
            date: safeDate,
            timeLabel: getTimeLabel(safeDate),
            isRead: readIds.includes(a._id),
            icon:
              a.category === "Maintenance"
                ? "wrench-outline"
                : a.category === "Update"
                  ? "settings-outline"
                  : "information-circle-outline",
            iconType:
              a.category === "Maintenance"
                ? "MaterialCommunityIcons"
                : "Ionicons",
          };
        });
        setRecentAdvisories(formatted);
        await AsyncStorage.setItem(
          "@cached_recent_advisories",
          JSON.stringify(formatted),
        );
      }

      const contentRes = await fetch(`${API_URL}/api/apphome/sections`, {
        headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
      });

      if (contentRes.ok) {
        const contentData = await contentRes.json();
        if (contentData.success && contentData.data) {
          processAppHomeContent(contentData.data);
          await AsyncStorage.setItem(
            "@cached_apphome_content",
            JSON.stringify(contentData.data),
          );
        }
      }
    } catch (error) {
      console.log("Offline mode: failed to sync network data.");
    } finally {
      setIsFetchingData(false);
      isSyncing.current = false;
    }

    fetchLatestCommunityPost();
  }, [processAppHomeContent, fetchLatestCommunityPost]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await syncNetworkData();
    setIsRefreshing(false);
  };

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const handleUpdate = () => {
      syncNetworkData();
    };

    const handleCommunityUpdate = () => {
      fetchLatestCommunityPost();
    };

    socket.on("new_advisory_published", handleUpdate);
    socket.on("apphome_updated", handleUpdate);
    socket.on("community_update", handleCommunityUpdate);
    socket.on("home_update", handleCommunityUpdate);

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncNetworkData();
        if (!socket.connected) socket.connect();
      }
    });

    return () => {
      socket.off("new_advisory_published", handleUpdate);
      socket.off("apphome_updated", handleUpdate);
      socket.off("community_update", handleCommunityUpdate);
      socket.off("home_update", handleCommunityUpdate);
      appStateSub.remove();
    };
  }, [syncNetworkData, fetchLatestCommunityPost, router]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const currentTime = Date.now();
        const DOUBLE_PRESS_DELAY = 2000;
        if (currentTime - lastBackPress.current < DOUBLE_PRESS_DELAY) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPress.current = currentTime;
        if (Platform.OS === "android") {
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        }
        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      const checkAgeEligibilityInBackground = async () => {
        try {
          if (isOffline) return;
          const email =
            user?.primaryEmailAddress?.emailAddress ||
            (await AsyncStorage.getItem("userEmail"));
          const accountId = await AsyncStorage.getItem("accountId");

          if (!email && !accountId) return;

          const res = await fetch(
            `${API_URL}/api/community/check-eligibility`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({ email, accountId }),
            },
          );

          const data = await res.json();
          if (res.ok && data.success) {
            await AsyncStorage.setItem(
              "@community_eligible",
              JSON.stringify(data.eligible),
            );
            setIsEligibleLocally(data.eligible);
          }
        } catch (error) {
          console.log("Background age verification failed:", error);
        }
      };

      const loadDashboardData = async () => {
        try {
          const cachedEligibility = await AsyncStorage.getItem(
            "@community_eligible",
          );
          if (cachedEligibility !== null) {
            setIsEligibleLocally(cachedEligibility === "true");
          }

          const cachedAdvisories = await AsyncStorage.getItem(
            "@cached_recent_advisories",
          );
          const cachedAppHome = await AsyncStorage.getItem(
            "@cached_apphome_content",
          );
          const storedRead = await AsyncStorage.getItem("@read_advisories");
          const readIds = storedRead ? JSON.parse(storedRead) : [];

          if (cachedAdvisories) {
            const parsedAdv = JSON.parse(cachedAdvisories).map((a: any) => ({
              ...a,
              title: cleanFormattedText(a.title || "Advisory"),
              description: cleanFormattedText(
                a.description || a.rawDescription || "",
              ),
              isRead: readIds.includes(a.id),
            }));
            setRecentAdvisories(parsedAdv);
          }

          if (cachedAppHome) {
            processAppHomeContent(JSON.parse(cachedAppHome));
          }

          const cachedPost = await AsyncStorage.getItem(
            "@cached_latest_community_post",
          );
          if (cachedPost) {
            const parsed: CommunityPost = JSON.parse(cachedPost);
            const resolvedAuthorName = getDisplayAuthorName(parsed);
            setLatestCommunityPost({
              ...parsed,
              authorName: resolvedAuthorName,
              isAuthorArchived: resolvedAuthorName === "DEACTIVATED USER",
              timeLabel: getTimeLabel(parsed.createdAt),
            });
            setIsFetchingCommunity(false);
          }

          if (cachedAdvisories || cachedAppHome) {
            setIsFetchingData(false);
          }
        } catch (e) {
          console.log("Failed to load dashboard cache:", e);
        }

        syncNetworkData();
      };

      loadDashboardData();
      checkAgeEligibilityInBackground();

      return () => subscription.remove();
    }, [processAppHomeContent, syncNetworkData, isOffline, user]),
  );

  const handlePressIndexAdvisory = withPreventDoubleTap(
    async (advisory: any) => {
      setRecentAdvisories((prev) =>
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
          date: advisory.date,
        },
      });
    },
  );

  const requestCommunityAccess = async (actionCallback: () => void) => {
    const proceedWithPolicyCheck = async () => {
      const hidePolicy = await AsyncStorage.getItem("@hide_community_policy");
      if (hidePolicy === "true") {
        actionCallback();
      } else {
        setPendingRouteAction(() => actionCallback);
        setShowCommunityPolicyModal(true);
      }
    };

    if (isEligibleLocally === false) {
      setLockedModalContent({
        title: "Community Page Locked",
        message:
          "You must be at least 13 years old to view or participate in the Community Feed.",
      });
      setLockedModalVisible(true);
      return;
    }

    if (isEligibleLocally === true) {
      await proceedWithPolicyCheck();
      return;
    }

    const checkOfflineAccess = async () => {
      const cachedEligibility = await AsyncStorage.getItem(
        "@community_eligible",
      );

      if (cachedEligibility === "false") {
        setLockedModalContent({
          title: "Community Page Locked",
          message:
            "You must be at least 13 years old to view or participate in the Community Feed.",
        });
        setLockedModalVisible(true);
        return;
      }

      if (cachedEligibility === null) {
        setLockedModalContent({
          title: "Verification Required",
          message:
            "Please connect to the internet at least once to verify your age eligibility before accessing the community offline.",
        });
        setLockedModalVisible(true);
        return;
      }

      await proceedWithPolicyCheck();
    };

    if (isOffline) {
      await checkOfflineAccess();
      return;
    }

    setIsCheckingAge(true);

    try {
      const email =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail"));
      const accountId = await AsyncStorage.getItem("accountId");

      if (!email && !accountId) {
        setIsCheckingAge(false);
        setLockedModalContent({
          title: "Authentication Error",
          message: "Please login to access the community.",
        });
        setLockedModalVisible(true);
        return;
      }

      const res = await fetch(`${API_URL}/api/community/check-eligibility`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email, accountId }),
      });

      const data = await res.json();
      setIsCheckingAge(false);

      if (!res.ok || !data.success) {
        setLockedModalContent({
          title: "Verification Error",
          message:
            data.error || "Unable to verify your age eligibility at this time.",
        });
        setLockedModalVisible(true);
        return;
      }

      await AsyncStorage.setItem(
        "@community_eligible",
        JSON.stringify(data.eligible),
      );
      setIsEligibleLocally(data.eligible);

      if (data.eligible === false) {
        setLockedModalContent({
          title: "Community Page Locked",
          message:
            "You must be at least 13 years old to view or participate in the Community Feed.",
        });
        setLockedModalVisible(true);
        return;
      }

      await proceedWithPolicyCheck();
    } catch (error) {
      setIsCheckingAge(false);
      console.log("Error verifying community eligibility:", error);
      await checkOfflineAccess();
    }
  };

  const handleAcknowledgePolicy = async (doNotShowAgain: boolean) => {
    setShowCommunityPolicyModal(false);

    if (doNotShowAgain) {
      try {
        await AsyncStorage.setItem("@hide_community_policy", "true");
      } catch (error) {
        console.log("Failed to save policy preference:", error);
      }
    }

    if (pendingRouteAction) {
      pendingRouteAction();
      setPendingRouteAction(null);
    }
  };

  const scrollY = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  const [isStickyVisible, setIsStickyVisible] = useState(false);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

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

    const listenerId = scrollY.addListener(({ value }) => {
      setIsStickyVisible(value >= 80);
    });
    return () => scrollY.removeListener(listenerId);
  }, [pulseAnim]);

  const stickyHeaderOpacity = scrollY.interpolate({
    inputRange: [80, 120],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const stickyHeaderTranslateY = scrollY.interpolate({
    inputRange: [80, 120],
    outputRange: [-20, 0],
    extrapolate: "clamp",
  });

  const ringScale = pulseAnim.interpolate({
    inputRange: [1, 1.15],
    outputRange: [1, 1.55],
  });
  const ringOpacity = pulseAnim.interpolate({
    inputRange: [1, 1.15],
    outputRange: [0.5, 0],
  });

  const handleHazardScroll = ({ nativeEvent }: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
    const isAtEnd =
      contentOffset.x + layoutMeasurement.width >= contentSize.width - 15;
    setShowHazardScrollHint(!isAtEnd);
  };

  const handleGuideScroll = ({ nativeEvent }: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
    const isAtEnd =
      contentOffset.x + layoutMeasurement.width >= contentSize.width - 15;
    setShowGuideScrollHint(!isAtEnd);
  };

  const RenderScrollHint = ({ c }: { c: Colors }) => (
    <View style={styles.scrollFadeOverlay} pointerEvents="none">
      <View
        style={[
          styles.scrollFadeLayer,
          { backgroundColor: c.bg },
          { opacity: 0.15 },
        ]}
      />
      <View
        style={[
          styles.scrollFadeLayer,
          { backgroundColor: c.bg },
          { opacity: 0.35, left: 12 },
        ]}
      />
      <View
        style={[
          styles.scrollFadeLayer,
          { backgroundColor: c.bg },
          { opacity: 0.6, left: 24 },
        ]}
      />
      <View
        style={[
          styles.scrollChevronContainer,
          { backgroundColor: c.surface, borderColor: c.border },
        ]}
      >
        <Ionicons
          name="chevron-forward"
          size={16}
          color={isDarkMode ? "#94A3B8" : "#6B7280"}
        />
      </View>
    </View>
  );

  const latestAdvisory = [...recentAdvisories].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )[0];

  const latestPostAuthor = latestCommunityPost
    ? getDisplayAuthorName(latestCommunityPost)
    : "Anonymous";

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

      {showNotificationModal && (
        <NotificationPermission onResponse={handleNotificationResponse} />
      )}
      {!isCheckingPermissions && <MissedNotificationCatcher />}

      <Animated.View
        pointerEvents={isStickyVisible ? "box-none" : "none"}
        style={[
          styles.stickyHeader,
          {
            shadowColor: c.headerShadow,
            opacity: stickyHeaderOpacity,
            transform: [{ translateY: stickyHeaderTranslateY }],
          },
        ]}
      >
        <View style={styles.stickyHeaderContent}>
          <Text style={styles.stickyHeaderTitle}>Welcome, {displayName}</Text>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              style={styles.stickyHelpButton}
              onPress={() => safePush("/(tabs)/home/tutorial-home")}
            >
              <Ionicons name="help-circle-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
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
      >
        {/* HEADER */}
        <View
          style={[styles.headerShadowWrap, { shadowColor: c.headerShadow }]}
        >
          <View style={styles.headerContainer}>
            <View style={styles.headerBackground}>
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle1,
                  { transform: [{ translateY: circle1Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle2,
                  { transform: [{ translateY: circle2Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle3,
                  { transform: [{ translateY: circle3Anim }] },
                ]}
              />
            </View>

            <View style={styles.headerTopRow}>
              <View style={styles.headerTextBlock}>
                <Text style={styles.greetingText}>{greeting}</Text>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  Welcome, {displayName}
                </Text>
                <View style={styles.headerLocationPill}>
                  <Ionicons name="location" size={13} color="#FFFFFF" />
                  <Text style={styles.headerLocationText} numberOfLines={1}>
                    {locationName}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  zIndex: 1,
                }}
              >
                <TouchableOpacity
                  style={styles.helpButton}
                  onPress={() => safePush("/(tabs)/home/tutorial-home")}
                  accessibilityLabel="Open tutorial"
                >
                  <Ionicons
                    name="help-circle-outline"
                    size={24}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {latestAdvisory && (
              <Pressable
                style={({ pressed }) => [
                  styles.advisoryBanner,
                  pressed && { transform: [{ scale: 0.985 }] },
                ]}
                onPress={() => handlePressIndexAdvisory(latestAdvisory)}
              >
                <View style={styles.advisoryBadge}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.advisoryRing,
                      {
                        opacity: ringOpacity,
                        transform: [{ scale: ringScale }],
                      },
                    ]}
                  />
                  <Ionicons
                    name="megaphone-outline"
                    size={20}
                    color="#C53646"
                  />
                </View>

                <View style={styles.advisoryTextContainer}>
                  <View style={styles.advisoryMetaRow}>
                    <Text style={styles.advisoryLabel}>Latest advisory</Text>
                    <Text style={styles.advisoryDate} numberOfLines={1}>
                      {formatBannerDate(latestAdvisory.date)}
                    </Text>
                  </View>
                  <Text style={styles.advisoryTitle} numberOfLines={1}>
                    {latestAdvisory.title}
                  </Text>
                  <Text style={styles.advisorySubtitle}>
                    {latestAdvisory.category} - tap to view details
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="white" />
              </Pressable>
            )}
          </View>
        </View>

        {/* HAZARDS SECTION */}
        <View style={styles.scrollableSectionContainer}>
          <View style={[styles.sectionHeaderRow, { paddingHorizontal: 20 }]}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>
              Hazards
            </Text>
          </View>

          {isFetchingData ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 15 }}
            >
              <SkeletonLoader
                width={HAZARD_CARD_WIDTH}
                height={100}
                borderRadius={15}
                isDarkMode={isDarkMode}
              />
              <SkeletonLoader
                width={HAZARD_CARD_WIDTH}
                height={100}
                borderRadius={15}
                isDarkMode={isDarkMode}
              />
            </ScrollView>
          ) : hazards.length === 0 ? (
            <Text
              style={[
                styles.loadingText,
                { color: c.textMuted, paddingHorizontal: 20 },
              ]}
            >
              No hazards found.
            </Text>
          ) : (
            <View style={styles.scrollWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 15 }}
                scrollEventThrottle={16}
                onScroll={handleHazardScroll}
              >
                {hazards.map((hazard: any) => (
                  <BouncyButton
                    key={hazard.id}
                    onPress={() =>
                      safePush({
                        pathname: "/(tabs)/home/hazard-info-page",
                        params: {
                          title: hazard.title || hazard.tileName,
                          description: hazard.description || "",
                          commonTypes: hazard.commonTypes
                            ? JSON.stringify(hazard.commonTypes)
                            : "[]",
                          causes: hazard.causes
                            ? JSON.stringify(hazard.causes)
                            : "[]",
                          warningSigns: hazard.warningSigns
                            ? JSON.stringify(hazard.warningSigns)
                            : "[]",
                          photo: hazard.photo || "",
                          icon: hazard.icon,
                        },
                      })
                    }
                    faceColor={c.hazardFace}
                    edgeColor={c.hazardEdge}
                    borderColor={c.hazardBorder}
                    depth={7}
                    radius={22}
                    style={{ width: HAZARD_CARD_WIDTH }}
                    faceStyle={styles.hazardFace}
                  >
                    <View
                      style={[
                        styles.hazardChip,
                        { backgroundColor: c.hazardChip },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={getMaterialIcon(hazard.icon) as any}
                        size={42}
                        color={c.hazardIcon}
                      />
                    </View>
                    <Text
                      style={[styles.hazardTitle, { color: c.text }]}
                      numberOfLines={2}
                    >
                      {hazard.title || hazard.tileName}
                    </Text>
                  </BouncyButton>
                ))}
              </ScrollView>
              {hazards.length > 2 && showHazardScrollHint && (
                <RenderScrollHint c={c} />
              )}
            </View>
          )}
        </View>

        {/* SAFETY GUIDE SECTION */}
        <View style={styles.scrollableSectionContainer}>
          <View style={[styles.sectionHeaderRow, { paddingHorizontal: 20 }]}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>
              Safety Guide
            </Text>
          </View>

          {isFetchingData ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
            >
              <SkeletonLoader
                width={GUIDE_CARD_WIDTH}
                height={100}
                borderRadius={15}
                isDarkMode={isDarkMode}
              />
              <SkeletonLoader
                width={GUIDE_CARD_WIDTH}
                height={100}
                borderRadius={15}
                isDarkMode={isDarkMode}
              />
              <SkeletonLoader
                width={GUIDE_CARD_WIDTH}
                height={100}
                borderRadius={15}
                isDarkMode={isDarkMode}
              />
            </ScrollView>
          ) : safetyGuides.length === 0 ? (
            <Text
              style={[
                styles.loadingText,
                { color: c.textMuted, paddingHorizontal: 20 },
              ]}
            >
              No safety guides found.
            </Text>
          ) : (
            <View style={styles.scrollWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
                scrollEventThrottle={16}
                onScroll={handleGuideScroll}
              >
                {safetyGuides.map((guide: any) => {
                  return (
                    <BouncyButton
                      key={guide.id}
                      onPress={() =>
                        safePush({
                          pathname: "/(tabs)/home/safety-guide-page",
                          params: {
                            title: guide.title || guide.tileName,
                            description: guide.description || "",
                            tips: guide.tips
                              ? JSON.stringify(guide.tips)
                              : "[]",
                            photo: guide.photo || "",
                            icon: guide.icon,
                          },
                        })
                      }
                      faceColor="#D8404F"
                      edgeColor="#9A1F2E"
                      depth={6}
                      radius={20}
                      style={{ width: GUIDE_CARD_WIDTH }}
                      faceStyle={styles.guideFace}
                    >
                      <View style={styles.guideChip}>
                        <MaterialCommunityIcons
                          name={getMaterialIcon(guide.icon) as any}
                          size={26}
                          color="#FFFFFF"
                        />
                      </View>
                      <Text style={styles.guideText} numberOfLines={3}>
                        {guide.title || guide.tileName}
                      </Text>
                    </BouncyButton>
                  );
                })}
              </ScrollView>
              {safetyGuides.length > 3 && showGuideScrollHint && (
                <RenderScrollHint c={c} />
              )}
            </View>
          )}
        </View>

        {/* COMMUNITY UPDATES SECTION */}
        <View style={styles.sectionContainer}>
          <SectionHeader
            title="Community Updates"
            textColor={c.text}
            actionLabel="More posts"
            actionColor={
              isEligibleLocally === false || isEligibleLocally === null
                ? isDarkMode
                  ? "#475569"
                  : "#94A3B8"
                : c.accentText
            }
            onAction={() =>
              requestCommunityAccess(() => {
                router.push("/(tabs)/home/community-page");
              })
            }
          />

          <View style={{ position: "relative" }}>
            {isFetchingCommunity ? (
              <CommunityCardSkeleton isDarkMode={isDarkMode} c={c} />
            ) : !latestCommunityPost ? (
              <View
                style={[
                  styles.communityCard,
                  {
                    backgroundColor: c.surface,
                    borderColor: c.border,
                    alignItems: "center",
                    paddingVertical: 30,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name="bulletin-board"
                  size={36}
                  color={isDarkMode ? "#475569" : "#CBD5E1"}
                />
                <Text
                  style={{
                    marginTop: 10,
                    fontSize: 14,
                    color: isDarkMode ? "#64748B" : "#94A3B8",
                  }}
                >
                  No community posts yet.
                </Text>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.communityCard,
                  {
                    backgroundColor: c.surface,
                    borderColor: c.border,
                    shadowOpacity: isDarkMode ? 0 : 0.07,
                  },
                  pressed && { transform: [{ scale: 0.99 }] },
                ]}
                disabled={
                  isEligibleLocally === false || isEligibleLocally === null
                }
                onPress={() =>
                  requestCommunityAccess(() => {
                    router.push({
                      pathname: "/(tabs)/home/community-page-single",
                      params: { id: latestCommunityPost._id },
                    });
                  })
                }
              >
                <View style={styles.communityHeader}>
                  <View
                    style={[styles.authorRow, { flex: 1, marginRight: 10 }]}
                  >
                    <View
                      style={[styles.avatar, { backgroundColor: c.accentSoft }]}
                    >
                      <Text style={styles.avatarInitial}>
                        {latestPostAuthor.charAt(0) ?? "?"}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.authorName, { color: c.text }]}
                        numberOfLines={1}
                      >
                        {latestPostAuthor === "DEACTIVATED USER"
                          ? "DEACTIVATED USER"
                          : latestPostAuthor.length > 8
                            ? `${latestPostAuthor.substring(0, 8)}...`
                            : latestPostAuthor}
                      </Text>
                      <Text style={[styles.timeText, { color: c.textMuted }]}>
                        {latestCommunityPost.timeLabel}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.barangayPill,
                      { backgroundColor: c.accentSoft },
                    ]}
                  >
                    <Ionicons name="location" size={12} color={c.accentText} />
                    <Text
                      style={[styles.barangayText, { color: c.accentText }]}
                    >
                      {latestCommunityPost.barangay}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.communityTitle, { color: c.text }]}
                  numberOfLines={2}
                >
                  {latestCommunityPost.title}
                </Text>

                {latestCommunityPost.images &&
                latestCommunityPost.images.length > 0 ? (
                  <Image
                    source={{ uri: latestCommunityPost.images[0] }}
                    style={styles.communityImage}
                    resizeMode="cover"
                  />
                ) : null}

                <View style={styles.interactionRow}>
                  <View style={styles.softButtonRow}>
                    <View
                      style={[
                        styles.actionPill,
                        { backgroundColor: c.accentSoft, marginRight: 10 },
                      ]}
                    >
                      <Ionicons
                        name="heart-outline"
                        size={18}
                        color={c.accentText}
                      />
                      <Text
                        style={[styles.actionPillText, { color: c.accentText }]}
                      >
                        {latestCommunityPost.likes?.length ?? 0}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.actionPill,
                        { backgroundColor: c.blueSoft },
                      ]}
                    >
                      <Ionicons name="chatbubble" size={18} color={c.blue} />
                      <Text style={[styles.actionPillText, { color: c.blue }]}>
                        {latestCommunityPost.commentsCount ??
                          latestCommunityPost.comments?.length ??
                          0}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            )}

            {/* PADLOCK OVERLAY */}
            {(isEligibleLocally === false || isEligibleLocally === null) && (
              <TouchableOpacity
                style={[
                  StyleSheet.absoluteFillObject,
                  styles.lockedOverlay,
                  isDarkMode && { backgroundColor: "rgba(30, 41, 59, 0.9)" },
                ]}
                activeOpacity={isEligibleLocally === null ? 1 : 0.9}
                disabled={isEligibleLocally === null}
                onPress={() => requestCommunityAccess(() => {})}
              >
                <View
                  style={[
                    styles.lockedIconContainer,
                    isEligibleLocally === null && {
                      backgroundColor: isDarkMode ? "#334155" : "#94A3B8",
                      shadowColor: isDarkMode ? "#334155" : "#94A3B8",
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      isEligibleLocally === null
                        ? "hourglass-outline"
                        : "lock-closed"
                    }
                    size={32}
                    color="#FFF"
                  />
                </View>
                <Text style={[styles.lockedOverlayTitle, { color: c.text }]}>
                  {isEligibleLocally === null
                    ? "Verifying Eligibility..."
                    : "Community Locked"}
                </Text>
                <Text
                  style={[styles.lockedOverlayText, { color: c.textMuted }]}
                >
                  {isEligibleLocally === null
                    ? "Please wait a moment."
                    : "You must be at least 13 years old."}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ADVISORIES SECTION */}
        <View style={styles.sectionContainer}>
          <SectionHeader
            title="Advisories"
            textColor={c.text}
            actionLabel="See all"
            actionColor={c.accentText}
            onAction={() => safePush("/(tabs)/home/all-advisory-page")}
          />

          {isFetchingData ? (
            <View style={{ gap: 12 }}>
              <SkeletonLoader
                width="100%"
                height={96}
                borderRadius={20}
                isDarkMode={isDarkMode}
              />
              <SkeletonLoader
                width="100%"
                height={96}
                borderRadius={20}
                isDarkMode={isDarkMode}
              />
            </View>
          ) : recentAdvisories.length === 0 ? (
            <View
              style={[
                styles.emptyState,
                { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={26}
                color={c.textMuted}
              />
              <Text style={[styles.emptyStateText, { color: c.textMuted }]}>
                No recent advisories.
              </Text>
            </View>
          ) : (
            recentAdvisories.map((adv) => (
              <Pressable
                key={adv.id}
                style={({ pressed }) => [
                  styles.advisoryItem,
                  { backgroundColor: c.surface, borderColor: c.border },
                  pressed && { transform: [{ scale: 0.985 }] },
                ]}
                onPress={() => handlePressIndexAdvisory(adv)}
              >
                <View
                  style={[
                    styles.advisoryIconWrapper,
                    { backgroundColor: c.accentSoft },
                  ]}
                >
                  {adv.iconType === "Ionicons" ? (
                    <Ionicons
                      name={adv.icon as any}
                      size={26}
                      color={c.accentText}
                    />
                  ) : (
                    <MaterialCommunityIcons
                      name={adv.icon as any}
                      size={26}
                      color={c.accentText}
                    />
                  )}
                </View>
                <View style={styles.advisoryContent}>
                  <View style={styles.advisoryContentHeader}>
                    <Text
                      style={[styles.advisoryItemTitle, { color: c.text }]}
                      numberOfLines={1}
                    >
                      {adv.title}
                    </Text>
                    <Text style={[styles.advisoryTime, { color: c.textMuted }]}>
                      {adv.timeLabel}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.categoryCapsule,
                      { backgroundColor: c.accentSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryCapsuleText,
                        { color: c.accentText },
                      ]}
                    >
                      {adv.category}
                    </Text>
                  </View>
                  <Text
                    style={[styles.advisoryItemDesc, { color: c.textMuted }]}
                    numberOfLines={2}
                  >
                    {adv.description}
                  </Text>
                </View>
                {!adv.isRead && <View style={styles.advisoryDot} />}
              </Pressable>
            ))
          )}
        </View>

        {/* EMERGENCY HOTLINES SECTION */}
        <View style={styles.sectionContainer}>
          <SectionHeader title="Emergency Hotlines" textColor={c.text} />

          {isFetchingData ? (
            <View style={styles.hotlineGrid}>
              <SkeletonLoader
                width="48%"
                height={75}
                borderRadius={10}
                style={{ marginBottom: 12 }}
                isDarkMode={isDarkMode}
              />
              <SkeletonLoader
                width="48%"
                height={75}
                borderRadius={10}
                style={{ marginBottom: 12 }}
                isDarkMode={isDarkMode}
              />
            </View>
          ) : hotlines.length === 0 ? (
            <Text
              style={{
                textAlign: "center",
                color: c.textMuted,
                paddingVertical: 10,
                width: "100%",
              }}
            >
              No emergency hotlines found.
            </Text>
          ) : (
            <View style={styles.hotlineGrid}>
              {hotlines.map((hotline: any) => {
                const cat = (hotline.category || "").toLowerCase();
                let targetRoute = "/(tabs)/home/national-hotline-page";
                if (cat.includes("law") || cat.includes("police"))
                  targetRoute = "/(tabs)/home/police-hotline-page";
                else if (cat.includes("fire"))
                  targetRoute = "/(tabs)/home/fire-hotline-page";
                else if (cat.includes("medical") || cat.includes("health"))
                  targetRoute = "/(tabs)/home/health-hotline-page";

                const theme = getHotlineTheme(hotline.category);

                return (
                  <BouncyButton
                    key={hotline.id}
                    onPress={() =>
                      safePush({
                        pathname: targetRoute as any,
                        params: {
                          tileName: hotline.title || hotline.tileName,
                          contactNumber:
                            hotline.contactNumber || hotline.hotline,
                          displayPhone: hotline.displayPhone,
                          category: hotline.category,
                          address: hotline.address,
                          photo: hotline.photo || "",
                        },
                      })
                    }
                    faceColor={isDarkMode ? theme.tintDark : theme.tintLight}
                    edgeColor={theme.accent}
                    borderColor={`${theme.accent}40`}
                    depth={6}
                    radius={20}
                    style={{ width: HALF_WIDTH }}
                    faceStyle={styles.hotlineFace}
                  >
                    <View style={styles.hotlineTopRow}>
                      <View
                        style={[
                          styles.hotlineChip,
                          { backgroundColor: theme.accent },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={getMaterialIcon(hotline.icon) as any}
                          size={20}
                          color="#FFFFFF"
                        />
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={c.textMuted}
                      />
                    </View>
                    <Text
                      style={[styles.hotlineLabel, { color: c.textMuted }]}
                      numberOfLines={2}
                      maxFontSizeMultiplier={1.2}
                    >
                      {hotline.title || hotline.tileName}
                    </Text>
                    <Text
                      style={[styles.hotlineNumber, { color: c.text }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      maxFontSizeMultiplier={1.2}
                    >
                      {hotline.displayPhone ||
                        hotline.contactNumber ||
                        hotline.hotline}
                    </Text>
                  </BouncyButton>
                );
              })}
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>

      <CommunityLockedModal
        visible={lockedModalVisible}
        title={lockedModalContent.title}
        message={lockedModalContent.message}
        onClose={() => setLockedModalVisible(false)}
      />
      <CommunityPolicyModal
        visible={showCommunityPolicyModal}
        onAcknowledge={handleAcknowledgePolicy}
        onCancel={() => setShowCommunityPolicyModal(false)}
      />
      <OfflineModeAccount
        visible={showOfflineAlert}
        onClose={() => setShowOfflineAlert(false)}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// STYLES
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 20 },

  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 320, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 640, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90 + HEADER_EDGE_DEPTH,
    backgroundColor: "#C53646",
    borderBottomWidth: HEADER_EDGE_DEPTH,
    borderBottomColor: HEADER_EDGE,
    zIndex: 100,
    justifyContent: "flex-end",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.55,
    shadowRadius: 10,
    elevation: 12,
  },
  stickyHeaderContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 15,
  },
  stickyHeaderTitle: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  stickyHelpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },

  headerShadowWrap: {
    backgroundColor: HEADER_EDGE,
    paddingBottom: HEADER_EDGE_DEPTH,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
  },
  headerContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingTop: 50,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 24,
    overflow: "hidden",
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  bgCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  circle1: { width: 140, height: 140, top: -40, left: -40 },
  circle2: { width: 90, height: 90, top: 50, right: "30%" },
  circle3: { width: 180, height: 180, top: -60, right: -50 },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
    zIndex: 1,
  },
  headerTextBlock: { flex: 1, paddingRight: 15, zIndex: 1 },
  greetingText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: "Gabarito",
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  headerLocationPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  headerLocationText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    marginLeft: 5,
    flexShrink: 1,
  },
  helpButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },

  advisoryBanner: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 20,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    zIndex: 1,
  },
  advisoryBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  advisoryRing: {
    position: "absolute",
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
  },
  advisoryTextContainer: { flex: 1, marginRight: 8 },
  advisoryMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  advisoryLabel: {
    fontFamily: "Gabarito",
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
  },
  advisoryDate: {
    fontFamily: "Gabarito",
    fontSize: 10,
    color: "rgba(255,255,255,0.75)",
    marginLeft: 8,
    flexShrink: 1,
  },
  advisoryTitle: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  advisorySubtitle: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
  },

  sectionContainer: { marginTop: 28, paddingHorizontal: SCREEN_PADDING },
  scrollableSectionContainer: { marginTop: 28 },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: -0.3,
  },
  seeAllButton: { flexDirection: "row", alignItems: "center" },
  seeAllText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginRight: 2,
  },
  loadingText: {
    textAlign: "center",
    paddingVertical: 10,
    width: "100%",
  },

  hazardFace: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  hazardChip: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  hazardTitle: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 2,
    textAlign: "center",
  },

  guideFace: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  guideChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  guideText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 16,
  },

  communityCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
    marginBottom: 15,
  },
  communityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  authorRow: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarInitial: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    color: "#C53646",
  },
  authorName: { fontFamily: "Gabarito", fontSize: 14, fontWeight: "bold" },
  timeText: { fontFamily: "Gabarito", fontSize: 11 },
  barangayPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  barangayText: {
    fontFamily: "Gabarito",
    fontSize: 11,
    fontWeight: "bold",
    marginLeft: 4,
  },
  communityTitle: {
    fontFamily: "Gabarito",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  communityImage: {
    width: "100%",
    height: 160,
    borderRadius: 18,
    marginBottom: 14,
  },
  interactionRow: { flexDirection: "row", alignItems: "center", paddingTop: 5 },
  softButtonRow: { flexDirection: "row" },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  actionPillText: {
    fontFamily: "Gabarito",
    fontSize: 13,
    fontWeight: "bold",
    marginLeft: 6,
  },

  advisoryItem: {
    flexDirection: "row",
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    alignItems: "center",
  },
  advisoryIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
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
  categoryCapsuleText: {
    fontFamily: "Gabarito",
    fontSize: 11,
    fontWeight: "bold",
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
  emptyState: {
    alignItems: "center",
    paddingVertical: 22,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  emptyStateText: { fontFamily: "Gabarito", fontSize: 13 },

  hotlineGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP,
    rowGap: 8,
  },
  hotlineFace: { padding: 12 },
  hotlineTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  hotlineChip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  hotlineLabel: {
    fontFamily: "Gabarito",
    fontSize: 11,
    lineHeight: 15,
    minHeight: 34,
    marginBottom: 6,
    includeFontPadding: false,
  },
  hotlineNumber: {
    fontFamily: "Gabarito",
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "bold",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },

  scrollWrapper: {
    position: "relative",
    zIndex: 1,
  },
  scrollFadeOverlay: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    zIndex: 10,
  },
  scrollFadeLayer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
  },
  scrollChevronContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },

  lockedOverlay: {
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    padding: 20,
    marginBottom: 15,
  },
  lockedIconContainer: {
    backgroundColor: "#DF475A",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#DF475A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  lockedOverlayTitle: {
    fontFamily: "Gabarito",
    fontSize: 18,
    fontWeight: "bold",
  },
  lockedOverlayText: {
    fontFamily: "Gabarito",
    fontSize: 13,
    marginTop: 4,
  },
});
