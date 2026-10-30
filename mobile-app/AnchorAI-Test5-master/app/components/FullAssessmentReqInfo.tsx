import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const { height } = Dimensions.get("window");
const APP_COLOR = "#DF475A";

interface FullAssessmentReqInfoProps {
  visible: boolean;
  onClose: () => void;
}

export default function FullAssessmentReqInfo({
  visible,
  onClose,
}: FullAssessmentReqInfoProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.savedModalContainer,
            isDarkMode && darkStyles.cardDark,
            { maxHeight: height * 0.75 },
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode && darkStyles.iconWrapperDark,
            ]}
          >
            <Ionicons name="information" size={32} color={APP_COLOR} />
          </View>

          <Text
            style={[styles.savedModalTitle, isDarkMode && darkStyles.textLight]}
          >
            About Full Assessment
          </Text>

          <ScrollView
            style={{ width: "100%" }}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View
              style={[styles.infoBox, isDarkMode && darkStyles.infoBoxDark]}
            >
              {[
                {
                  icon: "business",
                  title: "Structure Details",
                  text: "Specify the structure type, name, and total floors/rooms to contextualize your assessment.",
                },
                {
                  icon: "shield-checkmark",
                  title: "Assessment Focus",
                  text: "Choose between Structural or Fire/Electrical hazards to tailor the AI's analysis.",
                },
                {
                  icon: "camera",
                  title: "Photo Limit",
                  text: "Set a cap on the number of photos (max 50) to manage your assessment duration.",
                },
              ].map((item, index) => (
                <View key={index} style={styles.infoRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      isDarkMode && darkStyles.iconCircleDark,
                    ]}
                  >
                    <Ionicons
                      name={item.icon as any}
                      size={20}
                      color={APP_COLOR}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.infoTitle,
                        isDarkMode && darkStyles.textLight,
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.infoText,
                        isDarkMode && darkStyles.textMuted,
                      ]}
                    >
                      {item.text}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <Text style={[styles.noteText, isDarkMode && darkStyles.textMuted]}>
              <Text
                style={[styles.boldText, isDarkMode && darkStyles.textLight]}
              >
                Note:
              </Text>{" "}
              This process involves taking multiple photos mapped to specific
              rooms and floors. Please ensure accurate room counts.
            </Text>
          </ScrollView>

          <TouchableOpacity style={styles.gotItButton} onPress={onClose}>
            <Text style={styles.gotItButtonText}>Understood</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  savedModalContainer: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  savedModalIconWrapper: {
    width: 64,
    height: 64,
    backgroundColor: "#FFF1F2",
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -56,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 16,
    borderWidth: 4,
    borderColor: "white",
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 20,
  },
  infoBox: {
    width: "100%",
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  infoRow: { flexDirection: "row", marginBottom: 16 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 4,
  },
  infoText: { fontSize: 13, color: "#4B5563", lineHeight: 20 },
  noteText: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  boldText: { fontWeight: "bold", color: "#111827" },
  gotItButton: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24", borderColor: "#1E293B" },
  infoBoxDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  iconCircleDark: { backgroundColor: "#1E293B" },
});
