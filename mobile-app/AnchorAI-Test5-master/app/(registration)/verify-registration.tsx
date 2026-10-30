import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";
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
import SuccessRegistration from "../components/SuccessRegistration";

const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";
const DANGER_COLOR = "#DC2626";
const SUCCESS_COLOR = "#10B981";
const DISABLED_COLOR = "#D1D5DB";

const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

const INITIAL_TIME = 180; // 3 minutes cooldown

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function VerifyRegistrationScreen() {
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
  const registrationSuffixName = getParam("suffix");
  const registrationBirthDate = getParam("birthDate", "birthdate");
  const registrationBarangay = getParam("barangay");
  const registrationPassword = getParam("password");
  const registrationAgreedToTerms = getParam("agreedToTerms");

  const OTP_LENGTH = 4;

  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(INITIAL_TIME);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const hiddenInputRef = useRef<TextInput | null>(null);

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

  const code = useMemo(() => {
    return Array.from({ length: OTP_LENGTH }, (_, i) => otp[i] ?? "");
  }, [otp]);

  const focusedIndex = isInputFocused
    ? Math.min(otp.length, OTP_LENGTH - 1)
    : -1;

  const isFormReady = useMemo(() => {
    return otp.length === OTP_LENGTH;
  }, [otp]);

  const maskEmail = (email: string): string => {
    if (!email || !email.includes("@")) return email;

    const [localPart, domain] = email.split("@");

    if (localPart.length <= 2) {
      return `${localPart[0]}${"*".repeat(localPart.length - 1)}@${domain}`;
    }

    return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}@${domain}`;
  };

  const sendOtpToEmail = async () => {
    console.log("Attempting to send OTP to:", registrationEmail);
    try {
      const response = await fetch(`${API_URL}/api/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email: registrationEmail }),
      });

      const textResponse = await response.text();
      const result = JSON.parse(textResponse);

      if (!response.ok) {
        throw new Error(result.error || "Server error");
      }
      console.log("✅ OTP Sent Successfully");
    } catch (err) {
      console.error("Failed to send OTP:", err);
    }
  };

  useEffect(() => {
    if (registrationEmail) {
      sendOtpToEmail();
    } else {
      setError("Error: No email found. Please go back and try again.");
    }
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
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

  const formatTime = (time: number) => {
    const m = Math.floor(time / 60);
    const s = time % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleResendCode = () => {
    if (timer === 0) {
      setResending(true);
      setTimer(INITIAL_TIME);
      setError(null);
      setSuccessMessage(null);
      sendOtpToEmail();
      setTimeout(() => {
        setResending(false);
        setSuccessMessage("OTP has been resent.");
      }, 1000);
    }
  };

  const handleOtpChange = (text: string) => {
    if (error) setError(null);
    if (successMessage) setSuccessMessage(null);
    const numeric = text.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH);
    setOtp(numeric);
  };

  const handleSubmit = async () => {
    if (!isFormReady || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const enteredOtp = otp;

      const finalUserData = {
        email: registrationEmail,
        firstName: registrationFirstName,
        lastName: registrationLastName,
        middleInitial: registrationMiddleInitial,
        suffix: registrationSuffixName,
        birthDate: registrationBirthDate,
        barangay: registrationBarangay,
        password: registrationPassword,
        agreedToTerms: registrationAgreedToTerms,
      };

      console.log("Submitting User Data:", finalUserData);

      const response = await fetch(`${API_URL}/api/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email: registrationEmail,
          otp: enteredOtp,
          userData: finalUserData,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // --- AUTO-LOGIN PROCESS ---
        try {
          const os = Platform.OS === "ios" ? "iOS" : "Android";
          const deviceModel = DeviceInfo
            ? `${os} ${DeviceInfo.getModel()}`
            : "Unknown Device";

          let locationStr = "Unknown Location";
          try {
            if (Location) {
              const { status } = await Location.getForegroundPermissionsAsync();
              if (status === "granted") {
                const location = await Location.getCurrentPositionAsync({
                  accuracy: Location.Accuracy.Balanced,
                });
                const place = await Location.reverseGeocodeAsync({
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                });
                if (place && place.length > 0) {
                  const p = place[0];
                  locationStr = [p.city, p.region, p.country]
                    .filter(Boolean)
                    .join(", ");
                }
              }
            }
          } catch (locErr) {
            console.warn("Auto-login location fetch failed", locErr);
          }

          // Call the login endpoint seamlessly in the background
          const loginRes = await fetch(`${API_URL}/api/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "true",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              email: registrationEmail,
              password: registrationPassword,
              deviceModel: deviceModel,
              location: locationStr,
            }),
          });

          const loginData = await loginRes.json();

          // Ensure local storage captures the session so router passes the auth guard
          if (loginRes.ok && loginData.token) {
            await AsyncStorage.setItem("userToken", String(loginData.token));
            if (loginData.user?.email) {
              await AsyncStorage.setItem(
                "userEmail",
                String(loginData.user.email),
              );
            }
            if (loginData.user?.accountId) {
              await AsyncStorage.setItem(
                "accountId",
                String(loginData.user.accountId),
              );
            }
            if (loginData.activeSessionId) {
              await AsyncStorage.setItem(
                "activeSessionId",
                String(loginData.activeSessionId),
              );
            }
          }
        } catch (autoLoginErr) {
          console.error("Auto-login background process failed:", autoLoginErr);
        }

        setShowSuccessModal(true);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError("Network Error: Could not connect to server.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalConfirm = () => {
    setShowSuccessModal(false);
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <SuccessRegistration
        isVisible={showSuccessModal}
        onConfirm={handleModalConfirm}
      />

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
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.contentWrapper}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={styles.title}>Verify Account</Text>
              <View style={styles.titleLine} />
              <Text style={styles.subtitle}>
                Code has been sent to{" "}
                <Text style={styles.email}>
                  {" "}
                  {maskEmail(registrationEmail)}
                </Text>
                . Enter the code to verify your account.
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
                    onPress={handleResendCode}
                    disabled={timer > 0}
                  >
                    <Text
                      style={[
                        styles.resendLink,
                        timer > 0 && styles.resendLinkDisabled,
                      ]}
                    >
                      Resend Code
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.resendTimer}>
                  Resend code in{" "}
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
                      style={styles.registerButton}
                    >
                      <Text
                        style={[
                          styles.nextButtonText,
                          (!isFormReady || isLoading) && { color: "#6B7280" },
                        ]}
                      >
                        {isLoading ? "Verifying..." : "Verify Account"}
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
  verifyButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    marginTop: 45,
    borderRadius: 9999,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  verifyButtonDisabled: {
    backgroundColor: DISABLED_COLOR,
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyButtonText: { color: "white", fontSize: 18, fontWeight: "bold" },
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
  nextButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 45,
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
