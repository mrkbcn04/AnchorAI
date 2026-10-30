import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../../context/ThemeContext";
import CameraPermission from "../../components/CameraPermission";
import FullAssessmentMessage from "../../components/FullAssessmentMessage";
import OfflineModeScanner from "../../components/OfflineModeScanner";
import SingleScanMessage from "../../components/SingleScanMessage";
import UserContributionDataAgreement from "../../components/UserContributionDataAgreement";
import UserContributionMessage from "../../components/UserContributionMessage";
import UserContributionWeeklyLimit from "../../components/UserContributionWeeklyLimit";
import CommunityLockedModal from "../../components/CommunityLockedModal";

const { height } = Dimensions.get("window");
const APP_COLOR = "#DF475A";

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const MAX_PHOTOS = 20;

// --- UI Constants ---
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 54;
const BUTTON_DEPTH = 6;

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const TOOL_ACCENTS = {
  single: "#2F6FED",
  full: "#F26B21",
  contribution: "#1FA971",
  saved: "#8B5CF6",
};

const TIPS = [
  {
    icon: "flashlight-outline" as const,
    text: "Make sure the hazard is well lit before scanning.",
  },
  {
    icon: "hand-left-outline" as const,
    text: "Hold your phone steady for a couple of seconds.",
  },
  {
    icon: "layers-outline" as const,
    text: "Use Full Scan when a room has several hazards at once.",
  },
];

// Updated palette to match the flat Modern UI structure keys
const palette = {
  light: {
    background: "#F7F5F7",
    card: "#FFFFFF",
    border: "#EDE8EC",
    text: "#1C1B20",
    textSecondary: "#6E6A74",
    accent: "#C53646",
    accentText: "#C53646",
    accentSoft: "#FDECEE",
    c1: "rgba(222, 74, 91, 0.07)",
    c2: "rgba(222, 74, 91, 0.04)",
    c3: "rgba(222, 74, 91, 0.06)",
  },
  dark: {
    background: "#0B1120",
    card: "#1E293B",
    border: "#334155",
    text: "#F8FAFC",
    textSecondary: "#94A3B8",
    accent: "#C53646",
    accentText: "#F0707F",
    accentSoft: "#2A161A",
    c1: "rgba(240, 112, 127, 0.10)",
    c2: "rgba(148, 163, 184, 0.07)",
    c3: "rgba(240, 112, 127, 0.08)",
  },
};

type Colors = typeof palette.light;

type ToolTileProps = {
  label: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
  onPress: () => void;
  onTutorialPress?: () => void;
  colors: Colors;
  disabled?: boolean;
  disabledIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
};

// -------------------------------------------------------------------------
// TOOL TILE
// -------------------------------------------------------------------------
const ToolTile = ({
  label,
  description,
  icon,
  accent,
  onPress,
  onTutorialPress,
  colors,
  disabled,
  disabledIcon,
}: ToolTileProps) => {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    if (disabled) return;
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 60 : 20,
      bounciness: toValue === 1 ? 0 : 14,
    }).start();
  };

  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.97],
  });

  const styles = createStyles(colors, false);

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.tile,
        disabled && { backgroundColor: "transparent", opacity: 0.85 },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <View
          style={[
            styles.tileIcon,
            {
              backgroundColor: disabled
                ? colors.border
                : withAlpha(accent, "1F"),
            },
          ]}
        >
          {disabled && disabledIcon ? (
            <MaterialCommunityIcons
              name={disabledIcon}
              size={22}
              color={colors.textSecondary}
            />
          ) : (
            icon
          )}
        </View>
        <Text
          style={[
            styles.tileLabel,
            { color: disabled ? colors.textSecondary : colors.text },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[styles.tileDescription, { color: colors.textSecondary }]}
          numberOfLines={3}
        >
          {description}
        </Text>
      </Animated.View>

      {onTutorialPress && (
        <Pressable
          onPress={onTutorialPress}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.tileHelpButton}
        >
          <Ionicons
            name="help-circle-outline"
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      )}
    </Pressable>
  );
};

// -------------------------------------------------------------------------
// MAIN SCREEN
// -------------------------------------------------------------------------
export default function ScannerIndex() {
  const [permission, requestPermission] = useCameraPermissions();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? palette.dark : palette.light;
  const { user } = useUser();

  const [isConnected, setIsConnected] = useState(true);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  const [showSingleScanIntro, setShowSingleScanIntro] = useState(false);
  const [showFullAssessmentIntro, setShowFullAssessmentIntro] = useState(false);
  const [showUserContributionIntro, setShowUserContributionIntro] =
    useState(false);

  const [showAgreementModal, setShowAgreementModal] = useState(false);

  const [isWeeklyLimitReached, setIsWeeklyLimitReached] = useState(false);
  const [showWeeklyLimitModal, setShowWeeklyLimitModal] = useState(false);

  // Lock Modal states
  const [isEligibleLocally, setIsEligibleLocally] = useState<boolean | null>(
    null,
  );
  const [lockedModalVisible, setLockedModalVisible] = useState(false);
  const [lockedModalContent, setLockedModalContent] = useState({
    title: "",
    message: "",
  });

  const lastBackPress = useRef(0);

  const checkWeeklyLimitAndEligibility = useCallback(async () => {
    try {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;
      const accountId = await AsyncStorage.getItem("accountId");

      if (!finalEmail) return;

      try {
        const eligRes = await fetch(`${API_URL}/community/check-eligibility`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email: finalEmail, accountId }),
        });

        const eligData = await eligRes.json();

        if (eligRes.ok && eligData.success) {
          setIsEligibleLocally(eligData.eligible);
          await AsyncStorage.setItem(
            "@community_eligible",
            JSON.stringify(eligData.eligible),
          );
        } else {
          const eligibilityStr = await AsyncStorage.getItem(
            "@community_eligible",
          );
          if (eligibilityStr !== null)
            setIsEligibleLocally(eligibilityStr === "true");
        }
      } catch (error) {
        const eligibilityStr = await AsyncStorage.getItem(
          "@community_eligible",
        );
        if (eligibilityStr !== null)
          setIsEligibleLocally(eligibilityStr === "true");
        console.log(
          "Failed to fetch independent eligibility, falling back to cache:",
          error,
        );
      }

      const accountRes = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const accountData = await accountRes.json();

      if (accountData.success && accountData.data?._id) {
        const resolvedAccountId = accountData.data._id;

        const contribRes = await fetch(
          `${API_URL}/contributions?accountId=${resolvedAccountId}`,
          { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
        );
        const contribData = await contribRes.json();

        let weeklyCount = 0;

        if (contribData.success) {
          const allContributions = contribData.data;
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

          const weeklyPhotos = allContributions.filter((item: any) => {
            const itemDateStr = item.createdAt || item.date || item.updatedAt;
            if (!itemDateStr) return false;
            return new Date(itemDateStr) >= oneWeekAgo;
          });

          weeklyCount = weeklyPhotos.length;
        }

        setIsWeeklyLimitReached(weeklyCount >= MAX_PHOTOS);
      }
    } catch (error) {
      console.error("Failed to fetch contribution limit on index:", error);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      checkWeeklyLimitAndEligibility();

      const onBackPress = () => {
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
    }, [checkWeeklyLimitAndEligibility]),
  );

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected !== false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (permission && permission.status === "undetermined")
      setIsModalVisible(true);
  }, [permission]);

  // --- Background Circle Animations ---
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
  }, [circle1Anim, circle2Anim, circle3Anim]);

  // --- Bouncy 3D button ---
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

  const handleRequestPermission = async () => {
    const result = await requestPermission();
    if (result.granted) {
      setIsModalVisible(false);
    } else if (!result.canAskAgain) {
      setIsModalVisible(false);
      Alert.alert(
        "Permission Blocked",
        "Camera access is strictly required. Please enable it in your system settings.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
    } else {
      setIsModalVisible(false);
    }
  };

  const handleFeaturePress = (action: () => void) => {
    if (!isConnected) setShowOfflineModal(true);
    else action();
  };

  const handleSingleScanPress = () => {
    if (permission && !permission.granted) {
      setIsModalVisible(true);
      return;
    }
    setShowSingleScanIntro(true);
  };
  const confirmSingleScanNavigation = () => {
    setShowSingleScanIntro(false);
    router.push("/(tabs)/scanner/single-scan");
  };
  const handleFullAssessment = () => {
    if (permission && !permission.granted) {
      setIsModalVisible(true);
      return;
    }
    setShowFullAssessmentIntro(true);
  };
  const confirmFullAssessmentNavigation = () => {
    setShowFullAssessmentIntro(false);
    router.push("/(tabs)/scanner/full-assessment-req");
  };
  const handleUserContribution = () => {
    if (permission && !permission.granted) {
      setIsModalVisible(true);
      return;
    }
    setShowUserContributionIntro(true);
  };
  const confirmUserContributionNavigation = () => {
    setShowUserContributionIntro(false);
    setShowAgreementModal(true);
  };

  const confirmAgreement = () => {
    setShowAgreementModal(false);
    router.push("/(tabs)/scanner/user-contribution");
  };
  const handleSavedAssessment = () =>
    router.push("/(tabs)/scanner/saved-results");

  const cameraReady = !!permission?.granted;
  const styles = createStyles(colors, isDarkMode);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent={true}
      />

      {/* BACKGROUND CIRCLES */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: colors.c1,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: colors.c2,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: colors.c3,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <CameraPermission
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onRequestPermission={handleRequestPermission}
      />
      <SingleScanMessage
        isVisible={showSingleScanIntro}
        onConfirm={confirmSingleScanNavigation}
        onCancel={() => setShowSingleScanIntro(false)}
      />
      <FullAssessmentMessage
        isVisible={showFullAssessmentIntro}
        onConfirm={confirmFullAssessmentNavigation}
        onCancel={() => setShowFullAssessmentIntro(false)}
      />
      <UserContributionMessage
        isVisible={showUserContributionIntro}
        onConfirm={confirmUserContributionNavigation}
        onCancel={() => setShowUserContributionIntro(false)}
      />
      <OfflineModeScanner
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />

      <UserContributionDataAgreement
        isVisible={showAgreementModal}
        onConfirm={confirmAgreement}
        onCancel={() => setShowAgreementModal(false)}
      />

      <UserContributionWeeklyLimit
        visible={showWeeklyLimitModal}
        onClose={() => setShowWeeklyLimitModal(false)}
        message={`You have reached the weekly limit of ${MAX_PHOTOS} photos. Try again next week.`}
      />

      <CommunityLockedModal
        visible={lockedModalVisible}
        title={lockedModalContent.title}
        message={lockedModalContent.message}
        onClose={() => setLockedModalVisible(false)}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Hazard Scanner</Text>
            <View style={styles.titleLine} />
          </View>
        </View>

        {/* HERO */}
        <LinearGradient
          colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroCircleBig} />
          <View style={styles.heroCircleSmall} />

          <View style={styles.heroTextCol}>
            <Text style={styles.heroLabel}>AnchorAI Scanner</Text>
            <Text style={styles.heroTitle}>Spot hazards in seconds</Text>
            <Text style={styles.heroMessage}>
              Point your camera at a wall, wire, or fixture for an instant
              hazard reading.
            </Text>

            <View style={styles.heroStatusPill}>
              <View
                style={[
                  styles.heroStatusDot,
                  { backgroundColor: cameraReady ? "#22C55E" : "#FBBF24" },
                ]}
              />
              <Text style={styles.heroStatusText}>
                {cameraReady ? "Camera ready" : "Camera access required"}
              </Text>
            </View>
          </View>

          <View style={styles.heroIconWrap}>
            <MaterialCommunityIcons
              name="line-scan"
              size={54}
              color="rgba(255,255,255,0.9)"
            />
          </View>
        </LinearGradient>

        {/* SCAN TOOLS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Scan Tools</Text>
        </View>

        <View style={styles.tileGrid}>
          <ToolTile
            colors={colors}
            label="Single Scan"
            description="One hazard at a time"
            accent={TOOL_ACCENTS.single}
            icon={
              <MaterialCommunityIcons
                name="line-scan"
                size={22}
                color={TOOL_ACCENTS.single}
              />
            }
            onPress={() => handleFeaturePress(handleSingleScanPress)}
            onTutorialPress={() =>
              router.push("/(tabs)/scanner/tutorial-single-scan")
            }
            disabled={!isConnected}
            disabledIcon="wifi-off"
          />
          <ToolTile
            colors={colors}
            label="Full Scan"
            description="Up to 50 assessment photos"
            accent={TOOL_ACCENTS.full}
            icon={
              <MaterialCommunityIcons
                name="image-filter-center-focus-weak"
                size={22}
                color={TOOL_ACCENTS.full}
              />
            }
            onPress={() => handleFeaturePress(handleFullAssessment)}
            onTutorialPress={() =>
              router.push("/(tabs)/scanner/tutorial-full-scan")
            }
            disabled={!isConnected}
            disabledIcon="wifi-off"
          />
          <ToolTile
            colors={colors}
            label="User Contribution"
            description={
              isEligibleLocally === null
                ? "Verifying eligibility..."
                : isEligibleLocally === false
                  ? "You must be at least 13 years old to use this feature."
                  : isWeeklyLimitReached
                    ? `Weekly limit of ${MAX_PHOTOS} photos reached.`
                    : "Help improve AnchorAI"
            }
            accent={TOOL_ACCENTS.contribution}
            icon={
              <MaterialCommunityIcons
                name="image-move"
                size={22}
                color={TOOL_ACCENTS.contribution}
              />
            }
            onPress={() => {
              if (isEligibleLocally === null) return;
              if (isEligibleLocally === false) {
                setLockedModalContent({
                  title: "Feature Locked",
                  message:
                    "You must be at least 13 years old to use the User Contribution feature.",
                });
                setLockedModalVisible(true);
                return;
              }
              if (!isConnected) {
                setShowOfflineModal(true);
                return;
              }
              if (isWeeklyLimitReached) {
                setShowWeeklyLimitModal(true);
                return;
              }
              handleFeaturePress(handleUserContribution);
            }}
            onTutorialPress={() =>
              router.push("/(tabs)/scanner/tutorial-user-scan")
            }
            disabled={
              !isConnected ||
              isWeeklyLimitReached ||
              isEligibleLocally === false ||
              isEligibleLocally === null
            }
            disabledIcon={
              isEligibleLocally === null
                ? "timer-sand"
                : isEligibleLocally === false
                  ? "lock"
                  : !isConnected
                    ? "wifi-off"
                    : "camera-off"
            }
          />
          <ToolTile
            colors={colors}
            label="Saved Results"
            description="Your past scans"
            accent={TOOL_ACCENTS.saved}
            icon={
              <Feather name="folder" size={22} color={TOOL_ACCENTS.saved} />
            }
            onPress={handleSavedAssessment}
            onTutorialPress={() =>
              router.push("/(tabs)/scanner/tutorial-saved-scan")
            }
            disabled={false}
          />
        </View>

        {/* START QUICK SCAN — bouncy 3D press style */}
        <View style={styles.actionButtonWrapper}>
          <View style={styles.actionButtonBase} />
          <Animated.View
            style={[
              styles.actionButtonCap,
              { transform: [{ translateY: buttonTranslateY }] },
            ]}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => handleFeaturePress(handleSingleScanPress)}
              onPressIn={handleButtonPressIn}
              onPressOut={handleButtonPressOut}
              style={styles.actionButtonPressable}
            >
              <LinearGradient
                colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.actionButton}
              >
                <Text style={styles.actionButtonText}>Start Quick Scan</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* SCANNING TIPS */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Scanning Tips</Text>
        </View>

        {TIPS.map((tip, i) => (
          <View key={i} style={styles.tipCard}>
            <View style={styles.tipIconTile}>
              <Ionicons name={tip.icon} size={18} color={APP_COLOR} />
            </View>
            <Text style={styles.tipText}>{tip.text}</Text>
          </View>
        ))}

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------
// STYLES
// ---------------------------------------------------------
const createStyles = (colors: Colors, isDarkMode: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingHorizontal: 20, paddingTop: 56, zIndex: 1 },

    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 240, height: 240, top: -60, right: -90 },
    pageCircle2: { width: 190, height: 190, top: 480, left: -80 },
    pageCircle3: { width: 260, height: 260, bottom: -100, right: -70 },

    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    headerTitle: { fontSize: 30, fontWeight: "bold", color: colors.text },
    titleLine: {
      width: 48,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 8,
      borderRadius: 2,
    },

    // hero
    heroCard: {
      borderRadius: 28,
      padding: 22,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      elevation: 6,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: isDarkMode ? 0.35 : 0.3,
      shadowRadius: 14,
    },
    heroCircleBig: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(255,255,255,0.10)",
      top: -70,
      right: -50,
    },
    heroCircleSmall: {
      position: "absolute",
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: "rgba(255,255,255,0.08)",
      bottom: -20,
      left: 90,
    },
    heroTextCol: { flex: 1, paddingRight: 10 },
    heroLabel: {
      color: "rgba(255,255,255,0.85)",
      fontSize: 13,
      fontWeight: "600",
    },
    heroTitle: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "800",
      letterSpacing: -0.3,
      marginTop: 4,
      marginBottom: 6,
    },
    heroMessage: {
      color: "rgba(255,255,255,0.92)",
      fontSize: 12.5,
      lineHeight: 17,
    },
    heroStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      backgroundColor: "rgba(255,255,255,0.16)",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 14,
      marginTop: 12,
    },
    heroStatusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    heroStatusText: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "600" },
    heroIconWrap: {
      width: 84,
      height: 84,
      borderRadius: 24,
      backgroundColor: "rgba(255,255,255,0.14)",
      justifyContent: "center",
      alignItems: "center",
    },

    // section headers
    sectionHeaderRow: { marginTop: 28, marginBottom: 14 },
    sectionTitle: { fontSize: 20, fontWeight: "800", color: colors.text },

    // tool tiles
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    tile: {
      width: "48%",
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tileIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    tileLabel: { fontSize: 14.5, fontWeight: "700", marginBottom: 2 },
    tileDescription: { fontSize: 11.5, lineHeight: 15 },
    tileHelpButton: { position: "absolute", top: 10, right: 10, padding: 2 },

    // quick scan button — bouncy 3D press style
    actionButtonWrapper: {
      width: "100%",
      height: BUTTON_HEIGHT + BUTTON_DEPTH,
      marginTop: 8,
    },
    actionButtonBase: {
      position: "absolute",
      left: 0,
      right: 0,
      top: BUTTON_DEPTH,
      height: BUTTON_HEIGHT,
      borderRadius: 9999,
      backgroundColor: BUTTON_BASE_COLOR,
    },
    actionButtonCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: BUTTON_HEIGHT,
    },
    actionButtonPressable: { flex: 1, borderRadius: 9999 },
    actionButton: {
      flex: 1,
      width: "100%",
      flexDirection: "row",
      borderRadius: 9999,
      alignItems: "center",
      justifyContent: "center",
    },
    actionButtonText: {
      color: "white",
      fontWeight: "700",
      fontSize: 17,
      letterSpacing: 0.3,
    },
    actionButtonIcon: { marginLeft: 8 },

    // tips
    tipCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tipIconTile: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: withAlpha(APP_COLOR, "1F"),
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    tipText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  });
