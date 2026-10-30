// This is the "Profile Completion" screen. After a user logs in
// (especially with Google), they will have to set a "Birthdate" and
// "Barangay". This screen forces them to fill those
// details in before they can enter the main app (/home).

// After to mag Sign in with Google, Dito sila mapupunta

// Mga imports
import { useClerk, useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import BarangayPicker from "../components/BarangayPicker"; // ✅ Import Custom Picker
import ContinueGoogleLogin from "../components/ContinueGoogleLogin";
import LoadingDots from "../components/LoadingDots";

// Mga kulay na gagamitin sa screen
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

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function BirthBarangayScreen() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const params = useLocalSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [showContinueModal, setShowContinueModal] = useState(false);

  const colorScheme = useColorScheme();

  // --- Form State ---
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [barangay, setBarangay] = useState("");

  // Date and Picker state
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBarangayPicker, setShowBarangayPicker] = useState(false); // ✅ Custom Picker State
  const [birthDateText, setBirthDateText] = useState("");

  const [errors, setErrors] = useState<{
    birthDate?: string;
    barangay?: string;
  }>({});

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

  // ─── Minimum age: user must be at least 1 year old ─────────────────────────
  // If today is Sept 14, the latest selectable birthdate is Sept 13 of last
  // year. Sept 14 of last year is excluded because that date would make the
  // user turn exactly 1 year old *today*, not yet past their first birthday.

  // ─── Minimum age: user must be at least 13 years old ─────────────────────────
  const maxBirthDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setFullYear(d.getFullYear() - 13); // Changed from 1 to 13
    d.setDate(d.getDate() - 1);
    return d;
  }, []);

  const redirectLock = useRef(false);

  // ─── Always start with the lock open when this screen mounts.
  // If the user arrives here after a failed save attempt (network error),
  // the lock from the prior attempt must be cleared so Done works again.
  useEffect(() => {
    redirectLock.current = false;
  }, []);

  // ---------------------------------------------------------------------

  useEffect(() => {
    // ✅ FAIL-SAFE: If the backend routing failed but Clerk already knows
    // the user is onboarded, instantly bounce them to the home screen.
    if (user && user.unsafeMetadata?.onboarded) {
      router.replace("/(tabs)/home");
      return; // Stop execution to prevent modal from showing
    }

    if (!params.justLoggedIn) {
      setShowContinueModal(true);
    }
  }, [params, user]);

  const handleSignOut = async () => {
    setShowContinueModal(false);
    setIsLoading(true);
    setTimeout(async () => {
      try {
        await signOut();
        router.replace("/login");
      } catch (err) {
        console.error("Error signing out:", err);
        setIsLoading(false);
      }
    }, 1500);
  };

  // ---------------------------------------------------------------------
  // *** BACK BUTTON LOGIC ***
  const lastBackPress = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        redirectLock.current = false;
      }
      const onBackPress = () => {
        if (showContinueModal || isLoading) return true;
        const currentTime = Date.now();
        const DOUBLE_PRESS_DELAY = 2000;

        if (currentTime - lastBackPress.current < DOUBLE_PRESS_DELAY) {
          BackHandler.exitApp();
          return true;
        }

        lastBackPress.current = currentTime;
        if (Platform.OS === "android") {
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        }
        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [showContinueModal, isLoading]),
  );

  // ---------------------------------------------------------------------
  // Mga barangay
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

  // ---------------------------------------------------------------------

  // ─── Typed date auto-formatting (MM/DD/YYYY) with Age Clamp ──────────────────
  const formatDateInput = (raw: string) => {
    let digits = raw.replace(/\D/g, "").slice(0, 8);

    let month = digits.slice(0, 2);
    let day = digits.slice(2, 4);
    let year = digits.slice(4, 8);

    const maxValidYear = maxBirthDate.getFullYear();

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

        if (inputDate > maxBirthDate) {
          month = (maxBirthDate.getMonth() + 1).toString().padStart(2, "0");
          day = maxBirthDate.getDate().toString().padStart(2, "0");
          year = maxBirthDate.getFullYear().toString();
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
      setBirthDate(parsedDate);
    } else {
      setBirthDate(null);
    }

    if (errors.birthDate)
      setErrors((prev) => ({ ...prev, birthDate: undefined }));
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    const m = (date.getMonth() + 1).toString().padStart(2, "0");
    const d = date.getDate().toString().padStart(2, "0");
    const y = date.getFullYear();
    return `${m}/${d}/${y}`;
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setBirthDate(selectedDate);
      setBirthDateText(formatDate(selectedDate));
      if (errors.birthDate)
        setErrors((prev) => ({ ...prev, birthDate: undefined }));
    }
  };

  const handleBarangaySelect = (selected: string) => {
    setBarangay(selected);
    setShowBarangayPicker(false);
    if (errors.barangay)
      setErrors((prev) => ({ ...prev, barangay: undefined }));
  };

  const validate = () => {
    let newErrors: { birthDate?: string; barangay?: string } = {};
    let isValid = true;

    if (!birthDate) {
      newErrors.birthDate = "Birthdate is required.";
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

      if (isValid && birthDate > maxBirthDate) {
        newErrors.birthDate = "You must be at least 13 years old to continue.";
        isValid = false;
      }
    }

    if (!barangay || barangay === "") {
      newErrors.barangay = "Barangay selection is required.";
      isValid = false;
    }
    setErrors(newErrors);
    return isValid;
  };

  // ---------------------------------------------------------------------

  const handleDone = () => {
    if (!validate() || !user) return;
    proceedSave();
  };

  const proceedSave = async () => {
    if (redirectLock.current) return;
    redirectLock.current = true;

    setLoadingLabel("Saving profile...");
    setIsLoading(true);

    try {
      const userData = {
        clerkId: user!.id,
        email: user!.primaryEmailAddress?.emailAddress,
        firstName: user!.firstName || "",
        lastName: user!.lastName || "",
        birthdate: birthDate?.toISOString(),
        barangay: barangay,
      };

      const response = await fetch(`${API_URL}/api/sync-google-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        throw new Error("Backend sync failed");
      }

      await user!.update({
        unsafeMetadata: {
          ...user!.unsafeMetadata,
          birthday: birthDate?.toISOString(),
          barangay: barangay,
          onboarded: true,
        },
      });

      setTimeout(() => {
        setIsLoading(false);
        router.replace("/(tabs)/home");
      }, 500);
    } catch (err) {
      console.error("Failed to save profile:", err);
      redirectLock.current = false;
      setIsLoading(false);
      alert("Failed to save details. Please check your internet connection.");
    }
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

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Title */}
          <View style={styles.headerContainer}>
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={() => setShowContinueModal(true)}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <Text style={styles.headerTitle}>Almost there!</Text>
            <Text style={styles.headerSubtitle}>
              Please complete your profile details to continue.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            {/* Birthday */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Birthdate</Text>

              <View
                style={[
                  styles.inputWrapper,
                  errors.birthDate && styles.inputError,
                ]}
              >
                <TextInput
                  style={[styles.textInputDisplay, { paddingVertical: 0 }]}
                  value={birthDateText}
                  onChangeText={handleBirthDateTextChange}
                  placeholder="MM/DD/YYYY"
                  placeholderTextColor={BORDER_COLOR}
                  keyboardType="number-pad"
                  maxLength={10}
                />
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={styles.iconContainer}
                >
                  <Feather name="calendar" size={24} color={ICON_COLOR} />
                </TouchableOpacity>
              </View>

              {errors.birthDate && (
                <Text style={styles.errorText}>{errors.birthDate}</Text>
              )}

              {showDatePicker && (
                <DateTimePicker
                  value={birthDate || maxBirthDate}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={handleDateChange}
                  maximumDate={maxBirthDate}
                  minimumDate={new Date(1900, 0, 1)}
                  themeVariant="light"
                />
              )}
            </View>

            {/* ✅ BARANGAY CUSTOM PICKER TRIGGER */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Barangay</Text>
              <TouchableOpacity
                style={[
                  styles.inputWrapper,
                  errors.barangay && styles.inputError,
                ]}
                onPress={() => setShowBarangayPicker(true)}
              >
                <Text
                  style={[
                    styles.textInputDisplay,
                    !barangay && { color: "#9CA3AF" },
                  ]}
                >
                  {barangay || "Select Barangay"}
                </Text>

                <View style={styles.iconContainer}>
                  <Ionicons name="chevron-down" size={24} color={ICON_COLOR} />
                </View>
              </TouchableOpacity>

              {errors.barangay && (
                <Text style={styles.errorText}>{errors.barangay}</Text>
              )}
            </View>

            {/* Submit Button — bouncy 3D press style */}
            <View style={styles.nextButtonWrapper}>
              {/* Base / "lip" layer */}
              <View style={styles.nextButtonBase} />

              {/* Top face */}
              <Animated.View
                style={[
                  styles.nextButtonCap,
                  { transform: [{ translateY: buttonTranslateY }] },
                ]}
              >
                <Pressable
                  onPress={handleDone}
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
                      {isLoading ? "Saving..." : "Done"}
                    </Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ContinueGoogleLogin
        visible={showContinueModal}
        onContinue={() => setShowContinueModal(false)}
        onSignOut={handleSignOut}
      />

      <LoadingDots visible={isLoading} label={loadingLabel} />

      {/* ✅ CUSTOM PICKER COMPONENT */}
      <BarangayPicker
        visible={showBarangayPicker}
        onClose={() => setShowBarangayPicker(false)}
        barangays={barangays}
        selectedBarangay={barangay}
        onSelect={handleBarangaySelect}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFEFB", overflow: "hidden" },
  keyboardView: { flex: 1 },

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

  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
    zIndex: 1,
  },
  headerContainer: { marginBottom: 40 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    marginLeft: -10,
  },
  backButton: { padding: 10 },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  headerSubtitle: { fontSize: 16, color: TEXT_COLOR, lineHeight: 24 },
  formContainer: { gap: 20 },
  inputGroup: { marginBottom: 4 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
    marginBottom: 8,
    marginLeft: 4,
  },

  // ✅ UNIFIED INPUT STYLE
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8, // Adjusted to match new UI radius preference
    backgroundColor: "transparent",
    height: 52,
    paddingHorizontal: 15,
    position: "relative",
  },
  textInputDisplay: {
    flex: 1,
    fontSize: 16,
    color: TEXT_COLOR,
    textAlignVertical: "center",
  },
  iconContainer: {
    justifyContent: "center",
    marginLeft: 10,
  },
  inputError: { borderColor: DANGER_COLOR, borderWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 6, marginLeft: 4 },

  // --- BUTTON STYLES ---
  nextButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 20,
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
});
