import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

interface CommunityPolicyModalProps {
  visible: boolean;
  onAcknowledge: (doNotShowAgain: boolean) => void;
  onCancel: () => void;
}

export default function CommunityPolicyModal({
  visible,
  onAcknowledge,
  onCancel,
}: CommunityPolicyModalProps) {
  const { isDarkMode } = useTheme();
  const [doNotShowAgain, setDoNotShowAgain] = useState(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.modalBox, isDarkMode && darkStyles.modalBox]}>
          <View style={styles.iconWrapper}>
            <Ionicons name="shield-checkmark" size={40} color="#DE4A5B" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Community Policy
          </Text>

          <Text style={[styles.subtitle, isDarkMode && darkStyles.textMuted]}>
            Before entering the Community Updates, you must accept our community
            standards. By continuing, you agree that:
          </Text>

          <View style={styles.rulesContainer}>
            <Text style={[styles.ruleText, isDarkMode && darkStyles.textMuted]}>
              • All posts and comments must remain respectful, formal, and free
              of harassment or derogatory remarks.
            </Text>
            <Text style={[styles.ruleText, isDarkMode && darkStyles.textMuted]}>
              • The use of explicit, vulgar, or offensive language is strictly
              prohibited.
            </Text>
            <Text style={[styles.ruleText, isDarkMode && darkStyles.textMuted]}>
              • Violations grant AnchorAI administrators the authority to
              immediately remove content or restrict accounts.
            </Text>
          </View>

          {/* Do Not Show Again Checkbox */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setDoNotShowAgain(!doNotShowAgain)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={doNotShowAgain ? "checkbox" : "square-outline"}
              size={22}
              color={
                doNotShowAgain ? "#DE4A5B" : isDarkMode ? "#64748B" : "#94A3B8"
              }
            />
            <Text
              style={[styles.checkboxText, isDarkMode && darkStyles.textMuted]}
            >
              Do not show again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => onAcknowledge(doNotShowAgain)}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>I Agree</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onCancel}
            activeOpacity={0.6}
          >
            <Text
              style={[
                styles.secondaryButtonText,
                isDarkMode && darkStyles.textMuted,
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
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalBox: {
    backgroundColor: "#FFFFFF",
    width: "100%",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  iconWrapper: {
    marginBottom: 16,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FFF0F1",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 14,
  },
  rulesContainer: {
    width: "100%",
    marginBottom: 10,
  },
  ruleText: {
    fontSize: 12.5,
    color: "#475569",
    lineHeight: 18,
    marginBottom: 8,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 16,
    marginLeft: 4,
  },
  checkboxText: {
    fontSize: 14,
    color: "#475569",
    marginLeft: 8,
  },
  primaryButton: {
    backgroundColor: "#DE4A5B",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
    marginBottom: 8,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 15,
    fontWeight: "bold",
  },
  secondaryButton: {
    paddingVertical: 10,
    width: "100%",
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#64748B",
    fontSize: 15,
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  modalBox: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
});
