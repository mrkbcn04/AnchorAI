import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useTheme } from "../../context/ThemeContext";

interface MapServerErrorModalProps {
  visible: boolean;
  onClose: () => void;
  onRetry?: () => void; // optional — shows a second "Try Again" button if provided
}

export default function MapServerErrorModal({
  visible,
  onClose,
  onRetry,
}: MapServerErrorModalProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.savedModalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
            ]}
          >
            <Ionicons name="cloud-offline" size={26} color="#C44D56" />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Connection Problem
          </Text>

          <Text
            style={[styles.messageText, isDarkMode && darkStyles.textSecondary]}
          >
            Failed to reach map servers. Please check your connection and try
            again.
          </Text>

          {onRetry ? (
            <>
              <TouchableOpacity
                style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
                onPress={onRetry}
              >
                <Ionicons
                  name="refresh"
                  size={18}
                  color="#FFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.gotItButtonText}>Try Again</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dismissButton}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dismissButtonText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  Dismiss
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
              onPress={onClose}
            >
              <Text style={styles.gotItButtonText}>OK</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  savedModalContainer: {
    width: "85%",
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  savedModalIconWrapper: {
    width: 50,
    height: 50,
    backgroundColor: "#FFF",
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -40,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 10,
  },
  savedModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#666",
    textAlign: "center",
    marginBottom: 18,
  },
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  gotItButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  dismissButton: {
    paddingVertical: 10,
    marginTop: 6,
  },
  dismissButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#888",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
