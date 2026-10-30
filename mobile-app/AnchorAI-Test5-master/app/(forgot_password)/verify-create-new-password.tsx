import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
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
  Alert,
} from "react-native";
import * as Location from "expo-location"; // ✅ IMPORT LOCATION
import DeviceInfo from "react-native-device-info";

import SuccessChangePassword from "../components/SuccessChangePassword";
import LoadingDots from "../components/LoadingDots";
import SamePasswordNotice from "../components/SamePasswordNotice";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const BORDER_COLOR = "#D1D5DB";
const TEXT_COLOR = "#374151";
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

export default function CreateNewPasswordScreen() {
  const params = useLocalSearchParams();
  const registrationEmail =
    typeof params.email === "string" ? params.email : "";
  const registrationOtp = typeof params.otp === "string" ? params.otp : "";

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

  // ✅ HELPER: Get Device Info
  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
  };

  // ✅ HELPER: Get Location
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
        !passwordValidation.uppercase ||
        !passwordValidation.lowercase ||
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
    if (!validate()) return;

    setLoadingLabel("Updating password...");
    setIsLoading(true);

    try {
      // ✅ GET LOCATION
      const locationStr = await getCurrentLocation();

      const response = await fetch(`${API_URL}/api/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email: registrationEmail,
          otp: registrationOtp,
          newPassword: formData.newPassword,
          // ✅ SEND DEVICE INFO
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });

      const textResponse = await response.text();
      let data;
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        throw new Error("Server error.");
      }

      if (response.ok) {
        setTimeout(() => {
          setIsLoading(false);
          setShowSuccessModal(true);
        }, 1000);
        return;
      } else {
        if (
          data.error &&
          (data.error.includes("same as") ||
            data.error.includes("previously used"))
        ) {
          setIsLoading(false);
          setShowWarningModal(true);
        } else {
          setIsLoading(false);
          Alert.alert("Error", data.error || "Failed to update password.");
        }
      }
    } catch (error: any) {
      console.error("Network Error:", error);
      setIsLoading(false);
      Alert.alert("Error", error.message || "Connection error.");
    }
  };

  const handleCreateNewPasswordConfirm = () => {
    setShowSuccessModal(false);
    router.replace("/login");
  };

  // --- RENDER ---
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
          { color: check ? TEXT_COLOR : DANGER_COLOR },
        ]}
      >
        {text}
      </Text>
    </View>
  );

  const getInputStyle = (field: keyof PasswordData) => [
    styles.input,
    errors[field] && styles.inputError,
  ];
  const getErrorMessage = (field: keyof PasswordData): string | undefined => {
    if (field === "newPassword" && errors.newPassword)
      return errors.newPassword;
    if (field === "confirmPassword" && errors.confirmPassword)
      return errors.confirmPassword;
    return errors[field];
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <SuccessChangePassword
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
              <Text style={styles.title}>Create New Password</Text>
              <View style={styles.titleLine} />
              <Text style={styles.subtitle}>
                Your new password must be different from previously used
                passwords.
              </Text>
            </View>

            <View style={styles.formSpace}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>New Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={getInputStyle("newPassword")}
                    placeholder="Enter new password"
                    placeholderTextColor={BORDER_COLOR}
                    secureTextEntry={!showNewPassword}
                    value={formData.newPassword}
                    onChangeText={(text) => {
                      handleInputChange("newPassword", text);
                      if (errors.newPassword)
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      validatePassword(text, formData.confirmPassword);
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
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
                {getErrorMessage("newPassword") && (
                  <Text style={styles.errorText}>
                    {getErrorMessage("newPassword")}
                  </Text>
                )}
              </View>

              <View style={styles.validationHints}>
                <Text style={styles.validationTextTitle}>Password must:</Text>
                {renderValidationHint(
                  passwordValidation.length,
                  "Should Be 8–16 characters long",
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
                <Text style={styles.label}>Confirm Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={getInputStyle("confirmPassword")}
                    placeholder="Confirm new password"
                    placeholderTextColor={BORDER_COLOR}
                    secureTextEntry={!showConfirmPassword}
                    value={formData.confirmPassword}
                    onChangeText={(text) => {
                      handleInputChange("confirmPassword", text);
                      if (errors.confirmPassword)
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      validatePassword(text, formData.confirmPassword);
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
                      color="#9CA3AF"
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
                        {isLoading ? "Updating..." : "Reset Password"}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    backgroundColor: "transparent",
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
  formSpace: { gap: 20 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  passwordContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    alignItems: "center",
    paddingRight: 10,
    height: 48,
    backgroundColor: "transparent",
  },
  input: { flex: 1, paddingHorizontal: 12, fontSize: 16, color: TEXT_COLOR },
  eyeButton: { padding: 5 },
  inputError: { borderColor: DANGER_COLOR, borderWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  validationHints: { paddingLeft: 5, paddingVertical: 10, gap: 5 },
  validationTextTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: DANGER_COLOR,
    marginBottom: 5,
  },
  validationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  validationText: { fontSize: 13, color: TEXT_COLOR },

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
