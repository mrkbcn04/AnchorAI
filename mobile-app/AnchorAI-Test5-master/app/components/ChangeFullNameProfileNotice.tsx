import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const PRIMARY_TEXT = "#1F2937";
const SECONDARY_TEXT = "#6B7280";

interface ChangeFullNameProfileNoticeProps {
  visible: boolean;
  onClose: () => void;
  onProceed: () => void;
}

const ChangeFullNameProfileNotice: React.FC<
  ChangeFullNameProfileNoticeProps
> = ({ visible, onClose, onProceed }) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[styles.modalContent, isDarkMode && darkStyles.modalContent]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Feather name="edit-3" size={32} color={APP_COLOR} />
          </View>
          <Text
            style={[styles.modalTitle, isDarkMode && darkStyles.textPrimary]}
          >
            Update Full Name
          </Text>
          <Text
            style={[
              styles.modalMessage,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Do you want to proceed to the Name Change page to update your
            personal details?
          </Text>
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButton,
              ]}
              onPress={onClose}
            >
              <Text
                style={[
                  styles.cancelButtonText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.proceedButton]}
              onPress={onProceed}
            >
              <Text style={styles.proceedButtonText}>Proceed</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ChangeFullNameProfileNotice;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    width: "90%",
    maxWidth: 340,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFE4E6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: PRIMARY_TEXT,
    marginBottom: 10,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 14,
    color: SECONDARY_TEXT,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  buttonContainer: { flexDirection: "row", gap: 12, width: "100%" },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: { backgroundColor: "#F3F4F6" },
  proceedButton: { backgroundColor: APP_COLOR },
  cancelButtonText: { color: "#4B5563", fontSize: 16, fontWeight: "600" },
  proceedButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  cancelButton: { backgroundColor: "#334155" },
});
