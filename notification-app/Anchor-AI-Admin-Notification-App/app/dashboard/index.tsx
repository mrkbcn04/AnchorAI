import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import React, {
  useMemo,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import {
  Animated,
  FlatList,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NotificationPermission from "../../components/NotificationPermission";
import { useTheme } from "../../context/ThemeContext";

const API_URL = "https://mrkbcn04-anchorai-backend.hf.space";
const HF_API_TOKEN = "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";
const ITEMS_PER_PAGE = 7;
const FILTER_OPTIONS = ["All", "Support", "Community", "Feedback", "Reported"];

const CACHED_NOTIFS_KEY = "@cached_notifications";
const NOTIF_TOGGLE_KEY = "@notifications_enabled";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// --- SKELETON LOADER COMPONENT ---
const SkeletonCard = ({ isDarkMode }: { isDarkMode: boolean }) => {
  const fadeAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [fadeAnim]);

  const bgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const pulseColor = isDarkMode ? "#334155" : "#E2E8F0";

  return (
    <Animated.View
      style={[
        styles.notificationCard,
        {
          backgroundColor: bgColor,
          borderColor: isDarkMode ? "#334155" : "#F1F5F9",
          opacity: fadeAnim,
        },
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: pulseColor }]} />
      <View style={styles.notificationTextContainer}>
        <View style={styles.headerRow}>
          <View
            style={{
              width: 80,
              height: 14,
              backgroundColor: pulseColor,
              borderRadius: 4,
            }}
          />
          <View
            style={{
              width: 60,
              height: 12,
              backgroundColor: pulseColor,
              borderRadius: 4,
            }}
          />
        </View>
        <View
          style={{
            width: "70%",
            height: 16,
            backgroundColor: pulseColor,
            borderRadius: 4,
            marginTop: 8,
          }}
        />
        <View
          style={{
            width: "100%",
            height: 12,
            backgroundColor: pulseColor,
            borderRadius: 4,
            marginTop: 12,
          }}
        />
        <View
          style={{
            width: "50%",
            height: 12,
            backgroundColor: pulseColor,
            borderRadius: 4,
            marginTop: 6,
          }}
        />
      </View>
    </Animated.View>
  );
};

export default function Dashboard() {
  const { isDarkMode } = useTheme();
  const router = useRouter();

  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeFilter, setActiveFilter] = useState("All");

  const [adminProfile, setAdminProfile] = useState<any>(null);
  const [liveNotifications, setLiveNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingLatest, setIsFetchingLatest] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const loadProfileDataAndNotifications = async () => {
        try {
          const storedAdmin = await AsyncStorage.getItem("adminData");
          if (storedAdmin) setAdminProfile(JSON.parse(storedAdmin));

          const storedToggle = await AsyncStorage.getItem(NOTIF_TOGGLE_KEY);
          if (storedToggle !== null) {
            setNotificationsEnabled(JSON.parse(storedToggle));
          }

          // 1. INSTANT LOAD: Check Cache First
          const cached = await AsyncStorage.getItem(CACHED_NOTIFS_KEY);
          if (cached) {
            setLiveNotifications(JSON.parse(cached));
            setIsLoading(false); // Stop loading immediately if cache exists
          }

          // 2. SILENT FETCH: Ping database for fresh data
          setIsFetchingLatest(true); // eto state lang to, hindi affeted database, it will just enables the ap to have a loading sppiner
          const response = await fetch(`${API_URL}/api/admin/notifications`, {
            method: "GET",
            headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              setLiveNotifications(result.data);
              await AsyncStorage.setItem(
                CACHED_NOTIFS_KEY,
                JSON.stringify(result.data),
              );
            }
          }
        } catch (error) {
          console.error("Failed to load dashboard data:", error);
        } finally {
          setIsLoading(false); // Ensure loading stops even if fetch fails
          setIsFetchingLatest(false);
        }
      };

      loadProfileDataAndNotifications();
    }, []),
  );

  const registerForPushNotificationsAsync = async () => {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#C1374A",
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") return null;

      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId;

      try {
        return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch (e) {
        console.error("Token Generation Error:", e);
      }
    } else {
      alert("Must use a physical device for Push Notifications");
    }
    return null;
  };

  const handleNotificationsToggle = async (value: boolean) => {
    if (value) {
      setPermissionModalVisible(true);
    } else {
      setNotificationsEnabled(false);
      await AsyncStorage.setItem(NOTIF_TOGGLE_KEY, JSON.stringify(false));

      if (adminProfile) {
        await fetch(`${API_URL}/api/admin/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ userName: adminProfile.userName }),
        }).catch((err) => console.error(err));
      }
    }
  };

  const handlePermissionResult = async (granted: boolean) => {
    setNotificationsEnabled(granted);
    setPermissionModalVisible(false);

    await AsyncStorage.setItem(NOTIF_TOGGLE_KEY, JSON.stringify(granted));

    if (granted && adminProfile) {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        await fetch(`${API_URL}/api/admin/push-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            userName: adminProfile.userName,
            expoPushToken: token,
          }),
        }).catch((err) => console.error(err));
      }
    }
  };

  const filteredNotifications = useMemo(() => {
    return liveNotifications.filter((item) => {
      if (activeFilter === "All") return true;
      if (activeFilter === "Pending Post")
        return item.title === "Pending Post for Approval";
      if (activeFilter === "Reported Comment")
        return item.title === "Reported Comment";
      return item.category === activeFilter;
    });
  }, [activeFilter, liveNotifications]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / ITEMS_PER_PAGE),
  );
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentData = filteredNotifications.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };
  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };
  const handleFilterChange = (filter: string) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const renderItem = ({ item }: { item: any }) => {
    let iconName: keyof typeof Ionicons.glyphMap = "notifications-outline";
    if (item.category === "Feedback") iconName = "chatbubble-ellipses-outline";
    if (item.category === "Reported" || item.title === "Reported Comment")
      iconName = "warning-outline";
    if (
      item.category === "Community" ||
      item.title === "Pending Post for Approval"
    )
      iconName = "document-text-outline";

    return (
      <View
        style={[
          styles.notificationCard,
          isDarkMode && darkStyles.notificationCard,
        ]}
      >
        <View
          style={[styles.iconContainer, isDarkMode && darkStyles.iconContainer]}
        >
          <Ionicons
            name={iconName}
            size={22}
            color={isDarkMode ? "#94A3B8" : "#64748B"}
          />
        </View>
        <View style={styles.notificationTextContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.categoryBadge}>{item.category}</Text>
            <Text style={[styles.dateText, isDarkMode && darkStyles.dateText]}>
              {item.date}
            </Text>
          </View>
          <Text
            style={[
              styles.notificationTitle,
              isDarkMode && darkStyles.notificationTitle,
            ]}
          >
            {item.title}
          </Text>
          {item.body ? (
            <Text
              style={[
                styles.notificationBody,
                isDarkMode && darkStyles.notificationBody,
              ]}
              numberOfLines={2}
            >
              {item.body}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode && darkStyles.safeArea]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text
              style={[styles.screenTitle, isDarkMode && darkStyles.screenTitle]}
            >
              History
            </Text>
            <Text
              style={[
                styles.screenSubtitle,
                isDarkMode && darkStyles.screenSubtitle,
              ]}
            >
              System Notifications
            </Text>
          </View>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => router.push("/profile")}
          >
            <Image
              source={{
                uri: "https://ui-avatars.com/api/?name=Admin&background=C1374A&color=fff&size=100",
              }}
              style={[styles.avatarImage, isDarkMode && darkStyles.avatarImage]}
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.toggleContainer,
            isDarkMode && darkStyles.toggleContainer,
          ]}
        >
          <View style={styles.toggleTextContainer}>
            <Text
              style={[styles.toggleTitle, isDarkMode && darkStyles.toggleTitle]}
            >
              Receive Notifications
            </Text>
            <Text
              style={[
                styles.toggleSubtitle,
                isDarkMode && darkStyles.toggleSubtitle,
              ]}
            >
              Enable or disable incoming alerts
            </Text>
          </View>
          <Switch
            trackColor={{
              false: isDarkMode ? "#334155" : "#E2E8F0",
              true: "#fca5a5",
            }}
            thumbColor={
              notificationsEnabled
                ? "#C1374A"
                : isDarkMode
                  ? "#94A3B8"
                  : "#F8FAFC"
            }
            ios_backgroundColor={isDarkMode ? "#334155" : "#E2E8F0"}
            onValueChange={handleNotificationsToggle}
            value={notificationsEnabled}
          />
        </View>

        <View style={styles.filterWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScrollContent}
          >
            {FILTER_OPTIONS.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterBadge,
                  isDarkMode && darkStyles.filterBadge,
                  activeFilter === filter && styles.activeFilterBadge,
                ]}
                onPress={() => handleFilterChange(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    isDarkMode && darkStyles.filterText,
                    activeFilter === filter && styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* NEW: Background Fetching Indicator */}
        {isFetchingLatest && (
          <View style={styles.fetchingContainer}>
            <ActivityIndicator size="small" color="#C1374A" />
            <Text
              style={[
                styles.fetchingText,
                isDarkMode && darkStyles.fetchingText,
              ]}
            >
              Fetching latest requests...
            </Text>
          </View>
        )}

        {isLoading && liveNotifications.length === 0 ? (
          <View style={styles.listContent}>
            {[1, 2, 3, 4, 5].map((key) => (
              <SkeletonCard key={key} isDarkMode={isDarkMode} />
            ))}
          </View>
        ) : (
          <FlatList
            data={currentData}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text
                style={[styles.emptyText, isDarkMode && darkStyles.emptyText]}
              >
                No notifications available.
              </Text>
            }
          />
        )}

        <View
          style={[
            styles.paginationContainer,
            isDarkMode && darkStyles.paginationContainer,
          ]}
        >
          <TouchableOpacity
            style={[
              styles.pageButton,
              isDarkMode && darkStyles.pageButton,
              currentPage === 1 &&
                (isDarkMode
                  ? darkStyles.pageButtonDisabled
                  : styles.pageButtonDisabled),
            ]}
            onPress={handlePrevPage}
            disabled={currentPage === 1}
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={
                currentPage === 1
                  ? isDarkMode
                    ? "#475569"
                    : "#94A3B8"
                  : "#C1374A"
              }
            />
            <Text
              style={[
                styles.pageButtonText,
                currentPage === 1 &&
                  (isDarkMode
                    ? darkStyles.pageButtonTextDisabled
                    : styles.pageButtonTextDisabled),
              ]}
            >
              Prev
            </Text>
          </TouchableOpacity>
          <Text
            style={[
              styles.pageIndicator,
              isDarkMode && darkStyles.pageIndicator,
            ]}
          >
            Page {currentPage} of {totalPages}
          </Text>
          <TouchableOpacity
            style={[
              styles.pageButton,
              isDarkMode && darkStyles.pageButton,
              currentPage === totalPages &&
                (isDarkMode
                  ? darkStyles.pageButtonDisabled
                  : styles.pageButtonDisabled),
            ]}
            onPress={handleNextPage}
            disabled={currentPage === totalPages}
          >
            <Text
              style={[
                styles.pageButtonText,
                currentPage === totalPages &&
                  (isDarkMode
                    ? darkStyles.pageButtonTextDisabled
                    : styles.pageButtonTextDisabled),
              ]}
            >
              Next
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={
                currentPage === totalPages
                  ? isDarkMode
                    ? "#475569"
                    : "#94A3B8"
                  : "#C1374A"
              }
            />
          </TouchableOpacity>
        </View>
      </View>
      <NotificationPermission
        visible={permissionModalVisible}
        onResult={handlePermissionResult}
        onClose={() => setPermissionModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Platform.OS === "android" ? 40 : 10,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  screenTitle: { fontSize: 28, fontWeight: "700", color: "#0F172A" },
  screenSubtitle: { fontSize: 14, color: "#64748B", marginTop: 4 },
  avatarContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginHorizontal: 20,
  },
  toggleTextContainer: { flex: 1 },
  toggleTitle: { fontSize: 16, fontWeight: "600", color: "#0F172A" },
  toggleSubtitle: { fontSize: 13, color: "#64748B", marginTop: 2 },
  filterWrapper: { marginBottom: 16 },
  filterScrollContent: { paddingHorizontal: 20, gap: 8 },
  filterBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  activeFilterBadge: { backgroundColor: "#C1374A", borderColor: "#C1374A" },
  filterText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  activeFilterText: { color: "#FFFFFF" },
  listContent: { paddingBottom: 20, paddingHorizontal: 20 },
  notificationCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    paddingTop: 20,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  notificationTextContainer: { flex: 1, justifyContent: "center" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  categoryBadge: {
    fontSize: 12,
    fontWeight: "600",
    color: "#C1374A",
    textTransform: "uppercase",
  },
  dateText: { fontSize: 12, color: "#94A3B8" },
  notificationTitle: { fontSize: 15, fontWeight: "500", color: "#334155" },
  notificationBody: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  emptyText: { textAlign: "center", color: "#64748B", marginTop: 40 },
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    bottom: Platform.OS === "ios" ? 0 : 26,
  },
  pageButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  pageButtonDisabled: { backgroundColor: "#F1F5F9", borderColor: "#F1F5F9" },
  pageButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#C1374A",
    marginHorizontal: 4,
  },
  pageButtonTextDisabled: { color: "#94A3B8" },
  pageIndicator: { fontSize: 14, fontWeight: "500", color: "#64748B" },

  fetchingContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 12,
    gap: 8,
  },
  fetchingText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
});

const darkStyles = StyleSheet.create({
  safeArea: { backgroundColor: "#0F172A" },
  screenTitle: { color: "#FFFFFF" },
  screenSubtitle: { color: "#94A3B8" },
  avatarImage: { borderColor: "#1E293B" },
  toggleContainer: { backgroundColor: "#1E293B", borderColor: "#334155" },
  toggleTitle: { color: "#F8FAFC" },
  toggleSubtitle: { color: "#94A3B8" },
  filterBadge: { backgroundColor: "#1E293B", borderColor: "#334155" },
  filterText: { color: "#94A3B8" },
  notificationCard: { backgroundColor: "#1E293B", borderColor: "#334155" },
  iconContainer: { backgroundColor: "#0F172A" },
  dateText: { color: "#64748B" },
  notificationTitle: { color: "#F8FAFC" },
  notificationBody: { color: "#94A3B8" },
  emptyText: { color: "#94A3B8" },
  paginationContainer: { backgroundColor: "#0F172A", borderColor: "#334155" },
  pageButton: { backgroundColor: "#1E293B", borderColor: "#334155" },
  pageButtonDisabled: { backgroundColor: "#0F172A", borderColor: "#0F172A" },
  pageButtonTextDisabled: { color: "#475569" },
  pageIndicator: { color: "#94A3B8" },
  fetchingText: {
    color: "#94A3B8",
  },
});
