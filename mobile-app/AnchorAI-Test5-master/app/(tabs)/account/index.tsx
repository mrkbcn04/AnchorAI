import AsyncStorage from "@react-native-async-storage/async-storage";
import { useClerk, useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Dimensions,
  Image,
  Linking, // Add Linking here
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import Constants from "expo-constants";

import LoadingDots from "../../components/LoadingDots";
import LogoutNotice from "../../components/LogoutNotice";
import UndergoChangePassword from "../../components/UndergoChangePassword";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import FeatureUnavailableGoogle from "../../components/FeatureUnavailableGoogle";
import FeatureUnavailableModal from "../../components/FeatureUnavailableModal";

import { useTheme } from "../../../context/ThemeContext";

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

// In-memory cache so navigating back to AccountIndex renders instantly without flashing
const accountMemoryCache: {
  name: string | null;
  email: string | null;
  profileImage: string | null;
  clerkId: string | null;
  hasHydrated: boolean;
} = {
  name: null,
  email: null,
  profileImage: null,
  clerkId: null,
  hasHydrated: false,
};

const { height } = Dimensions.get("window");
const APP_COLOR = "#DE4A5B";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

function SkeletonBlock({
  width,
  height,
  borderRadius = 8,
  style,
  isDarkMode,
}: {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
  isDarkMode: boolean;
}) {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
}

const buildFullName = (data: any): string => {
  if (!data) return "";
  if (data.firstName && data.lastName) {
    let name = `${data.firstName}`;
    if (data.middleInitial) name += ` ${data.middleInitial}.`;
    name += ` ${data.lastName}`;
    if (data.suffix && data.suffix !== "None") name += ` ${data.suffix}`;
    return name;
  }
  if (data.firstName) return data.firstName;
  if (data.username) return data.username;
  return "";
};

export default function AccountIndex() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { isDarkMode, toggleDarkMode } = useTheme();

  const [rawUserName, setRawUserName] = useState<string | null>(
    accountMemoryCache.name,
  );
  const [cachedUserName, setCachedUserName] = useState<string | null>(
    accountMemoryCache.name,
  );
  const [dbClerkId, setDbClerkId] = useState<string | null>(
    accountMemoryCache.clerkId,
  );
  const [cachedClerkId, setCachedClerkId] = useState<string | null>(
    accountMemoryCache.clerkId,
  );
  const [cachedEmail, setCachedEmail] = useState<string | null>(
    accountMemoryCache.email,
  );
  const [profileImage, setProfileImage] = useState<string | null>(
    accountMemoryCache.profileImage,
  );
  const [isSyncingProfile, setIsSyncingProfile] = useState<boolean>(
    !accountMemoryCache.hasHydrated,
  );

  const [isOffline, setIsOffline] = useState(false);
  const [offlineModalVisible, setOfflineModalVisible] = useState(false);

  const isClerkLogin = !!user?.id || !!dbClerkId || !!cachedClerkId;
  const [googleAuthModalVisible, setGoogleAuthModalVisible] = useState(false);
  const [donationModalVisible, setDonationModalVisible] = useState(false);
  const [appVersion, setAppVersion] = useState<string | null>(null);

  const resolvedName = rawUserName || cachedUserName || user?.fullName || null;
  const resolvedEmail =
    cachedEmail || user?.primaryEmailAddress?.emailAddress || null;
  const userAvatar = profileImage || user?.imageUrl || null;

  const isHeaderLoading = isSyncingProfile && (!resolvedName || !resolvedEmail);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordtModal] =
    useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");

  const sheetBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#000000";
  const menuItemTextColor = isDarkMode ? "#E2E8F0" : "#1F2937";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const chevronColor = isDarkMode ? "#64748B" : "#9CA3AF";
  const cardBgColor = isDarkMode ? "#0F172A" : "#F7F7F9";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const GRAY_TEXT = isDarkMode ? "#94A3B8" : "#9CA3AF";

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

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false);
    });
    const localAppVersion = Constants.expoConfig?.version ?? "1.1.4";
    setAppVersion(localAppVersion);
    return () => unsubscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      const fetchUserData = async () => {
        try {
          // 1. Read from AsyncStorage keys in parallel
          const [
            storedName,
            storedClerkId,
            storedEmail,
            storedImage,
            cachedProfileStr,
            cachedUserStr,
          ] = await Promise.all([
            AsyncStorage.getItem("cached_full_name"),
            AsyncStorage.getItem("cached_clerk_uid"),
            AsyncStorage.getItem("userEmail"),
            AsyncStorage.getItem("cached_profile_image"),
            AsyncStorage.getItem("cached_profile_data"),
            AsyncStorage.getItem("cached_user_data"),
          ]);

          let parsedProfile: any = null;
          if (cachedProfileStr) {
            try {
              parsedProfile = JSON.parse(cachedProfileStr);
            } catch (e) {}
          }
          if (!parsedProfile && cachedUserStr) {
            try {
              parsedProfile = JSON.parse(cachedUserStr);
            } catch (e) {}
          }

          const cachedNameVal =
            storedName || buildFullName(parsedProfile) || null;
          const cachedEmailVal = storedEmail || parsedProfile?.email || null;
          const cachedImgVal =
            storedImage || parsedProfile?.profileImage || null;

          if (isMounted) {
            if (cachedNameVal) {
              accountMemoryCache.name = cachedNameVal;
              setCachedUserName(cachedNameVal);
              setRawUserName(cachedNameVal);
            }
            if (storedClerkId) {
              accountMemoryCache.clerkId = storedClerkId;
              setCachedClerkId(storedClerkId);
            }
            if (cachedEmailVal) {
              accountMemoryCache.email = cachedEmailVal;
              setCachedEmail(cachedEmailVal);
            }
            if (cachedImgVal) {
              accountMemoryCache.profileImage = cachedImgVal;
              setProfileImage(cachedImgVal);
            }

            if (
              cachedNameVal ||
              cachedImgVal ||
              accountMemoryCache.hasHydrated
            ) {
              accountMemoryCache.hasHydrated = true;
              setIsSyncingProfile(false);
            } else if (!user?.imageUrl) {
              setIsSyncingProfile(true);
            }
          }

          const emailToFetch =
            user?.primaryEmailAddress?.emailAddress || cachedEmailVal;
          const token = await AsyncStorage.getItem("userToken");

          // 2. Silently sync latest data from DB in background
          if (emailToFetch) {
            if (!user && !token) {
              if (isMounted) setIsSyncingProfile(false);
              return;
            }

            const response = await fetch(`${API_URL}/api/get-user`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({ email: emailToFetch }),
            });

            if (response.ok) {
              const data = await response.json();
              const bestName = buildFullName(data);

              if (bestName) {
                accountMemoryCache.name = bestName;
                if (isMounted) {
                  setRawUserName(bestName);
                  setCachedUserName(bestName);
                }
                await AsyncStorage.setItem("cached_full_name", bestName);
              }

              if (data.email) {
                accountMemoryCache.email = data.email;
                if (isMounted) setCachedEmail(data.email);
                await AsyncStorage.setItem("userEmail", data.email);
              }

              if (data.clerkId) {
                accountMemoryCache.clerkId = data.clerkId;
                if (isMounted) {
                  setDbClerkId(data.clerkId);
                  setCachedClerkId(data.clerkId);
                }
                await AsyncStorage.setItem("cached_clerk_uid", data.clerkId);
              }

              if (data.accountId) {
                await AsyncStorage.setItem("accountId", data.accountId);
              }

              const nextImage = data.profileImage || null;
              accountMemoryCache.profileImage = nextImage;
              if (isMounted) {
                setProfileImage((prev) =>
                  prev !== nextImage ? nextImage : prev,
                );
              }

              if (nextImage) {
                await AsyncStorage.setItem("cached_profile_image", nextImage);
              } else {
                await AsyncStorage.removeItem("cached_profile_image");
              }

              // Save full snapshot so profile.tsx also has instant cached data
              const profileSnapshot = {
                ...(parsedProfile || {}),
                email: data.email,
                firstName: data.firstName,
                lastName: data.lastName,
                middleInitial: data.middleInitial,
                suffix: data.suffix,
                username: data.username,
                birthdate: data.birthdate,
                birthday: data.birthday,
                barangay: data.barangay,
                profileImage: nextImage,
                accountId: data.accountId,
              };
              await AsyncStorage.setItem(
                "cached_profile_data",
                JSON.stringify(profileSnapshot),
              );
              await AsyncStorage.setItem(
                "cached_user_data",
                JSON.stringify(data),
              );
              accountMemoryCache.hasHydrated = true;
            }
          }
        } catch (error) {
          console.error(error);
        } finally {
          if (isMounted) {
            setIsSyncingProfile(false);
          }
        }
      };

      fetchUserData();

      return () => {
        isMounted = false;
      };
    }, [user]),
  );

  const lastBackPress = useRef(0);
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const currentTime = Date.now();
        const DOUBLE_PRESS_DELAY = 2000;
        if (currentTime - lastBackPress.current < DOUBLE_PRESS_DELAY) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPress.current = currentTime;
        if (Platform.OS === "android")
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, []),
  );

  const performLogout = async () => {
    setShowLogoutModal(false);
    setLoadingLabel("Logging out...");
    setIsLoading(true);

    try {
      const pushToken = await AsyncStorage.getItem("@expo_push_token");
      let email: string | null | undefined =
        user?.primaryEmailAddress?.emailAddress;
      if (!email) email = await AsyncStorage.getItem("userEmail");

      if (pushToken && email) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email, expoPushToken: pushToken }),
        });
      }
    } catch (e) {}

    setTimeout(async () => {
      try {
        try {
          if (signOut) await signOut();
        } catch (clerkErr) {}
        // Clear in-memory cache and AsyncStorage
        accountMemoryCache.name = null;
        accountMemoryCache.email = null;
        accountMemoryCache.profileImage = null;
        accountMemoryCache.clerkId = null;
        accountMemoryCache.hasHydrated = false;
        await AsyncStorage.clear();
        if (isDarkMode && toggleDarkMode) toggleDarkMode();
        router.replace("/login");
      } catch (err) {
        router.replace("/login");
      } finally {
        setIsLoading(false);
      }
    }, 1500);
  };

  const handleProfile = withPreventDoubleTap(() =>
    router.push("/account/profile"),
  );
  const handleNotifications = withPreventDoubleTap(() =>
    router.push({
      pathname: "/account/notification-center",
      params: { origin: "account" },
    }),
  );
  const handleCameraSettings = withPreventDoubleTap(() =>
    router.push("/(tabs)/account/camera-settings"),
  );
  const handleLocationSettings = withPreventDoubleTap(() =>
    router.push("/(tabs)/account/location-settings"),
  );
  const handlePrivacyPolicy = withPreventDoubleTap(() =>
    router.push("/account/account-privacy-policy"),
  );
  const handleTermsOfService = withPreventDoubleTap(() =>
    router.push("/account/account-terms-of-service"),
  );
  const handleAboutUs = withPreventDoubleTap(() =>
    router.push("/account/about-us"),
  );
  const handleTwoFactorAuth = withPreventDoubleTap(() =>
    router.push("/account/two-factor-auth"),
  );
  const handleActiveSession = withPreventDoubleTap(() =>
    router.push("/account/active-session"),
  );
  const handleFeedback = withPreventDoubleTap(() =>
    router.push("/account/feedback"),
  );
  const handleTutorials = withPreventDoubleTap(() =>
    router.push("/(tabs)/account/tutorial-account"),
  );
  const handleFAQs = withPreventDoubleTap(() =>
    router.push("/(tabs)/account/faqs"),
  );

  const BouncyButton = ({
    onPress,
    faceColor,
    edgeColor,
    depth = 6,
    radius = 30,
    style,
    faceStyle,
    children,
    disabled = false,
  }: any) => {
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
        disabled={disabled}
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
  };

  const MenuItem = ({
    label,
    icon,
    onPress,
    rightElement,
    offlineRestricted = false,
    restricted = false,
    onRestrictedPress,
    hideDivider = false,
  }: any) => {
    const isOfflineDisabled = offlineRestricted && isOffline;
    const isDisabled = isOfflineDisabled || restricted;
    const itemColor = isDisabled
      ? isDarkMode
        ? "#475569"
        : "#D1D5DB"
      : menuItemTextColor;

    const handlePress = () => {
      if (isOfflineDisabled) setOfflineModalVisible(true);
      else if (restricted) onRestrictedPress?.();
      else onPress?.();
    };

    return (
      <>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={handlePress}
          disabled={!onPress && !rightElement}
          activeOpacity={onPress ? 0.6 : 1}
        >
          <View style={styles.menuItemLeft}>
            <Ionicons
              name={icon}
              size={20}
              color={itemColor}
              style={styles.menuIcon}
            />
            <Text style={[styles.menuItemText, { color: itemColor }]}>
              {label}
            </Text>
          </View>
          {rightElement ?? (
            <Ionicons
              name="chevron-forward"
              size={18}
              color={
                isDisabled ? (isDarkMode ? "#475569" : "#D1D5DB") : chevronColor
              }
            />
          )}
        </TouchableOpacity>
        {!hideDivider && (
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
        )}
      </>
    );
  };

  return (
    <View style={[styles.mainContainer, { backgroundColor: sheetBgColor }]}>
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

      <TouchableOpacity
        style={[
          styles.floatingHelpButton,
          {
            backgroundColor: cardBgColor,
            shadowColor: isDarkMode ? "#000" : "#9CA3AF",
          },
        ]}
        onPress={handleTutorials}
        accessibilityLabel="Open tutorial"
      >
        <Ionicons name="help-circle-outline" size={24} color={APP_COLOR} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeader}>
          {userAvatar ? (
            <Image source={{ uri: userAvatar }} style={styles.avatar} />
          ) : isHeaderLoading ? (
            <SkeletonBlock
              width={88}
              height={88}
              borderRadius={44}
              isDarkMode={isDarkMode}
              style={{ marginBottom: 12 }}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Ionicons name="person" size={32} color="#FFF" />
            </View>
          )}

          {isHeaderLoading ? (
            <>
              <SkeletonBlock
                width={150}
                height={22}
                borderRadius={6}
                isDarkMode={isDarkMode}
                style={{ marginBottom: 6 }}
              />
              <SkeletonBlock
                width={190}
                height={14}
                borderRadius={4}
                isDarkMode={isDarkMode}
              />
            </>
          ) : (
            <>
              <Text style={[styles.profileName, { color: mainTextColor }]}>
                {resolvedName || "User"}
              </Text>
              <Text style={styles.profileEmail}>
                {resolvedEmail || "No Email"}
              </Text>
            </>
          )}
        </View>

        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <MenuItem
            label="Profile"
            icon="person-outline"
            onPress={handleProfile}
          />
          <MenuItem
            label="Two-Factor Authentication"
            icon="shield-checkmark-outline"
            onPress={handleTwoFactorAuth}
            offlineRestricted={true}
            restricted={isClerkLogin}
            onRestrictedPress={() => setGoogleAuthModalVisible(true)}
          />
          <MenuItem
            label="Change Password"
            icon="lock-closed-outline"
            onPress={() => setShowChangePasswordtModal(true)}
            offlineRestricted={true}
            restricted={isClerkLogin}
            onRestrictedPress={() => setGoogleAuthModalVisible(true)}
            hideDivider={true}
          />
        </View>

        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <MenuItem
            label="Notifications"
            icon="notifications-outline"
            onPress={handleNotifications}
          />
          <MenuItem
            label="Camera Permission Settings"
            icon="camera-outline"
            onPress={handleCameraSettings}
          />
          <MenuItem
            label="Location Permission Settings"
            icon="location-outline"
            onPress={handleLocationSettings}
            hideDivider={true}
          />
        </View>

        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <MenuItem
            label="Active Session"
            icon="laptop-outline"
            onPress={handleActiveSession}
          />
          <MenuItem
            label="Dark Mode"
            icon={isDarkMode ? "moon" : "sunny-outline"}
            hideDivider={true}
            rightElement={
              <Switch
                trackColor={{ false: "#767577", true: APP_COLOR }}
                thumbColor={isDarkMode ? "#FFFFFF" : "#f4f3f4"}
                onValueChange={toggleDarkMode}
                value={isDarkMode}
              />
            }
          />
        </View>

        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <MenuItem
            label="FAQs"
            icon="help-circle-outline"
            onPress={handleFAQs}
          />
          <MenuItem
            label="Privacy Policy"
            icon="document-lock-outline"
            onPress={handlePrivacyPolicy}
          />
          <MenuItem
            label="Terms of Service"
            icon="document-text-outline"
            onPress={handleTermsOfService}
          />
          <MenuItem
            label="Feedback"
            icon="chatbubble-ellipses-outline"
            onPress={handleFeedback}
            offlineRestricted={true}
          />
          <MenuItem
            label="About Us"
            icon="information-circle-outline"
            onPress={handleAboutUs}
            hideDivider={true}
          />
        </View>

        <BouncyButton
          onPress={() => setShowLogoutModal(true)}
          faceColor={isOffline ? "#D1D5DB" : APP_COLOR}
          edgeColor={isOffline ? "#9CA3AF" : "#9A1F2E"}
          depth={6}
          radius={30}
          style={{ marginTop: 8 }}
          faceStyle={styles.logoutButtonFace}
          disabled={isOffline}
        >
          <Ionicons
            name="log-out-outline"
            size={18}
            color={isOffline ? "#6B7280" : "#FFF"}
            style={{ marginRight: 8 }}
          />
          <Text
            style={[styles.logoutButtonText, isOffline && { color: "#6B7280" }]}
          >
            Log out
          </Text>
        </BouncyButton>

        {appVersion && (
          <View style={{ alignItems: "center", marginTop: 20 }}>
            <Text
              style={{
                color: GRAY_TEXT,
                fontFamily: "Gabarito",
                fontSize: 13,
                fontWeight: "500",
              }}
            >
              App Version{" "}
              {appVersion.toLowerCase().startsWith("v")
                ? appVersion
                : `v${appVersion}`}
            </Text>

            <Text
              style={{
                color: GRAY_TEXT,
                fontFamily: "Gabarito",
                fontSize: 12,
                marginTop: 8,
                textAlign: "center",
              }}
            >
              If you need support or assistance please contact us at{" "}
              <Text
                style={{
                  color: APP_COLOR,
                  textDecorationLine: "underline",
                }}
                onPress={() => Linking.openURL("mailto:support@anchorai.site")}
              >
                support@anchorai.site
              </Text>
            </Text>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <LogoutNotice
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={performLogout}
      />
      <LoadingDots visible={isLoading} label={loadingLabel} />
      <UndergoChangePassword
        isVisible={showChangePasswordModal}
        onClose={() => setShowChangePasswordtModal(false)}
        onConfirm={() => {
          setShowChangePasswordtModal(false);
          router.push({
            pathname: "/(tabs)/account/password-change/verify-change-password",
            params: { email: user?.primaryEmailAddress?.emailAddress ?? "" },
          });
        }}
        email={user?.primaryEmailAddress?.emailAddress}
      />
      <OfflineModeAccount
        visible={offlineModalVisible}
        onClose={() => setOfflineModalVisible(false)}
      />
      <FeatureUnavailableGoogle
        visible={googleAuthModalVisible}
        onClose={() => setGoogleAuthModalVisible(false)}
      />
      <FeatureUnavailableModal
        visible={donationModalVisible}
        onClose={() => setDonationModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  profileHeader: { alignItems: "center", marginBottom: 24 },
  avatar: { width: 88, height: 88, borderRadius: 44, marginBottom: 12 },
  avatarFallback: {
    backgroundColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 2,
  },
  profileEmail: {
    fontFamily: "Gabarito",
    fontSize: 12,
    fontWeight: "400",
    color: "#9CA3AF",
  },
  groupCard: { borderRadius: 16, paddingHorizontal: 16, marginBottom: 16 },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
  },
  menuItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  menuIcon: { marginRight: 14, width: 20 },
  menuItemText: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "500",
    flexShrink: 1,
  },
  divider: { height: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },
  logoutButtonFace: {
    flexDirection: "row",
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButtonText: {
    fontFamily: "Gabarito",
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  floatingHelpButton: {
    position: "absolute",
    top: 50,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
});
