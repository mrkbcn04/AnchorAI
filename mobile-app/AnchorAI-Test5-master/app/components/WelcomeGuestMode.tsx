import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#C53646";

interface WelcomeGuestModeProps {
  visible: boolean;
  onClose: () => void;
}

export default function WelcomeGuestMode({
  visible,
  onClose,
}: WelcomeGuestModeProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons
              name="close"
              size={24}
              color={isDarkMode ? "#94A3B8" : "#999"}
            />
          </TouchableOpacity>

          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons
              name="person-circle-outline"
              size={56}
              color={APP_COLOR}
            />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Welcome to Guest Mode
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            You're currently exploring with limited feature access. To unlock
            the full experience and access all tools, please register or log in
            to your account.
          </Text>

          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Got It</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
    marginBottom: 80,
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    padding: 4,
  },
  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#FFF1F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 12,
    textAlign: "center",
    fontFamily: "Gabarito",
  },
  message: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
    fontFamily: "Gabarito",
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
    fontFamily: "Gabarito",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
