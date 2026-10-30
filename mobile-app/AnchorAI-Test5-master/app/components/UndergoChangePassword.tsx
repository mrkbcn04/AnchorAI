import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const WARNING_COLOR = "#F59E0B";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

interface UndergoChangePasswordProps {
  isVisible: boolean;
  onClose: () => void | Promise<void>;
  onConfirm: () => void | Promise<void>;
  email?: string | null;
}

const maskEmail = (email: string): string => {
  if (!email || !email.includes("@")) return email;

  const [localPart, domain] = email.split("@");

  if (localPart.length <= 2) {
    return `${localPart[0]}${"*".repeat(localPart.length - 1)}@${domain}`;
  }

  return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}@${domain}`;
};

export default function UndergoChangePassword({
  isVisible,
  onClose,
  onConfirm,
  email: propEmail,
}: UndergoChangePasswordProps) {
  const { isDarkMode } = useTheme();

  const [displayEmail, setDisplayEmail] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isVisible) return;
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
  }, [isVisible]);

  useEffect(() => {
    const resolveEmail = async () => {
      if (propEmail) {
        setDisplayEmail(propEmail);
        return;
      }
      const storedEmail = await AsyncStorage.getItem("userEmail");
      if (storedEmail) {
        setDisplayEmail(storedEmail);
        return;
      }
      try {
        const profileCache = await AsyncStorage.getItem("cached_profile_data");
        if (profileCache) {
          const parsed = JSON.parse(profileCache);
          if (parsed.email) {
            setDisplayEmail(parsed.email);
            return;
          }
        }
      } catch (_) {}
    };
    if (isVisible) {
      resolveEmail();
    }
  }, [isVisible, propEmail]);

  const handleConfirm = async () => {
    if (!displayEmail) {
      Alert.alert(
        "Error",
        "Could not find your email address. Please log out and log in again.",
      );
      return;
    }

    setIsLoading(true);

    try {
      const NetInfo = (await import("@react-native-community/netinfo")).default;
      const netState = await NetInfo.fetch();
      if (!netState.isConnected || !netState.isInternetReachable) {
        Alert.alert(
          "No Connection",
          "You are currently offline. Please check your internet connection and try again.",
        );
        setIsLoading(false);
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(`${API_URL}/api/send-change-password-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // ✅ FIX: Revert back to the HF token to get past the Private Space proxy
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: displayEmail }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const text = await response.text();

      if (response.ok) {
        onConfirm();
      } else {
        let errMsg = "Failed to send verification code. Please try again.";
        try {
          const data = JSON.parse(text);
          errMsg = data.error || data.message || errMsg;
        } catch (e) {
          if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
            errMsg =
              "The server is currently waking up or offline. Please wait a minute and try again.";
          }
        }
        Alert.alert("Error", errMsg);
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        Alert.alert(
          "Request Timed Out",
          "The server took too long to respond. Please check your connection and try again.",
        );
      } else {
        Alert.alert(
          "Network Error",
          "Unable to reach the server. Please check your internet connection and try again.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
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
            <Ionicons name="shield-checkmark" size={44} color={WARNING_COLOR} />
          </Animated.View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Confirm Identity
          </Text>
          <View style={[styles.divider, { backgroundColor: WARNING_COLOR }]} />

          <Text style={[styles.body, isDarkMode && darkStyles.textSecondary]}>
            To protect your account, we will send a verification code to:{"\n"}
            <Text
              style={[styles.emailText, isDarkMode && darkStyles.textPrimary]}
            >
              {maskEmail(displayEmail)}
            </Text>
          </Text>

          <View style={styles.buttonGroupRow}>
            <TouchableOpacity
              style={[
                styles.secondaryButtonRow,
                isDarkMode && darkStyles.secondaryButton,
              ]}
              onPress={onClose}
              disabled={isLoading}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.secondaryButtonTextRow,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.primaryButtonRow,
                isLoading && styles.disabledButton,
              ]}
              onPress={handleConfirm}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.primaryButtonTextRow}>Continue</Text>
              )}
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
    backgroundColor: "#FEF3C7",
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
  emailText: { fontWeight: "700", color: "#1F2937" },
  buttonGroupRow: { flexDirection: "row", gap: 12, width: "100%" },
  secondaryButtonRow: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  secondaryButtonTextRow: {
    color: "#4B5563",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Gabarito",
  },
  primaryButtonRow: {
    flex: 1,
    backgroundColor: WARNING_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: WARNING_COLOR,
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
  },
  disabledButton: { opacity: 0.7 },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3D2E15" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  secondaryButton: { backgroundColor: "#334155" },
});
