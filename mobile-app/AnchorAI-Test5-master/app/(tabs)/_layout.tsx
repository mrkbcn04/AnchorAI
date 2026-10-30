import { useAuth, useUser } from "@clerk/clerk-expo";
import {
  AntDesign,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { BlurView } from "expo-blur";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { Redirect, Tabs, router, usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  DeviceEventEmitter,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import AccountRestrictedModal from "../components/AccountRestricted";
import Advisories from "../components/Advisories";
import MaintenanceModal from "../components/MaintenanceModal";
import NewUpdateModal from "../components/NewUpdate";
import SessionEndedModal from "../components/SessionEndedModal";
import SessionConflicModal from "../components/SessionConflicModal";

import { useTheme } from "../../context/ThemeContext";
import { getSocket } from "../utils/socket";
import { registerGlobalOfflineSync } from "../utils/OfflineCommunitySync";

const ACCENT = "#DE4A5B";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    try {
      const isChanging = await AsyncStorage.getItem("isChangingPassword");
      const data = notification.request.content.data as any;

      if (isChanging === "true" && data?.type === "session_conflict") {
        return {
          shouldShowAlert: false,
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        } as any;
      }
    } catch (e) {}

    return {
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    } as any;
  },
});

// ---------------------------------------------------------------------------
// LIQUID GLASS BACKGROUND
// ---------------------------------------------------------------------------
const LiquidGlassBackground = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <View style={StyleSheet.absoluteFill}>
    <BlurView
      intensity={isDarkMode ? 45 : 70}
      tint={isDarkMode ? "dark" : "light"}
      style={StyleSheet.absoluteFill}
    />
    {isDarkMode ? (
      <View style={[StyleSheet.absoluteFill, styles.darkGlassBase]} />
    ) : (
      <View style={[StyleSheet.absoluteFill, styles.lightGlassBase]} />
    )}
    <LinearGradient
      colors={
        isDarkMode
          ? ["rgba(255, 210, 220, 0.22)", "rgba(255, 210, 220, 0)"]
          : ["rgba(255, 255, 255, 0.80)", "rgba(255, 255, 255, 0)"]
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.glassShine}
      pointerEvents="none"
    />
  </View>
);

// ---------------------------------------------------------------------------
// ACTIVE GLOW
// ---------------------------------------------------------------------------
function ActiveGlow({
  index,
  count,
  barWidth,
}: {
  index: number;
  count: number;
  barWidth: number;
}) {
  const anim = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: index,
      useNativeDriver: true,
      friction: 8,
      tension: 80,
    }).start();
  }, [index, anim]);

  if (!barWidth) return null;

  const itemWidth = barWidth / count;
  const outerWidth = itemWidth * 2.2;
  const innerWidth = itemWidth * 0.9;

  const translateX = anim.interpolate({
    inputRange: [0, Math.max(count - 1, 1)],
    outputRange: [
      itemWidth / 2 - outerWidth / 2,
      itemWidth * (count - 1) + itemWidth / 2 - outerWidth / 2,
    ],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.glow, { width: outerWidth, transform: [{ translateX }] }]}
    >
      <View style={styles.glowBloom}>
        <LinearGradient
          colors={[
            "rgba(222, 74, 91, 0)",
            "rgba(222, 74, 91, 0.16)",
            "rgba(222, 74, 91, 0)",
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={[
            "rgba(222, 74, 91, 0.22)",
            "rgba(222, 74, 91, 0.06)",
            "rgba(222, 74, 91, 0)",
          ]}
          locations={[0, 0.4, 0.85]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={[styles.glowCore, { width: innerWidth }]}>
        <LinearGradient
          colors={[
            "rgba(255, 140, 150, 0)",
            "rgba(255, 140, 150, 0.45)",
            "rgba(255, 140, 150, 0)",
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={["rgba(255, 140, 150, 0.4)", "rgba(255, 140, 150, 0)"]}
          locations={[0, 0.75]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// TAB CONFIG
// ---------------------------------------------------------------------------
const TAB_ICONS: Record<
  string,
  (focused: boolean, color: string, size: number) => React.ReactNode
> = {
  home: (focused, color, size) => (
    <Ionicons
      name={focused ? "home" : "home-outline"}
      size={size}
      color={color}
    />
  ),
  bag: (focused, color, size) => (
    <MaterialCommunityIcons
      name={focused ? "bag-personal-plus" : "bag-personal-plus-outline"}
      size={size}
      color={color}
    />
  ),
  scanner: (_focused, color, size) => (
    <AntDesign name="scan" size={size} color={color} />
  ),
  maps: (focused, color, size) => (
    <Ionicons
      name={focused ? "map" : "map-outline"}
      size={size}
      color={color}
    />
  ),
  account: (focused, color, size) => (
    <Ionicons
      name={focused ? "person-circle" : "person-circle-outline"}
      size={size}
      color={color}
    />
  ),
};

// ---------------------------------------------------------------------------
// ANIMATED TAB ITEM
// ---------------------------------------------------------------------------
function AnimatedTabItem({
  focused,
  color,
  iconSize,
  label,
  renderIcon,
  onPress,
}: {
  focused: boolean;
  color: string;
  iconSize: number;
  label: string;
  renderIcon: (
    focused: boolean,
    color: string,
    size: number,
  ) => React.ReactNode;
  onPress: () => void;
}) {
  const anim = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 90,
    }).start();
  }, [focused, anim]);

  const iconTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });
  const labelTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 0],
  });

  return (
    <Pressable onPress={onPress} hitSlop={8} style={styles.tabItem}>
      <Animated.View style={{ transform: [{ translateY: iconTranslateY }] }}>
        {renderIcon(focused, color, iconSize)}
      </Animated.View>
      <Animated.Text
        style={[
          styles.tabLabel,
          {
            opacity: anim,
            transform: [{ translateY: labelTranslateY }],
          },
        ]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// CUSTOM TAB BAR
// ---------------------------------------------------------------------------
function CustomTabBar({ state, descriptors, navigation }: any) {
  const { isDarkMode } = useTheme();
  const [barWidth, setBarWidth] = useState(0);

  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options;
  const isHidden = focusedOptions?.tabBarStyle?.display === "none";

  if (isHidden) {
    return null;
  }

  const inactiveTintColor = isDarkMode ? "#CBD5E1" : "#64748B";
  const barTintBg = isDarkMode
    ? "rgba(32, 18, 24, 0.55)"
    : "rgba(255, 255, 255, 0.45)";
  const barBorderColor = isDarkMode
    ? "rgba(222, 74, 91, 0.30)"
    : "rgba(222, 74, 91, 0.28)";

  return (
    <View
      style={[
        styles.tabBarWrap,
        {
          borderColor: barBorderColor,
          backgroundColor: barTintBg,
        },
      ]}
    >
      <LiquidGlassBackground isDarkMode={isDarkMode} />

      <ActiveGlow
        index={state.index}
        count={state.routes.length}
        barWidth={barWidth}
      />

      <View
        style={styles.tabRow}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      >
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label: string =
            options.title !== undefined ? options.title : route.name;
          const color = focused ? ACCENT : inactiveTintColor;
          const iconSize = focused ? 24 : 28;
          const renderIcon = TAB_ICONS[route.name];

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <AnimatedTabItem
              key={route.key}
              focused={focused}
              color={color}
              iconSize={iconSize}
              label={label}
              renderIcon={renderIcon}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// MAIN LAYOUT COMPONENT
// ---------------------------------------------------------------------------
export default function TabLayout() {
  const { isSignedIn, isLoaded, signOut } = useAuth();
  const { user } = useUser();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const pathname = usePathname();

  const hiddenRoutes = [
    "/scanner/single-scan",
    "/scanner/full-assessment",
    "/scanner/user-contribution",
    "tutorial",
    "view-map",
  ];

  const shouldHideTabBar = hiddenRoutes.some((route) =>
    pathname.includes(route),
  );

  const [isAuthenticatedLocally, setIsAuthenticatedLocally] = useState<
    boolean | null
  >(null);
  const [isOffline, setIsOffline] = useState(false);
  const [resolvedEmail, setResolvedEmail] = useState<string | null>(null);

  const API_URL = process.env.EXPO_PUBLIC_MB;
  const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

  const [maintenanceModalVisible, setMaintenanceModalVisible] = useState(false);
  const [isRestricted, setIsRestricted] = useState(false);
  const [advisoryModalVisible, setAdvisoryModalVisible] = useState(false);
  const [activeAdvisories, setActiveAdvisories] = useState<any[]>([]);

  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [updateData, setUpdateData] = useState<any>(null);

  // Custom Modal States
  const [sessionEndedVisible, setSessionEndedVisible] = useState(false);
  const [sessionConflictVisible, setSessionConflictVisible] = useState(false);
  const [conflictDevice, setConflictDevice] = useState("Another Device");
  const isLoggingOutRef = useRef(false);

  const shownAdvisoriesRef = useRef<Set<string>>(new Set());
  const emailRef = useRef<string | null>(null);
  const heartbeatInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const swayAnim = useRef(new Animated.Value(0)).current;

  const notifReceivedListener = useRef<Notifications.Subscription | null>(null);
  const notifResponseListener = useRef<Notifications.Subscription | null>(null);
  const handleNotificationTapRef = useRef<(data: any) => void>(() => {});

  const pendingNotifData = useRef<{ data: any; id: string } | null>(null);
  const handledNotifId = useRef<string | null>(null);
  const isAuthReadyRef = useRef(false);

  const isTabLocked = useRef(false);

  const handleTabPress = (e: any, navigation: any, route: any) => {
    const state = navigation.getState();
    const isFocused = state?.routes[state.index]?.key === route.key;

    // 1. Prevent rapid spam-clicking between different tabs (Debounce)
    if (isTabLocked.current) {
      e.preventDefault();
      return;
    }

    isTabLocked.current = true;
    setTimeout(() => {
      isTabLocked.current = false;
    }, 400);

    if (isFocused) {
      // 2. Tab is currently active: Kill event entirely to prevent double-tap bugs
      e.preventDefault();
    } else {
      // 3. Tab is inactive: Prevent default state restoration behavior
      e.preventDefault();

      // 4. Force route exactly to the tab's index path to reset the nested stack natively
      router.navigate(`/${route.name}` as any);
    }
  };

  useEffect(() => {
    registerGlobalOfflineSync();
  }, []);

  const compareVersions = (current: string, latest: string) => {
    if (!current || !latest) return false;
    const cParts = current.split(".").map(Number);
    const lParts = latest.split(".").map(Number);
    for (let i = 0; i < Math.max(cParts.length, lParts.length); i++) {
      const c = cParts[i] || 0;
      const l = lParts[i] || 0;
      if (l > c) return true;
      if (c > l) return false;
    }
    return false;
  };

  const getEmailFromJwt = (token: string): string | null => {
    try {
      const base64Payload = token.split(".")[1];
      if (!base64Payload) return null;
      const base64 = base64Payload.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const jsonStr = decodeURIComponent(
        atob(padded)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
      const payload = JSON.parse(jsonStr);
      return payload.email ? payload.email.toLowerCase() : null;
    } catch {
      return null;
    }
  };

  const triggerSessionEnded = () => {
    if (!isLoggingOutRef.current) {
      isLoggingOutRef.current = true;
      setSessionEndedVisible(true);
    }
  };

  const triggerSessionConflict = (device?: string) => {
    if (!isLoggingOutRef.current) {
      isLoggingOutRef.current = true;
      setConflictDevice(device || "Another Device");
      setSessionConflictVisible(true);
    }
  };

  const handleCloseAdvisory = async (
    advisoryId: string,
    doNotShow: boolean,
  ) => {
    shownAdvisoriesRef.current.add(advisoryId);

    if (doNotShow) {
      try {
        const accountId = await AsyncStorage.getItem("accountId");
        if (accountId) {
          await fetch(`${API_URL}/api/advisories/dismiss`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ accountId, advisoryId }),
          });
        }
      } catch (err) {
        console.error("[ADVISORY] Failed to dismiss permanently:", err);
      }
    }

    setActiveAdvisories((prev) => {
      const filtered = prev.filter((a) => a._id !== advisoryId);
      if (filtered.length === 0) setAdvisoryModalVisible(false);
      return filtered;
    });
  };

  const handleForceLogout = async () => {
    setIsRestricted(false);
    setSessionEndedVisible(false);
    setSessionConflictVisible(false);

    try {
      const token = await AsyncStorage.getItem("@expo_push_token");
      const email =
        emailRef.current || (await AsyncStorage.getItem("userEmail"));

      if (token && email) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            email: email.toLowerCase().trim(),
            expoPushToken: token,
          }),
        });
      }
    } catch (err) {
      console.error("Failed to disassociate push token on logout:", err);
    }

    if (isDarkMode && toggleDarkMode) {
      toggleDarkMode();
    }

    try {
      if (signOut) await signOut();
    } catch {}

    await AsyncStorage.multiRemove([
      "userToken",
      "accountId",
      "activeSessionId",
      "userEmail",
      "cached_clerk_uid",
    ]);

    isLoggingOutRef.current = false;
    router.replace("/login");
  };

  const handleClaimSession = async () => {
    try {
      const accountId = await AsyncStorage.getItem("accountId");
      const newSessionId =
        Date.now().toString(36) + Math.random().toString(36).substring(2);
      const expoPushToken = await AsyncStorage.getItem("@expo_push_token");
      const deviceModel = Device.modelName || "Unknown Device";

      if (accountId) {
        const res = await fetch(`${API_URL}/api/session/claim`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            accountId,
            newSessionId,
            deviceModel,
            expoPushToken,
          }),
        });

        if (res.ok) {
          await AsyncStorage.setItem("activeSessionId", newSessionId);
          setSessionConflictVisible(false);
          isLoggingOutRef.current = false;
        } else {
          handleForceLogout();
        }
      }
    } catch (e) {
      console.error("Failed to claim session:", e);
      handleForceLogout();
    }
  };

  const checkUserStatus = async (emailToCheck: string) => {
    try {
      const res = await fetch(`${API_URL}/api/get-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: emailToCheck }),
      });
      if (res.ok) {
        const data = await res.json();
        if (
          data?.status === "Restricted" ||
          data?.adminStatus?.toLowerCase() === "restricted"
        ) {
          setIsRestricted(true);
        } else {
          setIsRestricted(false);
        }

        const localSessionId = await AsyncStorage.getItem("activeSessionId");
        if (!localSessionId) return;

        if (data?.user && data.user.activeSessionId === null) {
          triggerSessionEnded();
        } else if (
          data?.user &&
          data.user.activeSessionId !== null &&
          data.user.activeSessionId !== localSessionId
        ) {
          if (data.user.lastSessionAction === "claim") {
            triggerSessionEnded();
          } else {
            triggerSessionConflict(data.user.lastLoginDevice);
          }
        }
      }
    } catch {}
  };

  const initializePushNotifications = async (email: string) => {
    if (!Device.isDevice) return;

    try {
      let { status } = await Notifications.getPermissionsAsync();

      if (status !== "granted") {
        const hasAskedNotif = await AsyncStorage.getItem(
          "hasAskedNotification",
        );
        if (hasAskedNotif !== "true") return;

        const { status: asked } = await Notifications.requestPermissionsAsync();
        status = asked;
      }
      if (status !== "granted") return;

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "General",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#DF475A",
        });
        await Notifications.setNotificationChannelAsync("advisories", {
          name: "Advisories",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 500, 200, 500],
          lightColor: "#DF475A",
          sound: "default",
          bypassDnd: true,
          lockscreenVisibility:
            Notifications.AndroidNotificationVisibility.PUBLIC,
        });
      }

      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ||
        Constants.easConfig?.projectId ||
        "71939766-e3f5-48da-b2ae-e9bf75e57d58";

      if (!projectId) return;

      const { data: expoPushToken } = await Notifications.getExpoPushTokenAsync(
        { projectId },
      );

      const payload = {
        email: email.toLowerCase().trim(),
        expoPushToken: expoPushToken,
      };

      const res = await fetch(`${API_URL}/api/accounts/push-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await AsyncStorage.setItem("@expo_push_token", expoPushToken);
      }
    } catch (err: any) {
      console.error("[NOTIF] ❌ FATAL ERROR in push init:", err);
    }
  };

  useEffect(() => {
    const resolveEmail = async () => {
      let finalEmail = null;

      if (isSignedIn && user?.primaryEmailAddress?.emailAddress) {
        finalEmail = user.primaryEmailAddress.emailAddress.toLowerCase();
      } else {
        try {
          const storedEmail = await AsyncStorage.getItem("userEmail");
          if (storedEmail) {
            finalEmail = storedEmail.toLowerCase();
          } else {
            const token = await AsyncStorage.getItem("userToken");
            if (token) {
              const extracted = getEmailFromJwt(token);
              if (extracted) finalEmail = extracted;
            }
          }
        } catch {}
      }

      if (finalEmail) {
        emailRef.current = finalEmail;
        setResolvedEmail(finalEmail);
      }
    };

    resolveEmail();
  }, [isSignedIn, isAuthenticatedLocally, user]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      "notificationPermissionResolved",
      () => {
        if (emailRef.current) initializePushNotifications(emailRef.current);
      },
    );
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!resolvedEmail) return;

    const email = resolvedEmail;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const reportOnline = async () => {
      checkUserStatus(email);

      if (socket.connected) {
        socket.emit("client_came_online", { email });
      }

      try {
        await fetch(`${API_URL}/api/heartbeat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email }),
        });
      } catch {}
    };

    const reportOffline = async () => {
      if (socket.connected) socket.emit("client_went_offline", { email });

      try {
        await fetch(`${API_URL}/api/go-offline`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email }),
        });
      } catch {}
    };

    reportOnline();
    initializePushNotifications(email);

    if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
    heartbeatInterval.current = setInterval(reportOnline, 60000);

    const onSocketConnect = () => reportOnline();
    socket.on("connect", onSocketConnect);

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        reportOnline();
        if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
        heartbeatInterval.current = setInterval(reportOnline, 60000);
      } else if (nextState === "background" || nextState === "inactive") {
        reportOffline();
        if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
      }
    });

    return () => {
      socket.off("connect", onSocketConnect);
      appStateSub.remove();
      if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
    };
  }, [resolvedEmail]);

  useEffect(() => {
    const fetchLatestData = async () => {
      try {
        const accountId = await AsyncStorage.getItem("accountId");
        const localSessionId = await AsyncStorage.getItem("activeSessionId");

        if (accountId && localSessionId) {
          const sessionRes = await fetch(`${API_URL}/api/session/check`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ accountId }),
          });

          if (sessionRes.ok) {
            const sessionData = await sessionRes.json();

            if (sessionData.activeSessionId === null) {
              triggerSessionEnded();
            } else if (sessionData.activeSessionId !== localSessionId) {
              if (sessionData.lastSessionAction === "claim") {
                triggerSessionEnded();
              } else {
                triggerSessionConflict(sessionData.lastLoginDevice);
              }
            }
          }
        }
      } catch (err) {
        console.warn("[FETCH] Session validation failed:", err);
      }

      try {
        const vRes = await fetch(`${API_URL}/api/app-version`, {
          method: "GET",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (vRes.ok) {
          const vData = await vRes.json();
          const currentAppVersion = Constants.expoConfig?.version || "1.0.0";
          if (compareVersions(currentAppVersion, vData.latestVersion)) {
            setUpdateData(vData);
            setUpdateModalVisible(true);
          }
        }
      } catch (err) {
        console.warn("[FETCH] App version check failed:", err);
      }

      try {
        const res = await fetch(`${API_URL}/api/app-status`, {
          method: "GET",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (res.ok) {
          const data = await res.json();
          setMaintenanceModalVisible(data?.status === "maintenance");
        }
      } catch (err) {
        console.warn("[FETCH] App status check failed:", err);
      }

      try {
        const accountId = await AsyncStorage.getItem("accountId");
        if (!accountId) return;

        const res = await fetch(
          `${API_URL}/api/advisories/active?accountId=${accountId}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
          },
        );

        if (res.ok) {
          const data = await res.json();
          const advisories: any[] = data.advisories ?? [];

          if (advisories.length > 0) {
            const fresh = advisories.filter(
              (a: any) => !shownAdvisoriesRef.current.has(a._id),
            );
            if (fresh.length > 0) {
              setActiveAdvisories((prev) => {
                const merged = [...prev];
                fresh.forEach((na: any) => {
                  if (!merged.some((p) => p._id === na._id)) merged.push(na);
                });
                return merged;
              });
              setAdvisoryModalVisible(true);
            }
          }
        }
      } catch (err) {
        console.warn("[FETCH] Advisory fetch failed:", err);
      }
    };

    fetchLatestData();

    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const onStatusUpdate = (data: { status: string }) => {
      setMaintenanceModalVisible(data.status === "maintenance");
    };

    const onNewAdvisory = (newAdvisory: any) => {
      if (!shownAdvisoriesRef.current.has(newAdvisory._id)) {
        setActiveAdvisories((prev) => {
          const merged = [...prev];
          if (!merged.some((p) => p._id === newAdvisory._id))
            merged.push(newAdvisory);
          return merged;
        });
        setAdvisoryModalVisible(true);
      }
    };

    const onUserRestricted = (data: { email: string }) => {
      if (data.email && emailRef.current === data.email.toLowerCase()) {
        setIsRestricted(true);
      }
    };

    const onForceLogoutAll = async (data: { accountId: string }) => {
      try {
        const currentAccountId = await AsyncStorage.getItem("accountId");
        const localSessionId = await AsyncStorage.getItem("activeSessionId");
        if (
          currentAccountId &&
          data.accountId === currentAccountId &&
          localSessionId
        ) {
          triggerSessionEnded();
        }
      } catch (e) {}
    };

    const onForceLogout = async (data: {
      accountId: string;
      activeSessionId: string;
    }) => {
      try {
        const currentAccountId = await AsyncStorage.getItem("accountId");
        const localSessionId = await AsyncStorage.getItem("activeSessionId");
        if (
          currentAccountId &&
          data.accountId === currentAccountId &&
          localSessionId &&
          data.activeSessionId !== localSessionId
        ) {
          triggerSessionEnded();
        }
      } catch (e) {}
    };

    const onSessionConflict = async (data: {
      accountId: string;
      activeSessionId: string;
      deviceModel: string;
    }) => {
      try {
        const currentAccountId = await AsyncStorage.getItem("accountId");
        const localSessionId = await AsyncStorage.getItem("activeSessionId");
        if (
          currentAccountId &&
          data.accountId === currentAccountId &&
          localSessionId &&
          data.activeSessionId !== localSessionId
        ) {
          triggerSessionConflict(data.deviceModel);
        }
      } catch (e) {}
    };

    socket.on("app_status_update", onStatusUpdate);
    socket.on("new_advisory_published", onNewAdvisory);
    socket.on("user_restricted", onUserRestricted);
    socket.on("force_logout_all", onForceLogoutAll);
    socket.on("force_logout", onForceLogout);
    socket.on("session_conflict", onSessionConflict);

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        fetchLatestData();
      }
    });

    return () => {
      appStateSub.remove();
      socket.off("app_status_update", onStatusUpdate);
      socket.off("new_advisory_published", onNewAdvisory);
      socket.off("user_restricted", onUserRestricted);
      socket.off("force_logout_all", onForceLogoutAll);
      socket.off("force_logout", onForceLogout);
      socket.off("session_conflict", onSessionConflict);
    };
  }, [isDarkMode, toggleDarkMode]);

  useEffect(() => {
    const originalFetch = global.fetch;

    global.fetch = async (...args) => {
      const response = await originalFetch(...args);

      if (response.status === 401) {
        const clone = response.clone();
        try {
          const data = await clone.json();
          const localSessionId = await AsyncStorage.getItem("activeSessionId");

          if (localSessionId) {
            if (
              data.code === "SESSION_ENDED" ||
              (data.error && data.error.toLowerCase().includes("session ended"))
            ) {
              triggerSessionEnded();
            } else if (
              data.code === "SESSION_CONFLICT" ||
              (data.error && data.error.toLowerCase().includes("conflict"))
            ) {
              triggerSessionConflict();
            } else if (
              data.code === "ACCOUNT_DELETED" ||
              (data.error && data.error.toLowerCase().includes("deleted"))
            ) {
              triggerSessionEnded();
            }
          }
        } catch {}
      }
      return response;
    };

    return () => {
      global.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(swayAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(swayAnim, {
          toValue: -1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const notifQueueRef = useRef<Notifications.NotificationRequest[]>([]);
  const isProcessingQueueRef = useRef<boolean>(false);

  const saveNotificationToHistory = async (
    request: Notifications.NotificationRequest,
  ) => {
    notifQueueRef.current.push(request);

    if (isProcessingQueueRef.current) return;
    isProcessingQueueRef.current = true;

    try {
      const accountId = await AsyncStorage.getItem("accountId");
      const isChanging = await AsyncStorage.getItem("isChangingPassword");

      if (!accountId) {
        isProcessingQueueRef.current = false;
        setTimeout(() => {
          if (notifQueueRef.current.length > 0) {
            const retryRequest = notifQueueRef.current.shift();
            if (retryRequest) saveNotificationToHistory(retryRequest);
          }
        }, 1000);
        return;
      }

      const storageKey = `notification_history_${accountId}`;

      while (notifQueueRef.current.length > 0) {
        const nextRequest = notifQueueRef.current.shift();
        if (!nextRequest) continue;

        const data = nextRequest.content.data || {};

        if (isChanging === "true" && data.type === "session_conflict") {
          continue;
        }

        const stored = await AsyncStorage.getItem(storageKey);
        let history: any[] = stored ? JSON.parse(stored) : [];

        const title = nextRequest.content.title || "Notification";
        const body = nextRequest.content.body || "";
        const notifId = nextRequest.identifier;

        const isDuplicate = history.some(
          (item) => item.originalNotifId === notifId || item.id === notifId,
        );

        if (isDuplicate) {
          continue;
        }

        const formatter = new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });

        const localId = `${notifId}_${Date.now()}`;

        const newItem = {
          id: localId,
          originalNotifId: notifId,
          title: title,
          body: body,
          date: formatter.format(new Date()),
          type: data.type || "general",
          data: data,
        };

        history.unshift(newItem);
        if (history.length > 50) history.pop();

        await AsyncStorage.setItem(storageKey, JSON.stringify(history));
        DeviceEventEmitter.emit("refresh_notification_history");
      }
    } catch (err) {
      console.error("Failed to save notification to history:", err);
    } finally {
      isProcessingQueueRef.current = false;
    }
  };

  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const notifId = response.notification.request.identifier;
      if (handledNotifId.current === notifId) return;

      saveNotificationToHistory(response.notification.request);

      const data = response.notification.request.content.data as any;
      pendingNotifData.current = { data, id: notifId };
    });

    notifResponseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const notifId = response.notification.request.identifier;
        if (handledNotifId.current === notifId) return;

        saveNotificationToHistory(response.notification.request);

        const data = response.notification.request.content.data as any;

        if (isAuthReadyRef.current) {
          handledNotifId.current = notifId;
          handleNotificationTapRef.current(data);
        } else {
          pendingNotifData.current = { data, id: notifId };
        }
      });

    notifReceivedListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        saveNotificationToHistory(notification.request);
      });

    return () => {
      notifReceivedListener.current?.remove();
      notifResponseListener.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (isAuthenticatedLocally === null) return;

    isAuthReadyRef.current = true;

    if (!isSignedIn && !isAuthenticatedLocally) return;

    if (pendingNotifData.current) {
      const { data, id } = pendingNotifData.current;
      pendingNotifData.current = null;
      handledNotifId.current = id;

      setTimeout(() => {
        handleNotificationTapRef.current(data);
      }, 400);
    }
  }, [isAuthenticatedLocally, isSignedIn]);

  const handleNotificationTap = (data: any) => {
    if (!data) return;

    if (data.type === "advisory") {
      router.push({
        pathname: "/(tabs)/home/advisory-page",
        params: {
          title: data.subject || "Advisory",
          category: data.category || "General",
          description: data.body || "",
          date: data.date || new Date().toISOString(),
        },
      });
    } else if (data.type === "community_post" && data.postId) {
      router.push({
        pathname: "/(tabs)/home/community-page-single",
        params: { id: data.postId },
      });
    } else if (data.type === "feedback") {
      router.push("/(tabs)/account/view-feedback");
    } else if (data.type === "bag_expiry") {
      router.push("/(tabs)/bag");
    } else if (data.type === "earthquake_alert") {
      router.push({
        pathname: "/(tabs)/home/advisory-page",
        params: {
          title: `🚨 Earthquake Alert! Mag ${data.magnitude}`,
          category: "Emergency Alert",
          description: `A magnitude ${data.magnitude} earthquake was detected near ${data.location}. Please stay safe and follow evacuation protocols if necessary.`,
          date: new Date().toISOString(),
        },
      });
    } else if (data.type !== "session_conflict") {
      router.push("/(tabs)/home");
    }
  };

  handleNotificationTapRef.current = handleNotificationTap;

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const checkLocalCredentials = async () => {
      try {
        const rawToken = await AsyncStorage.getItem("userToken");
        const clerkCache = await AsyncStorage.getItem("cached_clerk_uid");
        setIsAuthenticatedLocally(!!(rawToken || clerkCache));
      } catch {
        setIsAuthenticatedLocally(false);
      }
    };
    checkLocalCredentials();
  }, []);

  const swayRotation = swayAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-15deg", "15deg"],
  });

  if (isAuthenticatedLocally === null) {
    return (
      <View
        style={[
          styles.loadingContainer,
          isDarkMode && { backgroundColor: "#0B1120" },
        ]}
      >
        <Animated.Image
          source={require("../../assets/images/anchor-logo.png")}
          style={[
            styles.anchorImage,
            { transform: [{ rotate: swayRotation }] },
          ]}
          resizeMode="contain"
        />
      </View>
    );
  }

  if (!isSignedIn && !isAuthenticatedLocally) {
    return <Redirect href="/login" />;
  }

  return (
    <View style={{ flex: 1 }}>
      {updateData && (
        <NewUpdateModal
          visible={updateModalVisible}
          latestVersion={updateData.latestVersion}
          onClose={() => setUpdateModalVisible(false)}
        />
      )}

      <SessionEndedModal
        visible={sessionEndedVisible}
        onClose={handleForceLogout}
      />

      <SessionConflicModal
        visible={sessionConflictVisible}
        otherDevice={conflictDevice}
        onContinueHere={handleClaimSession}
        onEndSession={handleForceLogout}
        onSelfHeal={() => {
          setSessionConflictVisible(false);
          isLoggingOutRef.current = false;
        }}
      />

      <MaintenanceModal visible={maintenanceModalVisible} />
      <AccountRestrictedModal
        visible={isRestricted}
        onLogout={handleForceLogout}
      />
      <Advisories
        visible={advisoryModalVisible}
        advisories={activeAdvisories}
        onCloseAdvisory={handleCloseAdvisory}
      />

      {isOffline && (
        <View style={styles.offlineBanner}>
          <MaterialCommunityIcons name="wifi-off" size={15} color="#FFFFFF" />
          <Text style={styles.offlineText}>You are offline</Text>
        </View>
      )}

      <View style={{ flex: 1 }}>
        <Tabs
          backBehavior="history"
          tabBar={(props) => <CustomTabBar {...props} />}
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              display: shouldHideTabBar ? "none" : "flex",
            },
          }}
        >
          <Tabs.Screen
            name="home"
            options={{ title: "Home" }}
            listeners={({ navigation, route }) => ({
              tabPress: (e) => handleTabPress(e, navigation, route),
            })}
          />
          <Tabs.Screen
            name="bag"
            options={{ title: "Bag" }}
            listeners={({ navigation, route }) => ({
              tabPress: (e) => handleTabPress(e, navigation, route),
            })}
          />
          <Tabs.Screen
            name="scanner"
            options={{ title: "Scan" }}
            listeners={({ navigation, route }) => ({
              tabPress: (e) => handleTabPress(e, navigation, route),
            })}
          />
          <Tabs.Screen
            name="maps"
            options={{ title: "Map" }}
            listeners={({ navigation, route }) => ({
              tabPress: (e) => handleTabPress(e, navigation, route),
            })}
          />
          <Tabs.Screen
            name="account"
            options={{ title: "Account" }}
            listeners={({ navigation, route }) => ({
              tabPress: (e) => handleTabPress(e, navigation, route),
            })}
          />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  anchorImage: {
    width: 80,
    height: 80,
  },
  offlineBanner: {
    backgroundColor: "#374151",
    paddingTop: Platform.OS === "ios" ? 50 : 35,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  offlineText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Gabarito",
  },

  // -------------------------------------------------------------------------
  // NEW TAB BAR STYLES
  // -------------------------------------------------------------------------
  tabBarWrap: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 28,
    height: 74,
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: "hidden",
    paddingHorizontal: 8,

    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  tabRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  tabItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: ACCENT,
    maxWidth: "100%",
  },
  glassShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 20,
  },
  lightGlassBase: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
  },
  darkGlassBase: {
    backgroundColor: "rgba(28, 16, 22, 0.45)",
  },
  glow: {
    position: "absolute",
    top: -35,
    width: -8,
    left: 8,
    alignItems: "center",
  },
  glowBloom: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "100%",
  },
  glowCore: {
    position: "absolute",
    top: 10,
    height: 30,
    opacity: 0.75,
  },
});
