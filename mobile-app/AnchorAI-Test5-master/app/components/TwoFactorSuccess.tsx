import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const SUCCESS_COLOR = "#10B981";

interface TwoFactorSuccessProps {
  visible: boolean;
  isEnabled: boolean;
  onClose: () => void | Promise<void>;
}

export default function TwoFactorSuccess({
  visible,
  isEnabled,
  onClose,
}: TwoFactorSuccessProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const pulseAnim = useRef(new Animated.Value(1)).current;

  const iconName = isEnabled ? "shield-checkmark" : "shield-half";
  const themeColor = isEnabled ? SUCCESS_COLOR : APP_COLOR;

  // Set the correct tint background based on mode and action
  const lightBg = isEnabled ? "#D1FAE5" : "#FEF2F2";
  const darkBg = isEnabled ? "#064E3B" : "#3B1219";
  const iconBackgroundColor = isDarkMode ? darkBg : lightBg;

  useEffect(() => {
    if (!visible) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [visible]);

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <Animated.View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: iconBackgroundColor,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <Ionicons name={iconName} size={48} color={themeColor} />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            {isEnabled ? "2FA Enabled!" : "2FA Disabled"}
          </Text>
          <View style={[styles.divider, { backgroundColor: themeColor }]} />

          <Text style={[styles.body, isDarkMode && darkStyles.textSecondary]}>
            Two-Factor Authentication has been successfully{" "}
            {isEnabled ? "enabled" : "disabled"}.
          </Text>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              { backgroundColor: themeColor, shadowColor: themeColor },
            ]}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Okay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
    fontFamily: "Gabarito",
    textAlign: "center",
    marginBottom: 12,
  },
  divider: { width: 48, height: 4, borderRadius: 2, marginBottom: 20 },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#4B5563",
    fontFamily: "Gabarito",
    textAlign: "center",
    marginBottom: 24,
  },
  primaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
