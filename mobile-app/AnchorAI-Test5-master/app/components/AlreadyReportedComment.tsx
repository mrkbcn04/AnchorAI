import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface AlreadyReportedCommentProps {
  visible: boolean;
  onClose: () => void;
}

export default function AlreadyReportedComment({
  visible,
  onClose,
}: AlreadyReportedCommentProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalView, isDarkMode && darkStyles.modalView]}>
          <View
            style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
          >
            <Ionicons name="information-circle" size={42} color="#007BFF" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Report Already Submitted
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            We appreciate your vigilance. However, our records indicate that you
            have already filed a report for this comment. Please be assured that
            our moderation team is actively reviewing the matter.
          </Text>

          <Pressable
            style={[styles.button, isDarkMode && darkStyles.buttonDark]}
            onPress={onClose}
          >
            <Text style={styles.buttonText}>Acknowledge</Text>
          </Pressable>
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
  },
  modalView: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  iconWrapper: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F0F7FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 10,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 25,
  },
  button: {
    backgroundColor: "#007BFF",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 30,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});

const darkStyles = StyleSheet.create({
  modalView: {
    backgroundColor: "#1E293B",
  },
  iconWrapper: {
    backgroundColor: "#0F172A",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
  buttonDark: {
    backgroundColor: "#3B82F6",
  },
});
