import React from "react";
import { View, Text, StyleSheet, Modal, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

interface SessionRestoredModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function SessionRestoredModal({
  visible,
  onClose,
}: SessionRestoredModalProps) {
  const APP_COLOR = "#DE4A5B";
  const SUCCESS_COLOR = "#10B981"; // Emerald green for success
  const { isDarkMode } = useTheme();

  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <Ionicons
            name="checkmark-circle-outline"
            size={60}
            color={SUCCESS_COLOR}
            style={styles.icon}
          />

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Success!
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            Your session has been successfully restored on this device.
          </Text>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: APP_COLOR }]}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonTextPrimary}>OK</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "bold",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontFamily: "Gabarito",
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
  },
  buttonTextPrimary: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFF",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: {
    backgroundColor: "#1E293B",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
});
