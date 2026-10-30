import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const SUCCESS_COLOR = "#22C55E";
const SUCCESS_BG = "#DCFCE7";

interface ChangeNameSuccessProps {
  visible: boolean;
  onClose: () => void;
}

const ChangeNameSuccess: React.FC<ChangeNameSuccessProps> = ({
  visible,
  onClose,
}) => {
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
            <Feather name="check" size={32} color={SUCCESS_COLOR} />
          </View>
          <Text
            style={[styles.modalTitle, isDarkMode && darkStyles.textPrimary]}
          >
            Success!
          </Text>
          <Text
            style={[
              styles.modalMessage,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Your full name has been successfully updated.
          </Text>
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Return to Profile</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ChangeNameSuccess;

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
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 15,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 22,
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  buttonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#064E3B" }, // Dark Green for success background
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
