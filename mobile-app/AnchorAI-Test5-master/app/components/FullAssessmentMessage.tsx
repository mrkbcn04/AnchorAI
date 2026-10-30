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

const PRIMARY_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FFF1F2";
const TEXT_COLOR = "#1F2937";

interface FullAssessmentMessageProps {
  isVisible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function FullAssessmentMessage({
  isVisible,
  onConfirm,
  onCancel,
}: FullAssessmentMessageProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={isVisible}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.card, isDarkMode && darkStyles.cardDark, { opacity }]}
        >
          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.iconWrapper,
                isDarkMode && darkStyles.iconWrapperDark,
              ]}
            >
              <MaterialCommunityIcons
                name="home-search"
                size={32}
                color={PRIMARY_COLOR}
              />
            </View>
            <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
              Full Hazard Assessment
            </Text>
            <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
              This mode allows you to conduct a comprehensive structural or
              fire/electrical assessment. You can take up to 50 photos covering
              multiple floors and rooms.
            </Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={[styles.button, styles.confirmButton]}
                onPress={onConfirm}
              >
                <Text style={styles.confirmButtonText}>Continue</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.cancelButton,
                  isDarkMode && darkStyles.cancelButtonDark,
                ]}
                onPress={onCancel}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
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
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 32,
    width: "85%",
    maxWidth: 360,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  contentWrapper: {
    alignItems: "center",
    width: "100%",
  },
  iconWrapper: {
    width: 64,
    height: 64,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECDD3",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: TEXT_COLOR,
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  buttonGroup: {
    width: "100%",
    gap: 12,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButton: {
    backgroundColor: PRIMARY_COLOR,
  },
  confirmButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
  },
  cancelButtonText: {
    color: "#4B5563",
    fontSize: 16,
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24", borderColor: "#DF475A" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});
