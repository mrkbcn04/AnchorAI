import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface CommunityLockedModalProps {
  visible: boolean;
  featureType?: "community" | "contribution" | "general";
  title?: string;
  message?: string;
  buttonText?: string;
  onClose: () => void;
}

export default function CommunityLockedModal({
  visible,
  featureType = "general",
  title,
  message,
  buttonText = "UNDERSTOOD",
  onClose,
}: CommunityLockedModalProps) {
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

  // ✅ DYNAMIC CONTENT HANDLER
  const getDefaultContent = () => {
    switch (featureType) {
      case "community":
        return {
          defaultTitle: "Community Locked",
          defaultMessage:
            "You must be at least 13 years old to view or participate in the Community Feed.",
        };
      case "contribution":
        return {
          defaultTitle: "User Contribution Locked",
          defaultMessage:
            "You must be at least 13 years old to use the User Contribution feature.",
        };
      case "general":
      default:
        return {
          defaultTitle: "Feature Locked",
          defaultMessage:
            "You must be at least 13 years old to access this feature.",
        };
    }
  };

  const { defaultTitle, defaultMessage } = getDefaultContent();

  // Explicit props will override defaults if provided
  const displayTitle = title || defaultTitle;
  const displayMessage = message || defaultMessage;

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
            <Ionicons name="lock-closed-outline" size={42} color="#DF475A" />
          </Animated.View>

          {/* Title */}
          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            {displayTitle}
          </Text>

          {/* Decorative line */}
          <View style={styles.divider} />

          {/* Body */}
          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            {displayMessage}
          </Text>

          {/* Action Button */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>{buttonText}</Text>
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
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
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
    marginBottom: 16,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 28,
    fontFamily: "Gabarito",
  },
  actionButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 1,
  },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
});
