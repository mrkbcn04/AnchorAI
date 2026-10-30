import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  AppState,
  DeviceEventEmitter,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ClearAllNotice from "../../components/ClearAllNotice";
import DeleteNotificationNotice from "../../components/DeleteNotificationNotice";
import DisableNotificationNotice from "../../components/DisableNotificationNotice";
import LoadingDots from "../../components/LoadingDots";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9A1F2E";

// --- DEBOUNCE LOGIC ---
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

interface NotificationHistoryItem {
  id: string;
  title: string;
  body: string;
  date: string;
  type?: string;
  data?: any;
  itemName?: string;
  daysLeft?: string;
}

// ─── Bouncy 3D button ────────────────────────────
function BouncyButton({
  onPress,
  faceColor,
  edgeColor,
  depth = 5,
  radius = 30,
  style,
  faceStyle,
  children,
}: {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  depth?: number;
  radius?: number;
  style?: any;
  faceStyle?: any;
  children: React.ReactNode;
}) {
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

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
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
            transform: [{ translateY }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function NotificationCenter() {
  const router = useRouter();
  const { user } = useUser();
  const { origin } = useLocalSearchParams();
  const { isDarkMode } = useTheme();

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const cardBgColor = isDarkMode ? "#0F172A" : "#F7F7F9";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const styles = useMemo(
    () =>
      createStyles({
        isDarkMode,
        sheetBgColor,
        cardBgColor,
        mainTextColor,
        dividerColor,
      }),
    [isDarkMode],
  );

  const [isSystemEnabled, setIsSystemEnabled] = useState(false);
  const [isToGoBagEnabled, setIsToGoBagEnabled] = useState(false);
  const [history, setHistory] = useState<NotificationHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showClearAllModal, setShowClearAllModal] = useState(false);

  // Processing States
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedItemToDelete, setSelectedItemToDelete] =
    useState<NotificationHistoryItem | null>(null);

  const appState = useRef(AppState.currentState);

  // Floating circles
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
  }, []);

  // Helper: Retrieve identity for both Clerk (Google) and Raw users
  const getAuthIdentity = async () => {
    let email =
      user?.primaryEmailAddress?.emailAddress?.toLowerCase().trim() || null;
    let clerkId = user?.id || null;

    let storedAccountId = await AsyncStorage.getItem("accountId");
    let storedEmail =
      (await AsyncStorage.getItem("userEmail")) ||
      (await AsyncStorage.getItem("email"));

    if (!storedEmail) {
      const storedUser = await AsyncStorage.getItem("user");
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed.email) storedEmail = parsed.email;
          if (!storedAccountId && parsed.accountId)
            storedAccountId = parsed.accountId;
        } catch (e) {}
      }
    }

    return {
      email: email || storedEmail?.toLowerCase().trim() || null,
      accountId: storedAccountId || clerkId || null,
    };
  };

  useFocusEffect(
    useCallback(() => {
      checkPermissions();
      loadToGoBagSettings();
      if (showHistory) {
        loadHistory(true);
      }
    }, [showHistory]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        checkPermissions();
      }
      appState.current = nextAppState;
    });
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      "refresh_notification_history",
      () => {
        if (showHistory) {
          loadHistory(true);
        }
      },
    );
    return () => {
      sub.remove();
    };
  }, [showHistory]);

  const handleBackPress = withPreventDoubleTap(() => {
    if (origin === "home") {
      router.push("/(tabs)/home");
    } else {
      router.back();
    }
  });

  const checkPermissions = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    const granted = status === "granted";
    setIsSystemEnabled(granted);

    if (granted) {
      await AsyncStorage.setItem("notificationEnabled", "true");
      const existingSetting = await AsyncStorage.getItem(
        "togo_notification_enabled",
      );
      if (existingSetting === "false") {
        setIsToGoBagEnabled(false);
      } else {
        setIsToGoBagEnabled(true);
        if (existingSetting === null) {
          await AsyncStorage.setItem("togo_notification_enabled", "true");
        }
      }
    } else {
      await AsyncStorage.setItem("notificationEnabled", "false");
      await AsyncStorage.setItem("togo_notification_enabled", "false");
      setIsToGoBagEnabled(false);
      await Notifications.cancelAllScheduledNotificationsAsync();
    }
  };

  const loadToGoBagSettings = async () => {
    try {
      const storedPref = await AsyncStorage.getItem(
        "togo_notification_enabled",
      );
      if (storedPref === "false") {
        setIsToGoBagEnabled(false);
      } else {
        setIsToGoBagEnabled(true);
      }
    } catch (error) {}
  };

  const toggleSystemSwitch = async () => {
    Alert.alert(
      "Manage Notifications",
      "To change notification settings for the entire app, please go to your device settings.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open Settings", onPress: () => Linking.openSettings() },
      ],
    );
  };

  const toggleToGoSwitch = async (value: boolean) => {
    if (value) {
      setIsToGoBagEnabled(true);
      await AsyncStorage.setItem("togo_notification_enabled", "true");
    } else {
      setIsToGoBagEnabled(false);
      await AsyncStorage.setItem("togo_notification_enabled", "false");
      await Notifications.cancelAllScheduledNotificationsAsync();
      setShowDisableModal(true);
    }
  };

  // ✅ Universal History Fetcher (With Caching and Silent Refresh)
  const loadHistory = async (silent = false) => {
    try {
      const { email, accountId } = await getAuthIdentity();

      if (!email && !accountId) {
        setHistory([]);
        return;
      }

      const cacheKey = `notifs_${accountId || email}`;
      let hasCache = false;

      if (!silent) {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          setHistory(JSON.parse(cached));
          hasCache = true;
        }
      }

      if (!hasCache && !silent) {
        setIsLoading(true);
      }

      const queryParams = new URLSearchParams();
      if (accountId) queryParams.append("accountId", accountId);
      if (email) queryParams.append("email", email);

      const response = await fetch(
        `${API_URL}/api/notifications?${queryParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
        },
      );
      const json = await response.json();

      if (json.success && Array.isArray(json.data)) {
        const formattedData = json.data.map((item: any) => ({
          id: item._id,
          title: item.title,
          body: item.body,
          type: item.type,
          data: item.data,
          date: new Date(item.createdAt).toLocaleString("en-US", {
            timeZone: "Asia/Manila",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));

        setHistory(formattedData);
        await AsyncStorage.setItem(cacheKey, JSON.stringify(formattedData));
      } else if (!silent && !hasCache) {
        setHistory([]);
      }
    } catch (e) {
      console.error("Failed to fetch notification history", e);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  const handleToggleHistory = () => {
    const nextState = !showHistory;
    setShowHistory(nextState);
    if (nextState) {
      loadHistory(false);
    }
  };

  const promptDelete = (item: NotificationHistoryItem) => {
    setSelectedItemToDelete(item);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedItemToDelete) return;
    const deletedId = selectedItemToDelete.id;

    setShowDeleteModal(false);
    setIsDeleting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${deletedId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
        },
      );
      const json = await response.json();

      if (json.success) {
        const updatedHistory = history.filter((h) => h.id !== deletedId);
        setHistory(updatedHistory);

        const { email, accountId } = await getAuthIdentity();
        if (accountId || email) {
          const cacheKey = `notifs_${accountId || email}`;
          await AsyncStorage.setItem(cacheKey, JSON.stringify(updatedHistory));
        }
      }
    } catch (e) {
      console.error("Failed to delete notification", e);
    } finally {
      setIsDeleting(false);
      setSelectedItemToDelete(null);
    }
  };

  const promptClearAll = () => {
    setShowClearAllModal(true);
  };

  const confirmClearAll = async () => {
    setShowClearAllModal(false);
    setIsDeleting(true);

    try {
      const { email, accountId } = await getAuthIdentity();
      if (!email && !accountId) return;

      const response = await fetch(`${API_URL}/api/notifications/clear`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId, email }),
      });
      const json = await response.json();

      if (json.success) {
        setHistory([]);
        const cacheKey = `notifs_${accountId || email}`;
        await AsyncStorage.removeItem(cacheKey);
      }
    } catch (e) {
      console.error("Failed to clear notifications", e);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderDynamicDetails = (data: any) => {
    if (!data) return null;

    let parsedData = data;
    if (typeof data === "string") {
      try {
        parsedData = JSON.parse(data);
      } catch (e) {
        return null;
      }
    }
    if (typeof parsedData !== "object") return null;

    const ignoreKeys = [
      "type",
      "id",
      "_id",
      "advisoryid",
      "date",
      "createdat",
      "updatedat",
      "__v",
      "url",
      "action",
      "title",
      "body",
      "message",
      "subject",
      "category",
      "itemname",
      "itemnames",
      "name",
      "daysleft",
      "status",
      "postid",
      "contributionid",
    ];

    return Object.keys(parsedData).map((key) => {
      if (ignoreKeys.includes(key.toLowerCase())) return null;

      const formattedKey = key
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (str) => str.toUpperCase());

      return (
        <View style={styles.detailRow} key={key}>
          <Text style={styles.detailLabel}>{formattedKey}:</Text>
          <Text
            style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
            numberOfLines={2}
          >
            {String(parsedData[key])}
          </Text>
        </View>
      );
    });
  };

  const renderDetails = (item: NotificationHistoryItem) => {
    const type = item.type || item.data?.type || "general";
    const data = item.data || {};

    switch (type) {
      case "bag_expiry":
      case "togo_bag": {
        const itemName =
          data.itemNames ||
          data.itemName ||
          data.name ||
          item.itemName ||
          "Item(s)";
        const status =
          data.status || data.daysLeft || item.daysLeft || "Check Bag";
        const isExpired = status.toLowerCase().includes("expired");

        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Item:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={2}
              >
                {itemName}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <Text
                style={[
                  styles.detailValue,
                  {
                    color: isExpired ? "#EF4444" : "#F59E0B",
                    fontWeight: "bold",
                    flex: 1,
                  },
                ]}
              >
                {status}
              </Text>
            </View>
            {renderDynamicDetails(data)}
          </>
        );
      }
      case "advisory": {
        const messageBody = item.body || data.message || data.body;
        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
              >
                {data.category || "General"}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Subject:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={2}
              >
                {data.subject || "N/A"}
              </Text>
            </View>
            {!!messageBody && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Message:</Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: mainTextColor, flex: 1 },
                  ]}
                >
                  {messageBody}
                </Text>
              </View>
            )}
            {renderDynamicDetails(data)}
          </>
        );
      }
      case "contribution_approved": {
        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Classification:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={2}
              >
                {data.classification || "Approved Contribution"}
              </Text>
            </View>
            {renderDynamicDetails(data)}
          </>
        );
      }
      case "earthquake_alert": {
        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Magnitude:</Text>
              <Text
                style={[
                  styles.detailValue,
                  { color: mainTextColor, flex: 1, fontWeight: "bold" },
                ]}
              >
                {data.magnitude}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Location:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={2}
              >
                {data.location}
              </Text>
            </View>
            {renderDynamicDetails(data)}
          </>
        );
      }
      case "community_post":
      case "community": {
        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Update:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={3}
              >
                {item.body || data.message || "New community activity."}
              </Text>
            </View>
            {renderDynamicDetails(data)}
          </>
        );
      }
      case "feedback": {
        return (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Feedback:</Text>
              <Text
                style={[styles.detailValue, { color: mainTextColor, flex: 1 }]}
                numberOfLines={3}
              >
                {item.body || data.message || "Feedback acknowledged."}
              </Text>
            </View>
            {renderDynamicDetails(data)}
          </>
        );
      }
      default: {
        return (
          <View style={{ marginTop: 4 }}>
            {!!item.body && (
              <Text
                style={[
                  styles.detailValue,
                  { color: mainTextColor, marginBottom: 6 },
                ]}
                numberOfLines={3}
              >
                {item.body}
              </Text>
            )}
            {renderDynamicDetails(data)}
          </View>
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      <DisableNotificationNotice
        visible={showDisableModal}
        onClose={() => setShowDisableModal(false)}
      />
      <DeleteNotificationNotice
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        itemName={selectedItemToDelete?.itemName || "this notification"}
      />
      <ClearAllNotice
        visible={showClearAllModal}
        onClose={() => setShowClearAllModal(false)}
        onConfirm={confirmClearAll}
      />

      <LoadingDots
        visible={isDeleting}
        label="Updating notification center..."
      />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: bgCircleAltColor,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={handleBackPress}>
          <Ionicons name="arrow-back" size={20} color={mainTextColor} />
        </TouchableOpacity>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>Notification Center</Text>
          <View style={styles.titleLine} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionHeader}>PREFERENCES</Text>
        <View style={styles.groupCard}>
          <View style={styles.row}>
            <View style={styles.rowIconWrap}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={APP_COLOR}
              />
            </View>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.optionTitle}>General Notifications</Text>
              <Text style={styles.optionSubtitle}>
                {isSystemEnabled
                  ? "Notifications are turned on."
                  : "Tap to enable in device settings."}
              </Text>
            </View>
            <Switch
              trackColor={{
                false: isDarkMode ? "#334155" : "#E5E7EB",
                true: APP_COLOR,
              }}
              thumbColor={
                isSystemEnabled ? "#fff" : isDarkMode ? "#94A3B8" : "#f4f3f4"
              }
              onValueChange={toggleSystemSwitch}
              value={isSystemEnabled}
            />
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.row}>
            <View
              style={[
                styles.rowIconWrap,
                !isSystemEnabled && styles.rowIconDisabled,
              ]}
            >
              <Ionicons
                name="bag-handle-outline"
                size={20}
                color={isSystemEnabled ? APP_COLOR : "#9CA3AF"}
              />
            </View>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text
                style={[
                  styles.optionTitle,
                  !isSystemEnabled && styles.disabledText,
                ]}
              >
                To-Go Bag Alerts
              </Text>
              <Text
                style={[
                  styles.optionSubtitle,
                  !isSystemEnabled && styles.disabledText,
                ]}
              >
                {!isSystemEnabled
                  ? "Enable General Notifications first."
                  : "Receive expiry updates for your bag."}
              </Text>
            </View>
            <Switch
              trackColor={{
                false: isDarkMode ? "#334155" : "#E5E7EB",
                true: APP_COLOR,
              }}
              thumbColor={
                isToGoBagEnabled ? "#fff" : isDarkMode ? "#94A3B8" : "#f4f3f4"
              }
              onValueChange={toggleToGoSwitch}
              value={isToGoBagEnabled}
              disabled={!isSystemEnabled}
            />
          </View>
        </View>

        <BouncyButton
          onPress={handleToggleHistory}
          faceColor={APP_COLOR}
          edgeColor={APP_COLOR_DARK}
          depth={6}
          radius={30}
          style={{ marginBottom: 20 }}
          faceStyle={styles.historyButtonFace}
        >
          <Ionicons
            name="time-outline"
            size={18}
            color="#FFF"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.historyButtonText}>
            {showHistory
              ? "Hide Notification History"
              : "View Notification History"}
          </Text>
          <Ionicons
            name={showHistory ? "chevron-up" : "chevron-down"}
            size={18}
            color="#FFF"
            style={{ marginLeft: 8 }}
          />
        </BouncyButton>

        {showHistory && (
          <View>
            <View style={styles.historyHeaderRow}>
              <Text style={styles.historyTitle}>Recent Alerts</Text>
              {!isLoading && history.length > 0 && (
                <TouchableOpacity onPress={promptClearAll}>
                  <Text style={styles.clearText}>Clear All</Text>
                </TouchableOpacity>
              )}
            </View>

            {isLoading ? (
              <View style={styles.centerBox}>
                <Text style={styles.loadingText}>
                  Reloading recent notifications...
                </Text>
              </View>
            ) : history.length === 0 ? (
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconWrap}>
                  <Ionicons
                    name="notifications-off-outline"
                    size={30}
                    color={APP_COLOR}
                  />
                </View>
                <Text style={styles.emptyText}>
                  No notifications received yet.
                </Text>
              </View>
            ) : (
              history.map((item) => {
                const expired = item.daysLeft?.includes("Expired");
                const statusColor = expired ? "#EF4444" : "#F59E0B";
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.historyItem,
                      { borderLeftColor: statusColor },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifTitle}>{item.title}</Text>
                      {renderDetails(item)}
                      <Text style={styles.notifDate}>{item.date}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => promptDelete(item)}
                      style={styles.deleteIcon}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (c: {
  isDarkMode: boolean;
  sheetBgColor: string;
  cardBgColor: string;
  mainTextColor: string;
  dividerColor: string;
}) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.sheetBgColor },

    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
    pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
    pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 56,
      paddingBottom: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.cardBgColor,
      borderWidth: 1,
      borderColor: c.dividerColor,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTitle: {
      fontFamily: "Gabarito",
      fontSize: 24,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    titleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },
    content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 140 },

    sectionHeader: {
      fontFamily: "Gabarito",
      fontSize: 12,
      fontWeight: "bold",
      color: "#9CA3AF",
      letterSpacing: 1,
      marginBottom: 10,
      marginLeft: 6,
    },
    groupCard: {
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginBottom: 20,
    },
    row: { flexDirection: "row", alignItems: "center" },
    rowIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 14,
    },
    optionTitle: {
      fontFamily: "Gabarito",
      fontSize: 15,
      fontWeight: "600",
      color: c.mainTextColor,
    },
    optionSubtitle: {
      fontFamily: "Gabarito",
      fontSize: 12,
      color: "#9CA3AF",
      marginTop: 3,
    },
    disabledText: { opacity: 0.4 },
    rowIconDisabled: {
      backgroundColor: c.isDarkMode
        ? "rgba(156,163,175,0.12)"
        : "rgba(156,163,175,0.15)",
    },

    historyButtonFace: {
      flexDirection: "row",
      paddingVertical: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    historyButtonText: {
      fontFamily: "Gabarito",
      color: "#FFF",
      fontWeight: "bold",
      fontSize: 15,
    },

    historyHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 14,
      marginLeft: 6,
    },
    historyTitle: {
      fontFamily: "Gabarito",
      fontSize: 16,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    clearText: { fontSize: 14, color: APP_COLOR, fontWeight: "700" },

    historyItem: {
      backgroundColor: c.cardBgColor,
      padding: 15,
      borderRadius: 16,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderLeftWidth: 5,
    },
    notifTitle: {
      fontFamily: "Gabarito",
      fontSize: 14,
      fontWeight: "bold",
      color: c.mainTextColor,
      marginBottom: 6,
    },
    detailRow: { flexDirection: "row", marginBottom: 2 },
    detailLabel: { fontSize: 13, color: "#9CA3AF", width: 85 },
    detailValue: { fontSize: 13, color: c.mainTextColor },
    notifDate: {
      fontSize: 11,
      color: "#9CA3AF",
      marginTop: 6,
      textAlign: "right",
      width: "100%",
    },
    deleteIcon: { padding: 10, alignSelf: "flex-start" },

    centerBox: { paddingVertical: 20, alignItems: "center" },
    loadingText: { color: "#9CA3AF", fontStyle: "italic" },
    emptyBox: {
      alignItems: "center",
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      paddingVertical: 30,
    },
    emptyIconWrap: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    emptyText: { color: "#9CA3AF", fontSize: 13 },

    cardDivider: {
      height: 1,
      backgroundColor: c.dividerColor,
      marginVertical: 14,
    },
  });
