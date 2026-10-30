import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface ExitGuestModeProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ExitGuestMode({
  visible,
  onCancel,
  onConfirm,
}: ExitGuestModeProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <MaterialCommunityIcons
            name="logout"
            size={40}
            color="#DE4A5B"
            style={styles.icon}
          />
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Exit Guest Mode?
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            Are you sure you want to exit guest mode? You will be returned to
            the main screen.
          </Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButton,
              ]}
              onPress={onCancel}
            >
              <Text
                style={[
                  styles.cancelText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.confirmButton]}
              onPress={onConfirm}
            >
              <Text style={styles.confirmText}>Exit</Text>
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
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContainer: {
    width: "80%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  icon: { marginBottom: 15 },
  title: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  message: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 25,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 5,
  },
  cancelButton: { backgroundColor: "#F0F0F0" },
  confirmButton: { backgroundColor: "#C53646" },
  cancelText: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#555",
  },
  confirmText: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFF",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  cancelButton: { backgroundColor: "#334155" },
});
