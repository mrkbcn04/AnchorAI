import { useOAuth, useUser, useClerk, useAuth } from "@clerk/clerk-expo";
import { AntDesign, Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as Location from "expo-location";
import * as WebBrowser from "expo-web-browser";
import * as ExpoLinking from "expo-linking";
import LoadingDots from "./components/LoadingDots";
import DeviceInfo from "react-native-device-info";
import RegistrationConflictModal from "./components/RegistrationConflictModal";
import AccountDeletionRestoreModal from "./components/AccountDeletionRestoreModal";
import ArchivedEmailConflictModal from "./components/ArchivedEmailConflictModal";
import MaintenanceModal from "./components/MaintenanceModal";
import AccountRestrictedModal from "./components/AccountRestricted";
import LoginRestrictedModal from "./components/LoginRestrictedModal";
import AccountLoginRestrictedModal from "./components/AccountLoginRestricted";

// --- COLORS ---
const APP_COLOR = "#DF475A";
const TEXT_COLOR = "#374151";
const BORDER_COLOR = "#D1D5DB";
const LINK_COLOR = "#3B82F6";
const DANGER_COLOR = "#DC2626";

// UI Constants for new design
const CIRCLE_TINT_SOFT = "rgba(223, 71, 90, 0.06)";
const CIRCLE_TINT_MED = "rgba(223, 71, 90, 0.10)";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 56;
const BUTTON_DEPTH = 6;

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { getToken } = useAuth();

  const { width } = useWindowDimensions();
  const isTabletOrLarger = width > 500;
  const contentMaxWidth = isTabletOrLarger ? 500 : 400;
  const titleFontSize = isTabletOrLarger ? 36 : 30;

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isConnected, setIsConnected] = useState<boolean>(true);

  // --- Network & Toast States ---
  const previousConnectionStatus = useRef<boolean | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [toastIcon, setToastIcon] = useState<"wifi-off" | "wifi">("wifi-off");
  const toastTranslateY = useRef(new Animated.Value(100)).current;

  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    auth?: string;
  }>({});
  const [isNavigating, setIsNavigating] = useState(false);
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const lastBackPress = useRef(0);

  const [googleBlockModalVisible, setGoogleBlockModalVisible] = useState(false);
  const [archivedModalVisible, setArchivedModalVisible] = useState(false);
  const [isCheckingGoogleUser, setIsCheckingGoogleUser] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");

  const [maintenanceModalVisible, setMaintenanceModalVisible] = useState(false);

  const [accountRestrictedVisible, setAccountRestrictedVisible] =
    useState(false);
  const [accountLoginRestrictedVisible, setAccountLoginRestrictedVisible] =
    useState(false);
  const [loginRestrictedVisible, setLoginRestrictedVisible] = useState(false);
  const [lockoutTimestamp, setLockoutTimestamp] = useState<string | null>(null);

  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoreDate, setRestoreDate] = useState("");
  const [pendingLoginData, setPendingLoginData] = useState<any>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [pendingAuthAction, setPendingAuthAction] = useState<"register" | null>(
    null,
  );

  const conflictDetected = useRef(false);
  const redirectLocked = useRef(false);
  const checkInProgress = useRef(false);
  const googleLoginEmailSent = useRef(false);

  const API_URL = process.env.EXPO_PUBLIC_MB;
  const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

  // --- Network Connection Monitor Logic ---
  useEffect(() => {
    let hideTimeout: ReturnType<typeof setTimeout>;

    const unsubscribe = NetInfo.addEventListener((state) => {
      const currentlyConnected = state.isConnected ?? true;
      const prev = previousConnectionStatus.current;

      if (prev === null) {
        if (!currentlyConnected) {
          setToastMessage("You're currently offline.");
          setToastIcon("wifi-off");
          Animated.spring(toastTranslateY, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
          }).start();
        }
      } else if (currentlyConnected && !prev) {
        setToastMessage("Your connection has been restored.");
        setToastIcon("wifi");
        Animated.spring(toastTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
        }).start();

        hideTimeout = setTimeout(() => {
          Animated.timing(toastTranslateY, {
            toValue: 100,
            duration: 300,
            useNativeDriver: true,
          }).start();
        }, 3000);
      } else if (!currentlyConnected && prev) {
        if (hideTimeout) clearTimeout(hideTimeout);
        setToastMessage("You're currently offline.");
        setToastIcon("wifi-off");
        Animated.spring(toastTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
        }).start();
      }

      previousConnectionStatus.current = currentlyConnected;
      setIsConnected(currentlyConnected);
    });

    return () => {
      unsubscribe();
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, [toastTranslateY]);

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

  const googlePressAnim = useRef(new Animated.Value(0)).current;

  const handleGoogleButtonPressIn = () => {
    Animated.timing(googlePressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };

  const handleGoogleButtonPressOut = () => {
    Animated.spring(googlePressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  const googleButtonTranslateY = googlePressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BUTTON_DEPTH],
  });

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  useEffect(() => {
    const checkAppStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/api/app-status`, {
          method: "GET",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.status === "maintenance") {
            setMaintenanceModalVisible(true);
          }
        }
      } catch (error) {
        console.log("⚠️ App status check failed:", error);
      }
    };
    checkAppStatus();
  }, []);

  const getDeviceInfo = () => {
    const os = Platform.OS === "ios" ? "iOS" : "Android";
    const model = DeviceInfo.getModel();
    return `${os} ${model}`;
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

  const sendGoogleLoginEmailAsync = async (emailAddr: string) => {
    if (googleLoginEmailSent.current) return;
    try {
      googleLoginEmailSent.current = true;
      const locationStr = await getCurrentLocation();
      const deviceInfo = getDeviceInfo();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${API_URL}/api/log-clerk-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email: emailAddr,
          deviceModel: deviceInfo,
          location: locationStr,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();

        if (data.accountId != null) {
          await AsyncStorage.setItem("accountId", String(data.accountId));
        }
        if (data.activeSessionId != null) {
          await AsyncStorage.setItem(
            "activeSessionId",
            String(data.activeSessionId),
          );
        }
      }
    } catch (error: any) {
      console.warn("Google login logging failed", error);
    }
  };

  const isGoogleUserProfileComplete = (
    dbUser: any,
    clerkUnsafeMetadata: any,
  ): boolean => {
    const targetUser = dbUser?.user || dbUser || {};
    const hasDbBirthdate =
      !!targetUser?.birthdate ||
      !!targetUser?.birthday ||
      !!targetUser?.birthDate;
    const hasDbBarangay = !!targetUser?.barangay;
    if (hasDbBirthdate && hasDbBarangay) return true;
    const meta = clerkUnsafeMetadata || {};
    if (meta.onboarded === true) return true;
    if (meta.birthday && meta.barangay) return true;
    return false;
  };

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        conflictDetected.current = false;
        redirectLocked.current = false;
        checkInProgress.current = false;
        googleLoginEmailSent.current = false;
      }
      setIsNavigating(false);
      opacityAnim.setValue(1);
      setErrors({});

      const onBackPress = () => {
        const currentTime = Date.now();
        if (currentTime - lastBackPress.current < 2000) {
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
    }, [user]),
  );

  const validate = () => {
    let valid = true;
    const newErrors: { email?: string; password?: string; auth?: string } = {};
    if (!email.trim()) {
      newErrors.email = "Email/username is required.";
      valid = false;
    }
    if (!password.trim()) {
      newErrors.password = "Password is required.";
      valid = false;
    }
    setErrors(newErrors);
    return valid;
  };

  const handleLogin = async () => {
    if (!validate() || !isConnected) return;
    setIsNavigating(true);
    setErrors({});

    try {
      const locationStr = await getCurrentLocation();
      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          email,
          password,
          deviceModel: getDeviceInfo(),
          location: locationStr,
        }),
      });
      const data = await response.json();

      if (response.ok) {
        if (data.user?.accountDeletion) {
          if (data.user.clerkId) {
            setGoogleBlockModalVisible(true);
            setIsNavigating(false);
            return;
          }
          const submittedDate = new Date(
            data.user.submittedDeletion ||
              data.user.submittedDate ||
              new Date(),
          );
          const deletionDate = new Date(submittedDate);
          deletionDate.setDate(submittedDate.getDate() + 3);
          setRestoreDate(
            deletionDate.toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            }),
          );
          setPendingLoginData(data);
          setShowRestoreModal(true);
          setIsNavigating(false);
          return;
        }

        if (data.token) {
          await AsyncStorage.setItem("userToken", String(data.token));
          if (data.user?.email)
            await AsyncStorage.setItem("userEmail", String(data.user.email));

          if (data.user?.accountId != null) {
            await AsyncStorage.setItem(
              "accountId",
              String(data.user.accountId),
            );
          }
          if (data.activeSessionId != null) {
            await AsyncStorage.setItem(
              "activeSessionId",
              String(data.activeSessionId),
            );
          }

          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }).start(() => {
            setIsNavigating(false);
            router.replace("/(tabs)/home");
          });
        } else {
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }).start(() => {
            setIsNavigating(false);
            router.push({
              pathname: "/verify-login",
              params: { email: data.email },
            });
          });
        }
      } else {
        if (data.restricted) {
          if (data.reason === "Multiple Failed Login Attempts") {
            setAccountLoginRestrictedVisible(true);
          } else {
            setAccountRestrictedVisible(true);
          }
          setIsNavigating(false);
          return;
        }
        if (data.locked) {
          setLockoutTimestamp(data.lockoutUntil);
          setLoginRestrictedVisible(true);
          setIsNavigating(false);
          return;
        }

        let genericError = data.error || "Login failed.";
        const lowerError = genericError.toLowerCase();

        if (
          lowerError.includes("password") ||
          lowerError.includes("email") ||
          lowerError.includes("user") ||
          lowerError.includes("incorrect") ||
          lowerError.includes("invalid")
        ) {
          genericError = "Invalid email or password.";
        }

        setErrors({ auth: genericError });
        setIsNavigating(false);
      }
    } catch (err) {
      setErrors({ auth: "Connection error. Please check your internet." });
      setIsNavigating(false);
    }
  };

  const handleRestoreAccount = async () => {
    if (!pendingLoginData || !isConnected) return;
    setIsRestoring(true);
    try {
      const clerkTokenPromise = pendingLoginData.isGoogle
        ? getToken()
        : Promise.resolve(null);
      const locationStr = await getCurrentLocation();
      const deviceInfo = getDeviceInfo();
      const targetUser = pendingLoginData.user || {};
      const accountId = targetUser.accountId || targetUser.id;

      const payload: any = {
        email: targetUser.email,
        clerkId: targetUser.clerkId || user?.id,
        deviceModel: deviceInfo,
        location: locationStr,
      };
      if (accountId) payload.accountId = accountId;

      const response = await fetch(`${API_URL}/api/restore-account`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        if (data.token) {
          await AsyncStorage.setItem("userToken", String(data.token));
        } else if (pendingLoginData.isGoogle) {
          const clerkToken = await clerkTokenPromise;
          if (clerkToken)
            await AsyncStorage.setItem("userToken", String(clerkToken));
        }

        if (data.activeSessionId != null) {
          await AsyncStorage.setItem(
            "activeSessionId",
            String(data.activeSessionId),
          );
        }

        if (data.user) {
          const finalUser = { ...data.user };
          if (!finalUser.accountId && !finalUser.id && accountId) {
            finalUser.accountId = accountId;
            finalUser.id = accountId;
          }
          await AsyncStorage.setItem("userData", JSON.stringify(finalUser));
          if (finalUser.email)
            await AsyncStorage.setItem("userEmail", String(finalUser.email));
        }

        setShowRestoreModal(false);
        redirectLocked.current = false;

        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setIsNavigating(false);
          router.replace("/(tabs)/home");
        });
      } else {
        Alert.alert(
          "Restore Failed",
          data.message || data.error || "Could not restore account.",
        );
        setIsRestoring(false);
      }
    } catch (error) {
      Alert.alert("Error", "Network connection failed. Please try again.");
      setIsRestoring(false);
    }
  };

  const handleRegisterClick = () => {
    handleRegister();
  };

  const handlePolicyConfirm = () => {
    setShowPolicyModal(false);
    if (pendingAuthAction === "register") {
      handleRegister();
    }
    setPendingAuthAction(null);
  };

  const handleRegister = () => {
    setIsNavigating(true);
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        setIsNavigating(false);
        router.push("/registration");
        opacityAnim.setValue(1);
      }, 1000);
    });
  };

  const handleForgotPasswordClick = () => {
    proceedToForgotPassword();
  };

  const handlePrivacyPolicyClick = () => {
    router.push("/root-privacy-policy");
  };

  const handleTermsOfServiceClick = () => {
    router.push("/root-terms-of-service");
  };

  const proceedToForgotPassword = () => {
    setIsNavigating(true);
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        setIsNavigating(false);
        router.push("/forgot-password");
        opacityAnim.setValue(1);
      }, 1000);
    });
  };

  const handleGoogleLogin = async () => {
    if (!isConnected) return;
    try {
      setIsNavigating(true);
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();

      const oauthResult = await startOAuthFlow({
        redirectUrl: ExpoLinking.createURL("/login"),
      });
      const { createdSessionId, setActive } = oauthResult;

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      } else {
        setIsNavigating(false);
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    } catch (err: any) {
      setIsNavigating(false);
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  useEffect(() => {
    const performStrictUserCheck = async () => {
      if (checkInProgress.current) return;
      if (
        !isLoaded ||
        !user ||
        conflictDetected.current ||
        redirectLocked.current
      )
        return;

      const emailAddr = user.primaryEmailAddress?.emailAddress;
      if (!emailAddr) return;

      checkInProgress.current = true;
      setIsCheckingGoogleUser(true);

      if (!googleLoginEmailSent.current) sendGoogleLoginEmailAsync(emailAddr);

      try {
        const archiveCheck = await fetch(
          `${API_URL}/api/check-archived-email`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ email: emailAddr }),
          },
        );

        if (archiveCheck.ok) {
          const archiveData = await archiveCheck.json();
          if (archiveData.isArchived) {
            conflictDetected.current = true;
            redirectLocked.current = true;
            setIsCheckingGoogleUser(false);
            setIsNavigating(false);
            setArchivedModalVisible(true);
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
            await signOut();
            return;
          }
        }

        const response = await fetch(`${API_URL}/api/get-user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email: emailAddr, clerkId: user.id }),
        });

        if (response.ok) {
          const dbUser = await response.json();

          if (dbUser.adminStatus === "Restricted") {
            conflictDetected.current = true;
            redirectLocked.current = true;
            setIsCheckingGoogleUser(false);
            setIsNavigating(false);
            if (dbUser.restrictionReason === "Multiple Failed Login Attempts") {
              setAccountLoginRestrictedVisible(true);
            } else {
              setAccountRestrictedVisible(true);
            }
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
            await signOut();
            return;
          }

          if (dbUser && dbUser.password && !dbUser.clerkId) {
            conflictDetected.current = true;
            redirectLocked.current = true;
            setIsCheckingGoogleUser(false);
            setIsNavigating(false);
            setGoogleBlockModalVisible(true);
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
            await signOut();
            return;
          }

          if (dbUser.accountDeletion) {
            redirectLocked.current = true;
            const submittedDate = new Date(
              dbUser.submittedDeletion || dbUser.submittedDate || new Date(),
            );
            const deletionDate = new Date(submittedDate);
            deletionDate.setDate(submittedDate.getDate() + 3);
            setRestoreDate(
              deletionDate.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              }),
            );
            setPendingLoginData({
              user: {
                id: dbUser.accountId || dbUser._id,
                accountId: dbUser.accountId || dbUser._id,
                email: dbUser.email || emailAddr,
                clerkId: dbUser.clerkId,
              },
              isGoogle: true,
            });
            setIsCheckingGoogleUser(false);
            setIsNavigating(false);
            setShowRestoreModal(true);
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
            return;
          }

          redirectLocked.current = true;
          setIsNavigating(false);
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();

          const profileComplete = isGoogleUserProfileComplete(
            dbUser,
            user.unsafeMetadata,
          );

          if (!profileComplete) {
            router.replace({
              pathname: "/birth-barangay",
              params: { justLoggedIn: "true" },
            });
          } else {
            router.replace("/(tabs)/home");
          }
        } else {
          redirectLocked.current = true;
          setIsNavigating(false);
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();

          const meta = user.unsafeMetadata || {};
          if (meta.onboarded === true || (meta.birthday && meta.barangay)) {
            router.replace("/(tabs)/home");
          } else {
            router.replace({
              pathname: "/birth-barangay",
              params: { justLoggedIn: "true" },
            });
          }
        }
      } catch (error) {
        redirectLocked.current = true;
        setIsNavigating(false);
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
        router.replace("/(tabs)/home");
      } finally {
        setIsCheckingGoogleUser(false);
        checkInProgress.current = false;
      }
    };

    performStrictUserCheck();
  }, [user, isLoaded]);

  const GoogleIcon = ({
    size = 20,
    color = APP_COLOR,
  }: {
    size?: number;
    color?: string;
  }) => <AntDesign name="google" size={size} color={color} />;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#FFFEFB", overflow: "hidden" }}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />

      <View style={styles.circleLayer} pointerEvents="none">
        <View style={[styles.circle, styles.circleTopRight]} />
        <View style={[styles.circle, styles.circleLeftMid]} />
        <View style={[styles.circle, styles.circleBottomLeft]} />
        <View style={[styles.circle, styles.circleBottomRight]} />
      </View>

      {(isNavigating || isCheckingGoogleUser) && (
        <LoadingDots
          visible={isCheckingGoogleUser || isNavigating}
          label={loadingLabel}
        />
      )}

      <MaintenanceModal visible={maintenanceModalVisible} />

      <AccountRestrictedModal
        visible={accountRestrictedVisible}
        onLogout={async () => {
          setAccountRestrictedVisible(false);
          await signOut();
          setEmail("");
          setPassword("");
        }}
      />

      <AccountLoginRestrictedModal
        visible={accountLoginRestrictedVisible}
        onLogout={async () => {
          setAccountLoginRestrictedVisible(false);
          await signOut();
          setEmail("");
          setPassword("");
        }}
      />

      <LoginRestrictedModal
        visible={loginRestrictedVisible}
        lockoutUntil={lockoutTimestamp}
        onClose={() => setLoginRestrictedVisible(false)}
      />

      <RegistrationConflictModal
        visible={googleBlockModalVisible}
        onClose={() => {
          setGoogleBlockModalVisible(false);
          conflictDetected.current = false;
          redirectLocked.current = false;
          checkInProgress.current = false;
          googleLoginEmailSent.current = false;
          setIsNavigating(false);
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();
        }}
      />

      <ArchivedEmailConflictModal
        visible={archivedModalVisible}
        onClose={() => {
          setArchivedModalVisible(false);
          setIsNavigating(false);
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();
        }}
      />

      <AccountDeletionRestoreModal
        visible={showRestoreModal}
        onClose={async () => {
          setShowRestoreModal(false);
          if (pendingLoginData?.isGoogle) await signOut();
          setPendingLoginData(null);
        }}
        onConfirm={handleRestoreAccount}
        deletionDate={restoreDate}
        isLoading={isRestoring}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.animatedContent,
              { opacity: opacityAnim, maxWidth: contentMaxWidth },
            ]}
          >
            <TouchableOpacity
              onPress={() => router.replace("/")}
              style={styles.backButton}
            >
              <Feather name="chevron-left" size={24} color={APP_COLOR} />
            </TouchableOpacity>

            <View style={styles.header}>
              <Text style={[styles.title, { fontSize: titleFontSize }]}>
                Welcome Back!
              </Text>
              <View style={styles.titleLine} />
            </View>

            <View style={styles.formSpace}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email/Username</Text>
                <TextInput
                  style={[
                    styles.input,
                    (errors.email || errors.auth) && styles.inputError,
                  ]}
                  placeholder="Enter your email"
                  placeholderTextColor={BORDER_COLOR}
                  autoCapitalize="none"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    if (errors.email || errors.auth)
                      setErrors({
                        ...errors,
                        email: undefined,
                        auth: undefined,
                      });
                  }}
                />
                {errors.email && (
                  <Text style={styles.errorText}>{errors.email}</Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    (errors.password || errors.auth) && styles.inputError,
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Enter your password"
                    placeholderTextColor={BORDER_COLOR}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      if (errors.password || errors.auth)
                        setErrors({
                          ...errors,
                          password: undefined,
                          auth: undefined,
                        });
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    <Feather
                      name={showPassword ? "eye" : "eye-off"}
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password}</Text>
                )}
                {errors.auth && (
                  <Text style={styles.errorText}>{errors.auth}</Text>
                )}
              </View>

              <View style={styles.forgotPasswordContainer}>
                <TouchableOpacity
                  onPress={handleForgotPasswordClick}
                  disabled={!isConnected}
                >
                  <Text
                    style={[
                      styles.forgotPasswordLink,
                      !isConnected && { color: "#9CA3AF" },
                    ]}
                  >
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.loginButtonWrapper}>
                <View
                  style={[
                    styles.loginButtonBase,
                    !isConnected && { backgroundColor: "#9CA3AF" },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.loginButtonCap,
                    { transform: [{ translateY: buttonTranslateY }] },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={1}
                    onPress={handleLogin}
                    onPressIn={handleButtonPressIn}
                    onPressOut={handleButtonPressOut}
                    disabled={!isConnected}
                    style={styles.loginButtonPressable}
                  >
                    <LinearGradient
                      colors={
                        !isConnected
                          ? ["#E5E7EB", "#D1D5DB", "#D1D5DB"]
                          : ["#EB5C6D", APP_COLOR, "#C23A4B"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.loginButton}
                    >
                      <Text
                        style={[
                          styles.loginButtonText,
                          !isConnected && { color: "#6B7280" },
                        ]}
                      >
                        {isConnected ? "Login" : "Login"}
                      </Text>
                      <Feather
                        name="arrow-right"
                        size={18}
                        color={!isConnected ? "#6B7280" : "#fff"}
                        style={styles.loginButtonIcon}
                      />
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
              </View>

              <View
                style={[
                  styles.registerContainer,
                  {
                    flexDirection: "row",
                    justifyContent: "center",
                    marginTop: 4,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.registerText,
                    !isConnected && { color: "#9CA3AF" },
                  ]}
                >
                  Don't have an account?{" "}
                </Text>
                <TouchableOpacity
                  onPress={handleRegisterClick}
                  disabled={!isConnected}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                >
                  <Text
                    style={[
                      styles.registerLink,
                      !isConnected && { color: "#9CA3AF" },
                    ]}
                  >
                    Register Here
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.socialButtonWrapper}>
                <View
                  style={[
                    styles.socialButtonBase,
                    !isConnected && { backgroundColor: "#9CA3AF" },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.socialButtonCap,
                    { transform: [{ translateY: googleButtonTranslateY }] },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={1}
                    onPress={handleGoogleLogin}
                    onPressIn={handleGoogleButtonPressIn}
                    onPressOut={handleGoogleButtonPressOut}
                    disabled={!isConnected}
                    style={[
                      styles.socialButton,
                      !isConnected && {
                        borderColor: "#D1D5DB",
                        backgroundColor: "#E5E7EB",
                      },
                    ]}
                  >
                    <GoogleIcon
                      size={20}
                      color={!isConnected ? "#6B7280" : APP_COLOR}
                    />
                    <Text
                      style={[
                        styles.socialButtonText,
                        !isConnected && { color: "#6B7280" },
                      ]}
                    >
                      Continue with Google
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
              </View>

              <View style={styles.legalContainer}>
                <Text style={styles.legalText}>
                  By continuing, you agree to our{" "}
                  <Text
                    style={styles.legalLink}
                    onPress={handleTermsOfServiceClick}
                  >
                    Terms of Service
                  </Text>{" "}
                  and{" "}
                  <Text
                    style={styles.legalLink}
                    onPress={handlePrivacyPolicyClick}
                  >
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Animated.View
        style={[
          styles.toastContainer,
          { transform: [{ translateY: toastTranslateY }] },
        ]}
      >
        <Feather name={toastIcon} size={20} color="white" />
        <Text style={styles.toastText}>{toastMessage}</Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: "center",
    zIndex: 1,
  },
  animatedContent: { width: "100%", alignItems: "center" },
  backButton: { alignSelf: "flex-start", paddingBottom: 16 },
  header: { width: "100%", marginBottom: 40, alignSelf: "center" },
  title: {
    fontWeight: "bold",
    color: "#1F2937",
    textAlign: "left",
  },
  titleLine: {
    width: 48,
    height: 4,
    backgroundColor: APP_COLOR,
    marginTop: 8,
    borderRadius: 2,
  },
  formSpace: { width: "100%", gap: 20 },
  inputGroup: { gap: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#4B5563" },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: "transparent",
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontSize: 16,
    color: TEXT_COLOR,
  },
  inputError: { borderBottomColor: DANGER_COLOR, borderBottomWidth: 2 },
  errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
  passwordContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontSize: 16,
    color: TEXT_COLOR,
  },
  eyeButton: { paddingHorizontal: 10, paddingVertical: 5 },
  forgotPasswordContainer: { alignItems: "flex-end", marginTop: -8 },
  forgotPasswordLink: { fontSize: 14, color: LINK_COLOR, fontWeight: "500" },

  loginButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 24,
  },
  loginButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BUTTON_BASE_COLOR,
  },
  loginButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  loginButtonPressable: {
    flex: 1,
    borderRadius: 9999,
  },
  loginButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  loginButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  loginButtonIcon: {
    marginLeft: 8,
  },

  registerContainer: { alignItems: "center" },
  registerText: { fontSize: 14, color: TEXT_COLOR },
  registerLink: { color: LINK_COLOR, fontWeight: "500" },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: BORDER_COLOR },
  dividerText: {
    paddingHorizontal: 8,
    backgroundColor: "#FFFEFB",
    color: "#6B7280",
    fontWeight: "500",
    fontSize: 14,
  },

  socialButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
  },
  socialButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BORDER_COLOR,
  },
  socialButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  socialButton: {
    flexDirection: "row",
    flex: 1,
    width: "100%",
    borderWidth: 1.5,
    borderColor: BORDER_COLOR,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "white",
  },
  socialButtonText: { color: TEXT_COLOR, fontWeight: "600", fontSize: 16 },

  legalContainer: {
    marginTop: 20,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  legalText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
  },
  legalLink: {
    color: LINK_COLOR,
    fontWeight: "600",
  },

  toastContainer: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    backgroundColor: "rgba(35, 35, 35, 0.95)",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 30,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 1000,
    gap: 12,
  },
  toastText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
  },
});
