import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface AccountLoginRestrictedProps {
  visible: boolean;
  onLogout: () => void | Promise<void>;
}

export default function AccountLoginRestrictedModal({
  visible,
  onLogout,
}: AccountLoginRestrictedProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const pulseAnim = useRef(new Animated.Value(1)).current;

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

  const handleAppeal = () => {
    Linking.openURL(
      "mailto:support@anchorai.site?subject=Login%20Restriction%20Appeal",
    );
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onLogout}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <Animated.View
            style={[
              styles.iconWrapper,
              isDarkMode && darkStyles.iconWrapper,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Ionicons name="lock-closed" size={44} color={APP_COLOR} />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Account Restricted
          </Text>
          <View style={styles.divider} />

          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            Your account has been temporarily restricted due to multiple failed
            login attempts.
          </Text>

          <View
            style={[
              styles.emailContainer,
              isDarkMode && darkStyles.emailContainer,
            ]}
          >
            <Ionicons name="mail-outline" size={18} color={APP_COLOR} />
            <Text style={styles.emailText}>support@anchorai.site</Text>
          </View>

          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            To lift this restriction, please contact our support team to verify
            your identity.
          </Text>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleAppeal}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Contact Support</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.secondaryButton,
                isDarkMode && darkStyles.secondaryButton,
              ]}
              onPress={onLogout}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  isDarkMode && darkStyles.secondaryButtonText,
                ]}
              >
                Close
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
    backgroundColor: "#FEF2F2",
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
  divider: {
    width: 48,
    height: 4,
    backgroundColor: APP_COLOR,
    borderRadius: 2,
    marginBottom: 20,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 12,
    fontFamily: "Gabarito",
  },
  emailContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 24,
    gap: 8,
  },
  emailText: {
    fontSize: 15,
    fontWeight: "700",
    color: APP_COLOR,
    fontFamily: "Gabarito",
  },
  buttonGroup: { flexDirection: "column", gap: 12, width: "100%" },
  primaryButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: APP_COLOR,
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
  secondaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  secondaryButtonText: {
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Gabarito",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
  emailContainer: { backgroundColor: "#3B1219" },
  secondaryButton: { borderColor: "#334155" },
  secondaryButtonText: { color: "#94A3B8" },
});
