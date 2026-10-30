import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

interface CommunityOfflineQueueModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

export default function CommunityOfflineQueueModal({
  visible,
  onClose,
  title = "Offline Mode",
  message = "You are currently offline or the server is unreachable. Your post has been queued and will be submitted for admin review automatically when you reconnect.",
}: CommunityOfflineQueueModalProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.modalCard, isDarkMode && darkStyles.modalCard]}>
          <View style={styles.iconContainer}>
            <Ionicons name="cloud-offline" size={36} color="#FFF" />
          </View>
          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            {title}
          </Text>
          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            {message}
          </Text>

          <TouchableOpacity
            style={styles.confirmButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.confirmButtonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#64748B",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    fontFamily: "Gabarito",
    fontSize: 15,
    color: "#475569",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  confirmButton: {
    backgroundColor: "#0F172A",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    width: "100%",
    alignItems: "center",
  },
  confirmButtonText: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
});

const darkStyles = StyleSheet.create({
  modalCard: {
    backgroundColor: "#1E293B",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
});
