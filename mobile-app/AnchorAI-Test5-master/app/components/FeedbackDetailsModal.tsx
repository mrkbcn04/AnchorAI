import React from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER_COLOR = "#E5E7EB";

const WARNING_YELLOW = "#F59E0B";
const WARNING_BG = "#FFFBEB";
const WARNING_BORDER = "#FDE68A";

const SUCCESS_GREEN = "#10B981";
const SUCCESS_BG = "#ECFDF5";
const SUCCESS_BORDER = "#A7F3D0";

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

interface FeedbackDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  feedback: FeedbackItem | null;
}

export default function FeedbackDetailsModal({
  visible,
  onClose,
  feedback,
}: FeedbackDetailsModalProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  if (!feedback) return null;

  const isAcknowledged =
    feedback.status === "Acknowledge" || feedback.status === "Acknowledged";

  // Use slightly muted/darker variants for dark mode status backgrounds
  const statusColor = isAcknowledged ? SUCCESS_GREEN : WARNING_YELLOW;
  const statusBg = isDarkMode
    ? isAcknowledged
      ? "#064E3B"
      : "#78350F"
    : isAcknowledged
      ? SUCCESS_BG
      : WARNING_BG;
  const statusBorder = isDarkMode
    ? isAcknowledged
      ? "#059669"
      : "#B45309"
    : isAcknowledged
      ? SUCCESS_BORDER
      : WARNING_BORDER;
  const iconName = isAcknowledged ? "checkmark-circle" : "time";

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {/* Header / Icon */}
            <View style={[styles.header, isDarkMode && darkStyles.borderRow]}>
              <View
                style={[
                  styles.iconWrapper,
                  { backgroundColor: statusBg, borderColor: statusBorder },
                ]}
              >
                <Ionicons name={iconName} size={32} color={statusColor} />
              </View>
              <View style={styles.headerText}>
                <Text
                  style={[
                    styles.typeText,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  {feedback.type || "Feedback"}
                </Text>
                <Text
                  style={[
                    styles.dateText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  {feedback.date}
                </Text>
              </View>
            </View>

            {/* Subject & Details */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Subject
              </Text>
              <Text
                style={[
                  styles.subjectText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {feedback.subject || "No subject provided"}
              </Text>
            </View>

            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Details
              </Text>
              <View style={[styles.messageBox, isDarkMode && darkStyles.boxBg]}>
                <Text
                  style={[
                    styles.messageText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  {feedback.message}
                </Text>
              </View>
            </View>

            {/* Attachments */}
            {feedback.attachments && feedback.attachments.length > 0 && (
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionTitle,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  Attachments ({feedback.attachments.length})
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.attachmentScroll}
                >
                  {feedback.attachments.map((uri, index) => (
                    <Image
                      key={index}
                      source={{ uri }}
                      style={[
                        styles.attachmentImage,
                        isDarkMode && darkStyles.attachmentImage,
                      ]}
                    />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Admin Reply Section */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  isAcknowledged && { color: SUCCESS_GREEN },
                  !isAcknowledged && isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Admin Reply
              </Text>
              {isAcknowledged && feedback.reply ? (
                <View
                  style={[
                    styles.replyBox,
                    { backgroundColor: statusBg, borderColor: statusBorder },
                  ]}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={20}
                    color={SUCCESS_GREEN}
                    style={{ marginBottom: 8 }}
                  />
                  <Text
                    style={[
                      styles.replyText,
                      { color: isDarkMode ? "#A7F3D0" : "#065F46" },
                    ]}
                  >
                    {feedback.reply}
                  </Text>
                </View>
              ) : (
                <View
                  style={[styles.pendingBox, isDarkMode && darkStyles.boxBg]}
                >
                  <Ionicons
                    name="hourglass-outline"
                    size={20}
                    color={isDarkMode ? "#94A3B8" : TEXT_SECONDARY}
                    style={{ marginBottom: 8 }}
                  />
                  <Text
                    style={[
                      styles.pendingText,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    Your feedback is currently under review. Please check back
                    later for a response from our team.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Close Button */}
          <View style={[styles.footer, isDarkMode && darkStyles.borderRow]}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContainer: {
    width: "100%",
    maxHeight: Dimensions.get("window").height * 0.85,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingBottom: 16,
  },
  iconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  headerText: { flex: 1 },
  typeText: {
    fontSize: 18,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  dateText: { fontSize: 13, color: TEXT_SECONDARY, fontWeight: "500" },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  subjectText: { fontSize: 16, fontWeight: "600", color: TEXT_PRIMARY },
  messageBox: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  messageText: { fontSize: 14, color: TEXT_SECONDARY, lineHeight: 22 },
  attachmentScroll: { flexDirection: "row" },
  attachmentImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: "#E5E7EB",
  },
  replyBox: { padding: 16, borderRadius: 12, borderWidth: 1 },
  replyText: { fontSize: 14, lineHeight: 22, fontWeight: "500" },
  pendingBox: {
    backgroundColor: "#F3F4F6",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    alignItems: "center",
  },
  pendingText: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 20,
  },
  footer: { paddingTop: 16, borderTopWidth: 1, borderTopColor: BORDER_COLOR },
  closeButton: {
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  closeButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  borderRow: { borderBottomColor: "#334155", borderTopColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  boxBg: { backgroundColor: "#0F172A", borderColor: "#334155" },
  attachmentImage: { backgroundColor: "#334155" },
});
