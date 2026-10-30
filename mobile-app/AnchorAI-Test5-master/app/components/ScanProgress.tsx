import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

type ScanProgressProps = {
  visible: boolean;
  status: "idle" | "loading" | "success";
  loadingText?: string;
  successText?: string;
};

export default function ScanProgress({
  visible,
  status,
  loadingText = "Processing...",
  successText = "Complete!",
}: ScanProgressProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  if (!visible || status === "idle") return null;

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          {status === "loading" ? (
            <>
              <ActivityIndicator size="large" color="#DF475A" />
              <Text
                style={[
                  styles.progressText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {loadingText}
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={54} color="#10B981" />
              <Text
                style={[
                  styles.successText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {successText}
              </Text>
            </>
          )}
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
    zIndex: 1000,
  },
  modalContainer: {
    width: 220,
    backgroundColor: "white",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 10,
  },
  progressText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  successText: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: "bold",
    color: "#10B981",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
});
