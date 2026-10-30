import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface ConfirmEditPromptProps {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmEditPrompt({
  visible,
  onConfirm,
  onCancel,
}: ConfirmEditPromptProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.savedModalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode && darkStyles.iconWrapper,
            ]}
          >
            <Ionicons name="create" size={35} color="#4A90E2" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Edit Location Name?
          </Text>
          <Text
            style={[
              styles.confirmEditDescription,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            This will only let you rename your custom starting point. The pin
            position on the map will stay the same.
          </Text>

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#4A90E2" }]}
            onPress={onConfirm}
          >
            <Ionicons
              name="pencil"
              size={20}
              color="#FFF"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.gotItButtonText}>Yes, Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.editNameButton,
              isDarkMode && darkStyles.cancelButton,
            ]}
            onPress={onCancel}
          >
            <Text
              style={[
                styles.editNameText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  savedModalContainer: {
    width: "85%",
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  savedModalIconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: "#FFF",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -50,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 15,
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  confirmEditDescription: {
    textAlign: "center",
    color: "#666",
    fontSize: 14,
    marginBottom: 24,
    lineHeight: 20,
  },
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 10,
  },
  gotItButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  editNameButton: {
    width: "100%",
    backgroundColor: "#F0F0F0",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  editNameText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "bold",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#0F172A" }, // Darker blue-slate for the icon wrapper
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  cancelButton: { backgroundColor: "#334155" },
});
