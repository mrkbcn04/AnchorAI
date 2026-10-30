import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface FullAssessmentEmptyGalleryProps {
  visible: boolean;
  onClose: () => void;
}

export default function FullAssessmentEmptyGallery({
  visible,
  onClose,
}: FullAssessmentEmptyGalleryProps) {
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
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons
              name="images-outline"
              size={44}
              color={isDarkMode ? "#64748B" : "#6B7280"}
            />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            No Photos Yet
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            Please capture at least one photo of the structure before opening
            the album.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalContainer: {
    width: "80%",
    maxWidth: 340,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 30,
    alignItems: "center",
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  button: {
    width: "100%",
    backgroundColor: "#DF475A",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
