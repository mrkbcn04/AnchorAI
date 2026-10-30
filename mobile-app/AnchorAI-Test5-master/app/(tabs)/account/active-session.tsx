import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Pressable,
} from "react-native";
import * as Device from "expo-device";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useClerk } from "@clerk/clerk-expo";

import { useTheme } from "../../../context/ThemeContext";
import EndAllSessionsModal from "../../components/EndAllSessionsModal";
import { darkColors, lightColors } from "../../../constants/colors";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9A1F2E";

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

// ─── Bouncy 3D button ────────────────────────────
function BouncyButton({
  onPress,
  faceColor,
  edgeColor,
  depth = 6,
  radius = 24,
  style,
  faceStyle,
  children,
}: {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  depth?: number;
  radius?: number;
  style?: any;
  faceStyle?: any;
  children: React.ReactNode;
}) {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      style={[{ paddingBottom: depth }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            transform: [{ translateY }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function ActiveSession() {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { signOut } = useClerk();

  const [deviceName, setDeviceName] = useState("Detecting device...");
  const [showEndAllModal, setShowEndAllModal] = useState(false);

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FAFAFA";
  const cardBgColor = isDarkMode ? "#0F172A" : "#FFFFFF";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#1F2937";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const styles = useMemo(
    () =>
      createStyles({
        isDarkMode,
        sheetBgColor,
        cardBgColor,
        mainTextColor,
        dividerColor,
      }),
    [isDarkMode],
  );

  // Floating circles
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ).start();
    };
    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);
  }, []);

  // Fetch static device information on mount
  useEffect(() => {
    const fetchDeviceName = async () => {
      const model = Device.modelName || Device.deviceName || "Unknown Device";
      setDeviceName(model);
    };
    fetchDeviceName();
  }, []);

  const clearDevicePushToken = async () => {
    try {
      const email = await AsyncStorage.getItem("userEmail");
      const pushToken = await AsyncStorage.getItem("@expo_push_token");

      if (email && pushToken) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            email: email.toLowerCase().trim(),
            expoPushToken: pushToken,
          }),
        });
      }
    } catch (e) {
      console.warn("Failed to clear push token", e);
    }
  };

  const handleEndAllSessions = async () => {
    try {
      const accountId = await AsyncStorage.getItem("accountId");

      if (accountId) {
        // Trigger backend force logout
        await fetch(`${API_URL}/api/admin/users/${accountId}/end-sessions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            adminAccountId: accountId,
            adminUserName: "Self-Initiated Logout",
            adminPosition: "User",
          }),
        });
      }
    } catch (error) {
      console.warn("Server force logout failed", error);
    }

    // Execute local wipe
    if (isDarkMode && toggleDarkMode) {
      toggleDarkMode();
    }

    if (signOut) {
      try {
        await signOut();
      } catch (clerkErr) {}
    }

    await clearDevicePushToken();
    await AsyncStorage.multiRemove([
      "userToken",
      "activeSessionId",
      "cached_clerk_uid",
      "accountId",
      "userEmail",
      "userData",
    ]);

    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <EndAllSessionsModal
        visible={showEndAllModal}
        onClose={() => setShowEndAllModal(false)}
        onConfirm={async () => {
          setShowEndAllModal(false);
          await handleEndAllSessions();
        }}
      />

      {/* BACKGROUND CIRCLES */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: bgCircleAltColor,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity
          onPress={withPreventDoubleTap(() => router.back())}
          style={styles.iconButton}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={mainTextColor} />
        </TouchableOpacity>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>Active Session</Text>
          <View style={styles.titleLine} />
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.deviceCard}>
          <View style={styles.iconWrap}>
            <Ionicons
              name="phone-portrait-outline"
              size={60}
              color={APP_COLOR}
            />
          </View>
          <Text style={styles.label}>Currently Active On</Text>
          <Text style={styles.deviceName}>{deviceName}</Text>
        </View>

        <View style={{ width: "100%", paddingHorizontal: 20 }}>
          <BouncyButton
            onPress={() => setShowEndAllModal(true)}
            faceColor={APP_COLOR}
            edgeColor={APP_COLOR_DARK}
            depth={6}
            radius={30}
            style={{ marginTop: 8 }}
            faceStyle={styles.buttonFace}
          >
            <Ionicons
              name="log-out-outline"
              size={18}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.buttonTextSecondary}>End All Sessions</Text>
          </BouncyButton>
        </View>
      </View>
    </View>
  );
}

const createStyles = (c: {
  isDarkMode: boolean;
  sheetBgColor: string;
  cardBgColor: string;
  mainTextColor: string;
  dividerColor: string;
}) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.sheetBgColor },

    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
    pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
    pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 56,
      paddingBottom: 10,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.cardBgColor,
      borderWidth: 1,
      borderColor: c.dividerColor,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTitle: {
      fontFamily: "Gabarito",
      fontSize: 24,
      fontWeight: "bold",
      color: c.mainTextColor,
    },
    titleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },
    content: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      marginTop: -50,
    },
    deviceCard: {
      backgroundColor: c.cardBgColor,
      borderRadius: 24,
      padding: 30,
      alignItems: "center",
      width: "85%",
      marginBottom: 40,
      borderWidth: 1,
      borderColor: c.dividerColor,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: c.isDarkMode ? 0.3 : 0.05,
      shadowRadius: 10,
      elevation: 5,
    },
    iconWrap: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 20,
    },
    label: {
      fontFamily: "Gabarito",
      fontSize: 15,
      color: c.isDarkMode ? "#94A3B8" : "#9CA3AF",
      marginBottom: 8,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    deviceName: {
      fontFamily: "Gabarito",
      fontSize: 26,
      fontWeight: "bold",
      color: c.mainTextColor,
      textAlign: "center",
    },
    buttonFace: {
      flexDirection: "row",
      paddingVertical: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonTextSecondary: {
      fontFamily: "Gabarito",
      fontSize: 16,
      fontWeight: "bold",
      color: "#FFFFFF",
    },
  });
