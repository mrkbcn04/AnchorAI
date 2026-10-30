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

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FEF2F2";
const DENY_BUTTON_BG = "#F3F4F6";

interface DeleteNotificationNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName?: string;
}

export default function DeleteNotificationNotice({
  visible,
  onClose,
  onConfirm,
  itemName,
}: DeleteNotificationNoticeProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            isDarkMode && darkStyles.card,
            {
              opacity,
              transform: [
                {
                  scale: opacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.95, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.contentWrapper}>
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <Feather name="trash-2" size={28} color={APP_COLOR} />
            </View>
            <View style={styles.textContainer}>
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                Delete Notification?
              </Text>
              <Text
                style={[styles.message, isDarkMode && darkStyles.textSecondary]}
              >
                Are you sure you want to delete this notification? This action
                cannot be undone.
              </Text>
            </View>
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
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    width: "85%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: {
    alignItems: "center",
    gap: 20,
  },
  iconWrapper: {
    width: 56,
    height: 56,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: {
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
  },
  message: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
  },
  buttonGroup: {
    width: "100%",
    gap: 12,
    marginTop: 10,
  },
  primaryButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  secondaryButton: {
    width: "100%",
    backgroundColor: DENY_BUTTON_BG,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#4B5563",
    fontSize: 16,
    fontWeight: "600",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  secondaryButton: { backgroundColor: "#334155" },
});
