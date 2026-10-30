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

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

// --- Constants (Matched to your App's Red Theme) ---
const PRIMARY_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FFF1F2";
const TEXT_COLOR = "#1F2937";

interface SingleScanMessageProps {
  isVisible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SingleScanMessage({
  isVisible,
  onConfirm,
  onCancel,
}: SingleScanMessageProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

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
          style={[styles.card, isDarkMode && darkStyles.card, { opacity }]}
        >
          <View style={styles.contentWrapper}>
            {/* ICON: Scanner Icon */}
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <MaterialCommunityIcons
                name="line-scan"
                size={32}
                color={PRIMARY_COLOR}
              />
            </View>

            {/* MESSAGE */}
            <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
              Single Hazard Scanner
            </Text>
            <Text
              style={[styles.message, isDarkMode && darkStyles.textSecondary]}
            >
              You are about to use the Single Scan feature.
              {"\n\n"}
              This tool allows you to detect individual structural or electrical
              hazards using your camera. Ensure you have good lighting for the
              best results.
            </Text>

            {/* BUTTON GROUP */}
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={onConfirm}
                style={[styles.button, styles.confirmButton]}
              >
                <Text style={styles.confirmButtonText}>Start Scanning</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onCancel}
                style={[styles.button, styles.cancelButton]}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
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
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: "transparent",
  },
  cancelButtonText: {
    color: "#9CA3AF",
    fontWeight: "600",
    fontSize: 16,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219", borderColor: "#C44D56" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
