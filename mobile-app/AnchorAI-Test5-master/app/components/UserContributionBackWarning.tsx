import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface UserContributionBackWarningProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function UserContributionBackWarning({
  visible,
  onClose,
  onConfirm,
}: UserContributionBackWarningProps) {
  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Ionicons name="warning-outline" size={44} color="#F59E0B" />
          </View>

          <Text style={styles.title}>Exit Contribution?</Text>
          <Text style={styles.message}>
            Are you sure you want to exit? Photos you haven't submitted yet will
            be lost.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.stayButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.stayButtonText}>Stay</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.exitButton}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.exitButtonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#1A1A1A",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    width: "100%",
    maxWidth: 340,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.2)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    color: "#AAA",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 4,
  },
  buttonRow: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  stayButton: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  stayButtonText: {
    color: "#DDD",
    fontSize: 15,
    fontWeight: "600",
  },
  exitButton: {
    flex: 1,
    backgroundColor: "#EF4444",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  exitButtonText: {
    color: "white",
    fontSize: 15,
    fontWeight: "bold",
  },
});
