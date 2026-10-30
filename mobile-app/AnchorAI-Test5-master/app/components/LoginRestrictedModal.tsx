import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

interface LoginRestrictedProps {
  visible: boolean;
  lockoutUntil: string | null;
  onClose: () => void;
}

export default function LoginRestrictedModal({
  visible,
  lockoutUntil,
  onClose,
}: LoginRestrictedProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [timeLeft, setTimeLeft] = useState<string>("30:00");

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

  useEffect(() => {
    if (!visible || !lockoutUntil) return;
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const target = new Date(lockoutUntil).getTime();
      const diff = target - now;

      if (diff <= 0) {
        clearInterval(interval);
        setTimeLeft("00:00");
        onClose();
      } else {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(
          `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
        );
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [visible, lockoutUntil]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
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
            <Ionicons
              name="time-outline"
              size={48}
              color={isDarkMode ? "#FBBF24" : "#F59E0B"}
            />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Too Many Attempts
          </Text>
          <View style={styles.divider} />

          <Text style={[styles.body, isDarkMode && darkStyles.textMuted]}>
            For your security, your account has been temporarily locked after 5
            consecutive failed login attempts. Please ensure that the
            credentials you enter are correct and valid. Further login attempts
            with incorrect credentials will not trigger another warning, and
            your account will be restricted. .
          </Text>

          <View
            style={[
              styles.timerContainer,
              isDarkMode && darkStyles.timerContainerDark,
            ]}
          >
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color={isDarkMode ? "#FBBF24" : "#F59E0B"}
            />
            <Text
              style={[
                styles.timerText,
                isDarkMode && darkStyles.textWarningDark,
              ]}
            >
              {timeLeft}
            </Text>
          </View>

          <Text style={[styles.body, isDarkMode && darkStyles.textMuted]}>
            Please wait until the timer expires before attempting to log in
            again.
          </Text>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.closeButtonText}>Got it</Text>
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
    backgroundColor: "#FFFBEB",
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
    backgroundColor: "#F59E0B",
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
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 24,
    gap: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  timerText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#F59E0B",
    fontFamily: "Gabarito",
    fontVariant: ["tabular-nums"],
  },
  closeButton: {
    width: "100%",
    backgroundColor: "#F59E0B",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  closeButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  textWarningDark: { color: "#FBBF24" },
  iconWrapperDark: { backgroundColor: "#45270A" },
  timerContainerDark: { backgroundColor: "#45270A", borderColor: "#78350F" },
});
