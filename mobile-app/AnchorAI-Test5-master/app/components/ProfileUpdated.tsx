import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const WARNING_COLOR = "#22C55E";

interface ProfileUpdatedProps {
  visible: boolean;
  onClose: () => void;
}

const ProfileUpdated: React.FC<ProfileUpdatedProps> = ({
  visible,
  onClose,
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
              isDarkMode && darkStyles.iconContainerDark,
            ]}
          >
            <Feather name="check" size={32} color={WARNING_COLOR} />
          </View>
          <Text
            style={[
              styles.successModalTitle,
              isDarkMode && darkStyles.textLight,
            ]}
          >
            Success!
          </Text>
          <Text
            style={[
              styles.successModalMessage,
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            Profile updated successfully!
          </Text>
          <TouchableOpacity style={styles.successModalButton} onPress={onClose}>
            <Text style={styles.successModalButtonText}>Okay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ProfileUpdated;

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
    backgroundColor: "#DCFCE7",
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
  iconContainerDark: { backgroundColor: "#064E3B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
});
