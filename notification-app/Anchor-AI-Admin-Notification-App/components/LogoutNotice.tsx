import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext"; // Adjust path if necessary

interface LogoutNoticeProps {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function LogoutNotice({
  visible,
  onConfirm,
  onCancel,
}: LogoutNoticeProps) {
  const { isDarkMode } = useTheme();
  const [confirming, setConfirming] = useState(false);

  const handleConfirmPress = () => {
    setConfirming(true);
    onConfirm();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <View style={styles.iconWrapper}>
            <Ionicons name="log-out-outline" size={32} color="#FFFFFF" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Log out?
          </Text>
          <Text style={[styles.message, isDarkMode && darkStyles.message]}>
            You'll need to sign in again to access the admin dashboard.
          </Text>

          <TouchableOpacity
            style={[
              styles.confirmButton,
              confirming && styles.confirmButtonDisabled,
            ]}
            activeOpacity={0.85}
            onPress={handleConfirmPress}
            disabled={confirming}
          >
            <Text style={styles.confirmButtonText}>
              {confirming ? "Logging Out..." : "Log Out"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            activeOpacity={0.7}
            onPress={onCancel}
            disabled={confirming}
          >
            <Text
              style={[
                styles.cancelButtonText,
                isDarkMode && darkStyles.cancelButtonText,
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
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
    paddingHorizontal: 32,
  },
  card: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  confirmButton: {
    width: "100%",
    backgroundColor: "#EF4444",
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmButtonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  cancelButton: {
    paddingVertical: 8,
  },
  cancelButtonText: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
  },
  title: {
    color: "#F8FAFC",
  },
  message: {
    color: "#94A3B8",
  },
  cancelButtonText: {
    color: "#64748B",
  },
});
