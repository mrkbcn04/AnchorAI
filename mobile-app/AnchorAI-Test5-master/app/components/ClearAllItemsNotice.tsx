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
const ICON_BACKGROUND_COLOR = "#F3F4F6";
const DENY_BUTTON_BG = "#FEE2E2";

interface ClearAllItemsNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ClearAllItemsNotice({
  visible,
  onClose,
  onConfirm,
}: ClearAllItemsNoticeProps) {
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
              <Feather name="trash-2" size={24} color="#EF4444" />
            </View>
            <Text
              style={[styles.message, isDarkMode && darkStyles.textPrimary]}
            >
              Are you sure you want to clear{" "}
              <Text style={{ fontWeight: "bold" }}>ALL</Text> items in your bag?
            </Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onConfirm}
                style={[styles.button, { backgroundColor: APP_COLOR }]}
              >
                <Text style={styles.primaryButtonText}>Yes, Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onClose}
                style={[
                  styles.button,
                  isDarkMode
                    ? darkStyles.secondaryButton
                    : { backgroundColor: DENY_BUTTON_BG },
                ]}
              >
                <Text
                  style={[
                    styles.secondaryButtonText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  No, Keep them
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
    borderRadius: 16,
    padding: 32,
    width: "90%",
    maxWidth: 384,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: { alignItems: "center", textAlign: "center", gap: 24 },
  iconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  message: {
    fontSize: 16,
    color: "#374151",
    textAlign: "center",
    lineHeight: 24,
  },
  buttonGroup: { width: "100%", gap: 12 },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: { color: "white", fontWeight: "600", fontSize: 16 },
  secondaryButtonText: { color: APP_COLOR, fontWeight: "600", fontSize: 16 },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" }, // Warning red tint
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#F8FAFC" },
  secondaryButton: { backgroundColor: "#334155" },
});
