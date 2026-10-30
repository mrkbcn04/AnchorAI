import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect, useRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  Animated,
  Pressable,
} from "react-native";
import { useAuth } from "@clerk/clerk-expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";

import LoadingDots from "../../../components/LoadingDots";
import SuccessProfileChangePassword from "../../../components/SuccessProfileChangePassword";
import SamePasswordNotice from "../../../components/SamePasswordNotice";

import { useTheme } from "../../../../context/ThemeContext";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const DANGER_COLOR = "#DC2626";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

interface PasswordData {
  newPassword: string;
  confirmPassword: string;
}

export default function NewPasswordScreen() {
  const params = useLocalSearchParams();
  const { getToken } = useAuth();
  const { isDarkMode } = useTheme();

  const rawEmail = params.email;
  const rawOtp = params.otp;

  const registrationEmail = Array.isArray(rawEmail)
    ? rawEmail[0]
    : rawEmail || "";
  const otpCode = Array.isArray(rawOtp) ? rawOtp[0] : rawOtp || "";

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [backendError, setBackendError] = useState("");

  const [formData, setFormData] = useState<PasswordData>({
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof PasswordData, string>>
  >({});

  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    lowercase: false,
    uppercase: false,
    number: false,
    special: false,
    match: false,
  });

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

  const isFormReady =
    formData.newPassword.length > 0 && formData.confirmPassword.length > 0;

  // ✅ FIX: Clean up flags and modals if the component unexpectedly unmounts
  useEffect(() => {
    return () => {
      setShowSuccessModal(false);
      setShowWarningModal(false);
      AsyncStorage.removeItem("isChangingPassword");
    };
  }, []);

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return "Location Permission Denied";
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const place = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      if (place && place.length > 0) {
        const p = place[0];
        return [p.city, p.region, p.country].filter(Boolean).join(", ");
      }
      return "Unknown Coordinates";
    } catch (error) {
      return "Location Unavailable";
    }
  };

  const handleInputChange = (field: keyof PasswordData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (backendError && field === "newPassword") setBackendError("");
    validatePassword(
      field === "newPassword" ? value : formData.newPassword,
      field === "confirmPassword" ? value : formData.confirmPassword,
    );
  };

  const validatePassword = (password: string, confirmPassword: string) => {
    const validations = {
      length: password.length >= 8 && password.length <= 16,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*()+?-]/.test(password),
      match: password === confirmPassword && password.length > 0,
    };
    setPasswordValidation(validations);
    return Object.values(validations).every((v) => v === true);
  };

  const validate = () => {
    let isValid = true;
    const newErrors: Partial<Record<keyof PasswordData, string>> = {};
    if (!formData.newPassword) {
      newErrors.newPassword = "New password is required.";
      isValid = false;
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Confirmation is required.";
      isValid = false;
    }
    if (formData.newPassword) {
      if (
        !passwordValidation.length ||
        !passwordValidation.lowercase ||
        !passwordValidation.uppercase ||
        !passwordValidation.number ||
        !passwordValidation.special
      ) {
        newErrors.newPassword = "Password does not meet requirements.";
        isValid = false;
      }
    }
    if (
      formData.newPassword &&
      formData.confirmPassword &&
      formData.newPassword !== formData.confirmPassword
    ) {
      newErrors.confirmPassword = "Passwords do not match.";
      isValid = false;
    }
    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async () => {
    if (!isFormReady || isLoading) return;
    if (!validate()) return;
    setBackendError("");

    if (!registrationEmail) {
      Alert.alert("Error", "Missing email data. Please go back and try again.");
      return;
    }

    setIsLoading(true);
    // ✅ FIX: Set flag to suppress Session Conflict checks during update
    await AsyncStorage.setItem("isChangingPassword", "true");

    try {
      const locationStr = await getCurrentLocation();

      let userToken = await getToken();
      if (!userToken) {
        userToken = await AsyncStorage.getItem("userToken");
      }

      const response = await fetch(`${API_URL}/api/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
          "X-User-Token": userToken || "",
        },
        body: JSON.stringify({
          email: registrationEmail,
          otp: otpCode || "skipped",
          newPassword: formData.newPassword,
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });

      const text = await response.text();

      if (response.ok) {
        try {
          const data = JSON.parse(text);
          if (data.token) {
            await AsyncStorage.setItem("userToken", data.token);
          }
          // ✅ FIX: If backend issues a new active session ID to lock out other devices, save it!
          if (data.activeSessionId) {
            await AsyncStorage.setItem("activeSessionId", data.activeSessionId);
          }
        } catch (e) {}

        setIsLoading(false);
        setShowSuccessModal(true);
      } else {
        await AsyncStorage.removeItem("isChangingPassword"); // Clear flag on error
        let errorMessage = "Could not change password.";
        try {
          const data = JSON.parse(text);
          errorMessage = data.error || data.message || errorMessage;
        } catch (e) {
          if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
            errorMessage =
              "The server is currently waking up or offline. Please wait a minute and try again.";
          }
        }

        setIsLoading(false);
        if (
          errorMessage.toLowerCase().includes("same") ||
          errorMessage.toLowerCase().includes("previous")
        ) {
          setShowWarningModal(true);
        } else {
          Alert.alert("Update Failed", errorMessage);
        }
      }
    } catch (error) {
      await AsyncStorage.removeItem("isChangingPassword"); // Clear flag on error
      console.error("Change Password Error:", error);
      setIsLoading(false);
      Alert.alert("Network Error", "Please check your internet connection.");
    }
  };

  const handleCreateNewPasswordConfirm = async () => {
    setShowSuccessModal(false);
    setIsRedirecting(true);
    // ✅ FIX: Remove flag safely now that update is entirely complete
    await AsyncStorage.removeItem("isChangingPassword");
    setTimeout(() => {
      setIsRedirecting(false);
      router.replace("/(tabs)/account");
    }, 2000);
  };

  const renderValidationHint = (check: boolean, text: string) => (
    <View style={styles.validationRow}>
      <Feather
        name={check ? "check-circle" : "x-circle"}
        size={14}
        color={check ? "#34D399" : DANGER_COLOR}
      />
      <Text
        style={[
          styles.validationText,
          isDarkMode && darkStyles.textPrimary,
          !check && { color: DANGER_COLOR },
        ]}
      >
        {text}
      </Text>
    </View>
  );

  const getInputBorderColor = (field: keyof PasswordData) => {
    if (errors[field] || (field === "newPassword" && backendError))
      return DANGER_COLOR;
    return isDarkMode ? "#334155" : "#D1D5DB";
  };

  const getErrorMessage = (field: keyof PasswordData): string | undefined =>
    errors[field];

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode && darkStyles.container]}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <SuccessProfileChangePassword
        isVisible={showSuccessModal}
        onConfirm={handleCreateNewPasswordConfirm}
      />

      <SamePasswordNotice
        visible={showWarningModal}
        onClose={() => setShowWarningModal(false)}
      />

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
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                New Password
              </Text>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressActive} />
                <View style={styles.progressInactive} />
                <View style={styles.progressInactive} />
              </View>
            </View>

            <View style={styles.formSpace}>
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                >
                  New Password <Text style={styles.required}>*</Text>
                </Text>
                <View
                  style={[
                    styles.passwordContainer,
                    { borderBottomColor: getInputBorderColor("newPassword") },
                  ]}
                >
                  <TextInput
                    style={[styles.input, isDarkMode && darkStyles.textPrimary]}
                    placeholder="Enter new password"
                    placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                    secureTextEntry={!showNewPassword}
                    value={formData.newPassword}
                    onChangeText={(text) => {
                      handleInputChange("newPassword", text);
                    }}
                    returnKeyType="next"
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(!showNewPassword)}
                    style={styles.eyeButton}
                  >
                    <Feather
                      name={showNewPassword ? "eye" : "eye-off"}
                      size={20}
                      color={isDarkMode ? "#64748B" : "#9CA3AF"}
                    />
                  </TouchableOpacity>
                </View>
                {getErrorMessage("newPassword") && (
                  <Text style={styles.errorText}>
                    {getErrorMessage("newPassword")}
                  </Text>
                )}
                {backendError ? (
                  <Text style={styles.errorText}>{backendError}</Text>
                ) : null}
              </View>

              <View
                style={[styles.validationHints, isDarkMode && darkStyles.card]}
              >
                <Text
                  style={[styles.validationTextTitle, { color: DANGER_COLOR }]}
                >
                  Password must:
                </Text>
                {renderValidationHint(
                  passwordValidation.length,
                  "Should be 8–16 characters long",
                )}
                {renderValidationHint(
                  passwordValidation.uppercase,
                  "Include at least one UPPERCASE letter",
                )}
                {renderValidationHint(
                  passwordValidation.lowercase,
                  "Include at least one lowercase letter",
                )}
                {renderValidationHint(
                  passwordValidation.number,
                  "Include at least one number (0-9)",
                )}
                {renderValidationHint(
                  passwordValidation.special,
                  "Include at least one special character (!#$%&()*+-?)",
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                >
                  Confirm Password <Text style={styles.required}>*</Text>
                </Text>
                <View
                  style={[
                    styles.passwordContainer,
                    {
                      borderBottomColor: getInputBorderColor("confirmPassword"),
                    },
                  ]}
                >
                  <TextInput
                    style={[styles.input, isDarkMode && darkStyles.textPrimary]}
                    placeholder="Confirm new password"
                    placeholderTextColor={isDarkMode ? "#64748B" : "#9CA3AF"}
                    secureTextEntry={!showConfirmPassword}
                    value={formData.confirmPassword}
                    onChangeText={(text) => {
                      handleInputChange("confirmPassword", text);
                    }}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeButton}
                  >
                    <Feather
                      name={showConfirmPassword ? "eye" : "eye-off"}
                      size={20}
                      color={isDarkMode ? "#64748B" : "#9CA3AF"}
                    />
                  </TouchableOpacity>
                </View>
                {getErrorMessage("confirmPassword") && (
                  <Text style={styles.errorText}>
                    {getErrorMessage("confirmPassword")}
                  </Text>
                )}
              </View>

              {/* Submit Button — bouncy 3D press style */}
              <View style={styles.nextButtonWrapper}>
                <View
                  style={[
                    styles.nextButtonBase,
                    (!isFormReady || isLoading) && {
                      backgroundColor: isDarkMode ? "#334155" : "#9CA3AF",
                    },
                  ]}
                />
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
                    disabled={!isFormReady || isLoading}
                    style={styles.nextButtonPressable}
                  >
                    <LinearGradient
                      colors={
                        !isFormReady || isLoading
                          ? isDarkMode
                            ? ["#475569", "#334155", "#334155"]
                            : ["#E5E7EB", "#D1D5DB", "#D1D5DB"]
                          : ["#EB5C6D", APP_COLOR, "#C23A4B"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.nextButton}
                    >
                      <Text
                        style={[
                          styles.nextButtonText,
                          (!isFormReady || isLoading) && {
                            color: isDarkMode ? "#94A3B8" : "#6B7280",
                          },
                        ]}
                      >
                        {isLoading ? "Updating..." : "Change Password"}
                      </Text>
                      {!isLoading && (
                        <Feather
                          name="check-circle"
                          size={18}
                          color={
                            !isFormReady || isLoading
                              ? isDarkMode
                                ? "#94A3B8"
                                : "#6B7280"
                              : "#fff"
                          }
                          style={styles.nextButtonIcon}
                        />
                      )}
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {(isLoading || isRedirecting) && (
        <LoadingDots visible={isLoading} label={loadingLabel} />
      )}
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
  circle: {
    position: "absolute",
    borderRadius: 9999,
  },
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
  contentWrapper: { width: "100%", maxWidth: 400, paddingBottom: 140 },
  backButton: { marginBottom: 32, alignSelf: "flex-start" },
  header: { marginBottom: 40 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 12,
  },
  progressBarContainer: { flexDirection: "row", gap: 8 },
  progressActive: {
    height: 4,
    width: 40,
    backgroundColor: APP_COLOR,
    borderRadius: 9999,
  },
  progressInactive: {
    height: 4,
    width: 40,
    backgroundColor: "#D1D5DB",
    borderRadius: 9999,
  },
  formSpace: { gap: 20 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  required: { color: APP_COLOR },
  passwordContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    alignItems: "center",
    paddingRight: 0,
    height: 48,
    backgroundColor: "transparent",
  },
  input: { flex: 1, paddingHorizontal: 0, fontSize: 16, color: "#374151" },
  eyeButton: { padding: 5 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  validationHints: {
    paddingLeft: 5,
    paddingVertical: 10,
    gap: 5,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 12,
  },
  validationTextTitle: { fontSize: 14, fontWeight: "600", marginBottom: 5 },
  validationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  validationText: { fontSize: 13, color: "#333" },

  // --- BUTTON STYLES ---
  nextButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 32,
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
  nextButtonPressable: {
    flex: 1,
    borderRadius: 9999,
  },
  nextButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  nextButtonIcon: { marginLeft: 8 },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  card: { backgroundColor: "#1E293B" },
});
