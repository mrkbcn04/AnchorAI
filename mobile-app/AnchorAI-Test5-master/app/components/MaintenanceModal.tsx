import React, { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

interface MaintenanceModalProps {
  visible: boolean;
}

export default function MaintenanceModal({ visible }: MaintenanceModalProps) {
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
            <Ionicons name="construct-outline" size={48} color="#DF475A" />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            System Maintenance
          </Text>
          <View style={styles.divider} />

          <Text style={[styles.body, isDarkMode && darkStyles.textMuted]}>
            AnchorAI is currently undergoing a system maintenance to enhance the
            overall quality, stability, and reliability of our application and
            services.
          </Text>

          <Text style={[styles.body, isDarkMode && darkStyles.textMuted]}>
            We apologise for the inconvenience this may cause. Please attempt to
            log in or access the application at a later time. Thank you for your
            patience and continued support.
          </Text>

          <View style={[styles.badge, isDarkMode && darkStyles.badgeDark]}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>Maintenance in Progress</Text>
          </View>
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
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 8,
    gap: 6,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: APP_COLOR,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "600",
    color: APP_COLOR,
    fontFamily: "Gabarito",
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24" },
  badgeDark: { backgroundColor: "#3F1D24" },
});
