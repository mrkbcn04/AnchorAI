import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const WARNING_COLOR = "#F59E0B";

interface SavedResultsLimitModalProps {
  visible: boolean;
  onClose: () => void;
  attemptedCount: number;
  limit: number;
}

export default function SavedResultsLimitModal({
  visible,
  onClose,
  attemptedCount,
  limit,
}: SavedResultsLimitModalProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <View
            style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
          >
            <Ionicons name="warning" size={48} color={WARNING_COLOR} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Storage Limit Exceeded
          </Text>

          <View style={[styles.divider, { backgroundColor: WARNING_COLOR }]} />

          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            Restoring {attemptedCount > 1 ? "these items" : "this item"} would
            exceed the limit of{" "}
            <Text
              style={[
                { fontWeight: "bold", color: "#374151" },
                isDarkMode && darkStyles.boldText,
              ]}
            >
              {limit} saved results
            </Text>
            .{"\n\n"}
            Please delete some active results first before restoring.
          </Text>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Got it</Text>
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
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FEF3C7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
    textAlign: "center",
    marginBottom: 12,
  },
  divider: { width: 48, height: 4, borderRadius: 2, marginBottom: 20 },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 24,
  },
  buttonGroup: { width: "100%" },
  primaryButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3D2E15" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
  boldText: { color: "#F8FAFC" },
});
