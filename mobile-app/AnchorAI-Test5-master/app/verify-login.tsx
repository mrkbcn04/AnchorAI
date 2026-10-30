import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import DeviceInfo from "react-native-device-info";
import LoadingDots from "./components/LoadingDots";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";
const DANGER_COLOR = "#DC2626";
const SUCCESS_COLOR = "#10B981";

const INITIAL_TIME = 180; // 3 minutes cooldown

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

export default function VerifyLoginScreen() {
  const params = useLocalSearchParams();
  const userEmail = typeof params.email === "string" ? params.email : "";
  const OTP_LENGTH = 4;

  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [isLoading, setIsLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(INITIAL_TIME);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isInputFocused, setIsInputFocused] = useState(false);

  const hiddenInputRef = useRef<TextInput | null>(null);

  const code = useMemo(() => {
    return Array.from({ length: OTP_LENGTH }, (_, i) => otp[i] ?? "");
  }, [otp]);

  const focusedIndex = isInputFocused
    ? Math.min(otp.length, OTP_LENGTH - 1)
    : -1;

  const isFormReady = useMemo(() => {
    return otp.length === OTP_LENGTH;
  }, [otp]);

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

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
  };

  const maskEmail = (email: string): string => {
    if (!email || !email.includes("@")) return email;

    const [localPart, domain] = email.split("@");

    // Prevent RangeError crash if localPart is too short
    if (!localPart || localPart.length === 0) return email;
    if (localPart.length <= 2) {
      return `${localPart[0]}*@${domain}`;
    }

    return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}@${domain}`;
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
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

  const formatTime = (time: number) => {
    const m = Math.floor(time / 60);
    const s = time % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timer > 0) {
      interval = setInterval(() => setTimer((p) => p - 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  useFocusEffect(
    useCallback(() => {
      const focusTimer = setTimeout(() => {
        hiddenInputRef.current?.focus();
      }, 400);
      return () => clearTimeout(focusTimer);
    }, []),
  );

  const handleOtpChange = (text: string) => {
    if (error) setError(null);
    if (successMessage) setSuccessMessage(null);
    const numeric = text.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH);
    setOtp(numeric);
  };

  const handleSubmit = async () => {
    if (!isFormReady || isLoading) return; // Safely block early submission

    setLoadingLabel("Verifying code...");
    setIsLoading(true);

    try {
      const locationStr = await getCurrentLocation();

      const response = await fetch(`${API_URL}/api/check-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email: userEmail,
          otp: otp, // Use direct state
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        if (data.token) {
          // Wrap all saved payloads in String() to prevent native AsyncStorage crashes
          await AsyncStorage.setItem("userToken", String(data.token));
          await AsyncStorage.setItem("userEmail", String(userEmail));

          if (data.user?.accountId) {
            await AsyncStorage.setItem(
              "accountId",
              String(data.user.accountId),
            );
          }
          if (data.activeSessionId) {
            await AsyncStorage.setItem(
              "activeSessionId",
              String(data.activeSessionId),
            );
          }

          setTimeout(() => {
            setIsLoading(false);
            router.replace("/(tabs)/home");
          }, 1000);
          return;
        } else {
          setError("Login failed: No token received.");
        }
      } else {
        setError(data.error || "Incorrect code.");
      }
    } catch (err) {
      setError("Connection error. Please check your internet.");
    }

    setIsLoading(false);
  };

  const handleResend = async () => {
    setTimer(INITIAL_TIME);
    setError(null);
    setSuccessMessage(null);
    setLoadingLabel("Resending code...");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: userEmail, type: "login" }),
      });

      if (response.ok) {
        setSuccessMessage("OTP has been resent.");
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.error || "Failed to resend code. Please try again.");
      }
    } catch (e) {
      setError("Connection error. Failed to resend code.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
              <Text style={styles.title}>Two-Step Verification</Text>
              <View style={styles.titleLine} />
              <Text style={styles.subtitle}>
                Code has been sent to{" "}
                <Text style={styles.email}>{maskEmail(userEmail)}</Text>.{"\n"}
                Enter the code to verify your account.
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { marginTop: 8, fontSize: 13, fontStyle: "italic" },
                ]}
              >
                Heads up: If you don't see the code in your main inbox, please
                double-check your spam or junk folder.
              </Text>
            </View>

            <View style={styles.formSpace}>
              <Text style={styles.inputLabel}>Enter Code</Text>

              <View style={styles.codeInputWrapper}>
                <View style={styles.codeInputContainer} pointerEvents="none">
                  {code.map((digit, index) => (
                    <View
                      key={index}
                      style={[
                        styles.codeInputBox,
                        error && styles.inputError,
                        focusedIndex === index && {
                          borderColor: APP_COLOR,
                          borderWidth: 2,
                          backgroundColor: "#FFF",
                        },
                      ]}
                    >
                      <Text style={styles.codeInputText}>{digit}</Text>
                    </View>
                  ))}
                </View>

                <TextInput
                  ref={hiddenInputRef}
                  value={otp}
                  onChangeText={handleOtpChange}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  style={styles.overlayInput}
                  caretHidden
                  selectionColor="transparent"
                />
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}
              {successMessage && (
                <Text style={[styles.errorText, { color: SUCCESS_COLOR }]}>
                  {successMessage}
                </Text>
              )}

              <View style={styles.resendContainer}>
                <View style={styles.resendRow}>
                  <Text style={styles.resendText}>Didn't Receive Code?</Text>
                  <TouchableOpacity
                    onPress={handleResend}
                    disabled={isLoading || timer > 0}
                  >
                    <Text
                      style={[
                        styles.resendLink,
                        (isLoading || timer > 0) && styles.resendLinkDisabled,
                      ]}
                    >
                      Resend Code
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.resendTimer}>
                  Code valid for{" "}
                  <Text style={styles.timerNumber}>{formatTime(timer)}</Text>
                </Text>
              </View>

              <View style={styles.nextButtonWrapper}>
                <View
                  style={[
                    styles.nextButtonBase,
                    (!isFormReady || isLoading) && {
                      backgroundColor: "#9CA3AF",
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
                          ? ["#E5E7EB", "#D1D5DB", "#D1D5DB"]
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
                        {isLoading ? "Verifying..." : "Verify"}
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
    borderRadius: 2,
    marginBottom: 16,
  },
  subtitle: { fontSize: 16, color: "#6B7280" },
  email: { fontWeight: "bold", color: TEXT_COLOR },
  formSpace: { gap: 40 },
  inputLabel: { fontSize: 16, fontWeight: "600", color: TEXT_COLOR },
  codeInputContainer: { flexDirection: "row", justifyContent: "space-between" },
  codeInputBox: {
    width: 60,
    height: 60,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  codeInputText: {
    fontSize: 24,
    fontWeight: "bold",
    color: TEXT_COLOR,
    textAlign: "center",
  },
  codeInputWrapper: { position: "relative" },
  overlayInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },
  inputError: { borderColor: DANGER_COLOR, borderWidth: 2 },
  errorText: {
    fontSize: 14,
    color: DANGER_COLOR,
    marginTop: -30,
    textAlign: "center",
  },
  resendContainer: { alignItems: "center", gap: 6, marginTop: -10 },
  resendRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  resendText: { fontSize: 14, color: "#6B7280" },
  resendLink: { fontSize: 14, fontWeight: "bold", color: APP_COLOR },
  resendLinkDisabled: { color: "#9CA3AF" },
  resendTimer: { fontSize: 14, color: "#6B7280" },
  timerNumber: { fontWeight: "bold", color: APP_COLOR },
  nextButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 15,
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
  nextButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
});
