import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const SUCCESS_BG = "#DCFCE7";
const SUCCESS_ICON = "#22C55E";

interface ProfilePictureUpdatedProps {
  visible: boolean;
  onClose: () => void;
}

const ProfilePictureUpdated: React.FC<ProfilePictureUpdatedProps> = ({
  visible,
  onClose,
}) => {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            isDarkMode && darkStyles.modalContentDark,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainerDark,
            ]}
          >
            <Ionicons name="camera" size={32} color={SUCCESS_ICON} />
            <View
              style={[
                styles.checkBadge,
                isDarkMode && darkStyles.checkBadgeDark,
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={SUCCESS_ICON}
              />
            </View>
          </View>

          <Text style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}>
            Photo Updated!
          </Text>

          <Text
            style={[styles.modalMessage, isDarkMode && darkStyles.textMuted]}
          >
            Your profile picture has been successfully updated.
          </Text>

          <TouchableOpacity style={styles.modalButton} onPress={onClose}>
            <Text style={styles.modalButtonText}>Okay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ProfilePictureUpdated;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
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
    backgroundColor: SUCCESS_BG,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    position: "relative",
  },
  checkBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: "white",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "white",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  modalButton: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  modalButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContentDark: { backgroundColor: "#1E293B" },
  iconContainerDark: { backgroundColor: "#064E3B" },
  checkBadgeDark: { backgroundColor: "#1E293B", borderColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
});
