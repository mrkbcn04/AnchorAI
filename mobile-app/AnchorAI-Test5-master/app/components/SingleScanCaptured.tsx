import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface SingleScanCapturedProps {
  visible: boolean;
  onClose: () => void;
}

export default function SingleScanCaptured({
  visible,
  onClose,
}: SingleScanCapturedProps) {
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
            Capture Success!
          </Text>

          <Text
            style={[
              styles.modalMessage,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Image successfully captured.
            {"\n"}
            Tap the{" "}
            <Text style={{ fontWeight: "bold", color: APP_COLOR }}>
              Result Button
            </Text>{" "}
            to view the analysis.
          </Text>

          <TouchableOpacity
            style={[styles.okayButton, isDarkMode && darkStyles.cancelButton]}
            onPress={onClose}
          >
            <Text
              style={[
                styles.okayButtonText,
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              Okay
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
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    fontFamily: "Gabarito",
  },
  modalMessage: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 25,
    fontFamily: "Gabarito",
  },
  okayButton: {
    backgroundColor: "#F0F0F0",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  okayButtonText: {
    color: "#333",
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
  cancelButton: { backgroundColor: "#334155" },
});
