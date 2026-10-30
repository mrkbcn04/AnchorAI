// Registration Step 3 — Password + Agreements
// Nandito na lahat ng info from step 1 and step 2 (naibagsak na dito)
// Create a strong Password, confirm it, agree to Terms & Privacy.
// Once they click "Register," it sends them to the Verification OTP Screen.

import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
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
import LoadingDots from "../components/LoadingDots";

const APP_COLOR = "#DF475A";
const BORDER_COLOR = "#D1D5DB";
const TEXT_COLOR = "#374151";
const LINK_COLOR = "#3B82F6";
const DANGER_COLOR = "#DC2626";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

interface Step3FormData {
  password: string;
  confirmPassword: string;
  agreedToTermsAndPrivacy: boolean;
}

export default function RegistrationStep3Screen() {
  const params = useLocalSearchParams();

  const getParam = (key1: string, key2: string = "") => {
    if (params[key1] && typeof params[key1] === "string") return params[key1];
    if (key2 && params[key2] && typeof params[key2] === "string")
      return params[key2];
    return "";
  };

  const registrationEmail = getParam("email");
  const registrationFirstName = getParam("firstName", "firstname");
  const registrationLastName = getParam("lastName", "lastname");
  const registrationMiddleInitial = getParam("middleInitial", "middleinitial");
  const registrationSuffixName = getParam("suffix", "suffixName");
  const registrationBirthDate = getParam("birthDate", "birthdate");
  const registrationBarangay = getParam("barangay");

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState<Step3FormData>({
    password: "",
    confirmPassword: "",
    agreedToTermsAndPrivacy: false,
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof Step3FormData, string>>
  >({});

  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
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

  // ✅ REAL-TIME: Button is enabled ONLY when the combined checkbox is ticked.
  const isFormReady = useMemo(() => {
    return formData.agreedToTermsAndPrivacy;
  }, [formData.agreedToTermsAndPrivacy]);

  const handleInputChange = (
    field: keyof Step3FormData,
    value: string | boolean,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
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
    const newErrors: Partial<Record<keyof Step3FormData, string>> = {};

    const passwordsValid = validatePassword(
      formData.password,
      formData.confirmPassword,
    );

    if (!passwordsValid) {
      newErrors.password = "Password does not meet all requirements.";
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match.";
      } else if (formData.confirmPassword.length === 0) {
        newErrors.confirmPassword = "Confirmation is required.";
      }
      isValid = false;
    }

    if (formData.password.length === 0) {
      newErrors.password = "Password is required.";
      isValid = false;
    }
    if (formData.confirmPassword.length === 0) {
      newErrors.confirmPassword = "Confirmation is required.";
      isValid = false;
    }

    if (!formData.agreedToTermsAndPrivacy) {
      newErrors.agreedToTermsAndPrivacy =
        "You must agree to the Terms of Service and Privacy Policy.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async () => {
    // ✅ Guard: double-check even if button is already disabled
    if (!isFormReady || isLoading) return;
    if (!validate()) return;

    setLoadingLabel("Registering...");
    setIsLoading(true);

    setTimeout(async () => {
      setIsLoading(false);
      router.push({
        pathname: "/verify-registration",
        params: {
          email: registrationEmail,
          barangay: registrationBarangay,
          birthDate: registrationBirthDate,
          firstName: registrationFirstName,
          lastName: registrationLastName,
          middleInitial: registrationMiddleInitial,
          suffixName: registrationSuffixName,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          // ✅ Passed as string to persist through expo-router
          agreedToTerms: formData.agreedToTermsAndPrivacy.toString(),
        },
      });
    }, 1500);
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
          { color: check ? TEXT_COLOR : DANGER_COLOR },
        ]}
      >
        {text}
      </Text>
    </View>
  );

  const getInputStyle = (field: keyof Step3FormData) => [
    styles.input,
    errors[field] && styles.inputError,
  ];

  const getErrorMessage = (field: keyof Step3FormData): string | undefined => {
    if (field === "password" && errors.password) return errors.password;
    if (field === "confirmPassword" && errors.confirmPassword)
      return errors.confirmPassword;
    return undefined;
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

      <LoadingDots visible={isLoading} label={loadingLabel} />

      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.contentWrapper}>
            {/* Back Button */}
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Register</Text>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressActive} />
                <View style={styles.progressActive} />
                <View style={styles.progressActive} />
              </View>
            </View>

            {/* Form */}
            <View style={styles.formSpace}>
              {/* Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Password <Text style={styles.required}>*</Text>
                </Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={getInputStyle("password")}
                    placeholder="Enter password"
                    secureTextEntry={!showPassword}
                    value={formData.password}
                    onChangeText={(text) => {
                      handleInputChange("password", text);
                      if (errors.confirmPassword) {
                        setErrors((prev) => ({
                          ...prev,
                          confirmPassword: undefined,
                        }));
                      }
                      validatePassword(text, formData.confirmPassword);
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    <Feather
                      name={showPassword ? "eye" : "eye-off"}
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
                {getErrorMessage("password") && (
                  <Text style={styles.errorText}>
                    {getErrorMessage("password")}
                  </Text>
                )}
              </View>

              {/* Password Hints */}
              <View style={styles.validationHints}>
                {renderValidationHint(
                  passwordValidation.length,
                  "Should be 8-16 characters long",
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

              {/* Confirm Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Confirm Password <Text style={styles.required}>*</Text>
                </Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={getInputStyle("confirmPassword")}
                    placeholder="Confirm password"
                    secureTextEntry={!showConfirmPassword}
                    value={formData.confirmPassword}
                    onChangeText={(text) => {
                      handleInputChange("confirmPassword", text);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                      validatePassword(formData.password, text);
                    }}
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

              {/* Terms & Privacy */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Terms and Policies <Text style={styles.required}>*</Text>
                </Text>

                {/* Single Checkbox for Terms and Privacy */}
                <View style={styles.checkboxRow}>
                  <TouchableOpacity
                    onPress={() =>
                      handleInputChange(
                        "agreedToTermsAndPrivacy",
                        !formData.agreedToTermsAndPrivacy,
                      )
                    }
                    style={[
                      styles.checkbox,
                      errors.agreedToTermsAndPrivacy && styles.inputError,
                      formData.agreedToTermsAndPrivacy && {
                        backgroundColor: APP_COLOR,
                        borderColor: APP_COLOR,
                      },
                    ]}
                  >
                    {formData.agreedToTermsAndPrivacy && (
                      <Feather name="check" size={18} color="white" />
                    )}
                  </TouchableOpacity>
                  <Text style={styles.checkboxText}>
                    I've read and agree to the{" "}
                    <Text
                      onPress={() => router.push("/terms-of-service")}
                      style={styles.linkText}
                    >
                      Terms of Service
                    </Text>{" "}
                    and{" "}
                    <Text
                      onPress={() => router.push("/privacy-policy")}
                      style={styles.linkText}
                    >
                      Privacy Policy
                    </Text>
                    .
                  </Text>
                </View>
                {errors.agreedToTermsAndPrivacy && (
                  <Text style={styles.errorText}>
                    {errors.agreedToTermsAndPrivacy}
                  </Text>
                )}
              </View>

              {/* Submit Button — bouncy 3D press style */}
              <View style={styles.nextButtonWrapper}>
                {/* Base / "lip" layer */}
                <View
                  style={[
                    styles.nextButtonBase,
                    (!isFormReady || isLoading) && {
                      backgroundColor: "#9CA3AF",
                    },
                  ]}
                />

                {/* Top face */}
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
                          ? ["#E5E7EB", "#D1D5DB", "#D1D5DB"] // Solid 3D gray cap
                          : ["#EB5C6D", APP_COLOR, "#C23A4B"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.registerButton}
                    >
                      <Text
                        style={[
                          styles.nextButtonText,
                          (!isFormReady || isLoading) && { color: "#6B7280" },
                        ]}
                      >
                        {isLoading ? "Registering..." : "Register"}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  contentWrapper: { width: "100%", maxWidth: 400 },
  backButton: { marginBottom: 32, alignSelf: "flex-start" },
  header: { marginBottom: 40 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: TEXT_COLOR,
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
    backgroundColor: BORDER_COLOR,
    borderRadius: 9999,
  },
  formSpace: { gap: 20 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  required: { color: APP_COLOR },
  passwordContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    alignItems: "center",
    paddingRight: 10,
    height: 48,
  },
  input: { flex: 1, paddingHorizontal: 12, fontSize: 16, color: TEXT_COLOR },
  eyeButton: { padding: 5 },
  inputError: { borderColor: DANGER_COLOR, borderWidth: 2 },
  errorText: {
    fontSize: 13,
    color: DANGER_COLOR,
    marginTop: 4,
    marginBottom: 4,
  },
  validationHints: { marginTop: -10, marginBottom: 10, gap: 5 },
  validationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  validationText: { fontSize: 13, color: TEXT_COLOR, flex: 1 },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: BORDER_COLOR,
    borderRadius: 6,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxText: { flex: 1, fontSize: 14, color: TEXT_COLOR, lineHeight: 20 },
  linkText: {
    color: LINK_COLOR,
    fontWeight: "600",
    textDecorationLine: "underline",
  },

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
  registerButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },

  nextButtonText: { color: "white", fontWeight: "700", fontSize: 17 },
});
