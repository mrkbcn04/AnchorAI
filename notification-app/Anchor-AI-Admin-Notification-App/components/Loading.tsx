import React from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../context/ThemeContext"; // Adjust path if necessary

interface LoadingProps {
  visible: boolean;
  message?: string;
  // Set true for screens that never apply dark mode (e.g. the login screen),
  // so the modal doesn't inherit a dark-mode setting toggled elsewhere in the app.
  forceLight?: boolean;
}

export default function Loading({
  visible,
  message = "Please wait...",
  forceLight = false,
}: LoadingProps) {
  const { isDarkMode } = useTheme();
  const applyDark = isDarkMode && !forceLight;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, applyDark && darkStyles.card]}>
          <ActivityIndicator size="large" color="#C1374A" />
          <Text style={[styles.message, applyDark && darkStyles.message]}>
            {message}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 36,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  message: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
  },
});

const darkStyles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
  },
  message: {
    color: "#F8FAFC",
  },
});
