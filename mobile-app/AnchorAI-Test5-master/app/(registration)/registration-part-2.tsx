// Step 2 ng Registration. Sa Step 1,
// dba yung user nag input ng name at email. Ngayon naman
// Birthdate and Barangay.

import { Feather, Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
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
  useColorScheme,
  View,
} from "react-native";
import BarangayPicker from "../components/BarangayPicker";
import LoadingDots from "../components/LoadingDots";

const APP_COLOR = "#DF475A";
const BORDER_COLOR = "#D1D5DB";
const TEXT_COLOR = "#374151";
const ICON_COLOR = "#4B5563";
const DANGER_COLOR = "#DC2626";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

interface Step2FormData {
  birthDate: Date | null;
  barangay: string;
}

export default function RegistrationStep2Screen() {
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

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === "dark";

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");

  const [formData, setFormData] = useState<Step2FormData>({
    birthDate: null,
    barangay: "",
  });

  // Raw text the user is typing into the Date of Birth field, kept in sync
  // with formData.birthDate (formatted as MM/DD/YYYY).
  const [birthDateText, setBirthDateText] = useState("");

  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [showBarangayPicker, setShowBarangayPicker] = useState(false);
  const [errors, setErrors] = useState<
    Partial<Record<keyof Step2FormData, string>>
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

  // ✅ REAL-TIME: Button enabled only when BOTH birthdate and barangay are set
  const isFormReady = useMemo(() => {
    return formData.birthDate !== null && formData.barangay.trim().length > 0;
  }, [formData.birthDate, formData.barangay]);

  // ─── Minimum age: user must be at least 13 years old ────────────────────────
  const minAgeCutoffDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setFullYear(d.getFullYear() - 13);
    d.setDate(d.getDate() - 1);
    return d;
  }, []);

  // Calendar navigation limit: today.
  const todayDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // ─── Barangay list ───────────────────────────────────────────────────────────
  const barangays = [
    "Assumption",
    "Bagong Buhay I",
    "Bagong Buhay II",
    "Bagong Buhay III",
    "Citrus",
    "Cuidad Real",
    "Dulong Bayan",
    "Fatima I",
    "Fatima II",
    "Fatima III",
    "Fatima IV",
    "Fatima V",
    "Fransisco Homes - Guijo",
    "Fransisco Homes - Narra",
    "Fransisco Homes - Mulawin",
    "Fransisco Homes - Yakal",
    "Gaya-gaya",
    "Graceville",
    "Gumaok Central",
    "Gumaok East",
    "Gumaok West",
    "Kaybanban",
    "Kaypian",
    "Lawang Pari",
    "Marharlika",
    "Minuyan I",
    "Minuyan II",
    "Minuyan III",
    "Minuyan IV",
    "Minuyan V",
    "Minuyan Proper",
    "Muzon East",
    "Muzon West",
    "Muzon Proper",
    "Muzon South",
    "Paradise III",
    "Poblacion",
    "Poblacion I",
    "San Isidro",
    "San Manuel",
    "San Pedro",
    "San Martin I",
    "San Martin II",
    "San Martin III",
    "San Martin IV",
    "San Martin De Porres",
    "San Rafael I",
    "San Rafael II",
    "San Rafael III",
    "San Rafael IV",
    "San Rafael V",
    "San Roque",
    "Sapang Palay Proper",
    "Sta. Cruz I",
    "Sta. Cruz II",
    "Sta. Cruz III",
    "Sta. Cruz IV",
    "Sta. Cruz V",
    "Sto. Cristo",
    "Sto. Niño I",
    "Sto. Niño II",
    "Tungkong Mangga",
  ];

  // ─── Typed date auto-formatting (MM/DD/YYYY) with Age Clamp ──────────────────
  const formatDateInput = (raw: string) => {
    let digits = raw.replace(/\D/g, "").slice(0, 8);

    let month = digits.slice(0, 2);
    let day = digits.slice(2, 4);
    let year = digits.slice(4, 8);

    const maxValidYear = minAgeCutoffDate.getFullYear();

    if (month.length === 2) {
      let m = parseInt(month, 10);
      if (m < 1) m = 1;
      if (m > 12) m = 12;
      month = m.toString().padStart(2, "0");
    }

    if (day.length === 2) {
      let d = parseInt(day, 10);
      const refYear = year.length === 4 ? parseInt(year, 10) : maxValidYear;
      const refMonth = month.length === 2 ? parseInt(month, 10) : 1;
      const maxDay = new Date(refYear, refMonth, 0).getDate();
      if (d < 1) d = 1;
      if (d > maxDay) d = maxDay;
      day = d.toString().padStart(2, "0");
    }

    if (year.length === 4) {
      let y = parseInt(year, 10);

      // Cap minimum year to 1900
      if (y < 1900) {
        y = 1900;
        year = y.toString();
      }

      // Cap maximum year to maxValidYear
      if (y > maxValidYear) {
        y = maxValidYear;
        year = y.toString();
      }

      // Exact boundary check for the cutoff date
      if (month.length === 2 && day.length === 2) {
        const inputDate = new Date(
          y,
          parseInt(month, 10) - 1,
          parseInt(day, 10),
        );
        inputDate.setHours(0, 0, 0, 0);

        if (inputDate > minAgeCutoffDate) {
          month = (minAgeCutoffDate.getMonth() + 1).toString().padStart(2, "0");
          day = minAgeCutoffDate.getDate().toString().padStart(2, "0");
          year = minAgeCutoffDate.getFullYear().toString();
        }
      }
    }

    let formatted = month;
    if (day.length > 0) formatted += "/" + day;
    if (year.length > 0) formatted += "/" + year;
    return formatted;
  };

  const handleBirthDateTextChange = (text: string) => {
    const formatted = formatDateInput(text);
    setBirthDateText(formatted);

    if (formatted.length === 10) {
      const [mm, dd, yyyy] = formatted.split("/").map((p) => parseInt(p, 10));
      const parsedDate = new Date(yyyy, mm - 1, dd);
      parsedDate.setHours(0, 0, 0, 0);
      setFormData((prev) => ({ ...prev, birthDate: parsedDate }));
    } else {
      setFormData((prev) => ({ ...prev, birthDate: null }));
    }

    if (errors.birthDate)
      setErrors((prev) => ({ ...prev, birthDate: undefined }));
  };

  // ─── Date handlers ───────────────────────────────────────────────────────────
  const showDatePicker = () => setIsDatePickerVisible(true);

  const onDateChange = (event: any, selectedDate?: Date) => {
    setIsDatePickerVisible(false);
    if (selectedDate) {
      setFormData((prev) => ({ ...prev, birthDate: selectedDate }));
      setBirthDateText(formatDate(selectedDate));
      if (errors.birthDate)
        setErrors((prev) => ({ ...prev, birthDate: undefined }));
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    const m = (date.getMonth() + 1).toString().padStart(2, "0");
    const d = date.getDate().toString().padStart(2, "0");
    const y = date.getFullYear();
    return `${m}/${d}/${y}`;
  };

  // ─── Barangay handler ────────────────────────────────────────────────────────
  const handleBarangaySelect = (value: string) => {
    setFormData((prev) => ({ ...prev, barangay: value }));
    setShowBarangayPicker(false);
    if (errors.barangay)
      setErrors((prev) => ({ ...prev, barangay: undefined }));
  };

  // ─── Validation ──────────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors: Partial<Record<keyof Step2FormData, string>> = {};
    let isValid = true;

    const birthDate = formData.birthDate;

    if (!birthDate) {
      newErrors.birthDate = "Date of Birth is required.";
      isValid = false;
    } else {
      const today = new Date();

      const currentYear = today.getFullYear();
      const birthYear = birthDate.getFullYear();

      if (isValid && (birthYear < 1900 || birthYear > currentYear)) {
        newErrors.birthDate =
          "Birth year must be between 1900 and " + currentYear + ".";
        isValid = false;
      }

      if (isValid && birthDate > minAgeCutoffDate) {
        newErrors.birthDate = "You must be at least 13 years old to register.";
        isValid = false;
      }
    }

    if (!formData.barangay || formData.barangay === "") {
      newErrors.barangay = "Barangay selection is required.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  // ─── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = () => {
    if (!isFormReady || isLoading) return;
    if (!validate()) return;

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      router.push({
        pathname: "/registration-part-3",
        params: {
          email: registrationEmail,
          barangay: formData.barangay,
          birthDate: formData.birthDate!.toISOString(),
          firstName: registrationFirstName,
          lastName: registrationLastName,
          middleInitial: registrationMiddleInitial,
          suffixName: registrationSuffixName,
        },
      });
    }, 1500);
  };

  const getInputStyle = (isError: boolean) => [
    styles.inputWrapper,
    isError && styles.inputError,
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
            {/* Back Button */}
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            {/* Header / Progress */}
            <View style={styles.header}>
              <Text style={styles.title}>Register</Text>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressActive} />
                <View style={styles.progressActive} />
                <View style={styles.progressInactive} />
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.formSpace}>
              {/* Date of Birth */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Date of Birth <Text style={styles.required}>*</Text>
                </Text>

                <View style={getInputStyle(!!errors.birthDate)}>
                  <TextInput
                    style={styles.inputText}
                    value={birthDateText}
                    onChangeText={handleBirthDateTextChange}
                    placeholder="MM/DD/YYYY"
                    placeholderTextColor={BORDER_COLOR}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                  <TouchableOpacity
                    onPress={showDatePicker}
                    style={styles.iconContainer}
                  >
                    <Feather name="calendar" size={24} color={ICON_COLOR} />
                  </TouchableOpacity>
                </View>

                {errors.birthDate && (
                  <Text style={styles.errorText}>{errors.birthDate}</Text>
                )}
              </View>

              {/* Native Date Picker */}
              {isDatePickerVisible && (
                <DateTimePicker
                  value={formData.birthDate || minAgeCutoffDate}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={onDateChange}
                  maximumDate={minAgeCutoffDate}
                  minimumDate={new Date(1900, 0, 1)}
                  accentColor={APP_COLOR}
                  textColor={TEXT_COLOR}
                  themeVariant={isDarkMode ? "dark" : "light"}
                />
              )}

              {/* Barangay Picker Trigger */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Barangays in San Jose del Monte{" "}
                  <Text style={styles.required}>*</Text>
                </Text>

                <TouchableOpacity
                  style={getInputStyle(!!errors.barangay)}
                  onPress={() => setShowBarangayPicker(true)}
                >
                  <Text
                    style={[
                      styles.inputText,
                      !formData.barangay && styles.placeholderText,
                    ]}
                  >
                    {formData.barangay || "Select Barangay"}
                  </Text>
                  <View style={styles.iconContainer}>
                    <Ionicons
                      name="chevron-down"
                      size={24}
                      color={ICON_COLOR}
                    />
                  </View>
                </TouchableOpacity>

                {errors.barangay && (
                  <Text style={styles.errorText}>{errors.barangay}</Text>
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

      {/* Custom Barangay Picker Modal */}
      <BarangayPicker
        visible={showBarangayPicker}
        onClose={() => setShowBarangayPicker(false)}
        barangays={barangays}
        selectedBarangay={formData.barangay}
        onSelect={handleBarangaySelect}
      />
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
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    height: 52,
    paddingHorizontal: 15,
    backgroundColor: "#FFFFFF",
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: TEXT_COLOR,
  },
  placeholderText: {
    color: BORDER_COLOR,
  },
  iconContainer: {
    marginLeft: 10,
  },
  inputError: {
    borderColor: DANGER_COLOR,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 13,
    color: DANGER_COLOR,
    marginTop: 4,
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
