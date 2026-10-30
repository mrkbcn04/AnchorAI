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

interface TwoFactorConfirmationProps {
  visible: boolean;
  isEnabling: boolean;
  onClose: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
}

export default function TwoFactorConfirmation({
  visible,
  isEnabling,
  onClose,
  onConfirm,
}: TwoFactorConfirmationProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const pulseAnim = useRef(new Animated.Value(1)).current;

  const iconName = isEnabling ? "shield-checkmark" : "shield-half";
  const themeColor = isEnabling ? SUCCESS_COLOR : APP_COLOR;

  // Set the correct tint background based on mode and action
  const lightBg = isEnabling ? "#D1FAE5" : "#FEF2F2";
  const darkBg = isEnabling ? "#064E3B" : "#3B1219";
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
            <Ionicons name={iconName} size={44} color={themeColor} />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            {isEnabling ? "Enable 2FA?" : "Disable 2FA?"}
          </Text>
          <View style={[styles.divider, { backgroundColor: themeColor }]} />

          <Text style={[styles.body, isDarkMode && darkStyles.textSecondary]}>
            {isEnabling
              ? "Are you sure you want to enable Two-Factor Authentication? This will add an extra layer of security."
              : "Are you sure you want to disable Two-Factor Authentication? This will reduce the security of your account."}
          </Text>

          <View style={styles.buttonGroupRow}>
            <TouchableOpacity
              style={[
                styles.secondaryButtonRow,
                isDarkMode && darkStyles.secondaryButton,
              ]}
              onPress={onClose}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.secondaryButtonTextRow,
                  isDarkMode && darkStyles.textSecondary,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.4}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.primaryButtonRow,
                { backgroundColor: themeColor, shadowColor: themeColor },
              ]}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text
                style={styles.primaryButtonTextRow}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.4}
              >
                {isEnabling ? "Enable" : "Disable"}
              </Text>
            </TouchableOpacity>
          </View>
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
  buttonGroupRow: { flexDirection: "row", gap: 12, width: "100%" },
  secondaryButtonRow: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  secondaryButtonTextRow: {
    color: "#4B5563",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Gabarito",
    textAlign: "center",
  },
  primaryButtonRow: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryButtonTextRow: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
    textAlign: "center",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  secondaryButton: { backgroundColor: "#334155" },
});
