import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import * as Location from "expo-location";
import { useLocalSearchParams, useFocusEffect, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  AppState,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

const APP_COLOR = "#DF475A"; // Standardized to your app color
const APP_COLOR_DARK = "#9A1F2E";
const SUCCESS_COLOR = "#5CB85C";

// ─── Bouncy 3D button ────────────────────────────
function BouncyButton({
  onPress,
  faceColor,
  edgeColor,
  depth = 6,
  radius = 30,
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

export default function LocationSettings() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { isDarkMode } = useTheme();

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const cardBgColor = isDarkMode ? "#0F172A" : "#F7F7F9";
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

  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const appState = useRef(AppState.currentState);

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

  // Back routing logic preserved from original
  const handleBack = () => {
    if (from === "maps") {
      router.replace("/(tabs)/maps");
    } else {
      router.back();
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const onBackPress = () => {
        handleBack();
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, [from]),
  );

  useEffect(() => {
    checkPermissions();

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        checkPermissions();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const checkPermissions = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setIsLocationEnabled(status === "granted");
    } catch (error) {
      console.error("Error checking location:", error);
    }
  };

  const toggleLocationSwitch = async () => {
    if (isLocationEnabled) {
      Alert.alert(
        "Turn Off Location?",
        "To disable location access for AnchorAI, please go to your device settings and turn off Location.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
    } else {
      Alert.alert(
        "Enable Location Access",
        "AnchorAI needs your location to show evacuation centers. Do you want to allow access?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Allow",
            onPress: async () => {
              const { status } =
                await Location.requestForegroundPermissionsAsync();
              if (status === "granted") {
                setIsLocationEnabled(true);
              } else {
                Alert.alert(
                  "Permission Required",
                  "Location permission is blocked. Please enable it in settings to use the map.",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Open Settings",
                      onPress: () => Linking.openSettings(),
                    },
                  ],
                );
              }
            },
          },
        ],
      );
    }
  };

  return (
    <View style={styles.container}>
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

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={withPreventDoubleTap(handleBack)}
          style={styles.iconButton}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={mainTextColor} />
        </TouchableOpacity>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.headerTitle}>Location Settings</Text>
          <View style={styles.titleLine} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* MAP PREFERENCES */}
        <Text style={styles.sectionHeader}>MAP PREFERENCES</Text>
        <View style={styles.groupCard}>
          <View style={styles.row}>
            <View style={styles.rowIconWrap}>
              <Ionicons name="location-outline" size={20} color={APP_COLOR} />
            </View>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.titleRow}>
                <Text style={styles.optionTitle}>Allow Location Access</Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isLocationEnabled
                        ? "rgba(92,184,92,0.15)"
                        : "rgba(222,74,91,0.15)",
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: isLocationEnabled
                          ? SUCCESS_COLOR
                          : APP_COLOR,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: isLocationEnabled ? SUCCESS_COLOR : APP_COLOR },
                    ]}
                  >
                    {isLocationEnabled ? "Allowed" : "Blocked"}
                  </Text>
                </View>
              </View>
              <Text style={styles.optionSubtitle}>
                {isLocationEnabled
                  ? "Your position is visible on the evacuation map."
                  : "Map features are currently disabled."}
              </Text>
            </View>
            <Switch
              trackColor={{ false: "#767577", true: APP_COLOR }}
              thumbColor={isLocationEnabled ? "#FFFFFF" : "#f4f3f4"}
              onValueChange={toggleLocationSwitch}
              value={isLocationEnabled}
            />
          </View>
        </View>

        {/* INFO CARD */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconWrap}>
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color={APP_COLOR}
            />
          </View>
          <Text style={styles.infoText}>
            Your location data is utilized strictly for two purposes: to
            determine your proximity to the nearest evacuation centers and to
            verify the geographic origin of device logins for account security.
          </Text>
        </View>

        {/* OPEN SETTINGS */}
        <BouncyButton
          onPress={() => Linking.openSettings()}
          faceColor={APP_COLOR}
          edgeColor={APP_COLOR_DARK}
          depth={6}
          radius={30}
          style={{ marginTop: 8 }}
          faceStyle={styles.settingsButtonFace}
        >
          <Ionicons
            name="settings-outline"
            size={18}
            color="#FFF"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.settingsButtonText}>Open Device Settings</Text>
        </BouncyButton>
      </ScrollView>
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
    content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 140 },

    sectionHeader: {
      fontFamily: "Gabarito",
      fontSize: 12,
      fontWeight: "bold",
      color: "#9CA3AF",
      letterSpacing: 1,
      marginBottom: 10,
      marginLeft: 6,
    },
    groupCard: {
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginBottom: 16,
    },
    row: { flexDirection: "row", alignItems: "center" },
    rowIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 14,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
    },
    optionTitle: {
      fontFamily: "Gabarito",
      fontSize: 15,
      fontWeight: "600",
      color: c.mainTextColor,
      marginRight: 8,
    },
    optionSubtitle: {
      fontFamily: "Gabarito",
      fontSize: 12,
      color: "#9CA3AF",
      marginTop: 3,
    },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 10,
    },
    statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
    statusText: { fontSize: 11, fontWeight: "700" },

    infoCard: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: c.cardBgColor,
      borderRadius: 16,
      padding: 14,
      marginBottom: 20,
    },
    infoIconWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.isDarkMode
        ? "rgba(222,74,91,0.16)"
        : "rgba(222,74,91,0.10)",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    infoText: {
      flex: 1,
      fontFamily: "Gabarito",
      fontSize: 12.5,
      lineHeight: 19,
      color: "#9CA3AF",
    },

    settingsButtonFace: {
      flexDirection: "row",
      paddingVertical: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    settingsButtonText: {
      fontFamily: "Gabarito",
      fontSize: 15,
      color: "#FFF",
      fontWeight: "bold",
    },
  });
