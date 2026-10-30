import React from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";

interface IncorrectPasswordModalProps {
  visible: boolean;
  onClose: () => void;
  onForgotPassword?: () => void;
}

const IncorrectPasswordModal: React.FC<IncorrectPasswordModalProps> = ({
  visible,
  onClose,
  onForgotPassword,
}) => {
  const { isDarkMode } = useTheme(); // ✅ Added hook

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
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainerDark,
            ]}
          >
            <Ionicons name="lock-closed" size={48} color={APP_COLOR} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Incorrect Password
          </Text>
          <View
            style={[styles.divider, isDarkMode && darkStyles.dividerDark]}
          />

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            The password you entered does not match your account. Please try
            again.
          </Text>

          <View style={[styles.hintBox, isDarkMode && darkStyles.hintBoxDark]}>
            <Text
              style={[styles.hintText, isDarkMode && darkStyles.hintTextDark]}
            >
              Ensure your Caps Lock is off and there are no extra spaces.
            </Text>
          </View>

          <TouchableOpacity style={styles.retryButton} onPress={onClose}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>

          {onForgotPassword && (
            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={onForgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    width: "90%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFF1F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FECDD3",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 12,
    textAlign: "center",
  },
  divider: {
    width: "100%",
    height: 1,
    backgroundColor: "#F3F4F6",
    marginBottom: 16,
  },
  message: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  hintBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFF0F1",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FECDD3",
    padding: 12,
    marginBottom: 24,
    width: "100%",
  },
  hintText: { flex: 1, fontSize: 12, color: "#9B1C1C", lineHeight: 18 },
  retryButton: {
    backgroundColor: APP_COLOR,
    paddingVertical: 13,
    borderRadius: 25,
    width: "100%",
    alignItems: "center",
    marginBottom: 12,
  },
  retryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold" },
  forgotPasswordButton: {
    paddingVertical: 10,
    width: "100%",
    alignItems: "center",
  },
  forgotPasswordText: { color: APP_COLOR, fontSize: 14, fontWeight: "600" },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconContainerDark: { backgroundColor: "#3F1D24", borderColor: "#7F1D1D" },
  hintBoxDark: { backgroundColor: "#451A1E", borderColor: "#7F1D1D" },
  hintTextDark: { color: "#FECDD3" },
  dividerDark: { backgroundColor: "#334155" },
});

export default IncorrectPasswordModal;
