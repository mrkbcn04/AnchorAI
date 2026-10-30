import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FEF2F2";
const DENY_BUTTON_BG = "#F3F4F6";

interface FullAssessmentDeleteNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function FullAssessmentDeleteNotice({
  visible,
  onClose,
  onConfirm,
}: FullAssessmentDeleteNoticeProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const { isDarkMode } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, isDarkMode && darkStyles.card]}>
          <View style={styles.contentWrapper}>
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <Feather name="trash-2" size={32} color="#EF4444" />
            </View>
            <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
              Delete Photo?
            </Text>
            <Text
              style={[styles.message, isDarkMode && darkStyles.textSecondary]}
            >
              Are you sure you want to delete this captured image?
            </Text>

            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={onConfirm}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Yes, Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={[
                  styles.secondaryButton,
                  isDarkMode && darkStyles.secondaryButton,
                ]}
              >
                <Text
                  style={[
                    styles.secondaryButtonText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    width: "85%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: { alignItems: "center", gap: 20 },
  iconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  buttonGroup: { width: "100%", gap: 12 },
  primaryButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
  secondaryButton: {
    width: "100%",
    backgroundColor: DENY_BUTTON_BG,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#4B5563", fontSize: 16, fontWeight: "600" },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  secondaryButton: { backgroundColor: "#334155" },
});
