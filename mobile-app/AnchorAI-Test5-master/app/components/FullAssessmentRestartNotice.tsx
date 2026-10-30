import { MaterialCommunityIcons } from "@expo/vector-icons";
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
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FEF2F2";
const CANCEL_BUTTON_BG = "#F3F4F6";

interface FullAssessmentRestartNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
}

export default function FullAssessmentRestartNotice({
  visible,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
}: FullAssessmentRestartNoticeProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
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
      opacity.setValue(0);
      scale.setValue(0.95);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            isDarkMode && darkStyles.cardDark,
            { opacity, transform: [{ scale }] },
          ]}
        >
          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.iconWrapper,
                isDarkMode && darkStyles.iconWrapperDark,
              ]}
            >
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={36}
                color={APP_COLOR}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
                {title || "Restart Assessment?"}
              </Text>
              <Text
                style={[styles.message, isDarkMode && darkStyles.textMuted]}
              >
                {message ||
                  "Are you sure you want to restart? All your captured photos and progress will be lost."}
              </Text>
            </View>
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={styles.confirmButton}
                onPress={onConfirm}
              >
                <Text style={styles.confirmText}>
                  {confirmText || "Yes, Restart"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  isDarkMode && darkStyles.cancelButtonDark,
                ]}
                onPress={onClose}
              >
                <Text
                  style={[
                    styles.cancelText,
                    isDarkMode && darkStyles.textLight,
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
    width: 64,
    height: 64,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: { alignItems: "center", gap: 8 },
  title: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  buttonGroup: { width: "100%", gap: 12 },
  confirmButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: APP_COLOR,
  },
  confirmText: { color: "white", fontSize: 16, fontWeight: "bold" },
  cancelButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CANCEL_BUTTON_BG,
  },
  cancelText: { color: "#4B5563", fontSize: 16, fontWeight: "600" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});
