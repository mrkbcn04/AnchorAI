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

const SUCCESS_COLOR = "#5CB85C";

interface FileManagerAndroidSecurityProps {
  visible: boolean;
  onClose: () => void;
}

export default function FileManagerAndroidSecurity({
  visible,
  onClose,
}: FileManagerAndroidSecurityProps) {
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

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          {/* Icon Wrapper with Pulse Animation */}
          <Animated.View
            style={[
              styles.iconWrapper,
              isDarkMode && darkStyles.iconWrapper,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Ionicons name="checkmark-circle" size={48} color={SUCCESS_COLOR} />
          </Animated.View>

          {/* Title */}
          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            PDF Saved Successfully!
          </Text>

          {/* Decorative Divider */}
          <View style={styles.divider} />

          <View
            style={[
              styles.infoContainer,
              isDarkMode && darkStyles.infoContainer,
            ]}
          >
            <Ionicons
              name="folder-open-outline"
              size={20}
              color={SUCCESS_COLOR}
            />
            <Text style={styles.infoText}>
              Your evacuation map has been saved to your chosen folder
            </Text>
          </View>

          {/* Body Text */}
          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            Due to enhanced Android security restrictions, we're unable to
            automatically open the file for you. Please open your phone's File
            Manager and navigate to the folder you selected to view the
            document.
          </Text>

          {/* Action Button */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Got It</Text>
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
    backgroundColor: "#EAF7EA",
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
    backgroundColor: SUCCESS_COLOR,
    borderRadius: 2,
    marginBottom: 20,
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF7EA",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
    width: "100%",
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: SUCCESS_COLOR,
    fontFamily: "Gabarito",
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 12,
    fontFamily: "Gabarito",
  },
  primaryButton: {
    width: "100%",
    backgroundColor: SUCCESS_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: SUCCESS_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
    marginTop: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
  },
});

// DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#14532D" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
  infoContainer: { backgroundColor: "#14532D" },
});
