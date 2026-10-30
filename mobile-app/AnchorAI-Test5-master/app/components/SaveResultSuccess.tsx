import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface SaveResultSuccessProps {
  visible: boolean;
  onClose: () => void;
  onViewResults: () => void;
  onKeepScanning: () => void;
}

export default function SaveResultSuccess({
  visible,
  onClose,
  onViewResults,
  onKeepScanning,
}: SaveResultSuccessProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <Ionicons
            name="checkmark-circle"
            size={60}
            color={APP_COLOR}
            style={{ marginBottom: 15 }}
          />

          <Text
            style={[styles.modalTitle, isDarkMode && darkStyles.textPrimary]}
          >
            Saved Successfully!
          </Text>

          <Text
            style={[
              styles.modalMessage,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Your assessment result has been securely saved. You can view it
            anytime in your saved results.
          </Text>

          <TouchableOpacity style={styles.viewButton} onPress={onViewResults}>
            <Text style={styles.viewButtonText}>See Saved Results</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.closeButton, isDarkMode && darkStyles.closeButton]}
            onPress={onKeepScanning}
          >
            <Text
              style={[
                styles.closeButtonText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Keep Scanning
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    width: "85%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    fontFamily: "Gabarito",
  },
  modalMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 25,
    fontFamily: "Gabarito",
  },
  viewButton: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  viewButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: "Gabarito",
  },
  closeButton: {
    backgroundColor: "#F0F0F0",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  closeButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: "Gabarito",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  closeButton: { backgroundColor: "#334155" },
});
