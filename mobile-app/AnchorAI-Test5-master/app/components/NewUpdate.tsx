import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

// ✅ Module-level variable persists across re-renders for the entire app session
let isDismissedForSession = false;

interface NewUpdateProps {
  visible: boolean;
  latestVersion: string;
  onClose: () => void;
}

export default function NewUpdateModal({
  visible,
  latestVersion,
  onClose,
}: NewUpdateProps) {
  const { isDarkMode } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // The required URL for the update
  const UPDATE_URL = "https://app.anchorai.site";

  // ✅ Only show if the parent wants it visible AND it hasn't been dismissed this session
  const showModal = visible && !isDismissedForSession;

  useEffect(() => {
    if (!showModal) return;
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
  }, [showModal, pulseAnim]);

  const handleUpdate = () => {
    Linking.openURL(UPDATE_URL).catch((err) =>
      console.error("Failed to open update URL:", err),
    );
  };

  // ✅ Sets the session block and triggers the parent's onClose
  const handleClose = () => {
    isDismissedForSession = true;
    onClose();
  };

  return (
    <Modal
      transparent
      visible={showModal} // ✅ Bound to our new local check
      animationType="fade"
      // Allow the Android hardware back button to close the modal
      onRequestClose={handleClose}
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
            <Ionicons
              name="cloud-download-outline"
              size={44}
              color={APP_COLOR}
            />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Update Available
          </Text>
          <View style={styles.divider} />

          <Text style={[styles.body, isDarkMode && darkStyles.body]}>
            Version <Text style={{ fontWeight: "bold" }}>{latestVersion}</Text>{" "}
            is now available. We recommend updating to get the latest features
            and fixes.
          </Text>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleUpdate}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Update Now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleClose} // ✅ Use the new handler
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  isDarkMode && darkStyles.secondaryButtonText,
                ]}
              >
                Update Later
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
    backgroundColor: "rgba(0,0,0,0.75)",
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
    marginBottom: 24,
    fontFamily: "Gabarito",
  },
  buttonGroup: { flexDirection: "column", gap: 8, width: "100%" },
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
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Gabarito",
  },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  title: { color: "#F8FAFC" },
  body: { color: "#94A3B8" },
  secondaryButtonText: { color: "#94A3B8" },
});
