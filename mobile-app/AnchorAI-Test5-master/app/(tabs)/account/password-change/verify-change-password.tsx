import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Pressable,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useUser, useAuth } from "@clerk/clerk-expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";

import { useTheme } from "../../../../context/ThemeContext";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const ERROR_COLOR = "#DC2626";
const SUCCESS_COLOR = "#10B981";

const INITIAL_TIME = 180; // 3 minutes cooldown

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

export default function VerifyPasswordChangeScreen() {
  const { user } = useUser();
  const { getToken } = useAuth();

  const { isDarkMode } = useTheme();

  const otpInputRef = useRef<TextInput>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(INITIAL_TIME);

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

  const isFormReady = otp.length === 4;

  useEffect(() => {
    const loadEmail = async () => {
      let currentEmail = user?.primaryEmailAddress?.emailAddress;
      if (!currentEmail) {
        currentEmail = (await AsyncStorage.getItem("userEmail")) || "";
      }
      setEmail(currentEmail);
    };
    loadEmail();
  }, [user]);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  useFocusEffect(
    useCallback(() => {
      const focusTimer = setTimeout(() => {
        otpInputRef.current?.focus();
      }, 400);
      return () => clearTimeout(focusTimer);
    }, []),
  );

  const formatTime = (time: number) => {
    const m = Math.floor(time / 60);
    const s = time % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
  };

  const maskEmail = (email: string): string => {
    if (!email || !email.includes("@")) return email;

    const [localPart, domain] = email.split("@");

    if (localPart.length <= 2) {
      return `${localPart[0]}${"*".repeat(localPart.length - 1)}@${domain}`;
    }

    return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}@${domain}`;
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
      if (place && place.length > 0)
        return [place[0].city, place[0].region, place[0].country]
          .filter(Boolean)
          .join(", ");
      return "Unknown Coordinates";
    } catch (error) {
      return "Location Unavailable";
    }
  };

  const handleSendOTP = async () => {
    if (!email) return;
    setError("");
    setSuccessMessage(null);
    setTimer(INITIAL_TIME);
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/send-change-password-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email }),
      });

      const text = await response.text();

      if (!response.ok) {
        let errMsg = "Failed to resend code.";
        try {
          const data = JSON.parse(text);
          errMsg = data.error || data.message || errMsg;
        } catch (e) {
          if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
            errMsg =
              "The server is currently waking up or offline. Please wait a minute and try again.";
          }
        }
        throw new Error(errMsg);
      }

      setSuccessMessage("OTP has been resent.");
    } catch (error: any) {
      setError(error.message || "Failed to resend code.");
      setTimer(0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    setError("");
    if (!isFormReady) {
      setError("Please enter the complete 4-digit code.");
      return;
    }
    setIsLoading(true);

    await AsyncStorage.setItem("isChangingPassword", "true");

    try {
      const locationStr = await getCurrentLocation();

      const response = await fetch(`${API_URL}/api/check-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email,
          otp,
          keepAlive: true,
          reason: "password_reset",
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });

      const text = await response.text();

      if (!response.ok) {
        await AsyncStorage.removeItem("isChangingPassword");

        let errMsg = "Invalid verification code.";
        try {
          const data = JSON.parse(text);
          errMsg = data.error || data.message || errMsg;
        } catch (e) {
          if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
            errMsg =
              "The server is currently waking up or offline. Please wait a minute and try again.";
          }
        }
        throw new Error(errMsg);
      }

      try {
        const data = JSON.parse(text);
        if (data.token) {
          await AsyncStorage.setItem("userToken", data.token);
        }
      } catch (e) {}

      router.push({
        pathname: "/(tabs)/account/password-change/new-password",
        params: { email: email, otp: otp },
      });
    } catch (error: any) {
      await AsyncStorage.removeItem("isChangingPassword");
      setError(error.message || "Verification failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, isDarkMode && darkStyles.safeArea]}>
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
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

            <View style={styles.flatContainer}>
              <View
                style={[
                  styles.iconContainer,
                  isDarkMode && darkStyles.iconContainer,
                ]}
              >
                <Ionicons name="shield-checkmark" size={40} color={APP_COLOR} />
              </View>

              <Text
                style={[styles.titleLeft, isDarkMode && darkStyles.textPrimary]}
              >
                Security Check
              </Text>
              <View style={styles.titleUnderline} />

              <Text
                style={[
                  styles.subtitleLeft,
                  isDarkMode && darkStyles.textSecondary,
                  { marginBottom: 8 },
                ]}
              >
                Code has been sent to{" "}
                <Text
                  style={{
                    fontWeight: "bold",
                    color: isDarkMode ? "#F8FAFC" : "#333",
                  }}
                >
                  {maskEmail(email)}
                </Text>
                .{"\n"}Enter the code to verify your account.
              </Text>

              <Text
                style={[
                  styles.subtitleLeft,
                  isDarkMode && darkStyles.textSecondary,
                  { fontSize: 13, fontStyle: "italic", marginTop: -4 },
                ]}
              >
                Heads up: If you don't see the code in your main inbox, please
                double-check your spam or junk folder.
              </Text>

              <View style={styles.inputContainer}>
                <Text
                  style={[
                    styles.labelLeft,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  Enter Code
                </Text>

                <View style={styles.otpWrapper}>
                  <View style={styles.otpBoxContainer} pointerEvents="none">
                    {[...Array(4)].map((_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.otpBox,
                          isDarkMode && darkStyles.otpBox,
                          otp.length === index && [
                            styles.otpBoxActive,
                            isDarkMode && darkStyles.otpBoxActive,
                          ],
                          otp.length > index && [
                            styles.otpBoxFilled,
                            isDarkMode && darkStyles.otpBoxFilled,
                          ],
                          error ? { borderColor: ERROR_COLOR } : {},
                        ]}
                      >
                        <Text
                          style={[
                            styles.otpBoxText,
                            isDarkMode && darkStyles.textPrimary,
                          ]}
                        >
                          {otp[index] || ""}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <TextInput
                    ref={otpInputRef}
                    style={styles.overlayInput}
                    value={otp}
                    onChangeText={(text) => {
                      if (text.length <= 4) {
                        setOtp(text);
                        if (error) setError("");
                        if (successMessage) setSuccessMessage(null);
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={4}
                    textContentType="oneTimeCode"
                    caretHidden
                    selectionColor="transparent"
                  />
                </View>

                {error ? (
                  <Text style={styles.inlineErrorText}>{error}</Text>
                ) : null}
                {successMessage ? (
                  <Text
                    style={[styles.inlineErrorText, { color: SUCCESS_COLOR }]}
                  >
                    {successMessage}
                  </Text>
                ) : null}
              </View>

              <View style={styles.footerCenter}>
                <View style={styles.resendContainer}>
                  <Text
                    style={[
                      styles.resendText,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    Didn't Receive Code?{" "}
                  </Text>
                  <TouchableOpacity
                    onPress={handleSendOTP}
                    disabled={isLoading || timer > 0}
                  >
                    <Text
                      style={[
                        styles.resendLink,
                        (isLoading || timer > 0) && { opacity: 0.5 },
                      ]}
                    >
                      Resend Code
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text
                  style={[
                    styles.timerText,
                    isDarkMode && darkStyles.textSecondary,
                  ]}
                >
                  Resend code in{" "}
                  <Text style={{ color: APP_COLOR, fontWeight: "bold" }}>
                    {formatTime(timer)}
                  </Text>
                </Text>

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
                      onPress={handleVerifyOTP}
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
                          {isLoading ? "Verifying..." : "Verify Account"}
                        </Text>
                        {!isLoading && (
                          <Feather
                            name="arrow-right"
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
  backButton: { marginBottom: 20, alignSelf: "flex-start" },

  flatContainer: { width: "100%", alignItems: "flex-start", marginTop: 10 },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    alignSelf: "flex-start",
    backgroundColor: "#FFE4E6",
  },
  titleLeft: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "left",
    color: "#1F2937",
  },
  titleUnderline: {
    width: 40,
    height: 4,
    backgroundColor: APP_COLOR,
    borderRadius: 2,
    marginTop: 6,
    marginBottom: 20,
  },
  subtitleLeft: {
    fontSize: 14,
    textAlign: "left",
    marginBottom: 30,
    lineHeight: 22,
    color: "#666",
  },
  inputContainer: { width: "100%", marginBottom: 10 },
  labelLeft: {
    fontSize: 14,
    marginBottom: 12,
    fontWeight: "600",
    textAlign: "left",
    width: "100%",
    color: "#4B5563",
  },
  footerCenter: { width: "100%", alignItems: "center", marginTop: 20 },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 5,
  },
  resendText: { fontSize: 14, color: "#666" },
  resendLink: { color: APP_COLOR, fontWeight: "bold", fontSize: 14 },
  timerText: { marginTop: 4, fontSize: 13, color: "#666" },

  otpBoxContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 32,
    width: "100%",
    marginBottom: 10,
  },
  otpBox: {
    width: 60,
    height: 65,
    borderWidth: 1.5,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAFAFA",
    borderColor: "#E5E7EB",
  },
  otpBoxActive: {
    borderWidth: 2,
    borderColor: APP_COLOR,
    backgroundColor: "#FFFFFF",
  },
  otpBoxFilled: { borderColor: "#333", backgroundColor: "#FFFFFF" },
  otpBoxText: { fontSize: 24, fontWeight: "bold", color: "#333" },
  otpWrapper: { position: "relative", width: "100%" },
  overlayInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },
  inlineErrorText: {
    color: ERROR_COLOR,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 5,
    alignSelf: "center",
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

const darkStyles = StyleSheet.create({
  safeArea: { backgroundColor: "#0B1120" },
  container: { backgroundColor: "#0B1120" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  iconContainer: { backgroundColor: "#3B1219" },
  otpBox: { backgroundColor: "#0B1120", borderColor: "#334155" },
  otpBoxActive: { backgroundColor: "#1E293B" },
  otpBoxFilled: { borderColor: "#F8FAFC", backgroundColor: "#1E293B" },
});
