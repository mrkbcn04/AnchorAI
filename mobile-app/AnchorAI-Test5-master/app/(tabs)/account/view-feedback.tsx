import React, { useState, useEffect, useCallback } from "react";
import {
  Text,
  SafeAreaView,
  StatusBar,
  ScrollView,
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import FeedbackDetailsModal from "../../components/FeedbackDetailsModal";
import { useTheme } from "../../../context/ThemeContext";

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

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

// --- Color & Design Constants ---
const APP_COLOR = "#DF475A";
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";

interface FeedbackItem {
  id: string;
  date: string;
  subject?: string;
  message: string;
  type: string;
  status: string;
  reply?: string;
  attachments?: string[];
}

export default function ViewFeedBackScreen() {
  const { isDarkMode } = useTheme();
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(
    null,
  );
  const [isModalVisible, setIsModalVisible] = useState(false);

  const fetchUserFeedbacks = async () => {
    try {
      const email =
        (await AsyncStorage.getItem("userEmail")) ||
        (await AsyncStorage.getItem("email"));

      if (!email) {
        return;
      }

      const response = await fetch(
        `${API_URL}/api/user-feedbacks?email=${encodeURIComponent(email)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${HF_API_TOKEN}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (response.ok) {
        const data = await response.json();

        const mapped = (data.feedbacks || []).map((f: any) => {
          const validSubject =
            f.subject && f.subject.trim() !== ""
              ? f.subject
              : `${f.type || "Feedback"} Report`;

          return {
            id: f.id,
            date: f.date,
            subject: validSubject,
            message: f.message || f.details || "No details provided.",
            type: f.type || "Other",
            status: f.status,
            reply: f.reply,
            attachments: f.attachments || [],
          };
        });

        setFeedbackList(mapped);
      }
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
    }
  };

  useEffect(() => {
    const initFetch = async () => {
      setIsLoading(true);
      await fetchUserFeedbacks();
      setIsLoading(false);
    };
    initFetch();
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchUserFeedbacks();
    setIsRefreshing(false);
  }, []);

  const handleOpenDetails = (item: FeedbackItem) => {
    setSelectedFeedback(item);
    setIsModalVisible(true);
  };

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={isDarkMode ? "#1E293B" : "#FFFEFB"}
      />

      <View style={[styles.header, isDarkMode && darkStyles.header]}>
        <TouchableOpacity
          onPress={withPreventDoubleTap(() => router.back())}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-left" size={24} color={APP_COLOR} />
        </TouchableOpacity>
        <Text
          style={[styles.headerTitle, isDarkMode && darkStyles.textPrimary]}
        >
          My Feedbacks
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            progressViewOffset={10}
            title="Pull hard to refresh..."
            colors={["#DF475A"]}
            tintColor="#DF475A"
          />
        }
      >
        <View style={styles.titleSection}>
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainerDark,
            ]}
          >
            <Ionicons
              name="chatbox-ellipses-outline"
              size={24}
              color={APP_COLOR}
            />
          </View>
          <View>
            <Text
              style={[styles.pageTitle, isDarkMode && darkStyles.textPrimary]}
            >
              Your Reports
            </Text>
            <Text
              style={[
                styles.pageSubtitle,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Track the status of {"\n"} your submitted feedback
            </Text>
          </View>
        </View>

        {isLoading && !isRefreshing ? (
          <View style={styles.loadingWrapper}>
            <ActivityIndicator size="large" color={APP_COLOR} />
            <Text
              style={[
                styles.loadingText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Loading your feedbacks...
            </Text>
          </View>
        ) : feedbackList.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="document-text-outline"
              size={64}
              color={isDarkMode ? "#475569" : "#D1D5DB"}
            />
            <Text
              style={[styles.emptyText, isDarkMode && darkStyles.textSecondary]}
            >
              You haven't submitted any feedback yet.
            </Text>
          </View>
        ) : (
          feedbackList.map((item) => {
            const isAcknowledged =
              item.status === "Acknowledge" || item.status === "Acknowledged";

            return (
              <View
                key={item.id}
                style={[styles.card, isDarkMode && darkStyles.card]}
              >
                <View
                  style={[
                    styles.cardHeader,
                    isDarkMode && darkStyles.cardHeaderDark,
                  ]}
                >
                  <View style={styles.cardHeaderLeft}>
                    <Text
                      style={[
                        styles.cardType,
                        isDarkMode && darkStyles.textPrimary,
                      ]}
                    >
                      {item.type || "Feedback"}
                    </Text>
                    <Text
                      style={[
                        styles.cardDate,
                        isDarkMode && darkStyles.textSecondary,
                      ]}
                    >
                      {item.date}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: isAcknowledged
                          ? isDarkMode
                            ? "#064E3B"
                            : "#ECFDF5"
                          : isDarkMode
                            ? "#78350F"
                            : "#FFFBEB",
                        borderColor: isAcknowledged
                          ? isDarkMode
                            ? "#047857"
                            : "#A7F3D0"
                          : isDarkMode
                            ? "#B45309"
                            : "#FDE68A",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: isAcknowledged
                            ? isDarkMode
                              ? "#34D399"
                              : "#10B981"
                            : isDarkMode
                              ? "#FBBF24"
                              : "#F59E0B",
                        },
                      ]}
                    >
                      {isAcknowledged ? "Acknowledged" : "Pending"}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text
                    style={[
                      styles.cardSubject,
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                    numberOfLines={1}
                  >
                    {item.subject}
                  </Text>
                  <Text
                    style={[
                      styles.cardMessage,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                    numberOfLines={2}
                  >
                    {item.message}
                  </Text>

                  {item.attachments && item.attachments.length > 0 && (
                    <View
                      style={[
                        styles.attachmentRow,
                        isDarkMode && darkStyles.attachmentRowDark,
                      ]}
                    >
                      <Feather
                        name="paperclip"
                        size={14}
                        color={isDarkMode ? "#94A3B8" : "#6B7280"}
                      />
                      <Text
                        style={[
                          styles.attachmentText,
                          isDarkMode && darkStyles.textSecondary,
                        ]}
                      >
                        {item.attachments.length} Attachment
                        {item.attachments.length > 1 ? "s" : ""}
                      </Text>
                    </View>
                  )}
                </View>

                <View
                  style={[
                    styles.cardFooter,
                    isDarkMode && darkStyles.cardFooterDark,
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.viewDetailsBtn,
                      isDarkMode && darkStyles.viewDetailsBtnDark,
                    ]}
                    onPress={() => handleOpenDetails(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.viewDetailsText}>View Details</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={16}
                      color={APP_COLOR}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <FeedbackDetailsModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        feedback={selectedFeedback}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFEFB", overflow: "hidden" },

  // --- Decorative floating circles ---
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: Platform.OS === "android" ? 50 : 20,
    backgroundColor: "transparent",
    zIndex: 10,
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  scrollContent: { padding: 20, paddingBottom: 100, zIndex: 1 },
  titleSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FFF0F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  pageTitle: { fontSize: 20, fontWeight: "bold", color: "#1F2937" },
  pageSubtitle: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  loadingWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 80,
  },
  emptyText: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 16,
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  cardHeaderLeft: { flex: 1 },
  cardType: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 4,
  },
  cardDate: { fontSize: 12, color: "#6B7280", fontWeight: "500" },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cardBody: { marginBottom: 16 },
  cardSubject: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 6,
  },
  cardMessage: { fontSize: 14, color: "#6B7280", lineHeight: 20 },
  attachmentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    backgroundColor: "#F9FAFB",
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  attachmentText: {
    fontSize: 12,
    color: "#6B7280",
    marginLeft: 6,
    fontWeight: "500",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  viewDetailsBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF0F1",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: "bold",
    color: APP_COLOR,
    marginRight: 4,
  },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  header: { backgroundColor: "#1E293B", borderBottomColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  card: { backgroundColor: "#1E293B", borderColor: "#334155" },
  iconContainerDark: { backgroundColor: "#3F1D24" },
  cardHeaderDark: { borderBottomColor: "#334155" },
  attachmentRowDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  cardFooterDark: { borderTopColor: "#334155" },
  viewDetailsBtnDark: { backgroundColor: "#3F1D24" },
});
