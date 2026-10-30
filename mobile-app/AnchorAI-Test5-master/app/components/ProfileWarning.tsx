import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const ERROR_COLOR = "#F59E0B";
const ERROR_BG = "#FEF3C7";

interface ProfileWarningProps {
  visible: boolean;
  onClose: () => void;
  message: string;
}

const ProfileWarning: React.FC<ProfileWarningProps> = ({
  visible,
  onClose,
  message,
}) => {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.successModalOverlay}>
        <View
          style={[
            styles.successModalContent,
            isDarkMode && darkStyles.modalContentDark,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode
                ? darkStyles.iconContainerDark
                : { backgroundColor: ERROR_BG },
            ]}
          >
            <Feather name="alert-circle" size={32} color={ERROR_COLOR} />
          </View>
          <Text
            style={[
              styles.successModalTitle,
              isDarkMode && darkStyles.textLight,
            ]}
          >
            Attention
          </Text>
          <Text
            style={[
              styles.successModalMessage,
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            {message}
          </Text>
          <TouchableOpacity
            style={[styles.successModalButton, { backgroundColor: APP_COLOR }]}
            onPress={onClose}
          >
            <Text style={styles.successModalButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ProfileWarning;

const styles = StyleSheet.create({
  successModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  successModalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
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
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  successModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 10,
  },
  successModalMessage: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
  },
  successModalButton: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  successModalButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContentDark: { backgroundColor: "#1E293B" },
  iconContainerDark: { backgroundColor: "#45270A" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
});
