import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  SafeAreaView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth, useUser } from "@clerk/clerk-expo";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";
import LoadingDots from "../../components/LoadingDots";
import ChangeNameSuccess from "../../components/ChangeNameSuccess";
import { useTheme } from "../../../context/ThemeContext";

// --- DEBOUNCE LOGIC ---
let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

// --- Color & Design Constants ---
const APP_COLOR = "#DF475A";
const DANGER_COLOR = "#DC2626";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";

// UI Constants for new 3D modern design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function FullNameChangeScreen() {
  const params = useLocalSearchParams();
  const { getToken } = useAuth();
  const { user } = useUser();
  const { isDarkMode } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    middleInitial: "",
    suffix: "",
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof typeof formData, string>>
  >({});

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

  // Ready when required fields (First Name & Last Name) are filled
  const isFormReady = useMemo(() => {
    return (
      formData.firstName.trim().length > 0 &&
      formData.lastName.trim().length > 0
    );
  }, [formData.firstName, formData.lastName]);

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

  useEffect(() => {
    setFormData({
      firstName: (params.firstName as string) || "",
      lastName: (params.lastName as string) || "",
      middleInitial: (params.middleInitial as string) || "",
      suffix: (params.suffix as string) || "",
    });
  }, []);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    let newValue = value;
    if (field === "middleInitial") newValue = value.toUpperCase().slice(0, 3);
    setFormData((prev) => ({ ...prev, [field]: newValue }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof typeof formData, string>> = {};
    let isValid = true;
    if (!formData.firstName.trim()) {
      newErrors.firstName = "First Name is required.";
      isValid = false;
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last Name is required.";
      isValid = false;
    }
    setErrors(newErrors);
    return isValid;
  };

  const handleSave = async () => {
    if (!isFormReady || isLoading) return;
    if (!validate()) return;

    setLoadingLabel("Updating name...");
    setIsLoading(true);

    try {
      let email = user?.primaryEmailAddress?.emailAddress;
      if (!email)
        email = (await AsyncStorage.getItem("userEmail")) || undefined;
      const accountId = await AsyncStorage.getItem("accountId");
      const token = await getToken();
      const locationStr = await getCurrentLocation();

      const updates: Record<string, string> = {};

      const initialFirst = ((params.firstName as string) || "").trim();
      const currentFirst = formData.firstName.trim();
      if (currentFirst !== initialFirst) updates.firstName = currentFirst;

      const initialLast = ((params.lastName as string) || "").trim();
      const currentLast = formData.lastName.trim();
      if (currentLast !== initialLast) updates.lastName = currentLast;

      const initialMiddle = ((params.middleInitial as string) || "").trim();
      const currentMiddle = formData.middleInitial.trim();
      if (currentMiddle !== initialMiddle)
        updates.middleInitial = currentMiddle;

      const initialSuffix = ((params.suffix as string) || "").trim();
      const currentSuffix = formData.suffix.trim();
      if (currentSuffix !== initialSuffix) updates.suffix = currentSuffix;

      if (Object.keys(updates).length === 0) {
        setIsLoading(false);
        setShowSuccessModal(true);
        return;
      }

      const response = await fetch(`${API_URL}/api/update-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email,
          accountId,
          ...updates,
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Failed to update name.");
      if (user) await user.reload();

      setIsLoading(false);
      setShowSuccessModal(true);
    } catch (error: any) {
      setIsLoading(false);
      Alert.alert(
        "Update Failed",
        error.message || "Please check your internet connection.",
      );
    }
  };

  const handleSuccessClose = withPreventDoubleTap(() => {
    setShowSuccessModal(false);
    router.back();
  });

  const getInputStyle = (field: keyof typeof formData) => [
    styles.input,
    isDarkMode && darkStyles.input,
    errors[field] && styles.inputError,
  ];

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode && darkStyles.safeArea]}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <LoadingDots visible={isLoading} label={loadingLabel} />
      <ChangeNameSuccess
        visible={showSuccessModal}
        onClose={handleSuccessClose}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContainer,
            isDarkMode && darkStyles.scrollContainer,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentWrapper}>
            {/* Back Button */}
            <TouchableOpacity
              onPress={withPreventDoubleTap(() => router.back())}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            {/* Header */}
            <View style={styles.header}>
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                Edit Full Name
              </Text>
              <View style={styles.titleLine} />
              <Text
                style={[
                  styles.subtitle,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Update your personal details below to keep your profile current.
              </Text>
            </View>

            {/* Form Fields */}
            <View style={styles.formSpace}>
              {/* First Name */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                >
                  First Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={getInputStyle("firstName")}
                  placeholder="Enter first name"
                  placeholderTextColor={isDarkMode ? "#64748B" : BORDER_COLOR}
                  value={formData.firstName}
                  onChangeText={(text) => handleInputChange("firstName", text)}
                />
                {errors.firstName && (
                  <Text style={styles.errorText}>{errors.firstName}</Text>
                )}
              </View>

              {/* Last Name */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                >
                  Last Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={getInputStyle("lastName")}
                  placeholder="Enter last name"
                  placeholderTextColor={isDarkMode ? "#64748B" : BORDER_COLOR}
                  value={formData.lastName}
                  onChangeText={(text) => handleInputChange("lastName", text)}
                />
                {errors.lastName && (
                  <Text style={styles.errorText}>{errors.lastName}</Text>
                )}
              </View>

              {/* Middle Initial & Suffix */}
              <View style={styles.grid}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text
                    style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                  >
                    Middle Initial
                  </Text>
                  <TextInput
                    style={getInputStyle("middleInitial")}
                    placeholder="M.I."
                    placeholderTextColor={isDarkMode ? "#64748B" : BORDER_COLOR}
                    value={formData.middleInitial}
                    maxLength={3}
                    onChangeText={(text) =>
                      handleInputChange("middleInitial", text)
                    }
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text
                    style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                  >
                    Suffix
                  </Text>
                  <TextInput
                    style={getInputStyle("suffix")}
                    placeholder="e.g. Jr."
                    placeholderTextColor={isDarkMode ? "#64748B" : BORDER_COLOR}
                    value={formData.suffix}
                    maxLength={4}
                    onChangeText={(text) => handleInputChange("suffix", text)}
                  />
                </View>
              </View>

              {/* Save Button — Bouncy 3D Press Style */}
              <View style={styles.saveButtonWrapper}>
                {/* Base / "lip" layer */}
                <View
                  style={[
                    styles.saveButtonBase,
                    (!isFormReady || isLoading) && {
                      backgroundColor: isDarkMode ? "#334155" : "#9CA3AF",
                    },
                  ]}
                />

                {/* Top face */}
                <Animated.View
                  style={[
                    styles.saveButtonCap,
                    { transform: [{ translateY: buttonTranslateY }] },
                  ]}
                >
                  <Pressable
                    onPress={handleSave}
                    onPressIn={handleButtonPressIn}
                    onPressOut={handleButtonPressOut}
                    disabled={!isFormReady || isLoading}
                    style={styles.saveButtonPressable}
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
                      style={styles.saveButton}
                    >
                      <Text
                        style={[
                          styles.saveButtonText,
                          (!isFormReady || isLoading) && {
                            color: isDarkMode ? "#94A3B8" : "#6B7280",
                          },
                        ]}
                      >
                        {isLoading ? "Saving..." : "Save Changes"}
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
    backgroundColor: "transparent",
    zIndex: 1,
  },
  contentWrapper: { width: "100%", maxWidth: 400 },
  backButton: { marginBottom: 32, alignSelf: "flex-start" },
  header: { marginBottom: 32 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 8,
    color: TEXT_COLOR,
  },
  titleLine: {
    width: 60,
    height: 4,
    backgroundColor: APP_COLOR,
    marginBottom: 16,
    borderRadius: 2,
  },
  subtitle: { fontSize: 16, lineHeight: 24, color: "#666" },
  formSpace: { gap: 24 },
  inputGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  required: { color: APP_COLOR },
  input: {
    width: "100%",
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: "transparent",
    paddingVertical: 10,
    paddingHorizontal: 0,
    fontSize: 16,
    color: TEXT_COLOR,
  },
  inputError: { borderBottomColor: DANGER_COLOR, borderBottomWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  grid: { flexDirection: "row", gap: 16 },

  // --- 3D BUTTON STYLES ---
  saveButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 20,
  },
  saveButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BUTTON_BASE_COLOR,
  },
  saveButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  saveButtonPressable: {
    flex: 1,
    borderRadius: 9999,
  },
  saveButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
});

const darkStyles = StyleSheet.create({
  safeArea: { backgroundColor: "#0B1120" },
  scrollContainer: { backgroundColor: "transparent" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  input: { borderBottomColor: "#334155", color: "#F8FAFC" },
});
