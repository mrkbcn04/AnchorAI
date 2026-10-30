import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const APP_COLOR = "#DF475A";

interface UserContributionAnalyzeInvalidModalProps {
  visible: boolean;
  title?: string; // new
  message?: string; // new: overrides the default text
  buttonText?: string; // new
  reason?: string | null;
  onClose: () => void;
}

export default function UserContributionAnalyzeInvalidModal({
  visible,
  reason,
  title,
  message,
  buttonText,
  onClose,
}: UserContributionAnalyzeInvalidModalProps) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Ionicons name="alert-circle-outline" size={44} color="#FF6B6B" />
          </View>

          <Text style={styles.title}>{title ?? "Analysis Failed"}</Text>
          <Text style={styles.message}>
            {message ??
              (reason === "Server or Network Error"
                ? "We couldn't reach the analysis server. Please check your internet connection and tap Retry."
                : reason && reason !== "Undefined"
                  ? `This photo was rejected. Please review the image and recapture a clearer photo.`
                  : `This photo does not appear to contain clear structural or electrical hazards based on the selected details. Please review the image or edit its classification details to try again.`)}
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>{buttonText ?? "Got it"}</Text>
          </TouchableOpacity>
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
    borderColor: "rgba(255, 107, 107, 0.2)",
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
    backgroundColor: "rgba(255, 107, 107, 0.15)",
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
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 22,
  },
  button: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
