// First step of registration
// Hihingin yung name at email tas ipapasa sa Step 2
// nandito rin yung validation if may registered email na sila

// mga imports
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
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

// --- Constants ---
const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";
const DANGER_COLOR = "#DC2626";
const PLACEHOLDER_GRAY = "#9CA3AF";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

interface FormData {
  firstName: string;
  lastName: string;
  middleInitial: string;
  suffix: string;
  email: string;
}

export default function RegistrationScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");

  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    middleInitial: "",
    suffix: "None",
    email: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {},
  );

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

  // ✅ REAL-TIME: Button is enabled only when all required fields have content.
  // firstName, lastName, and email are required. middleInitial and suffix are optional.
  const isFormReady = useMemo(() => {
    return (
      formData.firstName.trim().length > 0 &&
      formData.lastName.trim().length > 0 &&
      formData.email.trim().length > 0
    );
  }, [formData.firstName, formData.lastName, formData.email]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(false);
      setErrors({});
    }, []),
  );

  const handleInputChange = (field: keyof FormData, value: string) => {
    let newValue = value;
    let maxLength = 0;

    // 1. Strip non-alphabetical characters for name fields (allow spaces)
    if (
      field === "firstName" ||
      field === "lastName" ||
      field === "middleInitial" ||
      field === "suffix"
    ) {
      newValue = newValue.replace(/[^a-zA-Z\s]/g, "");
    }

    switch (field) {
      case "firstName":
      case "lastName":
        maxLength = 50;
        break;
      case "middleInitial":
        maxLength = 3;
        newValue = newValue.toUpperCase();
        break;
      case "suffix":
        maxLength = 4;
        break;
      case "email":
        maxLength = 255;
        // Don't strip characters from emails, just let the standard email regex validation handle it
        break;
      default:
        break;
    }

    if (maxLength > 0 && newValue.length > maxLength) {
      newValue = newValue.substring(0, maxLength);
    }

    setFormData((prev) => ({ ...prev, [field]: newValue }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    let isValid = true;

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First Name is required.";
      isValid = false;
    } else if (formData.firstName.trim().length < 3) {
      newErrors.firstName = "First Name must be at least 3 characters.";
      isValid = false;
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last Name is required.";
      isValid = false;
    } else if (formData.lastName.trim().length < 3) {
      newErrors.lastName = "Last Name must be at least 3 characters.";
      isValid = false;
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
      isValid = false;
    } else if (!formData.email.includes("@")) {
      newErrors.email = 'Email address must contain the "@" symbol.';
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
      isValid = false;
    } else {
      const domain = formData.email.trim().split("@")[1]?.toLowerCase();
      const allowedDomains = ["gmail.com", "yahoo.com", "icloud.com"];

      if (!domain.endsWith(".com")) {
        newErrors.email = 'Email address must end with ".com".';
        isValid = false;
      } else if (!allowedDomains.includes(domain)) {
        newErrors.email =
          "Only Gmail, Yahoo, and iCloud email addresses are supported.";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async () => {
    if (!isFormReady || isLoading) return;
    if (!validate()) return;

    setIsLoading(true);

    try {
      // We only need ONE API call now, since /api/check-email handles the archive check
      const response = await fetch(`${API_URL}/api/check-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();

      // ✅ 1. Check Archived First
      if (data.isArchived) {
        setIsLoading(false);
        setErrors((prev) => ({
          ...prev,
          email: "Account has been permanently archived and deactivated.",
        }));
        return;
      }

      // ✅ 2. Check standard exists
      if (data.exists) {
        setIsLoading(false);
        setErrors((prev) => ({
          ...prev,
          email: "This email is already associated with an account.",
        }));
        return;
      }

      // ✅ 3. Success - proceed to next step
      setIsLoading(false);
      router.push({
        pathname: "/registration-part-2",
        params: {
          email: formData.email,
          firstname: formData.firstName,
          lastname: formData.lastName,
          middleinitial: formData.middleInitial,
          suffix: formData.suffix,
        },
      });
    } catch (error) {
      console.error("Network Error:", error);
      setIsLoading(false);
      alert("Connection error. Please check your internet.");
    }
  };

  const getInputStyle = (field: keyof FormData) => [
    styles.input,
    errors[field] && styles.inputError,
  ];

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
              <Text style={styles.title}>Register</Text>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressActive} />
                <View style={styles.progressInactive} />
                <View style={styles.progressInactive} />
              </View>
            </View>

            <View style={styles.formSpace}>
              {/* First Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  First Name <Text style={styles.required}>*</Text>
                  <Text style={styles.hint}> (Min. 3 characters)</Text>
                </Text>
                <TextInput
                  style={getInputStyle("firstName")}
                  placeholder="Enter first name"
                  placeholderTextColor={BORDER_COLOR}
                  value={formData.firstName}
                  onChangeText={(text) => handleInputChange("firstName", text)}
                  returnKeyType="next"
                />
                {errors.firstName && (
                  <Text style={styles.errorText}>{errors.firstName}</Text>
                )}
              </View>

              {/* Last Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Last Name <Text style={styles.required}>*</Text>
                  <Text style={styles.hint}> (Min. 3 characters)</Text>
                </Text>
                <TextInput
                  style={getInputStyle("lastName")}
                  placeholder="Enter last name"
                  placeholderTextColor={BORDER_COLOR}
                  value={formData.lastName}
                  onChangeText={(text) => handleInputChange("lastName", text)}
                  returnKeyType="next"
                />
                {errors.lastName && (
                  <Text style={styles.errorText}>{errors.lastName}</Text>
                )}
              </View>

              {/* Middle Initial & Suffix */}
              <View style={styles.grid}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Middle Initial</Text>
                  <TextInput
                    style={getInputStyle("middleInitial")}
                    placeholder="M.I."
                    placeholderTextColor={PLACEHOLDER_GRAY}
                    value={formData.middleInitial}
                    onChangeText={(text) =>
                      handleInputChange("middleInitial", text)
                    }
                    returnKeyType="next"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Suffix</Text>
                  <TextInput
                    style={getInputStyle("suffix")}
                    placeholder="E.g: Jr., Sr."
                    placeholderTextColor={PLACEHOLDER_GRAY}
                    value={formData.suffix === "None" ? "" : formData.suffix}
                    onChangeText={(text) => handleInputChange("suffix", text)}
                  />
                </View>
              </View>

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Email <Text style={styles.required}>*</Text>
                  <Text style={styles.hint}>
                    {" "}
                    (Gmail, Yahoo, or iCloud only)
                  </Text>
                </Text>
                <TextInput
                  style={getInputStyle("email")}
                  placeholder="Enter email"
                  placeholderTextColor={BORDER_COLOR}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={(text) => handleInputChange("email", text)}
                  returnKeyType="done"
                />
                {errors.email && (
                  <Text style={styles.errorText}>{errors.email}</Text>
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
                      style={styles.nextButton}
                    >
                      <Text
                        style={[
                          styles.nextButtonText,
                          (!isFormReady || isLoading) && { color: "#6B7280" },
                        ]}
                      >
                        {isLoading ? "Loading..." : "Next"}
                      </Text>
                      {!isLoading && (
                        <Feather
                          name="arrow-right"
                          size={18}
                          color={!isFormReady || isLoading ? "#6B7280" : "#fff"}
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
    backgroundColor: BORDER_COLOR,
    borderRadius: 9999,
  },
  formSpace: { gap: 20 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  required: { color: APP_COLOR },
  input: {
    width: "100%",
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: "transparent",
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontSize: 16,
    color: TEXT_COLOR,
  },
  inputError: { borderBottomColor: DANGER_COLOR, borderBottomWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  grid: { flexDirection: "row", gap: 16 },
  hint: {
    fontSize: 11,
    fontStyle: "italic",
    color: PLACEHOLDER_GRAY,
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
