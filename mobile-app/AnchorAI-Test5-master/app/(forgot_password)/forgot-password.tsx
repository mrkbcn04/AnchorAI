import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// ✅ IMPORT LOADING DOTS
import LoadingDots from "../components/LoadingDots";
import LinkedEmail from "../components/LinkedEmail";

// --- CONFIGURATION ---
const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

// --- COLORS ---
const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";
const DANGER_COLOR = "#DC2626";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

interface ForgotPasswordData {
  email: string;
}

export default function ForgotPasswordScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [formData, setFormData] = useState<ForgotPasswordData>({ email: "" });
  const [error, setError] = useState<string | null>(null);

  // State for Google Sign-In Modal
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  // --- Bouncy 3D button animation ---
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handleButtonPressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };

  const handleButtonPressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  const buttonTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BUTTON_DEPTH],
  });

  const handleInputChange = (value: string) => {
    setFormData({ email: value });
    if (error) setError(null);
  };

  const validate = () => {
    const email = formData.email.trim();

    if (!email) {
      setError("Email is required.");
      return false;
    }

    if (!email.includes("@")) {
      setError('Email address must contain the "@" symbol.');
      return false;
    }

    const domainPart = email.split("@")[1]?.toLowerCase();

    if (!email.endsWith(".com")) {
      setError("Email must end with .com");
      return false;
    }

    const allowedDomains = ["gmail.com", "yahoo.com", "icloud.com"];
    if (domainPart && !allowedDomains.includes(domainPart)) {
      setError("Please use a valid Gmail, Yahoo, or iCloud email.");
      return false;
    }

    setError(null);
    return true;
  };

  const maskEmail = (email: string): string => {
    if (!email || !email.includes("@")) return email;

    const [localPart, domain] = email.split("@");

    if (localPart.length <= 2) {
      return `${localPart[0]}${"*".repeat(localPart.length - 1)}@${domain}`;
    }

    return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}@${domain}`;
  };

  // --- SUBMIT HANDLER ---
  const handleSubmit = async () => {
    if (!validate()) return;

    setLoadingLabel("Sending code..."); // ✅ Triggers LoadingDots Modal
    setIsLoading(true);

    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: formData.email.trim() }),
      });

      const textResponse = await response.text();

      let data;
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        console.error("Server returned non-JSON:", textResponse);
        throw new Error(
          "Server error: The server returned an invalid response. Please try again later.",
        );
      }

      if (response.ok) {
        // ✅ SUCCESS: Add 1-second delay before navigating
        setTimeout(() => {
          setIsLoading(false);
          router.push({
            pathname: "/verify-email-password",
            params: { email: formData.email.trim() },
          });
        }, 1000);
        return;
      } else {
        if (data.error && data.error.includes("Google")) {
          setIsLoading(false);
          setShowGoogleModal(true);
          return;
        }

        // Falls back to the server's error message (e.g., "Email not found, please register first")
        setError(data.error || "Failed to send code.");
      }
    } catch (err: any) {
      console.error("Network Error:", err);
      setError(err.message || "Connection error. Please check your internet.");
    }

    // Only stop loading here if we failed (success is handled in timeout)
    setIsLoading(false);
  };

  // --- RENDER ---
  return (
    <SafeAreaView style={styles.safeArea}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentWrapper}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>Forgot Password?</Text>
              <View style={styles.titleLine} />
              <Text style={styles.subtitle}>
                No worries! Just enter your email and we'll send you a code to
                help reset your password.
              </Text>
            </View>

            <View style={styles.formSpace}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={[styles.input, error && styles.inputError]}
                  placeholder="Enter your email"
                  placeholderTextColor={BORDER_COLOR}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={handleInputChange}
                  returnKeyType="done"
                />
                {error && <Text style={styles.errorText}>{error}</Text>}
              </View>

              {/* Submit Button — bouncy 3D press style */}
              <View
                style={[
                  styles.nextButtonWrapper,
                  isLoading && styles.nextButtonDisabled,
                ]}
              >
                <View style={styles.nextButtonBase} />
                <Animated.View
                  style={[
                    styles.nextButtonCap,
                    { transform: [{ translateY: buttonTranslateY }] },
                  ]}
                >
                  <Pressable
                    onPress={handleSubmit}
                    onPressIn={handleButtonPressIn}
                    onPressOut={handleButtonPressOut}
                    disabled={isLoading}
                    style={styles.nextButtonPressable}
                  >
                    <LinearGradient
                      colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.nextButton}
                    >
                      <Text style={styles.nextButtonText}>
                        {isLoading ? "Sending..." : "Send Code"}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ✅ CUSTOM MODAL: Sign in with Google */}
      <LinkedEmail
        visible={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
      />

      {/* ✅ LOADING DOTS MODAL */}
      <LoadingDots visible={isLoading} label={loadingLabel} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFEFB", overflow: "hidden" },
  keyboardAvoiding: { flex: 1 },

  // --- Decorative floating circles ---
  circleLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  circle: { position: "absolute", borderRadius: 9999 },
  circleTopRight: {
    width: 220,
    height: 220,
    backgroundColor: CIRCLE_TINT_MED,
    top: -60,
    right: -70,
  },
  circleLeftMid: {
    width: 130,
    height: 130,
    backgroundColor: CIRCLE_TINT_SOFT,
    top: "38%",
    left: -60,
  },
  circleBottomLeft: {
    width: 60,
    height: 60,
    backgroundColor: CIRCLE_TINT_MED,
    bottom: 120,
    left: 30,
  },
  circleBottomRight: {
    width: 180,
    height: 180,
    backgroundColor: CIRCLE_TINT_SOFT,
    bottom: -70,
    right: -50,
  },

  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: "center",
    zIndex: 1,
  },
  contentWrapper: { width: "100%", maxWidth: 400 },
  backButton: { marginBottom: 32, alignSelf: "flex-start" },
  header: { marginBottom: 40 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 8,
  },
  titleLine: {
    width: 60,
    height: 4,
    backgroundColor: APP_COLOR,
    marginBottom: 16,
    borderRadius: 2,
  },
  subtitle: { fontSize: 16, color: "#6B7280", lineHeight: 24 },
  formSpace: { gap: 32 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontSize: 16,
    color: TEXT_COLOR,
    backgroundColor: "transparent",
  },
  inputError: { borderBottomColor: DANGER_COLOR, borderBottomWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },

  // --- BUTTON STYLES ---
  nextButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 150,
  },
  nextButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BUTTON_BASE_COLOR,
  },
  nextButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  nextButtonPressable: { flex: 1, borderRadius: 9999 },
  nextButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButtonDisabled: { opacity: 0.6 },
  nextButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
});
