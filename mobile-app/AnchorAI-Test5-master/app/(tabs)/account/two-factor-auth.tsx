import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as Location from "expo-location";
import DeviceInfo from "react-native-device-info";
import LoadingDots from "../../components/LoadingDots";
import TwoFactorConfirmation from "../../components/TwoFactorConfirmation";
import TwoFactorSuccess from "../../components/TwoFactorSuccess";
import ProfileWarning from "../../components/ProfileWarning";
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
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function TwoFactorAuthScreen() {
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [pendingValue, setPendingValue] = useState(false);

  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");

  const shimmer = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    ).start();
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

  useEffect(() => {
    fetch2FAStatus();
  }, []);

  const fetch2FAStatus = async () => {
    try {
      const email = await AsyncStorage.getItem("userEmail");
      if (!email) {
        setIsInitialLoading(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/get-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        const data = await response.json();
        setIs2FAEnabled(
          data.twoFactorEnabled !== undefined ? data.twoFactorEnabled : true,
        );
        if (data.accountId) {
          await AsyncStorage.setItem("accountId", data.accountId);
        }
      }
    } catch (error) {
      console.error("Failed to fetch 2FA status", error);
    } finally {
      setIsInitialLoading(false);
    }
  };

  const showError = (message: string) => {
    setWarningMessage(message);
    setShowWarningModal(true);
  };

  const handleToggleRequest = (value: boolean) => {
    setPendingValue(value);
    setShowConfirmModal(true);
  };

  const handleConfirmToggle = async () => {
    setShowConfirmModal(false);

    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      showError("You must be online to change security settings.");
      return;
    }

    setIsSaving(true);

    try {
      const deviceModel = getDeviceInfo();
      const location = await getCurrentLocation();

      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId) {
        setIsSaving(false);
        showError("Account ID not found. Please re-login.");
        return;
      }

      const response = await fetch(`${API_URL}/api/update-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId,
          twoFactorEnabled: pendingValue,
          deviceModel,
          location,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Update failed");
      }

      setIs2FAEnabled(pendingValue);

      setTimeout(() => {
        setIsSaving(false);
        setShowSuccessModal(true);
      }, 500);
    } catch (error: any) {
      setIsSaving(false);
      setIs2FAEnabled(!pendingValue);
      showError(
        error.message || "Failed to update settings. Please try again.",
      );
    }
  };

  const skeletonBase = isDarkMode ? "#334155" : "#E5E7EB";
  const skeletonGreen = isDarkMode ? "#064E3B" : "#A7F3D0";

  return (
    <SafeAreaView
      style={[styles.container, isDarkMode && darkStyles.container]}
    >
      {/* --- Decorative floating circles --- */}
      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      <View style={[styles.header, isDarkMode && darkStyles.header]}>
        <TouchableOpacity
          onPress={withPreventDoubleTap(() => router.back())}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-left" size={24} color={APP_COLOR} />
        </TouchableOpacity>

        <Text
          style={[styles.headerTitle, isDarkMode && darkStyles.textPrimary]}
        >
          Two-Factor Authentication
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {isInitialLoading ? (
          (() => {
            const shimmerOpacity = shimmer.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 0.85],
            });
            return (
              <>
                <Animated.View
                  style={[
                    styles.card,
                    isDarkMode && darkStyles.card,
                    { opacity: shimmerOpacity },
                  ]}
                >
                  <View style={styles.row}>
                    <View style={styles.textContainer}>
                      <View
                        style={[
                          styles.skeletonTitle,
                          { backgroundColor: skeletonBase },
                        ]}
                      />
                      <View
                        style={[
                          styles.skeletonDescLine1,
                          { backgroundColor: skeletonBase },
                        ]}
                      />
                      <View
                        style={[
                          styles.skeletonDescLine2,
                          { backgroundColor: skeletonBase },
                        ]}
                      />
                    </View>
                    <View
                      style={[
                        styles.skeletonToggle,
                        { backgroundColor: skeletonBase },
                      ]}
                    />
                  </View>
                </Animated.View>

                <Animated.View
                  style={[
                    styles.infoBox,
                    isDarkMode && darkStyles.infoBoxDark,
                    { opacity: shimmerOpacity },
                  ]}
                >
                  <View
                    style={[
                      styles.skeletonIcon,
                      { backgroundColor: skeletonGreen },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonInfoLine1,
                      { backgroundColor: skeletonGreen },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonInfoLine2,
                      { backgroundColor: skeletonGreen },
                    ]}
                  />
                </Animated.View>
              </>
            );
          })()
        ) : (
          <>
            <View style={[styles.card, isDarkMode && darkStyles.card]}>
              <View style={styles.row}>
                <View style={styles.textContainer}>
                  <Text
                    style={[styles.label, isDarkMode && darkStyles.textPrimary]}
                  >
                    Email Verification
                  </Text>
                  <Text
                    style={[
                      styles.description,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    Receive a verification code via email when logging in.
                  </Text>
                </View>
                <Switch
                  trackColor={{
                    false: isDarkMode ? "#334155" : "#E5E7EB",
                    true: APP_COLOR,
                  }}
                  thumbColor={
                    is2FAEnabled ? "#fff" : isDarkMode ? "#94A3B8" : "#f4f3f4"
                  }
                  onValueChange={handleToggleRequest}
                  value={is2FAEnabled}
                  disabled={isSaving}
                />
              </View>
            </View>

            <View
              style={[styles.infoBox, isDarkMode && darkStyles.infoBoxDark]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={24}
                color={isDarkMode ? "#34D399" : "#059669"}
                style={{ marginBottom: 8 }}
              />
              <Text
                style={[styles.infoText, isDarkMode && darkStyles.textInfoDark]}
              >
                Enabling Two-Factor Authentication adds an extra layer of
                security to your account.
              </Text>
            </View>
          </>
        )}
      </View>

      <TwoFactorConfirmation
        visible={showConfirmModal}
        isEnabling={pendingValue}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleConfirmToggle}
      />

      <TwoFactorSuccess
        visible={showSuccessModal}
        isEnabled={is2FAEnabled}
        onClose={() => setShowSuccessModal(false)}
      />

      <ProfileWarning
        visible={showWarningModal}
        message={warningMessage}
        onClose={() => setShowWarningModal(false)}
      />

      <LoadingDots visible={isSaving} label="Updating settings..." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFEFB", overflow: "hidden" },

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

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: Platform.OS === "android" ? 50 : 20,
    backgroundColor: "transparent",
    zIndex: 10,
  },
  backButton: { padding: 5 },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center",
    color: "#333",
  },
  content: { padding: 20, zIndex: 1 },
  card: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  textContainer: { flex: 1, marginRight: 15 },
  label: { fontSize: 16, fontWeight: "bold", marginBottom: 4, color: "#333" },
  description: { fontSize: 13, lineHeight: 18, color: "#666" },
  infoBox: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  infoText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    color: "#065F46",
  },
  skeletonTitle: {
    width: "50%",
    height: 14,
    borderRadius: 7,
    marginBottom: 10,
  },
  skeletonDescLine1: {
    width: "90%",
    height: 11,
    borderRadius: 6,
    marginBottom: 6,
  },
  skeletonDescLine2: { width: "70%", height: 11, borderRadius: 6 },
  skeletonToggle: { width: 51, height: 31, borderRadius: 16 },
  skeletonIcon: { width: 28, height: 28, borderRadius: 14, marginBottom: 10 },
  skeletonInfoLine1: {
    width: "85%",
    height: 11,
    borderRadius: 6,
    marginBottom: 6,
  },
  skeletonInfoLine2: { width: "65%", height: 11, borderRadius: 6 },
});

const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#0B1120" },
  header: { backgroundColor: "#0B1120" },
  card: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  infoBoxDark: { backgroundColor: "#0F172A", borderColor: "#1E40AF" },
  textInfoDark: { color: "#93C5FD" },
});
