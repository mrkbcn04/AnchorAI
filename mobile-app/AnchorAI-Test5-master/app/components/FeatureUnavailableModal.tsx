import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

interface FeatureUnavailableModalProps {
  visible: boolean;
  onClose: () => void;
}

const APP_COLOR = "#DE4A5B";

export default function FeatureUnavailableModal({
  visible,
  onClose,
}: FeatureUnavailableModalProps) {
  const { isDarkMode } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          {/* Icon Header */}
          <View
            style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
          >
            <Ionicons name="construct-outline" size={48} color={APP_COLOR} />
          </View>

          {/* Title */}
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Feature Unavailable
          </Text>

          {/* Decorative line */}
          <View style={styles.divider} />

          {/* Message Body */}
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            The donation feature is currently unavailable while we make
            improvements. Please check back later!
          </Text>

          {/* Close Button */}
          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Okay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  divider: {
    width: 48,
    height: 4,
    backgroundColor: APP_COLOR,
    borderRadius: 2,
    marginBottom: 20,
  },
  title: {
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    fontFamily: "Gabarito",
    fontSize: 15,
    lineHeight: 22,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 24,
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
  },
});

const darkStyles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
  },
  iconWrapper: {
    backgroundColor: "#3B1219",
  },
  textPrimary: {
    color: "#F8FAFC",
  },
  textSecondary: {
    color: "#94A3B8",
  },
});
