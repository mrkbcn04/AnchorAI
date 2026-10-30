import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import { Feather } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#F3F4F6";
const DENY_BUTTON_BG = "#FEE2E2";

interface DeleteItemNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemName: string | undefined;
}

const DeleteItemNotice: React.FC<DeleteItemNoticeProps> = ({
  visible,
  onClose,
  onConfirm,
  itemName,
}) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  // Animation State
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: visible ? 200 : 150,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="none">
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
              Move <Text style={{ fontWeight: "bold" }}>{itemName}</Text> to
              trash? It will be deleted after 30 days.
            </Text>

            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={onConfirm}
                style={[styles.button, { backgroundColor: APP_COLOR }]}
              >
                <Text style={styles.primaryButtonText}>Move to Trash</Text>
              </TouchableOpacity>

              <TouchableOpacity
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
                  No, Keep it
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

export default DeleteItemNotice;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 32,
    width: "90%",
  },
  contentWrapper: {
    alignItems: "center",
    gap: 24,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  message: {
    fontSize: 16,
    color: "#374151",
    textAlign: "center",
    lineHeight: 24,
  },
  buttonGroup: {
    width: "100%",
    gap: 12,
  },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  secondaryButtonText: {
    color: APP_COLOR,
    fontWeight: "600",
    fontSize: 16,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  secondaryButton: { backgroundColor: "#334155" },
  textSecondary: { color: "#F8FAFC" },
});
