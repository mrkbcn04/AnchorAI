import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const WARNING_COLOR = "#F59E0B";

interface LinkedEmailProps {
  visible: boolean;
  onClose: () => void;
}

const LinkedEmail: React.FC<LinkedEmailProps> = ({ visible, onClose }) => {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  const handlePress = () => {
    onClose();
    router.back();
  };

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
            <Feather name="alert-circle" size={32} color={WARNING_COLOR} />
          </View>

          <Text style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}>
            Sign in with Google
          </Text>
          <Text
            style={[styles.modalMessage, isDarkMode && darkStyles.textMuted]}
          >
            This email is linked to a Google Account. Please go back and sign in
            with Google.
          </Text>

          <TouchableOpacity style={styles.modalButton} onPress={handlePress}>
            <Text style={styles.modalButtonText}>Okay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default LinkedEmail;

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
    backgroundColor: "#FEF3C7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 10,
    textAlign: "center",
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
  modalButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  modalContentDark: { backgroundColor: "#1E293B" },
  iconContainerDark: { backgroundColor: "#45270A" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
});
