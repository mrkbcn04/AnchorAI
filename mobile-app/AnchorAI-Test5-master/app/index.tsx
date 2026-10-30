// Mainly this is the start of the app
// So pagbukas mo eto agad makikita

// This file acts as a Smart Gatekeeper. It handles three things simultaneously:
// Authentication Check: It asks Clerk: "Is the user already logged in? -> the di na dadaan sa login page"
// Loading Animation: It plays a smooth progress bar and logo animation while waiting for the app to initialize.
// Transition:
// If Logged In: It instantly redirects them to the Home Dashboard (/(tabs)/home).
// If Logged Out: It reveals the "AnchorAI" landing page with Login/Guest buttons.

import { useAuth } from "@clerk/clerk-expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import { Redirect, router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import LocationPermission from "./components/LocationPermission";
import MaintenanceModal from "./components/MaintenanceModal";
import SlowInternetModal from "./components/SlowInternetModal"; // ✅ Added Timeout Modal

/* ----------------------------------------
   FLOATING BUBBLE COMPONENT
---------------------------------------- */
const FloatingBubble = ({
  size,
  top,
  left,
  right,
  bottom,
  duration = 3000,
  translateYOffset = -20,
}: any) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [floatAnim, duration]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, translateYOffset],
  });

  return (
    <Animated.View
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "rgba(255, 255, 255, 0.1)",
        top,
        left,
        right,
        bottom,
        transform: [{ translateY }],
      }}
    />
  );
};

/* ----------------------------------------
   3D BOUNCY BUTTON COMPONENT
---------------------------------------- */
const BouncyButton = ({
  title,
  onPress,
  fontSize,
}: {
  title: string;
  onPress: () => void;
  fontSize: number;
}) => {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  const buttonTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6], // 6 is the depth of the 3D effect
  });

  return (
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
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.actionButtonPressable}
        >
          <View style={styles.actionButton}>
            <Text style={[styles.buttonText, { fontSize }]}>{title}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

/* ----------------------------------------
   Custom Interval Hook
---------------------------------------- */
const useInterval = (callback: () => void, delay: number | null) => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
};

/* ----------------------------------------
   AUTH GATE - Is the user sign in or not?
---------------------------------------- */
export default function IndexPage() {
  const { isLoaded, isSignedIn } = useAuth();

  const [isAuthenticatedLocally, setIsAuthenticatedLocally] = useState(false);
  const [isLocalCheckComplete, setIsLocalCheckComplete] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);

  const API_URL = process.env.EXPO_PUBLIC_MB;
  const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
  const [maintenanceModalVisible, setMaintenanceModalVisible] = useState(false);

  useEffect(() => {
    const checkAppStatus = async () => {
      try {
        const response = await fetch(`${API_URL}/api/app-status`, {
          method: "GET",
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        });
        if (response.ok) {
          const data = await response.json();
          setMaintenanceModalVisible(data?.status === "maintenance");
        }
      } catch (error) {
        console.log("[INFO] App status check failed:", error);
      }
    };
    checkAppStatus();
  }, []);

  useEffect(() => {
    const checkLocalCredentials = async () => {
      try {
        const rawToken = await AsyncStorage.getItem("userToken");
        const clerkCache = await AsyncStorage.getItem("cached_clerk_uid");

        if (rawToken || clerkCache) {
          setIsAuthenticatedLocally(true);
        }
      } catch (e) {
        console.error("Local auth check failed", e);
      } finally {
        setIsLocalCheckComplete(true);
      }
    };
    checkLocalCredentials();
  }, []);

  useEffect(() => {
    const checkLocationPermission = async () => {
      try {
        const alreadyAsked = await AsyncStorage.getItem(
          "locationPermissionAsked",
        );
        if (alreadyAsked === "true") return;
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") {
          setShowLocationModal(true);
        }
      } catch (err) {
        console.log("Error checking location permission:", err);
      }
    };
    checkLocationPermission();
  }, []);

  if (
    (isLoaded && isSignedIn) ||
    (isLocalCheckComplete && isAuthenticatedLocally)
  ) {
    return <Redirect href="/(tabs)/home" />;
  }

  const appIsReady = isLoaded && isLocalCheckComplete;

  return (
    <>
      <LandingScreen
        isAuthLoaded={appIsReady}
        maintenanceModalVisible={maintenanceModalVisible}
      />
      {showLocationModal && (
        <LocationPermission
          onPermissionGranted={() => setShowLocationModal(false)}
          onPermissionDenied={() => setShowLocationModal(false)}
        />
      )}
    </>
  );
}

/* ----------------------------------------
   LANDING SCREEN
---------------------------------------- */
function LandingScreen({
  isAuthLoaded,
  maintenanceModalVisible,
}: {
  isAuthLoaded: boolean;
  maintenanceModalVisible: boolean;
}) {
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;

  const lastBackPress = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const now = Date.now();
        if (now - lastBackPress.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPress.current = now;
        if (Platform.OS === "android") {
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        }
        return true;
      };
      const sub = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => sub.remove();
    }, []),
  );

  /* -------- States -------- */
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showText, setShowText] = useState(false);
  const [displayedText, setDisplayedText] = useState("");
  const [showButtons, setShowButtons] = useState(false);
  const [showSlowInternetModal, setShowSlowInternetModal] = useState(false);

  /* -------- Network & Toast States -------- */
  const previousConnectionStatus = useRef<boolean | null>(null);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [toastIcon, setToastIcon] = useState<"wifi-off" | "wifi">("wifi-off");
  const toastTranslateY = useRef(new Animated.Value(100)).current; // Starts hidden off-screen

  const fullText = "AnchorAI";

  /* -------- Animation Refs -------- */
  const swayDriver = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(0)).current;
  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsTranslateY = useRef(new Animated.Value(20)).current;
  const entranceTranslateY = useRef(new Animated.Value(20)).current;
  const entranceOpacity = useRef(new Animated.Value(0)).current;

  /* -------- Network Monitor Logic -------- */
  useEffect(() => {
    let hideTimeout: ReturnType<typeof setTimeout>;

    const unsubscribe = NetInfo.addEventListener((state) => {
      const currentlyConnected = state.isConnected ?? true;
      const prev = previousConnectionStatus.current;

      // Initial load offline check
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
      }
      // Restored connection check
      else if (currentlyConnected && !prev) {
        setToastMessage("Your connection has been restored.");
        setToastIcon("wifi");
        Animated.spring(toastTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
        }).start();

        // Auto hide restored toast after 3 seconds
        hideTimeout = setTimeout(() => {
          Animated.timing(toastTranslateY, {
            toValue: 100,
            duration: 300,
            useNativeDriver: true,
          }).start();
        }, 3000);
      }
      // Lost connection check
      else if (!currentlyConnected && prev) {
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

  /* -------- Connection Timeout 15s Logic -------- */
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    // ✅ Modified: Only trigger slow internet warning if we are actually connected
    if (isLoading && !isAuthLoaded && isConnected !== false) {
      timeoutId = setTimeout(() => {
        setShowSlowInternetModal(true);
      }, 15000);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isLoading, isAuthLoaded, isConnected]);

  /* -------- Animations -------- */
  useEffect(() => {
    if (isLoading) {
      swayDriver.setValue(0);
      Animated.loop(
        Animated.timing(swayDriver, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ).start();
    } else {
      swayDriver.stopAnimation();
      setShowText(true);
    }
  }, [isLoading, swayDriver]);

  useEffect(() => {
    if (showText) {
      Animated.parallel([
        Animated.timing(entranceOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(entranceTranslateY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showText, entranceOpacity, entranceTranslateY]);

  // Progress Logic
  useInterval(
    () => {
      setLoadingProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + 2;
      });
    },
    isLoading ? 30 : null,
  );

  useEffect(() => {
    if (loadingProgress >= 100 && isAuthLoaded) {
      setIsLoading(false);
    }
  }, [loadingProgress, isAuthLoaded]);

  // Animation of the title
  useEffect(() => {
    if (showText && displayedText.length < fullText.length) {
      const t = setTimeout(() => {
        setDisplayedText(fullText.slice(0, displayedText.length + 1));
      }, 100);
      return () => clearTimeout(t);
    }

    if (showText && displayedText.length === fullText.length) {
      Animated.timing(textTranslateY, {
        toValue: 80,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        setShowButtons(true);
        Animated.parallel([
          Animated.timing(buttonsOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(buttonsTranslateY, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      }, 800);
    }
  }, [
    showText,
    displayedText,
    textTranslateY,
    buttonsOpacity,
    buttonsTranslateY,
  ]);

  /* -------- Handlers -------- */
  const handleLogin = () => router.push("/login");
  const handleGuestMode = () =>
    router.replace("/(guest-mode)/(tabs)/guest-home");

  /* -------- Fixed Swaying Animation -------- */
  const swayRotation = swayDriver.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: ["0deg", "-15deg", "0deg", "15deg", "0deg"],
  });

  const swayScale = swayDriver.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [1, 1.02, 1, 0.98, 1],
  });

  const buttonTextSize = isSmallScreen ? 16 : 18;

  /* -------- Render -------- */
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* --- Background Floating Bubbles --- */}
      <FloatingBubble
        size={160}
        top="-5%"
        right="-10%"
        duration={3500}
        translateYOffset={-20}
      />
      <FloatingBubble
        size={60}
        top="20%"
        left="15%"
        duration={4500}
        translateYOffset={-15}
      />
      <FloatingBubble
        size={90}
        bottom="35%"
        right="20%"
        duration={5500}
        translateYOffset={-25}
      />
      <FloatingBubble
        size={70}
        bottom="15%"
        left="15%"
        duration={3500}
        translateYOffset={-15}
      />
      <FloatingBubble
        size={130}
        bottom="-5%"
        left="30%"
        duration={4500}
        translateYOffset={-20}
      />

      <MaintenanceModal visible={maintenanceModalVisible} />

      <SlowInternetModal
        visible={showSlowInternetModal}
        onWait={() => setShowSlowInternetModal(false)}
        onClose={() => setShowSlowInternetModal(false)}
      />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <Animated.View
            style={[
              styles.logoWrapper,
              { transform: [{ rotate: swayRotation }, { scale: swayScale }] },
            ]}
          >
            <Image
              source={require("../assets/images/anchor-logo.png")}
              style={styles.logoImage}
            />
          </Animated.View>

          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarForeground,
                { width: `${loadingProgress}%` },
              ]}
            />
          </View>
        </View>
      ) : (
        <View style={styles.fullContentContainer}>
          <Animated.View
            style={{
              opacity: entranceOpacity,
              transform: [{ translateY: entranceTranslateY }],
            }}
          >
            <View style={styles.textRow}>
              <Image
                source={require("../assets/images/anchor-logo.png")}
                style={styles.logoImageSmall}
              />
              <Text style={styles.headerText}>
                {displayedText}
                {displayedText.length < fullText.length && "|"}
              </Text>
            </View>
          </Animated.View>

          {showButtons && (
            <Animated.View
              style={[
                styles.buttonContainer,
                {
                  opacity: buttonsOpacity,
                  transform: [{ translateY: buttonsTranslateY }],
                },
              ]}
            >
              <BouncyButton
                title="Login"
                onPress={handleLogin}
                fontSize={buttonTextSize}
              />
              <BouncyButton
                title="Guest Mode"
                onPress={handleGuestMode}
                fontSize={buttonTextSize}
              />
            </Animated.View>
          )}
        </View>
      )}

      {/* ✅ Network Status Toast */}
      <Animated.View
        style={[
          styles.toastContainer,
          { transform: [{ translateY: toastTranslateY }] },
        ]}
      >
        <Feather name={toastIcon} size={20} color="white" />
        <Text style={styles.toastText}>{toastMessage}</Text>
      </Animated.View>
    </View>
  );
}

/* ----------------------------------------
   STYLES
---------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#bc3243",
  },
  centerContainer: {
    alignItems: "center",
    gap: 30,
  },
  logoWrapper: {
    width: 96,
    height: 96,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  logoImageSmall: {
    width: 80,
    height: 80,
  },
  progressBarBackground: {
    width: 320,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 4,
  },
  progressBarForeground: {
    height: "100%",
    backgroundColor: "white",
  },
  fullContentContainer: {
    alignItems: "center",
  },
  textRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  headerText: {
    fontSize: 40,
    fontWeight: "bold",
    color: "white",
  },
  buttonContainer: {
    width: 320,
    gap: 12,
    marginTop: 40,
  },
  // --- BOUNCY BUTTON STYLES ---
  actionButtonWrapper: {
    width: "100%",
    height: 66, // 60 for height + 6 for depth
  },
  actionButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 6,
    height: 60,
    borderRadius: 9999,
    backgroundColor: "#D1D5DB", // Light gray providing the 3D shadow/depth
  },
  actionButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 60,
  },
  actionButtonPressable: {
    flex: 1,
    borderRadius: 9999,
  },
  actionButton: {
    flex: 1,
    width: "100%",
    backgroundColor: "white",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#DF475A",
    fontWeight: "600",
  },
  // --- NETWORK TOAST STYLES ---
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
