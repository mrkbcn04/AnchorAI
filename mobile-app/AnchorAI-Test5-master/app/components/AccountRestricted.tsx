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

interface AccountRestrictedProps {
  visible: boolean;
  onLogout: () => void;
}

export default function AccountRestrictedModal({
  visible,
  onLogout,
}: AccountRestrictedProps) {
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
      "mailto:support@anchorai.site?subject=Account%20Restriction%20Appeal",
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          {/* Icon */}
          <Animated.View
            style={[
              styles.iconWrapper,
              isDarkMode && darkStyles.iconWrapper,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={48} color="#DF475A" />
          </Animated.View>

          {/* Title */}
          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Account Restricted
          </Text>

          {/* Decorative line */}
          <View style={styles.divider} />

          {/* Body */}
          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            Your account has been restricted by our moderation team due to a
            violation of our policies, terms of service, or community
            guidelines.
          </Text>

          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            If you believe this action was taken in error, you may appeal this
            decision by contacting our customer support team at:
          </Text>

          {/* Email Appeal Link */}
          <TouchableOpacity
            onPress={handleAppeal}
            activeOpacity={0.7}
            style={[
              styles.emailContainer,
              isDarkMode && darkStyles.emailContainer,
            ]}
          >
            <Ionicons name="mail-outline" size={16} color={APP_COLOR} />
            <Text style={styles.emailText}>support@anchorai.site</Text>
          </TouchableOpacity>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={onLogout}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const APP_COLOR = "#DF475A";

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
  logoutButton: {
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
  logoutButtonText: {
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
  iconWrapper: { backgroundColor: "#3B1219" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
  emailContainer: { backgroundColor: "#3B1219" },
});
