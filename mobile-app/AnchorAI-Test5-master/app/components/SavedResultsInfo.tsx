import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function SavedResultsInfo({ visible, onClose }: Props) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={[styles.box, isDarkMode && darkStyles.box]}>
          <View style={styles.header}>
            <Ionicons name="information-circle" size={28} color={APP_COLOR} />
            <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
              Page Information
            </Text>
          </View>

          <View style={styles.section}>
            <Text
              style={[styles.subtitle, isDarkMode && darkStyles.textPrimary]}
            >
              Categories
            </Text>
            <Text style={[styles.text, isDarkMode && darkStyles.textSecondary]}>
              Toggle between{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                Structural
              </Text>{" "}
              and{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                Fire/Electrical
              </Text>{" "}
              to filter your saved hazard assessments.
            </Text>
          </View>

          <View style={styles.section}>
            <Text
              style={[styles.subtitle, isDarkMode && darkStyles.textPrimary]}
            >
              Assessment Types
            </Text>
            <Text style={[styles.text, isDarkMode && darkStyles.textSecondary]}>
              •{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                Full Scan:
              </Text>{" "}
              Comprehensive scans containing multiple photos and room details.
              {"\n"}•{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                Quick Scan:
              </Text>{" "}
              Single-photo hazard detections.
            </Text>
          </View>

          <View style={styles.section}>
            <Text
              style={[styles.subtitle, isDarkMode && darkStyles.textPrimary]}
            >
              Managing Records
            </Text>
            <Text style={[styles.text, isDarkMode && darkStyles.textSecondary]}>
              Use the top-right menu to enter selection mode, or simply{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                press and hold
              </Text>{" "}
              any card for{" "}
              <Text style={[styles.bold, isDarkMode && darkStyles.textPrimary]}>
                1.5 seconds
              </Text>{" "}
              to select and delete items.
            </Text>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Got it!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  box: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
  },
  section: {
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 6,
  },
  text: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  bold: {
    fontWeight: "bold",
    color: "#111827",
  },
  closeBtn: {
    marginTop: 10,
    backgroundColor: APP_COLOR,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  closeBtnText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  box: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
