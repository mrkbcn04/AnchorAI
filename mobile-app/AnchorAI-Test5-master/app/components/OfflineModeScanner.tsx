import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

interface OfflineModeAccountProps {
  visible: boolean;
  onClose: () => void | Promise<void>;
}

export default function OfflineModeScanner({
  visible,
  onClose,
}: OfflineModeAccountProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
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

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.cardDark]}>
          <Animated.View
            style={[
              styles.iconWrapper,
              isDarkMode && darkStyles.iconWrapperDark,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <MaterialCommunityIcons
              name="wifi-off"
              size={44}
              color={isDarkMode ? "#94A3B8" : "#6B7280"}
            />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            You are offline
          </Text>
          <View
            style={[
              styles.divider,
              { backgroundColor: isDarkMode ? "#475569" : "#6B7280" },
            ]}
          />

          <Text style={[styles.body, isDarkMode && darkStyles.textMuted]}>
            This feature requires an active internet connection. Please check
            your network settings and try again.
          </Text>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              isDarkMode && darkStyles.primaryButtonDark,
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
    backgroundColor: "#F3F4F6",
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
    backgroundColor: "#374151",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#374151",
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

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  iconWrapperDark: { backgroundColor: "#334155" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  primaryButtonDark: { backgroundColor: "#0F172A", shadowColor: "#000" },
});
