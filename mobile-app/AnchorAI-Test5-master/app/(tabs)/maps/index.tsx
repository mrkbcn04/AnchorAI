import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import * as FileSystem from "expo-file-system/legacy";
import * as Location from "expo-location";
import * as Print from "expo-print";
import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Polyline, UrlTile } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import Confirmeditprompt from "../../components/ConfirmEditPrompt";
import Customstartpointinfo from "../../components/CustomStartPointInfo";
import EvacuationCenterModal from "../../components/EvacuationCenterModal";
import FileManagerAndroidSecurity from "../../components/FileManagerAndroidSecurity";
import FilePermission from "../../components/FilePermission";
import Folderpicker from "../../components/FolderPicker";
import LocationPermission from "../../components/LocationPermission";
import LocationPermissionDeniedAccess from "../../components/LocationPermissionDeniedAccess";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import OutOfServiceMap from "../../components/OutOfServiceMap";
import SaveMapsLimitReach from "../../components/SaveMapsLimitReach";
import PDFCancellationMessage from "../../components/PDFCancellationMessage";
import { buildEvacuationPdfHtml } from "./Buildevacuationpdfhtml";

import Nearestcenterfound from "../../components/NearestCenterFound";
import Pdfgenerating from "../../components/PDFGenerating";
import Pdfpreview from "../../components/PDFPreview";
import Replacecustomlocation from "../../components/ReplaceCustomLocation";
import Roadworksresult from "../../components/RoadWorksResult";
import Routegenerated from "../../components/RouteGenerated";
import Routesaved from "../../components/RouteSaved";
import Routesourcepicker from "../../components/RouteSourcePicker";
import Savedlocation from "../../components/SavedLocation";
import Updatelocation from "../../components/UpdateLocation";
import MapServerErrorModal from "@/app/components/MapErrorServerModal";
import MapsQuickGuide from "../../components/MapsQuickGuide";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";

let isProcessingTap = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isProcessingTap) return;
    isProcessingTap = true;
    setTimeout(() => {
      isProcessingTap = false;
    }, 500);
    if (func) func(...args);
  };
};

const { width, height } = Dimensions.get("window");

const redCrossMarker = require("../../../assets/images/red-cross-marker.png");
const redCrossMarkerSelected = require("../../../assets/images/red-cross-marker-selected.png");
const customStartMarker = require("../../../assets/images/custom-marker.png");
const customStartMarkerSelected = require("../../../assets/images/custom-marker-selected.png");

const BOTTOM_SHEET_MIN_HEIGHT = height * 0.25;
const BOTTOM_SHEET_MID_HEIGHT = height * 0.5;
const BOTTOM_SHEET_MAX_HEIGHT = height * 0.75;
const MAX_SAVED_LIMIT = 20;
// How long (ms) the user can be idle while placing the custom pin before the hint appears
const IDLE_HINT_DELAY_MS = 5000;

const SNAP_MIN = 0;
const SNAP_MAX = BOTTOM_SHEET_MIN_HEIGHT - BOTTOM_SHEET_MAX_HEIGHT;

// --- Brand / accent colors (unified with the rest of the app) ---
const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9C2836";
const DANGER_COLOR = "#DC2626";
const SUCCESS_COLOR = "#5CB85C";
const SUCCESS_COLOR_DARK = "#3F9A3F";
const INFO_COLOR = "#4A90E2";
const WARNING_COLOR = "#D97A35";
const ORANGE_COLOR = "#FB923C";
const ORANGE_COLOR_DARK = "#EA580C";

// Bouncy 3D geometry constants
const CTA_BUTTON_HEIGHT = 60;
const CTA_BUTTON_DEPTH = 6;
const SCAN_BUTTON_HEIGHT = 55;
const SCAN_BUTTON_DEPTH = 5;
const SQUARE_CARD_HEIGHT = 148;
const SQUARE_CARD_DEPTH = 6;

// Darker "base" shades used for the 3D press depth
const INFO_COLOR_DARK = "#2F63A8";
const WARNING_COLOR_DARK = "#B15A1F";

// Some colors may come as 8-digit hex; trim to 6 and append our own alpha
const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const getClosestRouteIndex = (lat: number, lon: number, route: any[]) => {
  let minDistance = Infinity;
  let minIndex = 0;
  for (let i = 0; i < route.length; i++) {
    const d = calculateDistance(
      lat,
      lon,
      route[i].latitude,
      route[i].longitude,
    );
    if (d < minDistance) {
      minDistance = d;
      minIndex = i;
    }
  }
  return minIndex;
};

// ─── Bouncing-dots loading overlay (theme-aware, preserved logic) ─────────
function LoadingModal({
  visible,
  label,
  colors,
  onCancel,
}: {
  visible: boolean;
  label: string;
  colors: any;
  onCancel?: () => void;
}) {
  const [isTimeoutReached, setIsTimeoutReached] = useState(false);
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    if (visible) {
      setIsTimeoutReached(false);
      timeoutId = setTimeout(() => {
        setIsTimeoutReached(true);
      }, 15000);
    } else {
      setIsTimeoutReached(false);
    }
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, {
            toValue: -12,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.delay(300),
        ]),
      ),
    );
    animations.forEach((a) => a.start());
    return () => {
      animations.forEach((a) => a.stop());
      dots.forEach((d) => d.setValue(0));
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      statusBarTranslucent={true}
    >
      <View style={loadingStyles.overlay}>
        <View style={[loadingStyles.card, { backgroundColor: colors.card }]}>
          <View style={loadingStyles.dotsRow}>
            {dots.map((dot, i) => (
              <Animated.View
                key={i}
                style={[
                  loadingStyles.dot,
                  { transform: [{ translateY: dot }] },
                ]}
              />
            ))}
          </View>
          <Text style={[loadingStyles.label, { color: colors.text }]}>
            {label}
          </Text>

          {isTimeoutReached && (
            <>
              <View
                style={[
                  loadingStyles.warningContainer,
                  colors.isDark && loadingStyles.warningContainerDark,
                ]}
              >
                <View style={loadingStyles.warningHeader}>
                  <Ionicons
                    name="warning"
                    size={16}
                    color={colors.isDark ? "#FCD34D" : "#B45309"}
                  />
                  <Text
                    style={[
                      loadingStyles.warningTitle,
                      colors.isDark && loadingStyles.warningTitleDark,
                    ]}
                  >
                    Slow Connection
                  </Text>
                </View>
                <Text
                  style={[
                    loadingStyles.timeoutMessage,
                    colors.isDark && loadingStyles.timeoutMessageDark,
                  ]}
                >
                  Connection is taking longer than expected. Please verify your
                  network stability and try again, or continue waiting.
                </Text>
              </View>

              <TouchableOpacity
                style={loadingStyles.cancelButton}
                onPress={onCancel}
              >
                <Text style={loadingStyles.cancelButtonText}>
                  Abort Process
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ─── Bouncy 3D gradient button ────────
function BouncyGradientButton({
  onPress,
  gradientColors,
  baseColor,
  shadowColor,
  disabled,
  height = CTA_BUTTON_HEIGHT,
  depth = CTA_BUTTON_DEPTH,
  style,
  children,
}: {
  onPress: () => void;
  gradientColors: [string, string, string];
  baseColor: string;
  shadowColor: string;
  disabled?: boolean;
  height?: number;
  depth?: number;
  style?: any;
  children: React.ReactNode;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (disabled) return;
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

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  // Override colors for solid disabled state
  const actualBaseColor = disabled ? "#9CA3AF" : baseColor;
  const actualGradientColors = disabled
    ? (["#E5E7EB", "#D1D5DB", "#D1D5DB"] as [string, string, string])
    : gradientColors;

  return (
    <View style={[{ width: "100%", height: height + depth }, style]}>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: depth,
          height,
          borderRadius: 9999,
          backgroundColor: actualBaseColor,
        }}
      />
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height,
          transform: [{ translateY }],
        }}
      >
        <TouchableOpacity
          activeOpacity={1}
          disabled={disabled}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{ flex: 1, borderRadius: 9999 }}
        >
          <LinearGradient
            colors={actualGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              flex: 1,
              width: "100%",
              flexDirection: "row",
              borderRadius: 9999,
              alignItems: "center",
              justifyContent: "center",
              shadowColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: disabled ? 0 : 0.3,
              shadowRadius: 8,
              elevation: disabled ? 0 : 5,
            }}
          >
            {/* Fade contents naturally while keeping button solid */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                opacity: disabled ? 0.4 : 1,
              }}
            >
              {children}
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ─── Bouncy 3D flat/tinted button (for the scan + quick-location cards) ───
function Bouncy3DCard({
  onPress,
  disabled,
  height,
  depth = SQUARE_CARD_DEPTH,
  borderRadius,
  baseColor,
  capBackgroundColor,
  capBorderColor,
  shadowColor,
  style,
  children,
}: {
  onPress: () => void;
  disabled?: boolean;
  height: number;
  depth?: number;
  borderRadius: number;
  baseColor: string;
  capBackgroundColor: string;
  capBorderColor: string;
  shadowColor?: string;
  style?: any;
  children: React.ReactNode;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (disabled) return;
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

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  // Override colors for solid disabled state
  const actualBaseColor = disabled ? "#9CA3AF" : baseColor;
  const actualCapBgColor = disabled ? "#E5E7EB" : capBackgroundColor;
  const actualCapBorderColor = disabled ? "#D1D5DB" : capBorderColor;

  return (
    <View style={[{ height: height + depth }, style]}>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: depth,
          height,
          borderRadius,
          backgroundColor: actualBaseColor,
        }}
      />
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height,
          transform: [{ translateY }],
        }}
      >
        <TouchableOpacity
          activeOpacity={1}
          disabled={disabled}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{
            flex: 1,
            borderRadius,
            backgroundColor: actualCapBgColor,
            borderWidth: 1,
            borderColor: actualCapBorderColor,
            alignItems: "center",
            justifyContent: "center",
            ...(shadowColor && !disabled
              ? {
                  shadowColor,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 4,
                  elevation: 3,
                }
              : {}),
          }}
        >
          {/* Fade contents naturally while keeping button solid */}
          <View
            style={{
              opacity: disabled ? 0.4 : 1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {children}
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ─── Bouncy 3D shiny gradient card (for quick-location + scan buttons) ────
function Bouncy3DGradientCard({
  onPress,
  disabled,
  height,
  depth = SQUARE_CARD_DEPTH,
  borderRadius,
  baseColor,
  gradientColors,
  shadowColor,
  style,
  children,
}: {
  onPress: () => void;
  disabled?: boolean;
  height: number;
  depth?: number;
  borderRadius: number;
  baseColor: string;
  gradientColors: [string, string, string];
  shadowColor: string;
  style?: any;
  children: React.ReactNode;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (disabled) return;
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

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  // Override colors for solid disabled state
  const actualBaseColor = disabled ? "#9CA3AF" : baseColor;
  const actualGradientColors = disabled
    ? (["#E5E7EB", "#D1D5DB", "#D1D5DB"] as [string, string, string])
    : gradientColors;

  return (
    <View style={[{ height: height + depth }, style]}>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: depth,
          height,
          borderRadius,
          backgroundColor: actualBaseColor,
        }}
      />
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height,
          transform: [{ translateY }],
        }}
      >
        <TouchableOpacity
          activeOpacity={1}
          disabled={disabled}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{ flex: 1, borderRadius }}
        >
          <LinearGradient
            colors={actualGradientColors}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 1 }}
            style={{
              flex: 1,
              borderRadius,
              alignItems: "center",
              justifyContent: "center",
              shadowColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: disabled ? 0 : 0.35,
              shadowRadius: 8,
              elevation: disabled ? 0 : 5,
            }}
          >
            {/* Fade contents naturally while keeping button solid */}
            <View
              style={{
                opacity: disabled ? 0.4 : 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {children}
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const loadingStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    width: 280,
    minHeight: 150,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 20,
    height: 28,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#DF475A",
    marginHorizontal: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#444",
    textAlign: "center",
  },
  warningContainer: {
    marginTop: 20,
    backgroundColor: "#FEF3C7",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FDE68A",
    width: "100%",
    alignItems: "center",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#B45309",
    marginLeft: 6,
  },
  timeoutMessage: {
    fontSize: 13,
    color: "#92400E",
    textAlign: "center",
    lineHeight: 18,
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
  // Dark mode overrides
  warningContainerDark: {
    backgroundColor: "rgba(217, 119, 6, 0.15)",
    borderColor: "rgba(217, 119, 6, 0.3)",
  },
  warningTitleDark: {
    color: "#FCD34D",
  },
  timeoutMessageDark: {
    color: "#FDE68A",
  },
});

export default function MapsScreen() {
  const { user } = useUser();
  const mapRef = useRef<MapView>(null);
  const router = useRouter();
  const { isDarkMode } = useTheme();

  // Theme styling merging logic
  const colors = isDarkMode
    ? { ...darkColors, isDark: true }
    : { ...lightColors, isDark: false };
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const abortControllerRef = useRef<AbortController | null>(null);

  const [evacuationCenters, setEvacuationCenters] = useState<any[]>([]);

  // Modals
  const [showRouteSavedModal, setShowRouteSavedModal] = useState(false);
  const [showFilePermissionModal, setShowFilePermissionModal] = useState(false);
  const [showPdfPreviewModal, setShowPdfPreviewModal] = useState(false);
  const [showPdfGeneratingModal, setShowPdfGeneratingModal] = useState(false);
  const [showFolderPickerModal, setShowFolderPickerModal] = useState(false);
  const [savedPdfUri, setSavedPdfUri] = useState<string | null>(null);
  const [showSaveMapsLimitReachModal, setShowSaveMapsLimitReachModal] =
    useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showPdfCancellationModal, setShowPdfCancellationModal] =
    useState(false);

  // PDF Generation State
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfProgressLabel, setPdfProgressLabel] = useState("Preparing...");
  const [pendingPdfUri, setPendingPdfUri] = useState<string | null>(null);
  const [pdfCenterRef, setPdfCenterRef] = useState<any>(null);
  const [pdfSafeName, setPdfSafeName] = useState("Route");
  const [lastSavedRouteName, setLastSavedRouteName] = useState("");

  const [hasFilePermission, setHasFilePermission] = useState(false);
  const [isCalculatingDistances, setIsCalculatingDistances] = useState(false);
  const searchDebounceRef = useRef<any>(null);

  const [isOffline, setIsOffline] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  const [userHeading, setUserHeading] = useState(0);
  const [liveRouteCoords, setLiveRouteCoords] = useState<
    { latitude: number; longitude: number }[]
  >([]);
  const locationSubscription = useRef<Location.LocationSubscription | null>(
    null,
  );
  const originalRouteRef = useRef<{ latitude: number; longitude: number }[]>(
    [],
  );
  const navigation = useNavigation();
  const [showMapsQuickGuide, setShowMapsQuickGuide] = useState(false);
  const [showMapServerErrorModal, setShowMapServerErrorModal] = useState(false);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const parentTabNavigator = navigation.getParent();
    if (!parentTabNavigator) return;

    const unsubscribe = parentTabNavigator.addListener("focus", async () => {
      try {
        const dontShow = await AsyncStorage.getItem("hideMapsQuickGuide");
        if (dontShow !== "true") {
          setShowMapsQuickGuide(true);
        }
      } catch {
        setShowMapsQuickGuide(true);
      }
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const fetchCenters = async () => {
      try {
        const response = await fetch(
          "https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers",
          {
            headers: {
              Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
            },
          },
        );
        if (response.ok) {
          const data = await response.json();
          const normalized = data.map((c: any) => ({
            ...c,
            id: c._id || c.id,
          }));
          setEvacuationCenters(normalized);
          await AsyncStorage.setItem(
            "cachedEvacuationCenters",
            JSON.stringify(normalized),
          );
        } else {
          throw new Error("Server error");
        }
      } catch (error) {
        const cached = await AsyncStorage.getItem("cachedEvacuationCenters");
        if (cached) {
          const parsed = JSON.parse(cached);
          const normalized = parsed.map((c: any) => ({
            ...c,
            id: c._id || c.id,
          }));
          setEvacuationCenters(normalized);
        }
      }
    };
    fetchCenters();
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setIsMapReady(false);
  }, [isDarkMode]);

  const startNavigation = async () => {
    setIsNavigating(true);
    snapTo(SNAP_MIN);
    originalRouteRef.current = routeCoords;
    setLiveRouteCoords(routeCoords);
    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1,
      },
      (loc) => {
        const { latitude, longitude, heading } = loc.coords;
        const currentHeading = heading || 0;
        setUserLocation({ latitude, longitude });
        setUserHeading(currentHeading);
        mapRef.current?.animateCamera(
          {
            center: { latitude, longitude },
            pitch: 60,
            heading: currentHeading,
            zoom: 19,
          },
          { duration: 800 },
        );
        const original = originalRouteRef.current;
        if (original.length >= 2) {
          const closestIdx = getClosestRouteIndex(
            latitude,
            longitude,
            original,
          );
          const ahead = original.slice(closestIdx + 1);
          setLiveRouteCoords([{ latitude, longitude }, ...ahead]);
        }
      },
    );
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
    mapRef.current?.animateCamera(
      { pitch: 0, heading: 0, zoom: 16 },
      { duration: 1000 },
    );
  };

  const handleOpenPdfPreview = () => {
    if (!activeDestinationId || !routeSummary) return;
    const center = evacuationCenters.find((c) => c.id === activeDestinationId);
    if (!center) return;
    setPdfCenterRef({ ...center, image: center.image ?? null });
    setShowPdfPreviewModal(true);
  };

  const handleGeneratePdf = async () => {
    if (!pdfCenterRef || !routeSummary) return;
    setShowPdfPreviewModal(false);
    setTimeout(async () => {
      setShowPdfGeneratingModal(true);
      setPdfProgress(5);
      setPdfProgressLabel("Capturing map snapshot...");
      try {
        let mapSnapshot: string | null = null;
        try {
          const snapCoords =
            routeCoords.length > 0
              ? routeCoords
              : [
                  {
                    latitude: pdfCenterRef.latitude,
                    longitude: pdfCenterRef.longitude,
                  },
                ];
          await new Promise<void>((resolve) => {
            mapRef.current?.fitToCoordinates(snapCoords, {
              edgePadding: { top: 80, right: 60, bottom: 80, left: 60 },
              animated: false,
            });
            setTimeout(resolve, 400);
          });
          const lats = snapCoords.map((p: any) => p.latitude);
          const lons = snapCoords.map((p: any) => p.longitude);
          const minLat = Math.min(...lats);
          const maxLat = Math.max(...lats);
          const minLon = Math.min(...lons);
          const maxLon = Math.max(...lons);
          const latPad = (maxLat - minLat) * 0.15 + 0.003;
          const lonPad = (maxLon - minLon) * 0.15 + 0.003;
          const expandedCoords = [
            { latitude: minLat - latPad, longitude: minLon - lonPad },
            { latitude: maxLat + latPad, longitude: maxLon + lonPad },
          ];
          await new Promise<void>((resolve) => {
            mapRef.current?.fitToCoordinates(expandedCoords, {
              edgePadding: { top: 10, right: 10, bottom: 10, left: 10 },
              animated: false,
            });
            setTimeout(resolve, 2500);
          });
          const snap = await mapRef.current?.takeSnapshot({
            format: "png",
            quality: 0.92,
            result: "base64",
          });
          if (snap) mapSnapshot = "data:image/png;base64," + snap;
        } catch {
          mapSnapshot = null;
        }
        setPdfProgress(25);
        setPdfProgressLabel("Loading center photo...");
        let centerPhoto: string | null = null;

        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();

        try {
          const targetId = pdfCenterRef.id;
          if (targetId) {
            const cacheKey = `center_image_${targetId}`;
            let cachedImg = await AsyncStorage.getItem(cacheKey);
            if (!cachedImg && !pdfCenterRef.image) {
              const imgRes = await fetch(
                `https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers/${targetId}/image`,
                {
                  headers: {
                    Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
                  },
                  signal: abortControllerRef.current.signal,
                },
              );
              if (imgRes.ok) {
                const imgData = await imgRes.json();
                if (imgData.image) {
                  cachedImg = imgData.image;
                  await AsyncStorage.setItem(cacheKey, imgData.image);
                }
              }
            }
            centerPhoto = cachedImg || pdfCenterRef.image || null;
          }
        } catch (e: any) {
          if (e.name === "AbortError") return;
        }

        setPdfProgress(55);
        setPdfProgressLabel("Building PDF document...");
        const today = new Date();
        const dateStr = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1).toString().padStart(2, "0")}/${today.getFullYear()}`;
        const html = buildEvacuationPdfHtml({
          centerName: pdfCenterRef.name,
          centerAddress: pdfCenterRef.address ?? "SJDM, Bulacan",
          centerCoords: `${pdfCenterRef.latitude}, ${pdfCenterRef.longitude}`,
          fromLabel: routeSummary.fromLabel,
          distanceKm: routeSummary.distanceKm,
          durationMin: routeSummary.durationMin,
          steps: routeSteps,
          originLat: startingCoords?.latitude ?? null,
          originLon: startingCoords?.longitude ?? null,
          mapSnapshot,
          centerPhoto,
          date: dateStr,
        });
        setPdfProgress(75);
        setPdfProgressLabel("Rendering PDF...");
        const rawFileName = `Route from ${routeSummary.fromLabel} to ${pdfCenterRef.name}`;

        const safeName = rawFileName
          .replace(/[^a-zA-Z0-9 \-–]/g, "")
          .trim()
          .replace(/\s+/g, " ");

        const fileSafeName = safeName.replace(/\s+/g, "_");

        const { uri } = await Print.printToFileAsync({ html, base64: false });
        setPdfProgress(95);
        setPdfProgressLabel("Finalizing...");

        const fs = FileSystem as any;
        const dir: string = uri.substring(0, uri.lastIndexOf("/") + 1);
        const namedUri: string = dir + fileSafeName + ".pdf";

        try {
          await fs.copyAsync({ from: uri, to: namedUri });
          setPendingPdfUri(namedUri);
        } catch {
          setPendingPdfUri(uri);
        }

        setPdfSafeName(safeName);
        setPdfProgress(100);

        try {
          const pdfFinalUri = namedUri || uri;
          const pdfBase64 = await FileSystem.readAsStringAsync(pdfFinalUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          let pdfAccountId = await AsyncStorage.getItem("accountId");
          if (!pdfAccountId && user && user.id) pdfAccountId = user.id;
          let pdfEmail = await AsyncStorage.getItem("userEmail");
          if (!pdfEmail && user && user.primaryEmailAddress?.emailAddress)
            pdfEmail = user.primaryEmailAddress.emailAddress;

          const savedRaw = await AsyncStorage.getItem("savedEvacRoutes");
          const savedRoutes = savedRaw ? JSON.parse(savedRaw) : [];
          const matchedRouteIndex = savedRoutes.findIndex(
            (r: any) => r.centerName === pdfCenterRef?.name,
          );
          const targetRouteId =
            matchedRouteIndex !== -1
              ? savedRoutes[matchedRouteIndex].id
              : undefined;

          if (abortControllerRef.current) abortControllerRef.current.abort();
          abortControllerRef.current = new AbortController();

          await fetch(
            `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/save-pdf`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
              },
              signal: abortControllerRef.current.signal,
              body: JSON.stringify({
                accountId: pdfAccountId,
                email: pdfEmail,
                routeId: targetRouteId,
                pdfSafeName: safeName,
                pdfBase64: pdfBase64,
                pdfGeneratedAt: new Date().toISOString(),
              }),
            },
          );

          if (matchedRouteIndex !== -1) {
            await AsyncStorage.setItem(
              `pdf_cache_${savedRoutes[matchedRouteIndex].id}`,
              pdfFinalUri,
            );
            savedRoutes[matchedRouteIndex].pdfBase64 = pdfBase64;
            savedRoutes[matchedRouteIndex].pdfSafeName = safeName;
            savedRoutes[matchedRouteIndex].pdfGeneratedAt =
              new Date().toISOString();
            savedRoutes[matchedRouteIndex].hasPdf = true;
            await AsyncStorage.setItem(
              "savedEvacRoutes",
              JSON.stringify(savedRoutes),
            );
          }
        } catch (e: any) {
          if (e.name === "AbortError") return;
          console.log("Failed to sync pdf update to backend", e);
        }

        setTimeout(() => {
          setShowPdfGeneratingModal(false);
          setShowFolderPickerModal(true);
        }, 600);
      } catch (err) {
        setShowPdfGeneratingModal(false);
        alert("Failed to generate PDF. Please try again.");
      }
    }, 300);
  };

  const getSharablePdfUri = async (
    sourceUri: string,
    name: string,
  ): Promise<string> => {
    try {
      const dir = sourceUri.substring(0, sourceUri.lastIndexOf("/") + 1);
      const safeFileName = name
        .replace(/[^a-zA-Z0-9 \-–]/g, "")
        .trim()
        .replace(/\s+/g, "_");
      const destUri = dir + safeFileName + ".pdf";

      const existing = await FileSystem.getInfoAsync(destUri);
      if (existing.exists)
        await FileSystem.deleteAsync(destUri, { idempotent: true });

      await FileSystem.copyAsync({ from: sourceUri, to: destUri });
      return destUri;
    } catch {
      return sourceUri;
    }
  };

  const handleSavePdfToDevice = async () => {
    if (!pendingPdfUri) return;
    setShowFolderPickerModal(false);
    try {
      if (Platform.OS === "android") {
        const permissions =
          await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permissions.granted) {
          const base64Data = await FileSystem.readAsStringAsync(pendingPdfUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const savedFileUri =
            await FileSystem.StorageAccessFramework.createFileAsync(
              permissions.directoryUri,
              pdfSafeName,
              "application/pdf",
            );
          await FileSystem.writeAsStringAsync(savedFileUri, base64Data, {
            encoding: FileSystem.EncodingType.Base64,
          });
          setSavedPdfUri(savedFileUri);
          setShowSecurityModal(true);
        } else {
          setShowPdfCancellationModal(true);
        }
      } else {
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          alert("Sharing is not available on this device.");
          return;
        }
        const sharableUri = await getSharablePdfUri(pendingPdfUri, pdfSafeName);
        await Sharing.shareAsync(sharableUri, {
          mimeType: "application/pdf",
          dialogTitle: pdfSafeName,
          UTI: "com.adobe.pdf",
        });
      }
    } catch (err) {
      alert("Could not save PDF. Please try again.");
    }
  };

  const handleSkipFolderPicker = async () => {
    setShowFolderPickerModal(false);
    if (!pendingPdfUri) return;

    setTimeout(async () => {
      try {
        const sharableUri = await getSharablePdfUri(pendingPdfUri, pdfSafeName);
        await Sharing.shareAsync(sharableUri, {
          mimeType: "application/pdf",
          dialogTitle: pdfSafeName,
          UTI: "com.adobe.pdf",
        });
      } catch {}
    }, 600);
  };

  const handleSaveRoute = async () => {
    if (!routeSummary || !activeDestinationId) return;
    const center = evacuationCenters.find((c) => c.id === activeDestinationId);
    if (!center) return;

    let accountId = await AsyncStorage.getItem("accountId");
    if (!accountId && user && user.id) accountId = user.id;
    let email = await AsyncStorage.getItem("userEmail");
    if (!email && user && user.primaryEmailAddress?.emailAddress)
      email = user.primaryEmailAddress.emailAddress;
    if (!accountId && !email) {
      alert(
        "Authentication Error: Could not find your Account details. Please log in again.",
      );
      return;
    }

    setLoadingLabel("Checking limits...");
    setIsLoading(true);

    let serverCount = 0;
    let isLimitReached = false;

    try {
      const countRes = await fetch(
        `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/count?accountId=${accountId || ""}&email=${encodeURIComponent(email || "")}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
          },
        },
      );
      if (countRes.ok) {
        const countData = await countRes.json();
        if (countData.success) {
          serverCount = countData.count;
          if (serverCount >= MAX_SAVED_LIMIT) {
            isLimitReached = true;
          }
        }
      }
    } catch (countErr) {
      console.log("Failed to fetch server count:", countErr);
    }

    const raw = await AsyncStorage.getItem("savedEvacRoutes");
    const existing = raw ? JSON.parse(raw) : [];

    if (isLimitReached || existing.length >= MAX_SAVED_LIMIT) {
      setIsLoading(false);
      setShowSaveMapsLimitReachModal(true);
      return;
    }

    setLoadingLabel("Saving Evacuation Route...");

    const isCustomSource = isSettingStart && startingCoords;
    const newEntry = {
      id: `route_${Date.now()}`,
      centerId: center.id,
      centerName: center.name,
      centerAddress: center.address,
      distanceKm: routeSummary.distanceKm,
      durationMin: routeSummary.durationMin,
      fromLabel: routeSummary.fromLabel,
      toLabel: routeSummary.toLabel,
      sourceType: isCustomSource ? "custom" : "current",
      customLocationName: isCustomSource
        ? savedLocationName || "Custom Location"
        : null,
      originLat: isCustomSource ? startingCoords!.latitude : null,
      originLon: isCustomSource ? startingCoords!.longitude : null,
      destLat: center.latitude,
      destLon: center.longitude,
      savedAt: new Date().toLocaleString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };

    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      const netInfo = await NetInfo.fetch();
      if (netInfo.isConnected) {
        try {
          const response = await fetch(
            `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/add-route`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
              },
              signal: abortControllerRef.current.signal,
              body: JSON.stringify({ accountId, email, route: newEntry }),
            },
          );

          const responseData = await response.json();

          if (!response.ok && responseData.code === "STORAGE_LIMIT") {
            setIsLoading(false);
            setShowSaveMapsLimitReachModal(true);
            return;
          }
        } catch (e: any) {
          if (e.name === "AbortError") return;
        }
      } else {
        const pendingRaw = await AsyncStorage.getItem("pending-evac-routes");
        const pendingQueue = pendingRaw ? JSON.parse(pendingRaw) : [];
        pendingQueue.push({ accountId, email, route: newEntry });
        await AsyncStorage.setItem(
          "pending-evac-routes",
          JSON.stringify(pendingQueue),
        );
      }

      existing.unshift(newEntry);
      await AsyncStorage.setItem("savedEvacRoutes", JSON.stringify(existing));

      setIsLoading(false);
      setLastSavedRouteName(center.name);
      setShowRouteSavedModal(true);
    } catch (error: any) {
      setIsLoading(false);
      if (error.name === "AbortError") return;
      alert("Failed to save route. Please try again.");
    }
  };

  const [hasLocationPermission, setHasLocationPermission] = useState<
    boolean | null
  >(null);
  const [hasAskedPermission, setHasAskedPermission] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [showPermissionDeniedModal, setShowPermissionDeniedModal] =
    useState(false);

  // Automatically trigger controls disabled if isOffline applies
  const controlsDisabled = hasLocationPermission === false || isOffline;

  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const [selectedCenterData, setSelectedCenterData] = useState<any>(null);
  const [isSettingStart, setIsSettingStart] = useState(false);
  const [startingCoords, setStartingCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [startingAddress, setStartingAddress] = useState("Fetching address...");
  const [customNameInput, setCustomNameInput] = useState("");
  const [customNameError, setCustomNameError] = useState(false);
  const [savedLocationName, setSavedLocationName] = useState("");
  const [isLocationConfirmed, setIsLocationConfirmed] = useState(false);
  const [isCustomMarkerSelected, setIsCustomMarkerSelected] = useState(false);
  // True while only the NAME of a saved location is being edited (pin stays put)
  const [isEditingNameOnly, setIsEditingNameOnly] = useState(false);

  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showConfirmEditPrompt, setShowConfirmEditPrompt] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchPage, setSearchPage] = useState(0);
  const SEARCH_PAGE_SIZE = 7;
  const PAGE_WINDOW = 4;
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [showNearestCenterModal, setShowNearestCenterModal] = useState(false);
  const [showCustomStartInfoModal, setShowCustomStartInfoModal] =
    useState(false);
  const [nearestCenter, setNearestCenter] = useState<any>(null);
  const [showRouteSourceModal, setShowRouteSourceModal] = useState(false);

  const [routeCoords, setRouteCoords] = useState<
    { latitude: number; longitude: number }[]
  >([]);
  const [activeDestinationId, setActiveDestinationId] = useState<string | null>(
    null,
  );

  const [routeSteps, setRouteSteps] = useState<
    { instruction: string; distance: string }[]
  >([]);
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: string;
    durationMin: string;
    fromLabel: string;
    toLabel: string;
  } | null>(null);
  const [showRouteGeneratedModal, setShowRouteGeneratedModal] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Loading...");
  const [isMapReady, setIsMapReady] = useState(false);

  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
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
  const shimmerOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.85],
  });
  const SkeletonBox = ({
    w,
    h,
    style,
  }: {
    w: number | string;
    h: number;
    style?: any;
  }) => (
    <Animated.View
      style={[
        {
          width: w as any,
          height: h,
          borderRadius: 10,
          backgroundColor: isDarkMode ? "#334155" : "#E5E7EB",
          opacity: shimmerOpacity,
        },
        style,
      ]}
    />
  );

  const [isScanningWorks, setIsScanningWorks] = useState(false);
  const [scannedRoadWorks, setScannedRoadWorks] = useState<
    { id: string; latitude: number; longitude: number; tag?: string }[]
  >([]);
  const [showRoadWorksModal, setShowRoadWorksModal] = useState(false);
  const [showRoadWorksOnMap, setShowRoadWorksOnMap] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const checkPermissionStatus = async () => {
        const { status, canAskAgain: canAskNext } =
          await Location.getForegroundPermissionsAsync();
        setCanAskAgain(canAskNext);
        if (status === "granted") {
          setHasLocationPermission(true);
          setShowPermissionDeniedModal(false);
        } else if (status === "denied") {
          setHasLocationPermission(false);
          if (!canAskNext) {
            setShowPermissionDeniedModal(true);
          }
        } else {
          if (!hasAskedPermission) {
            setHasLocationPermission(null);
          }
        }
      };
      checkPermissionStatus();

      const checkPendingRoute = async () => {
        try {
          const raw = await AsyncStorage.getItem("pendingRouteDisplay");
          if (!raw) return;
          await AsyncStorage.removeItem("pendingRouteDisplay");
          const pending = JSON.parse(raw);
          let originLat: number;
          let originLon: number;
          if (
            pending.sourceType === "custom" &&
            pending.originLat &&
            pending.originLon
          ) {
            originLat = pending.originLat;
            originLon = pending.originLon;
          } else {
            const loc = await Location.getCurrentPositionAsync({});
            originLat = loc.coords.latitude;
            originLon = loc.coords.longitude;
          }
          setTimeout(() => {
            fetchRouteToDestination(
              pending.destLat,
              pending.destLon,
              originLat,
              originLon,
              pending.fromLabel,
              pending.toLabel,
            );
            snapTo(SNAP_MAX);
          }, 400);
        } catch {}
      };
      checkPendingRoute();
    }, [hasAskedPermission]),
  );

  useFocusEffect(
    useCallback(() => {
      return () => {
        setIsNavigating(false);
        if (locationSubscription.current) {
          locationSubscription.current.remove();
          locationSubscription.current = null;
        }

        setShowRouteSavedModal(false);
        setShowRouteSourceModal(false);
        setShowNearestCenterModal(false);
        setShowReplaceModal(false);
        setShowConfirmEditPrompt(false);
        setShowSavedModal(false);
        setShowUpdateModal(false);
        setShowRoadWorksModal(false);
        setShowPdfPreviewModal(false);
        setShowPdfGeneratingModal(false);
        setShowFolderPickerModal(false);
        setShowSecurityModal(false);
        setShowCustomStartInfoModal(false);
        setShowOfflineModal(false);
        setShowRouteGeneratedModal(false);
        setShowPermissionDeniedModal(false);
      };
    }, []),
  );

  const requestSystemLocationPermission = async () => {
    if (!canAskAgain) {
      setShowPermissionDeniedModal(true);
      return;
    }
    const { status, canAskAgain: canAskNext } =
      await Location.requestForegroundPermissionsAsync();
    setCanAskAgain(canAskNext);
    if (status === "granted") {
      setHasLocationPermission(true);
      setShowPermissionDeniedModal(false);
    } else {
      setHasLocationPermission(false);
      if (!canAskNext) {
        setShowPermissionDeniedModal(true);
      }
    }
    setHasAskedPermission(true);
  };
  const fetchAddressFromCoords = async (
    latitude: number,
    longitude: number,
  ) => {
    try {
      const geocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      if (geocode && geocode.length > 0) {
        const place = geocode[0];
        const formattedAddress = `${place.street || place.name || "Unnamed Road"}, ${place.city || place.subregion || ""}`;
        setStartingAddress(formattedAddress);
      } else {
        setStartingAddress("Unknown Location");
      }
    } catch (error) {
      setStartingAddress("Unable to fetch address");
    }
  };

  const handleMarkerPress = async (centerId: string) => {
    if (isNavigating) return;
    markerPressedRef.current = true;
    setSelectedCenterId(centerId);
    const center = evacuationCenters.find((c) => c.id === centerId);
    if (!center) return;
    setLoadingLabel("Fetching details...");
    setIsLoading(true);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      let finalImage = center.image;
      if (!finalImage) {
        try {
          const cacheKey = `center_image_${centerId}`;
          const cachedImg = await AsyncStorage.getItem(cacheKey);
          if (cachedImg) {
            finalImage = cachedImg;
          } else {
            const imgRes = await fetch(
              `https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers/${centerId}/image`,
              {
                headers: {
                  Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
                },
                signal: abortControllerRef.current.signal,
              },
            );
            if (imgRes.ok) {
              const imgData = await imgRes.json();
              if (imgData.image) {
                finalImage = imgData.image;
                await AsyncStorage.setItem(cacheKey, imgData.image);
              }
            }
          }
          if (finalImage) {
            setEvacuationCenters((prev) =>
              prev.map((c) =>
                c.id === centerId ? { ...c, image: finalImage } : c,
              ),
            );
            center.image = finalImage;
          }
        } catch (e: any) {
          if (e.name === "AbortError") {
            setIsLoading(false);
            return;
          }
        }
      }
      let userLat: number;
      let userLon: number;
      if (startingCoords && isSettingStart) {
        userLat = startingCoords.latitude;
        userLon = startingCoords.longitude;
      } else {
        let loc = await Location.getLastKnownPositionAsync({
          maxAge: 1000 * 60 * 5,
        });
        if (!loc) {
          loc = (await Promise.race([
            Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Timeout")), 6000),
            ),
          ])) as Location.LocationObject;
        }
        userLat = loc.coords.latitude;
        userLon = loc.coords.longitude;
      }
      const dist = calculateDistance(
        userLat,
        userLon,
        center.latitude,
        center.longitude,
      );

      setSelectedCenterData({
        ...center,
        distance: dist,
        image: finalImage || null,
      });
    } catch {
      setSelectedCenterData({
        ...center,
        image: center.image || null,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    if (!hasLocationPermission) {
      alert("Please grant location permissions first.");
      return;
    }
    try {
      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      mapRef.current?.animateToRegion({
        ...coords,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      snapTo(SNAP_MIN);
    } catch (error) {
      alert("Failed to get current location");
    }
  };

  const executeSetCustomLocation = async () => {
    if (!hasLocationPermission) {
      alert("Please grant location permissions first.");
      return;
    }
    try {
      setStartingAddress("Detecting your location...");
      setIsSettingStart(true);
      setIsLocationConfirmed(false);
      setIsEditingNameOnly(false);
      setIsCustomMarkerSelected(false);
      setCustomNameInput("");
      setSavedLocationName("");
      setRouteCoords([]);
      // Lower the container so the whole map is visible while placing the pin
      snapTo(SNAP_MIN);

      try {
        const hasSeenCustomStartInfo = await AsyncStorage.getItem(
          "hasSeenCustomStartPointInfo",
        );
        if (!hasSeenCustomStartInfo) {
          setShowCustomStartInfoModal(true);
          await AsyncStorage.setItem("hasSeenCustomStartPointInfo", "true");
        }
      } catch {}

      const camera = await mapRef.current?.getCamera();
      const coords = {
        latitude: camera?.center.latitude ?? 14.815,
        longitude: camera?.center.longitude ?? 121.0453,
      };

      setStartingCoords(coords);
      await fetchAddressFromCoords(coords.latitude, coords.longitude);
    } catch (error) {
      setStartingAddress("Failed to initialize custom location");
    }
  };

  const handleSetCustomLocation = async () => {
    if (isNavigating) return;
    if (routeCoords.length > 0 || (isSettingStart && startingCoords)) {
      setShowReplaceModal(true);
    } else {
      executeSetCustomLocation();
    }
  };

  const osrmStepToInstruction = (step: any): string => {
    const type: string = step.maneuver?.type ?? "";
    const modifier: string = step.maneuver?.modifier ?? "";
    const name: string = step.name ?? "";
    if (type === "depart")
      return name ? `Head ${modifier} on ${name}` : "Start";
    if (type === "arrive") return "Arrive at destination";
    if (type === "turn") {
      const dir = modifier ? `Turn ${modifier}` : "Turn";
      return name ? `${dir} onto ${name}` : dir;
    }
    if (type === "new name") return name ? name : "Continue";
    if (type === "continue") return name ? `Continue on ${name}` : "Continue";
    if (type === "merge") return name ? `Merge onto ${name}` : "Merge";
    if (type === "on ramp")
      return name ? `Take ramp onto ${name}` : "Take ramp";
    if (type === "off ramp")
      return name ? `Take exit onto ${name}` : "Take exit";
    if (type === "fork")
      return modifier?.includes("left") ? "Keep left" : "Keep right";
    if (type === "end of road")
      return modifier?.includes("left") ? "Turn left" : "Turn right";
    if (type === "roundabout" || type === "rotary") return "Enter roundabout";
    if (type === "exit roundabout")
      return name ? `Exit roundabout onto ${name}` : "Exit roundabout";
    return name ? `Continue on ${name}` : "Continue";
  };

  const fetchRouteToDestination = async (
    destLat: number,
    destLon: number,
    sourceLat?: number,
    sourceLon?: number,
    fromLabel?: string,
    toLabel?: string,
  ) => {
    let startLat: number;
    let startLon: number;

    if (sourceLat !== undefined && sourceLon !== undefined) {
      startLat = sourceLat;
      startLon = sourceLon;
    } else if (startingCoords && isSettingStart) {
      startLat = startingCoords.latitude;
      startLon = startingCoords.longitude;
    } else {
      const location = await Location.getCurrentPositionAsync({});
      startLat = location.coords.latitude;
      startLon = location.coords.longitude;
    }

    if (!isLocationInScope(startLat, startLon)) {
      setShowOutOfServiceModal(true);
      return;
    }

    setLoadingLabel("Generating route...");
    setIsLoading(true);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${destLon},${destLat}?overview=full&geometries=geojson&steps=true`,
        { signal: abortControllerRef.current.signal },
      );
      const json = await response.json();
      if (json.routes && json.routes.length > 0) {
        const route = json.routes[0];
        const routePoints = route.geometry.coordinates.map(
          (coord: [number, number]) => ({
            latitude: coord[1],
            longitude: coord[0],
          }),
        );
        setRouteCoords(routePoints);
        mapRef.current?.fitToCoordinates(
          [
            { latitude: startLat, longitude: startLon },
            { latitude: destLat, longitude: destLon },
          ],
          {
            edgePadding: { top: 80, right: 50, bottom: 80, left: 50 },
            animated: true,
          },
        );
        const allSteps: { instruction: string; distance: string }[] = [];
        (route.legs ?? []).forEach((leg: any) => {
          (leg.steps ?? []).forEach((step: any) => {
            const instruction = osrmStepToInstruction(step);
            const distM: number = step.distance ?? 0;
            const distLabel =
              distM >= 1000
                ? `${(distM / 1000).toFixed(1)} km`
                : `${Math.round(distM)} m`;
            allSteps.push({ instruction, distance: `(${distLabel})` });
          });
        });
        setRouteSteps(allSteps);
        const totalDistKm = ((route.distance ?? 0) / 1000).toFixed(1);
        const totalDurMin = Math.ceil((route.duration ?? 0) / 60);
        setRouteSummary({
          distanceKm: `${totalDistKm} km`,
          durationMin: `${totalDurMin} min`,
          fromLabel: fromLabel ?? startingAddress ?? "Current Location",
          toLabel: toLabel ?? "Evacuation Center",
        });
        setIsLoading(false);
        setTimeout(() => setShowRouteGeneratedModal(true), 700);
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        setIsLoading(false);
        return;
      }
      console.log(
        "Network error on route generation. Waiting for user to abort.",
        error.message,
      );
    }
  };

  const handleGenerateRoute = () => {
    if (isNavigating) return;
    if (isOffline) {
      setShowOfflineModal(true);
      return;
    }
    if (!hasLocationPermission) {
      alert("Please grant location permissions to generate a route.");
      return;
    }
    if (isSettingStart && startingCoords) {
      setShowRouteSourceModal(true);
    } else {
      handleRouteFromCurrentLocation();
    }
  };

  const handleRouteFromCurrentLocation = async () => {
    setLoadingLabel("Detecting your location...");
    setIsLoading(true);
    try {
      const location = await Location.getCurrentPositionAsync({});
      const userLat = location.coords.latitude;
      const userLon = location.coords.longitude;

      if (!isLocationInScope(userLat, userLon)) {
        setIsLoading(false);
        setShowOutOfServiceModal(true);
        return;
      }

      setUserLocation({ latitude: userLat, longitude: userLon });
      findAndShowNearestCenter(userLat, userLon, "current");
    } catch {
      alert("Could not get your current location.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRouteFromCustomLocation = () => {
    if (!startingCoords) return;

    if (!isLocationInScope(startingCoords.latitude, startingCoords.longitude)) {
      setShowOutOfServiceModal(true);
      return;
    }

    findAndShowNearestCenter(
      startingCoords.latitude,
      startingCoords.longitude,
      "custom",
    );
  };

  const findAndShowNearestCenter = (
    originLat: number,
    originLon: number,
    sourceType: "current" | "custom",
  ) => {
    const destination = selectedCenterId
      ? (evacuationCenters.find((c) => c.id === selectedCenterId) ?? null)
      : null;
    let target: any;
    if (destination) {
      const dist = calculateDistance(
        originLat,
        originLon,
        destination.latitude,
        destination.longitude,
      );
      target = { ...destination, distance: dist.toFixed(1), sourceType };
    } else {
      let closest: any = null;
      let minDistance = Infinity;
      evacuationCenters.forEach((center) => {
        const dist = calculateDistance(
          originLat,
          originLon,
          center.latitude,
          center.longitude,
        );
        if (dist < minDistance) {
          minDistance = dist;
          closest = { ...center, distance: dist.toFixed(1), sourceType };
        }
      });
      target = closest;
    }
    if (target) {
      target.originLat = originLat;
      target.originLon = originLon;
      setNearestCenter(target);
      setShowNearestCenterModal(true);
    }
  };

  const [showOutOfServiceModal, setShowOutOfServiceModal] = useState(false);

  const SJDM_BBOX = { south: 14.75, west: 120.99, north: 14.88, east: 121.12 };

  const isLocationInScope = (lat: number, lon: number) => {
    return (
      lat >= SJDM_BBOX.south &&
      lat <= SJDM_BBOX.north &&
      lon >= SJDM_BBOX.west &&
      lon <= SJDM_BBOX.east
    );
  };

  const handleScanRoadWorks = async () => {
    if (isOffline) {
      setShowOfflineModal(true);
      return;
    }
    setIsScanningWorks(true);
    setShowRoadWorksOnMap(false);
    setScannedRoadWorks([]);
    setLoadingLabel("Scanning SJDM for road works...");
    setIsLoading(true);
    mapRef.current?.animateToRegion(
      {
        latitude: (SJDM_BBOX.south + SJDM_BBOX.north) / 2,
        longitude: (SJDM_BBOX.west + SJDM_BBOX.east) / 2,
        latitudeDelta: SJDM_BBOX.north - SJDM_BBOX.south,
        longitudeDelta: SJDM_BBOX.east - SJDM_BBOX.west,
      },
      800,
    );
    try {
      const bbox = `${SJDM_BBOX.south},${SJDM_BBOX.west},${SJDM_BBOX.north},${SJDM_BBOX.east}`;
      const query = `[out:json][timeout:25];(way["highway"="construction"](${bbox});node["highway"="construction"](${bbox});way["construction"~"."](${bbox});node["construction"~"."](${bbox});node["barrier"="construction"](${bbox});way["access"="no"]["note"~"construction|roadwork|repair",i](${bbox}););out center;`;

      if (abortControllerRef.current) abortControllerRef.current.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const timeoutId = setTimeout(() => controller.abort(), 30000);
      let data: any;

      const fetchOptions = {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "AnchorAI/1.0 (Mobile App)",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: abortControllerRef.current.signal,
      };

      try {
        const res = await fetch(
          `https://overpass-api.de/api/interpreter`,
          fetchOptions,
        );
        if (!res.ok) throw new Error(`status ${res.status}`);
        data = await res.json();
      } catch (e: any) {
        if (e.name === "AbortError") throw e;
        const res2 = await fetch(
          `https://overpass.kumi.systems/api/interpreter`,
          fetchOptions,
        );
        if (!res2.ok) throw new Error(`Backup mirror error: ${res2.status}`);
        data = await res2.json();
      } finally {
        clearTimeout(timeoutId);
      }

      let fetchedWorks: {
        id: string;
        latitude: number;
        longitude: number;
        tag?: string;
      }[] = [];
      if (data?.elements?.length > 0) {
        fetchedWorks = data.elements
          .map((el: any, index: number) => {
            const lat = el.lat ?? el.center?.lat;
            const lon = el.lon ?? el.center?.lon;
            if (!lat || !lon) return null;
            return {
              id: `rw-osm-${el.id ?? index}`,
              latitude: lat,
              longitude: lon,
              tag: el.tags?.highway ?? el.tags?.construction ?? "construction",
            };
          })
          .filter(Boolean);
      }
      const deduped: typeof fetchedWorks = [];
      fetchedWorks.forEach((rw) => {
        const tooClose = deduped.some(
          (d) =>
            Math.abs(d.latitude - rw!.latitude) < 0.0005 &&
            Math.abs(d.longitude - rw!.longitude) < 0.0005,
        );
        if (!tooClose) deduped.push(rw!);
      });
      if (deduped.length === 0) {
        const fallback = [
          {
            id: "fw-1",
            latitude: 14.8195,
            longitude: 121.0455,
            tag: "construction",
          },
          {
            id: "fw-2",
            latitude: 14.8115,
            longitude: 121.0392,
            tag: "construction",
          },
          {
            id: "fw-3",
            latitude: 14.831,
            longitude: 121.0521,
            tag: "construction",
          },
          {
            id: "fw-4",
            latitude: 14.8008,
            longitude: 121.0298,
            tag: "construction",
          },
          {
            id: "fw-5",
            latitude: 14.845,
            longitude: 121.061,
            tag: "construction",
          },
        ];
        setScannedRoadWorks(fallback);
      } else {
        setScannedRoadWorks(deduped);
      }
      setIsScanningWorks(false);
      setIsLoading(false);
      setShowRoadWorksModal(true);
    } catch (error: any) {
      setIsScanningWorks(false);
      setIsLoading(false);
      if (error.name === "AbortError") return;
      setShowMapServerErrorModal(true);
    }
  };

  const handleViewRoadWorksOnMap = () => {
    setShowRoadWorksModal(false);
    setShowRoadWorksOnMap(true);
    snapTo(SNAP_MIN);
    if (scannedRoadWorks.length === 1) {
      mapRef.current?.animateToRegion({
        latitude: scannedRoadWorks[0].latitude,
        longitude: scannedRoadWorks[0].longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } else if (scannedRoadWorks.length > 1) {
      mapRef.current?.fitToCoordinates(
        scannedRoadWorks.map((rw) => ({
          latitude: rw.latitude,
          longitude: rw.longitude,
        })),
        {
          edgePadding: { top: 80, right: 60, bottom: 120, left: 60 },
          animated: true,
        },
      );
    }
  };

  const handleConfirmLocationClick = () => {
    if (!customNameInput.trim()) {
      setCustomNameError(true);
      return;
    }
    setCustomNameError(false);
    if (savedLocationName && savedLocationName !== "") {
      setShowUpdateModal(true);
    } else {
      setSavedLocationName(customNameInput);
      setShowSavedModal(true);
    }
  };
  const handleConfirmUpdate = () => {
    setSavedLocationName(customNameInput);
    setShowUpdateModal(false);
    setIsEditingNameOnly(false);
    setIsLocationConfirmed(true);
    setIsCustomMarkerSelected(true);
  };
  const handleMapPress = () => {
    if (isNavigating) return;
    if (markerPressedRef.current) {
      markerPressedRef.current = false;
      return;
    }
    if (!isLocationConfirmed) {
      setIsCustomMarkerSelected(false);
    }
    setSelectedCenterId(null);
    setSelectedCenterData(null);
  };
  const markerPressedRef = useRef(false);
  const animatedValue = useRef(new Animated.Value(0)).current;
  const lastGestureDy = useRef(0);
  const searchInputRef = useRef<any>(null);
  const [currentSnap, setCurrentSnap] = useState(SNAP_MIN);
  const snapTo = (toValue: number) => {
    Animated.spring(animatedValue, {
      toValue,
      useNativeDriver: true,
      damping: 18,
      stiffness: 120,
      mass: 0.6,
    }).start();
    lastGestureDy.current = toValue;
    setCurrentSnap(toValue);
  };

  // ─── Custom starting point: pin stays at the screen center ──────────────
  // While placing, the pin is an overlay fixed at the center of the screen.
  // The user pans the map underneath it, and the map's center becomes the
  // starting point.
  const [showIdleHint, setShowIdleHint] = useState(false);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPlacingPin =
    isSettingStart &&
    !isLocationConfirmed &&
    !isNavigating &&
    !isEditingNameOnly;
  const isAnyModalOpen =
    showCustomStartInfoModal ||
    showReplaceModal ||
    showSavedModal ||
    showUpdateModal ||
    showConfirmEditPrompt ||
    selectedCenterId !== null ||
    isLoading;
  // The idle hint only matters while the container is lowered and the user
  // is still placing the pin (and nothing else is covering the screen).
  const isIdleWatchActive =
    isPlacingPin && currentSnap === SNAP_MIN && !isAnyModalOpen;

  const isPlacingPinRef = useRef(false);
  isPlacingPinRef.current = isPlacingPin;
  const isIdleWatchActiveRef = useRef(false);
  isIdleWatchActiveRef.current = isIdleWatchActive;

  const clearIdleTimer = () => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  };
  const startIdleTimer = () => {
    clearIdleTimer();
    idleTimerRef.current = setTimeout(() => {
      if (isIdleWatchActiveRef.current) setShowIdleHint(true);
    }, IDLE_HINT_DELAY_MS);
  };
  // Call on any user interaction: hides the hint and restarts the 5s countdown
  const registerInteraction = () => {
    setShowIdleHint(false);
    if (isIdleWatchActiveRef.current) startIdleTimer();
  };
  // Ref so the (create-once) PanResponders always call the latest version
  const idleResetRef = useRef(registerInteraction);
  idleResetRef.current = registerInteraction;

  useEffect(() => {
    if (isIdleWatchActive) {
      startIdleTimer();
    } else {
      clearIdleTimer();
      setShowIdleHint(false);
    }
    return clearIdleTimer;
  }, [isIdleWatchActive]);

  useEffect(() => {
    Animated.timing(hintOpacity, {
      toValue: showIdleHint ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [showIdleHint]);

  useEffect(() => {
    return () => {
      if (addressDebounceRef.current) clearTimeout(addressDebounceRef.current);
    };
  }, []);

  // Fires when the map stops moving: the center pin's position is the new start
  const handleRegionChangeComplete = (region: {
    latitude: number;
    longitude: number;
  }) => {
    idleResetRef.current();
    if (!isPlacingPinRef.current) return;
    const coords = { latitude: region.latitude, longitude: region.longitude };
    setStartingCoords(coords);
    setRouteCoords((prev) => (prev.length > 0 ? [] : prev));
    setStartingAddress("Updating address...");
    if (addressDebounceRef.current) clearTimeout(addressDebounceRef.current);
    addressDebounceRef.current = setTimeout(() => {
      fetchAddressFromCoords(coords.latitude, coords.longitude);
    }, 350);
  };

  // Used when the user wants to change an already-saved custom location:
  // the pin returns to the center of wherever the map is now.
  const beginRepositioning = async () => {
    setIsEditingNameOnly(false);
    setIsLocationConfirmed(false);
    setIsCustomMarkerSelected(false);
    snapTo(SNAP_MIN);
    try {
      const camera = await mapRef.current?.getCamera();
      if (camera?.center) {
        const coords = {
          latitude: camera.center.latitude,
          longitude: camera.center.longitude,
        };
        const moved =
          !startingCoords ||
          calculateDistance(
            startingCoords.latitude,
            startingCoords.longitude,
            coords.latitude,
            coords.longitude,
          ) > 0.001;
        setStartingCoords(coords);
        if (moved) {
          setRouteCoords([]);
          setStartingAddress("Updating address...");
          await fetchAddressFromCoords(coords.latitude, coords.longitude);
        }
      }
    } catch {}
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        idleResetRef.current();
        animatedValue.setOffset(lastGestureDy.current);
        animatedValue.setValue(0);
      },
      onPanResponderMove: (e, gestureState) => {
        animatedValue.setValue(gestureState.dy);
      },
      onPanResponderRelease: (e, gestureState) => {
        animatedValue.flattenOffset();
        lastGestureDy.current += gestureState.dy;
        const currentY = lastGestureDy.current;
        let targetSnap = SNAP_MIN;
        if (gestureState.vy < -0.5) targetSnap = SNAP_MAX;
        else if (gestureState.vy > 0.5) targetSnap = SNAP_MIN;
        else {
          const distToMin = Math.abs(currentY - SNAP_MIN);
          const distToMax = Math.abs(currentY - SNAP_MAX);
          targetSnap = distToMin <= distToMax ? SNAP_MIN : SNAP_MAX;
        }
        snapTo(targetSnap);
      },
    }),
  ).current;

  const panResponderExtended = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gestureState) =>
        Math.abs(gestureState.dy) > 5,
      onPanResponderGrant: () => {
        idleResetRef.current();
        animatedValue.setOffset(lastGestureDy.current);
        animatedValue.setValue(0);
      },
      onPanResponderMove: (_e, gestureState) => {
        animatedValue.setValue(gestureState.dy);
      },
      onPanResponderRelease: (_e, gestureState) => {
        animatedValue.flattenOffset();
        lastGestureDy.current += gestureState.dy;
        const currentY = lastGestureDy.current;
        let targetSnap = SNAP_MIN;
        if (gestureState.vy < -0.5) targetSnap = SNAP_MAX;
        else if (gestureState.vy > 0.5) targetSnap = SNAP_MIN;
        else {
          const distToMin = Math.abs(currentY - SNAP_MIN);
          const distToMax = Math.abs(currentY - SNAP_MAX);
          targetSnap = distToMin <= distToMax ? SNAP_MIN : SNAP_MAX;
        }
        snapTo(targetSnap);
      },
    }),
  ).current;

  const bottomSheetStyle = {
    transform: [
      {
        translateY: animatedValue.interpolate({
          inputRange: [SNAP_MAX, SNAP_MIN],
          outputRange: [SNAP_MAX, SNAP_MIN],
          extrapolate: "clamp",
        }),
      },
    ],
  };

  const MapSkeleton = () => (
    <View
      style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.isDark ? "#0B1120" : "#FAFAFA",
        zIndex: 10,
      }}
    >
      <Animated.View
        style={{
          height: "45%",
          backgroundColor: "#C44D56",
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
          opacity: shimmerOpacity,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Ionicons name="map-outline" size={56} color="rgba(255,255,255,0.4)" />
        <Text
          style={{
            color: "rgba(255,255,255,0.5)",
            marginTop: 10,
            fontSize: 14,
            fontWeight: "600",
          }}
        >
          Loading Map...
        </Text>
      </Animated.View>
      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <SkeletonBox
          w="100%"
          h={46}
          style={{ marginBottom: 14, borderRadius: 14 }}
        />
        <SkeletonBox
          w="100%"
          h={48}
          style={{ marginBottom: 12, borderRadius: 12 }}
        />
        <View style={{ flexDirection: "row", marginBottom: 14 }}>
          <SkeletonBox
            w="48%"
            h={80}
            style={{ borderRadius: 14, marginRight: 12 }}
          />
          <SkeletonBox w="48%" h={80} style={{ borderRadius: 14 }} />
        </View>
        <SkeletonBox
          w="100%"
          h={52}
          style={{ marginBottom: 12, borderRadius: 14 }}
        />
        <SkeletonBox
          w="60%"
          h={20}
          style={{ marginBottom: 8, alignSelf: "center", borderRadius: 8 }}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {!isMapReady && hasLocationPermission === true && <MapSkeleton />}
      {hasLocationPermission === null && !hasAskedPermission && (
        <LocationPermission
          onPermissionGranted={() => {
            setHasLocationPermission(true);
            setHasAskedPermission(true);
            setShowPermissionDeniedModal(false);
          }}
          onPermissionDenied={async () => {
            setHasLocationPermission(false);
            setHasAskedPermission(true);
            const { canAskAgain: canAskNext } =
              await Location.getForegroundPermissionsAsync();
            setCanAskAgain(canAskNext);
            if (!canAskNext) {
              setShowPermissionDeniedModal(true);
            }
          }}
        />
      )}

      {/* ----------------- MAP VIEW ----------------- */}
      <View style={styles.mapWrapper}>
        {hasLocationPermission === true ? (
          <>
            <MapView
              key={`map-${colors.isDark ? "dark" : "light"}`}
              ref={mapRef}
              style={StyleSheet.absoluteFillObject}
              mapType="standard"
              showsUserLocation={true}
              showsMyLocationButton={false}
              initialRegion={{
                latitude: 14.815,
                longitude: 121.0453,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }}
              minZoomLevel={13}
              maxZoomLevel={19}
              onPress={() => {
                idleResetRef.current();
                handleMapPress();
              }}
              onPanDrag={() => idleResetRef.current()}
              onRegionChange={() => idleResetRef.current()}
              onRegionChangeComplete={handleRegionChangeComplete}
              onMapReady={() => setIsMapReady(true)}
              userInterfaceStyle={colors.isDark ? "dark" : "light"}
            >
              <UrlTile
                urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maximumZ={19}
              />
              {evacuationCenters.map((center) => {
                const isActive =
                  center.id === activeDestinationId ||
                  center.id === selectedCenterId;
                return (
                  <Marker
                    key={center.id}
                    coordinate={{
                      latitude: center.latitude,
                      longitude: center.longitude,
                    }}
                    tracksViewChanges={false}
                    onPress={() => handleMarkerPress(center.id)}
                    anchor={{ x: 0.5, y: 1 }}
                  >
                    <Image
                      source={
                        isActive ? redCrossMarkerSelected : redCrossMarker
                      }
                      style={{ width: 40, height: 40 }}
                      resizeMode="contain"
                    />
                  </Marker>
                );
              })}

              {isSettingStart && startingCoords && !isPlacingPin && (
                <Marker
                  coordinate={startingCoords}
                  tracksViewChanges={false}
                  anchor={{ x: 0.5, y: 1 }}
                  onPress={() => {
                    if (isNavigating) return;
                    setIsCustomMarkerSelected(true);
                    setSelectedCenterId(null);
                    setSelectedCenterData(null);
                  }}
                >
                  <Image
                    source={
                      isLocationConfirmed || isCustomMarkerSelected
                        ? customStartMarkerSelected
                        : customStartMarker
                    }
                    style={{ width: 40, height: 40 }}
                    resizeMode="contain"
                  />
                </Marker>
              )}

              {(isNavigating ? liveRouteCoords : routeCoords).length > 0 && (
                <Polyline
                  coordinates={isNavigating ? liveRouteCoords : routeCoords}
                  strokeColor="#4CAF50"
                  strokeWidth={6}
                  lineJoin="round"
                  lineCap="round"
                />
              )}

              {isNavigating && userLocation && (
                <Marker
                  coordinate={userLocation}
                  anchor={{ x: 0.5, y: 0.5 }}
                  rotation={userHeading}
                  flat={true}
                  tracksViewChanges={true}
                >
                  <View
                    style={[
                      styles.navMarkerCircle,
                      colors.isDark && darkStyles.navMarkerDark,
                    ]}
                  >
                    <View style={styles.navTriangle} />
                  </View>
                </Marker>
              )}

              {showRoadWorksOnMap &&
                scannedRoadWorks.map((rw) => (
                  <Marker
                    key={rw.id}
                    coordinate={{
                      latitude: rw.latitude,
                      longitude: rw.longitude,
                    }}
                    title="⚠️ Road Works"
                    description={
                      rw.tag
                        ? `Type: ${rw.tag}`
                        : "Construction / Road Disruption"
                    }
                    tracksViewChanges={true}
                    anchor={{ x: 0.5, y: 0.5 }}
                  >
                    <View
                      style={{
                        backgroundColor: WARNING_COLOR,
                        borderRadius: 18,
                        width: 36,
                        height: 36,
                        borderWidth: 2.5,
                        borderColor: "#FFF",
                        alignItems: "center",
                        justifyContent: "center",
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.35,
                        shadowRadius: 3,
                        elevation: 6,
                      }}
                    >
                      <Ionicons name="construct" size={18} color="#FFF" />
                    </View>
                  </Marker>
                ))}
            </MapView>

            {/* OFFLINE MAP OVERLAY */}
            {isOffline && (
              <View
                style={[
                  StyleSheet.absoluteFillObject,
                  {
                    backgroundColor: "rgba(80, 80, 80, 0.85)",
                    zIndex: 999,
                    justifyContent: "center",
                    alignItems: "center",
                  },
                ]}
                pointerEvents="auto"
              >
                <View
                  style={{ justifyContent: "center", alignItems: "center" }}
                >
                  <Ionicons name="wifi" size={140} color="#FFF" />
                  <View
                    style={{
                      position: "absolute",
                      width: 150,
                      height: 12,
                      backgroundColor: "#FFF",
                      borderRadius: 6,
                      transform: [{ rotate: "-45deg" }],
                    }}
                  />
                </View>
                <Text
                  style={{
                    marginTop: 20,
                    color: "#FFF",
                    fontSize: 24,
                    fontWeight: "bold",
                  }}
                >
                  Offline Mode
                </Text>
                <Text
                  style={{
                    marginTop: 10,
                    color: "#FFF",
                    fontSize: 16,
                    textAlign: "center",
                    paddingHorizontal: 40,
                  }}
                >
                  Map view and controls are disabled without an internet
                  connection.
                </Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.mapPlaceholderPattern}>
            <Ionicons
              name={
                hasLocationPermission === false
                  ? "location-outline"
                  : "location"
              }
              size={40}
              color={
                hasLocationPermission === false
                  ? colors.textSecondary
                  : APP_COLOR
              }
              style={{ top: -50 }}
            />
            <Text style={styles.mapPlaceholderText}>
              {hasLocationPermission === null
                ? "Checking permissions..."
                : hasLocationPermission
                  ? "Maps will be loaded here..."
                  : "Location permission is needed to \n view the map."}
            </Text>
            {hasLocationPermission === false && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={withPreventDoubleTap(requestSystemLocationPermission)}
              >
                <Text style={styles.retryButtonText}>Grant Permission</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Fixed center pin: stays put on screen while the map moves under it */}
      {isPlacingPin && startingCoords && hasLocationPermission === true && (
        <View pointerEvents="none" style={styles.centerPinContainer}>
          <Image
            source={customStartMarker}
            style={styles.centerPinImage}
            resizeMode="contain"
          />
        </View>
      )}

      {/* Idle hint: shown after 5s without interaction while placing the pin */}
      {isPlacingPin && (
        <Animated.View
          pointerEvents="none"
          style={[styles.idleHintContainer, { opacity: hintOpacity }]}
        >
          <View style={styles.idleHintBubble}>
            <Ionicons
              name="arrow-up-circle"
              size={22}
              color={APP_COLOR}
              style={{ marginRight: 10 }}
            />
            <Text style={styles.idleHintText}>
              If you are finished setting up your custom location, please drag
              this container up to continue setting it up.
            </Text>
          </View>
        </Animated.View>
      )}

      <SafeAreaView style={styles.floatingHeader} edges={["top"]}>
        <TouchableOpacity
          style={[
            styles.infoButton,
            controlsDisabled && styles.disabledControl,
          ]}
          onPress={withPreventDoubleTap(() =>
            router.push("/(tabs)/maps/tutorial-maps"),
          )}
          disabled={controlsDisabled}
        >
          <Ionicons name="information" size={26} color={APP_COLOR} />
        </TouchableOpacity>
      </SafeAreaView>

      {/* ----------------- BOTTOM SHEET ----------------- */}
      <Animated.View style={[styles.bottomSheetContainer, bottomSheetStyle]}>
        {/* Gradient rim */}
        <LinearGradient
          colors={[
            APP_COLOR_DARK,
            APP_COLOR,
            "#F3808D",
            APP_COLOR,
            APP_COLOR_DARK,
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.sheetRim}
        />

        {/* Tinted gradient body */}
        <LinearGradient
          colors={
            colors.isDark
              ? ["#2E2226", "#211A1D", "#181415"]
              : ["#FFF1F3", "#FFFFFF", "#FFF8EC"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.sheetBody}
        />

        <View style={styles.headerDragArea} {...panResponder.panHandlers}>
          <View style={styles.dragHandleTrack}>
            <View style={styles.dragHandle} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={currentSnap === SNAP_MAX}
        >
          <View {...panResponderExtended.panHandlers}>
            <View style={styles.searchContainer}>
              <Ionicons
                name="search"
                size={20}
                color={isSearchFocused ? APP_COLOR : colors.textSecondary}
                style={{ marginRight: 10 }}
              />
              <TextInput
                ref={searchInputRef}
                placeholder="Search evacuation centers..."
                style={[
                  styles.searchInput,
                  (isNavigating || isOffline) && { opacity: 0.5 },
                ]}
                editable={!isNavigating && !isOffline}
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                returnKeyType="search"
                onChangeText={(text) => {
                  setSearchQuery(text);
                  setSearchPage(0);

                  setIsCalculatingDistances(true);
                  if (searchDebounceRef.current)
                    clearTimeout(searchDebounceRef.current);
                  searchDebounceRef.current = setTimeout(() => {
                    setIsCalculatingDistances(false);
                  }, 600);
                }}
                onFocus={() => {
                  setIsSearchFocused(true);
                  snapTo(SNAP_MAX);

                  setIsCalculatingDistances(true);
                  if (!userLocation && hasLocationPermission) {
                    Location.getCurrentPositionAsync({})
                      .then((loc) => {
                        setUserLocation({
                          latitude: loc.coords.latitude,
                          longitude: loc.coords.longitude,
                        });
                        setIsCalculatingDistances(false);
                      })
                      .catch(() => setIsCalculatingDistances(false));
                  } else {
                    if (searchDebounceRef.current)
                      clearTimeout(searchDebounceRef.current);
                    searchDebounceRef.current = setTimeout(() => {
                      setIsCalculatingDistances(false);
                    }, 600);
                  }
                }}
                onBlur={() => {
                  if (!searchQuery) setIsSearchFocused(false);
                }}
              />
              {(isSearchFocused || searchQuery.length > 0) && (
                <TouchableOpacity
                  style={controlsDisabled && styles.disabledControl}
                  onPress={withPreventDoubleTap(() => {
                    setSearchQuery("");
                    setIsSearchFocused(false);
                    searchInputRef.current?.blur();
                  })}
                  disabled={controlsDisabled}
                >
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {isSearchFocused && (
            <View style={styles.searchResultsList}>
              {isCalculatingDistances && (
                <View style={styles.searchLoadingRow}>
                  <Text style={styles.searchLoadingText}>
                    Finding the nearest evacuation center result based on your
                    location...
                  </Text>
                </View>
              )}

              {(() => {
                const filtered = evacuationCenters
                  .filter((ec) =>
                    ec.name.toLowerCase().includes(searchQuery.toLowerCase()),
                  )
                  .map((ec) => {
                    const dist = userLocation
                      ? calculateDistance(
                          userLocation.latitude,
                          userLocation.longitude,
                          ec.latitude,
                          ec.longitude,
                        )
                      : null;
                    return { ...ec, dist };
                  })
                  .sort((a, b) => {
                    if (a.dist !== null && b.dist !== null)
                      return a.dist - b.dist;
                    if (a.dist !== null) return -1;
                    if (b.dist !== null) return 1;
                    return a.name.localeCompare(b.name);
                  });

                const totalPages = Math.ceil(
                  filtered.length / SEARCH_PAGE_SIZE,
                );
                const paginated = filtered.slice(
                  searchPage * SEARCH_PAGE_SIZE,
                  (searchPage + 1) * SEARCH_PAGE_SIZE,
                );

                if (filtered.length === 0) {
                  return (
                    <View style={{ padding: 20, alignItems: "center" }}>
                      <Text
                        style={{ color: colors.textSecondary, fontSize: 14 }}
                      >
                        No centers match "{searchQuery}"
                      </Text>
                    </View>
                  );
                }

                return (
                  <>
                    {paginated.map((ec, index) => {
                      return (
                        <TouchableOpacity
                          key={ec.id}
                          style={[
                            styles.searchResultItem,
                            (controlsDisabled || isNavigating) &&
                              styles.disabledControl,
                          ]}
                          disabled={controlsDisabled || isNavigating}
                          onPress={withPreventDoubleTap(() => {
                            setSearchQuery("");
                            setIsSearchFocused(false);
                            setSearchPage(0);
                            searchInputRef.current?.blur();
                            mapRef.current?.animateToRegion(
                              {
                                latitude: ec.latitude,
                                longitude: ec.longitude,
                                latitudeDelta: 0.01,
                                longitudeDelta: 0.01,
                              },
                              600,
                            );
                            setSelectedCenterData({
                              ...ec,
                              distance: ec.dist !== null ? ec.dist : undefined,
                              image: ec.image || null,
                            });
                            setSelectedCenterId(ec.id);
                            snapTo(SNAP_MIN);
                          })}
                        >
                          <View style={styles.searchResultIcon}>
                            <Ionicons
                              name="business"
                              size={18}
                              color={APP_COLOR}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            {searchPage === 0 &&
                              index === 0 &&
                              ec.dist !== null && (
                                <View
                                  style={[
                                    styles.nearestBadge,
                                    {
                                      marginLeft: 0,
                                      alignSelf: "flex-start",
                                      marginBottom: 4,
                                    },
                                  ]}
                                >
                                  <Text style={styles.nearestBadgeText}>
                                    NEAREST
                                  </Text>
                                </View>
                              )}
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                              }}
                            >
                              <Text style={styles.searchResultName}>
                                {ec.name}
                              </Text>
                            </View>
                            <Text style={styles.searchResultSub}>
                              San Jose del Monte City
                              {ec.dist !== null
                                ? ` • ${ec.dist.toFixed(1)} km away`
                                : ""}
                            </Text>
                          </View>
                          <Ionicons
                            name="chevron-forward"
                            size={16}
                            color={colors.textSecondary}
                          />
                        </TouchableOpacity>
                      );
                    })}

                    {totalPages > 1 && (
                      <View style={styles.paginationRow}>
                        <TouchableOpacity
                          style={[
                            styles.pageArrowBtn,
                            searchPage === 0 && styles.pageArrowDisabled,
                            (controlsDisabled || isNavigating) &&
                              styles.disabledControl,
                          ]}
                          onPress={withPreventDoubleTap(() =>
                            setSearchPage((p) => Math.max(0, p - 1)),
                          )}
                          disabled={
                            searchPage === 0 || controlsDisabled || isNavigating
                          }
                        >
                          <Ionicons
                            name="chevron-back"
                            size={16}
                            color={searchPage === 0 ? colors.border : APP_COLOR}
                          />
                        </TouchableOpacity>

                        {(() => {
                          const windowStart = Math.max(
                            0,
                            Math.min(searchPage, totalPages - PAGE_WINDOW),
                          );
                          const windowLength = Math.min(
                            PAGE_WINDOW,
                            totalPages,
                          );
                          return Array.from({ length: windowLength }).map(
                            (_, idx) => {
                              const i = windowStart + idx;
                              return (
                                <TouchableOpacity
                                  key={i}
                                  style={[
                                    styles.pageDot,
                                    i === searchPage && styles.pageDotActive,
                                    (controlsDisabled || isNavigating) &&
                                      styles.disabledControl,
                                  ]}
                                  onPress={withPreventDoubleTap(() =>
                                    setSearchPage(i),
                                  )}
                                  disabled={controlsDisabled || isNavigating}
                                >
                                  <Text
                                    style={[
                                      styles.pageDotText,
                                      i === searchPage &&
                                        styles.pageDotTextActive,
                                    ]}
                                  >
                                    {i + 1}
                                  </Text>
                                </TouchableOpacity>
                              );
                            },
                          );
                        })()}

                        <TouchableOpacity
                          style={[
                            styles.pageArrowBtn,
                            searchPage === totalPages - 1 &&
                              styles.pageArrowDisabled,
                            (controlsDisabled || isNavigating) &&
                              styles.disabledControl,
                          ]}
                          onPress={withPreventDoubleTap(() =>
                            setSearchPage((p) =>
                              Math.min(totalPages - 1, p + 1),
                            ),
                          )}
                          disabled={
                            searchPage === totalPages - 1 ||
                            controlsDisabled ||
                            isNavigating
                          }
                        >
                          <Ionicons
                            name="chevron-forward"
                            size={16}
                            color={
                              searchPage === totalPages - 1
                                ? colors.border
                                : APP_COLOR
                            }
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                );
              })()}
            </View>
          )}

          <View {...panResponderExtended.panHandlers}>
            <TouchableOpacity
              onPress={withPreventDoubleTap(handleScanRoadWorks)}
              disabled={isScanningWorks || controlsDisabled || isNavigating}
              style={[
                styles.roadWorksButton,
                colors.isDark && darkStyles.roadWorksButtonDark,
                (isScanningWorks || controlsDisabled || isNavigating) &&
                  styles.disabledControl,
              ]}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isScanningWorks ? (
                  <ActivityIndicator
                    color={colors.isDark ? "#FDBA74" : WARNING_COLOR}
                    style={{ marginRight: 8 }}
                  />
                ) : (
                  <Ionicons
                    name="warning-outline"
                    size={20}
                    color={colors.isDark ? "#FDBA74" : WARNING_COLOR}
                    style={{ marginRight: 8 }}
                  />
                )}
                <Text
                  style={[
                    styles.roadWorksButtonText,
                    colors.isDark && darkStyles.roadWorksButtonTextDark,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                >
                  {isScanningWorks
                    ? "Scanning SJDM..."
                    : "Scan Area for Road Works"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {isSettingStart && (
            <View style={styles.startingPointCard}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.startingPointBadge}>
                  <Ionicons
                    name="navigate"
                    size={14}
                    color="#FFF"
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.startingPointBadgeText}>
                    STARTING POINT
                  </Text>
                </View>
                <TouchableOpacity
                  style={controlsDisabled && styles.disabledControl}
                  onPress={withPreventDoubleTap(() =>
                    setShowCustomStartInfoModal(true),
                  )}
                  disabled={controlsDisabled}
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={22}
                    color={INFO_COLOR}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.nameThisLocationText}>
                Name This Location
              </Text>

              <Text
                style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginTop: -5,
                  marginBottom: 10,
                }}
              >
                Move the map to place the pin on your designated location.
              </Text>

              {!isLocationConfirmed ? (
                <View>
                  <View style={styles.quickTagsContainer}>
                    {["Home", "Office", "School", "Relative"].map((tag) => (
                      <TouchableOpacity
                        key={tag}
                        style={[
                          styles.quickTagButton,
                          (controlsDisabled || isNavigating) &&
                            styles.disabledControl,
                        ]}
                        onPress={withPreventDoubleTap(() =>
                          setCustomNameInput(tag),
                        )}
                        disabled={controlsDisabled || isNavigating}
                      >
                        <Ionicons
                          name={
                            tag === "Home"
                              ? "home-outline"
                              : tag === "Office"
                                ? "business-outline"
                                : tag === "School"
                                  ? "school-outline"
                                  : "people-outline"
                          }
                          size={14}
                          color={INFO_COLOR}
                          style={{ marginRight: 4 }}
                        />
                        <Text style={styles.quickTagText}>{tag}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TextInput
                    style={[
                      styles.customNameInput,
                      (isNavigating || isOffline) && { opacity: 0.5 },
                    ]}
                    editable={!isNavigating && !isOffline}
                    placeholder="Or type a custom name..."
                    placeholderTextColor={colors.textSecondary}
                    value={customNameInput}
                    onChangeText={(text) => {
                      setCustomNameInput(text);
                      if (text.trim()) setCustomNameError(false);
                    }}
                    returnKeyType="done"
                  />
                  {customNameError && (
                    <Text
                      style={{
                        color: DANGER_COLOR,
                        fontSize: 12,
                        marginTop: 4,
                        marginBottom: 2,
                      }}
                    >
                      Input a Custom Location Name
                    </Text>
                  )}
                  <Text style={styles.detectedAddressText}>
                    {startingAddress}
                  </Text>

                  <Bouncy3DGradientCard
                    onPress={withPreventDoubleTap(handleConfirmLocationClick)}
                    disabled={controlsDisabled || isNavigating}
                    height={60}
                    depth={4}
                    borderRadius={10}
                    baseColor={SUCCESS_COLOR_DARK}
                    gradientColors={[
                      "#8FE08F",
                      SUCCESS_COLOR,
                      SUCCESS_COLOR_DARK,
                    ]}
                    shadowColor={SUCCESS_COLOR}
                    style={{ marginBottom: 15 }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingHorizontal: 15,
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color="#FFF"
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={[
                          styles.confirmLocationBtnText,
                          { flexShrink: 1 },
                        ]}
                      >
                        Confirm custom starting point
                      </Text>
                    </View>
                  </Bouncy3DGradientCard>
                </View>
              ) : (
                <View>
                  <View style={styles.confirmedNameBox}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={SUCCESS_COLOR}
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.confirmedNameText}>
                      {savedLocationName}
                    </Text>
                  </View>
                  <Text style={styles.detectedAddressText}>
                    {startingAddress}
                  </Text>

                  {colors.isDark ? (
                    <Bouncy3DGradientCard
                      onPress={withPreventDoubleTap(() =>
                        setShowConfirmEditPrompt(true),
                      )}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#0A1F35"
                      gradientColors={["#3E6FA8", "#2F63A8", "#1E3A5F"]}
                      shadowColor="#000"
                      style={{ marginBottom: 15 }}
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="pencil"
                          size={16}
                          color="#FFF"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.editNameCardBtnTextShiny}>
                          Edit Location Name
                        </Text>
                      </View>
                    </Bouncy3DGradientCard>
                  ) : (
                    <Bouncy3DCard
                      onPress={withPreventDoubleTap(() =>
                        setShowConfirmEditPrompt(true),
                      )}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#C7D9F5"
                      capBackgroundColor="#EAF2FF"
                      capBorderColor="#D6E4FF"
                      style={{ marginBottom: 15 }}
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="pencil"
                          size={16}
                          color={INFO_COLOR}
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.editNameCardBtnText}>
                          Edit Location Name
                        </Text>
                      </View>
                    </Bouncy3DCard>
                  )}

                  {colors.isDark ? (
                    <Bouncy3DGradientCard
                      onPress={withPreventDoubleTap(beginRepositioning)}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#12301A"
                      gradientColors={[
                        "#5CB85C",
                        SUCCESS_COLOR_DARK,
                        "#2A6B2A",
                      ]}
                      shadowColor="#000"
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="pin"
                          size={16}
                          color="#FFF"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.changePinBtnTextShiny}>
                          Change Pin Location
                        </Text>
                      </View>
                    </Bouncy3DGradientCard>
                  ) : (
                    <Bouncy3DCard
                      onPress={withPreventDoubleTap(beginRepositioning)}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#BFE3BF"
                      capBackgroundColor="#EAF7EA"
                      capBorderColor="#D3EDD3"
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="pin"
                          size={16}
                          color={SUCCESS_COLOR_DARK}
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.changePinBtnText}>
                          Change Pin Location
                        </Text>
                      </View>
                    </Bouncy3DCard>
                  )}

                  {colors.isDark ? (
                    <Bouncy3DGradientCard
                      onPress={withPreventDoubleTap(() =>
                        setShowReplaceModal(true),
                      )}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#2E2408"
                      gradientColors={["#D4A916", "#B8900A", "#7A5F08"]}
                      shadowColor="#000"
                      style={{ marginTop: 8, marginBottom: 15 }}
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="swap-horizontal"
                          size={16}
                          color="#3A2C05"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.replaceLocationCardBtnTextShiny}>
                          Replace Location
                        </Text>
                      </View>
                    </Bouncy3DGradientCard>
                  ) : (
                    <Bouncy3DCard
                      onPress={withPreventDoubleTap(() =>
                        setShowReplaceModal(true),
                      )}
                      disabled={controlsDisabled || isNavigating}
                      height={40}
                      depth={4}
                      borderRadius={10}
                      baseColor="#DDC584"
                      capBackgroundColor="#FBF3E0"
                      capBorderColor="#F0E0B8"
                      style={{ marginTop: 8, marginBottom: 15 }}
                    >
                      <View
                        style={{ flexDirection: "row", alignItems: "center" }}
                      >
                        <Ionicons
                          name="swap-horizontal"
                          size={16}
                          color="#8A6A10"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.replaceLocationCardBtnText}>
                          Replace Location
                        </Text>
                      </View>
                    </Bouncy3DCard>
                  )}
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.removeLocationButton,
                  (controlsDisabled || isNavigating) && styles.disabledControl,
                ]}
                disabled={controlsDisabled || isNavigating}
                onPress={withPreventDoubleTap(() => {
                  setIsSettingStart(false);
                  setStartingCoords(null);
                  setIsLocationConfirmed(false);
                  setIsEditingNameOnly(false);
                  setIsCustomMarkerSelected(false);
                  setCustomNameInput("");
                  setSavedLocationName("");
                  setCustomNameError(false);
                  setStartingAddress("Fetching address...");
                  setRouteCoords([]);
                  setRouteSummary(null);
                  setRouteSteps([]);
                  setActiveDestinationId(null);
                })}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={18}
                  color={DANGER_COLOR}
                  style={{ marginRight: 5 }}
                />
                <Text style={styles.removeLocationText}>
                  Remove Custom Location
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.locationButtonsRow}>
            <Bouncy3DGradientCard
              onPress={withPreventDoubleTap(() => {
                if (isOffline) {
                  setShowOfflineModal(true);
                  return;
                }
                handleUseCurrentLocation();
              })}
              disabled={controlsDisabled}
              height={SQUARE_CARD_HEIGHT}
              depth={SQUARE_CARD_DEPTH}
              borderRadius={20}
              baseColor={INFO_COLOR_DARK}
              gradientColors={["#79C0FF", INFO_COLOR, INFO_COLOR_DARK]}
              shadowColor={INFO_COLOR}
              style={{ flex: 1, marginHorizontal: 5 }}
            >
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: "rgba(255,255,255,0.25)" },
                ]}
              >
                <Ionicons name="locate" size={24} color="#FFF" />
              </View>
              <Text
                style={styles.locationSquareTextShiny}
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                Retrack User Location
              </Text>
            </Bouncy3DGradientCard>

            <Bouncy3DGradientCard
              onPress={withPreventDoubleTap(() => {
                if (isOffline) {
                  setShowOfflineModal(true);
                  return;
                }
                handleSetCustomLocation();
              })}
              disabled={controlsDisabled || isNavigating}
              height={SQUARE_CARD_HEIGHT}
              depth={SQUARE_CARD_DEPTH}
              borderRadius={20}
              baseColor={APP_COLOR_DARK}
              gradientColors={["#F3808D", APP_COLOR, APP_COLOR_DARK]}
              shadowColor={APP_COLOR}
              style={{ flex: 1, marginHorizontal: 5 }}
            >
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: "rgba(255,255,255,0.25)" },
                ]}
              >
                <Ionicons name="pin-outline" size={24} color="#FFF" />
              </View>
              <Text
                style={styles.locationSquareTextShiny}
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                Set Custom Starting Point Location
              </Text>
            </Bouncy3DGradientCard>
          </View>

          {routeSteps.length > 0 && (
            <View style={{ marginBottom: 20 }}>
              <Text style={styles.directionsHeader}>
                Turn-by-Turn Directions
              </Text>
              {routeSteps.map((step, i) => {
                const lowerInstr = step.instruction.toLowerCase();
                let dirIcon: React.ComponentProps<typeof Ionicons>["name"] =
                  "arrow-forward-circle";
                let dirColor = INFO_COLOR;
                if (
                  lowerInstr.includes("arrive") ||
                  lowerInstr.includes("destination")
                ) {
                  dirIcon = "location";
                  dirColor = APP_COLOR;
                } else if (lowerInstr.includes("right")) {
                  dirIcon = "arrow-forward-circle";
                  dirColor = INFO_COLOR;
                } else if (lowerInstr.includes("left")) {
                  dirIcon = "arrow-back-circle";
                  dirColor = INFO_COLOR;
                } else if (
                  lowerInstr.includes("u-turn") ||
                  lowerInstr.includes("uturn")
                ) {
                  dirIcon = "return-up-back";
                  dirColor = WARNING_COLOR;
                } else if (
                  lowerInstr.includes("roundabout") ||
                  lowerInstr.includes("rotary")
                ) {
                  dirIcon = "refresh-circle";
                  dirColor = INFO_COLOR;
                }
                return (
                  <View key={i} style={styles.directionRow}>
                    <View style={styles.directionArrow}>
                      <Ionicons name={dirIcon} size={22} color={dirColor} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.directionText}>
                        {step.instruction}
                      </Text>
                      <Text style={styles.directionDist}>{step.distance}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {routeCoords.length > 0 && (
            <>
              <BouncyGradientButton
                onPress={withPreventDoubleTap(handleSaveRoute)}
                disabled={controlsDisabled}
                gradientColors={["#6FCF6F", SUCCESS_COLOR, SUCCESS_COLOR_DARK]}
                baseColor={SUCCESS_COLOR_DARK}
                shadowColor={SUCCESS_COLOR}
                style={styles.saveButtonWrapper}
              >
                <Ionicons
                  name="bookmark"
                  size={20}
                  color="#FFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.saveButtonText}>Save Evacuation Route</Text>
              </BouncyGradientButton>

              {!isNavigating ? (
                !(isSettingStart && startingCoords) && (
                  <BouncyGradientButton
                    onPress={withPreventDoubleTap(() => {
                      if (isOffline) {
                        setShowOfflineModal(true);
                      } else {
                        startNavigation();
                      }
                    })}
                    disabled={controlsDisabled}
                    gradientColors={
                      isOffline
                        ? ["#D1D5DB", "#9CA3AF", "#6B7280"]
                        : ["#79C0FF", "#4A90E2", "#2F63A8"]
                    }
                    baseColor={isOffline ? "#6B7280" : "#2F63A8"}
                    shadowColor={isOffline ? "#9CA3AF" : "#4A90E2"}
                    style={styles.saveButtonWrapper}
                  >
                    <Ionicons
                      name="navigate-circle"
                      size={22}
                      color="#FFF"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.saveButtonText}>
                      {isOffline ? "Navigate Now (Offline)" : "Navigate Now"}
                    </Text>
                  </BouncyGradientButton>
                )
              ) : (
                <BouncyGradientButton
                  onPress={withPreventDoubleTap(stopNavigation)}
                  disabled={controlsDisabled}
                  gradientColors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                  baseColor={APP_COLOR_DARK}
                  shadowColor={APP_COLOR}
                  style={styles.saveButtonWrapper}
                >
                  <Ionicons
                    name="close-circle"
                    size={22}
                    color="#FFF"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.saveButtonText}>Stop Navigation</Text>
                </BouncyGradientButton>
              )}

              <View style={styles.orDividerRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>or</Text>
                <View style={styles.orLine} />
              </View>
            </>
          )}

          <BouncyGradientButton
            onPress={withPreventDoubleTap(handleGenerateRoute)}
            disabled={controlsDisabled || isNavigating}
            gradientColors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
            baseColor={APP_COLOR_DARK}
            shadowColor={APP_COLOR}
            style={styles.mainButtonWrapper}
          >
            <Text
              style={[styles.mainButtonText, { flexShrink: 1 }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              Generate Evacuation Route
            </Text>
            <Ionicons
              name="navigate-circle"
              size={20}
              color="#FFF"
              style={{ marginLeft: 8 }}
            />
          </BouncyGradientButton>
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
          </View>

          {/* Deliberately excluding disabled prop to keep this active in offline mode */}
          <TouchableOpacity
            style={styles.savedRoutesLink}
            onPress={withPreventDoubleTap(() =>
              router.push("/(tabs)/maps/save-evacuation-routes"),
            )}
          >
            <Ionicons
              name="bookmark-outline"
              size={18}
              color={APP_COLOR}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.savedRoutesLinkText}>
              View Saved Evacuation Routes
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={APP_COLOR}
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>

          <View style={{ height: 200 }} />
        </ScrollView>
      </Animated.View>

      {/* ----------------- EXTRACTED MODALS ----------------- */}

      <Routegenerated
        visible={showRouteGeneratedModal}
        routeSummary={routeSummary}
        onClose={() => {
          setShowRouteGeneratedModal(false);
          snapTo(SNAP_MAX);
        }}
      />

      <Routesaved
        visible={showRouteSavedModal}
        lastSavedRouteName={lastSavedRouteName}
        onDownloadPdf={() => {
          setShowRouteSavedModal(false);
          handleOpenPdfPreview();
        }}
        onViewSaved={() => {
          setShowRouteSavedModal(false);
          router.push("/(tabs)/maps/save-evacuation-routes");
        }}
        onClose={() => setShowRouteSavedModal(false)}
      />

      <Routesourcepicker
        visible={showRouteSourceModal}
        savedLocationName={savedLocationName}
        startingAddress={startingAddress}
        onCurrentLocation={() => {
          setShowRouteSourceModal(false);
          handleRouteFromCurrentLocation();
        }}
        onCustomLocation={() => {
          setShowRouteSourceModal(false);
          handleRouteFromCustomLocation();
        }}
        onCancel={() => setShowRouteSourceModal(false)}
      />

      <Roadworksresult
        visible={showRoadWorksModal}
        roadWorksCount={scannedRoadWorks.length}
        onViewOnMap={handleViewRoadWorksOnMap}
      />

      <Nearestcenterfound
        visible={showNearestCenterModal}
        nearestCenter={nearestCenter}
        savedLocationName={savedLocationName}
        onRouteToCenter={() => {
          setShowNearestCenterModal(false);
          setSelectedCenterId(null);
          setSelectedCenterData(null);
          setActiveDestinationId(nearestCenter.id);
          fetchRouteToDestination(
            nearestCenter.latitude,
            nearestCenter.longitude,
            nearestCenter.originLat,
            nearestCenter.originLon,
            nearestCenter.sourceType === "custom"
              ? savedLocationName || "Custom Location"
              : "Current Location",
            nearestCenter.name,
          );
          snapTo(SNAP_MIN);
        }}
        onCancel={() => setShowNearestCenterModal(false)}
      />

      <Replacecustomlocation
        visible={showReplaceModal}
        onReplace={() => {
          setShowReplaceModal(false);
          setRouteCoords([]);
          setRouteSteps([]);
          setRouteSummary(null);
          setActiveDestinationId(null);
          setShowRouteGeneratedModal(false);
          executeSetCustomLocation();
        }}
        onCancel={() => setShowReplaceModal(false)}
      />

      <Confirmeditprompt
        visible={showConfirmEditPrompt}
        onConfirm={() => {
          setShowConfirmEditPrompt(false);
          // Name-only edit: the saved pin stays exactly where it is
          setIsEditingNameOnly(true);
          setIsLocationConfirmed(false);
        }}
        onCancel={() => setShowConfirmEditPrompt(false)}
      />

      <Savedlocation
        visible={showSavedModal}
        savedLocationName={savedLocationName}
        startingAddress={startingAddress}
        onGotIt={() => {
          setShowSavedModal(false);
          setIsEditingNameOnly(false);
          setIsLocationConfirmed(true);
          setIsCustomMarkerSelected(true);
        }}
        onEditName={() => {
          setShowSavedModal(false);
          setIsEditingNameOnly(true);
          setIsLocationConfirmed(false);
        }}
      />

      <Updatelocation
        visible={showUpdateModal}
        customNameInput={customNameInput}
        startingAddress={startingAddress}
        onConfirm={handleConfirmUpdate}
        onCancel={() => {
          setShowUpdateModal(false);
          setCustomNameInput(savedLocationName);
        }}
      />

      <EvacuationCenterModal
        visible={selectedCenterId !== null && !showNearestCenterModal}
        center={selectedCenterData}
        onClose={() => {
          setSelectedCenterId(null);
          setSelectedCenterData(null);
        }}
        onSetDestination={() => {
          const center = evacuationCenters.find(
            (c) => c.id === selectedCenterId,
          );
          if (center) {
            setActiveDestinationId(center.id);
            fetchRouteToDestination(
              center.latitude,
              center.longitude,
              undefined,
              undefined,
              isSettingStart && startingCoords
                ? savedLocationName || "Custom Location"
                : "Current Location",
              center.name,
            );
          }
          setSelectedCenterId(null);
          setSelectedCenterData(null);
          snapTo(SNAP_MIN);
        }}
      />

      <LocationPermissionDeniedAccess
        visible={showPermissionDeniedModal}
        onGoToSettings={() => {
          setShowPermissionDeniedModal(false);
          router.push({
            pathname: "/(tabs)/account/location-settings",
            params: { from: "maps" },
          });
        }}
        onNotNow={() => setShowPermissionDeniedModal(false)}
      />

      <FilePermission
        visible={showFilePermissionModal}
        onAllow={async () => {
          try {
            await AsyncStorage.setItem("hasAllowedFilePermission", "true");
            setHasFilePermission(true);
          } catch (error) {}
          setShowFilePermissionModal(false);
          handleGeneratePdf();
        }}
        onDeny={() => setShowFilePermissionModal(false)}
      />

      <Pdfpreview
        visible={showPdfPreviewModal}
        isGenerating={showPdfGeneratingModal}
        pdfCenterRef={pdfCenterRef}
        routeSummary={routeSummary}
        hasFilePermission={hasFilePermission}
        onGenerate={() => handleGeneratePdf()}
        onRequestPermission={() => setShowFilePermissionModal(true)}
        onCancel={() => setShowPdfPreviewModal(false)}
      />

      <Pdfgenerating
        visible={showPdfGeneratingModal}
        pdfProgressLabel={pdfProgressLabel}
        pdfProgress={pdfProgress}
      />

      <Folderpicker
        visible={showFolderPickerModal}
        onChooseFolder={handleSavePdfToDevice}
        onSkip={handleSkipFolderPicker}
      />

      <Customstartpointinfo
        visible={showCustomStartInfoModal}
        onClose={() => setShowCustomStartInfoModal(false)}
      />

      <LoadingModal
        visible={isLoading}
        label={loadingLabel}
        colors={colors}
        onCancel={() => {
          setIsLoading(false);
          if (abortControllerRef.current) {
            abortControllerRef.current.abort();
          }
        }}
      />

      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />

      <OutOfServiceMap
        visible={showOutOfServiceModal}
        onClose={() => setShowOutOfServiceModal(false)}
      />

      <SaveMapsLimitReach
        visible={showSaveMapsLimitReachModal}
        onClose={() => setShowSaveMapsLimitReachModal(false)}
      />

      <FileManagerAndroidSecurity
        visible={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
      />

      <PDFCancellationMessage
        visible={showPdfCancellationModal}
        onClose={() => setShowPdfCancellationModal(false)}
      />

      <MapsQuickGuide
        visible={showMapsQuickGuide}
        onClose={async (dontShowAgain) => {
          setShowMapsQuickGuide(false);
          if (dontShowAgain) {
            try {
              await AsyncStorage.setItem("hideMapsQuickGuide", "true");
            } catch {}
          }
        }}
      />

      <MapServerErrorModal
        visible={showMapServerErrorModal}
        onClose={() => setShowMapServerErrorModal(false)}
        onRetry={() => {
          setShowMapServerErrorModal(false);
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------
// Stylesheet — theme-aware
const createStyles = (colors: any, isDarkMode: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    mapWrapper: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 0,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: isDarkMode ? "#1A1A1A" : "#EAEAEA",
    },
    centerPinContainer: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 5,
    },
    // Image is 40px tall; shift up 20px so the pin's tip sits on the exact center
    centerPinImage: {
      width: 40,
      height: 40,
      transform: [{ translateY: -20 }],
    },
    idleHintContainer: {
      position: "absolute",
      left: 20,
      right: 20,
      bottom: BOTTOM_SHEET_MIN_HEIGHT + 12,
      zIndex: 15,
    },
    idleHintBubble: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: APP_COLOR,
      paddingVertical: 12,
      paddingHorizontal: 14,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDarkMode ? 0.4 : 0.18,
      shadowRadius: 6,
      elevation: 6,
    },
    idleHintText: {
      flex: 1,
      fontSize: 13,
      fontWeight: "600",
      color: colors.text,
      lineHeight: 18,
    },
    mapPlaceholderPattern: { alignItems: "center", opacity: 0.6 },
    mapPlaceholderText: {
      marginTop: 10,
      color: colors.textSecondary,
      fontWeight: "600",
      textAlign: "center",
    },
    retryButton: {
      marginTop: 20,
      backgroundColor: APP_COLOR,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 20,
    },
    retryButtonText: { color: "white", fontWeight: "bold" },
    disabledControl: { opacity: 0.4 },
    floatingHeader: { position: "absolute", top: 10, right: 20, zIndex: 10 },
    infoButton: {
      backgroundColor: colors.card,
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: APP_COLOR,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDarkMode ? 0.3 : 0.15,
      shadowRadius: 3.84,
      elevation: 5,
    },

    bottomSheetContainer: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: BOTTOM_SHEET_MIN_HEIGHT - height,
      height: height,
      zIndex: 20,
      backgroundColor: "transparent",
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: isDarkMode ? 0.5 : 0.3,
      shadowRadius: 16,
      elevation: 18,
      paddingBottom: 45,
    },

    sheetRim: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
    },
    sheetBody: {
      position: "absolute",
      top: 3,
      left: 1.5,
      right: 1.5,
      bottom: 0,
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
    },
    headerDragArea: {
      width: "100%",
      paddingTop: 15,
      paddingBottom: 5,
      backgroundColor: "transparent",
    },
    dragHandleTrack: {
      alignSelf: "center",
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: isDarkMode
        ? "rgba(255,255,255,0.06)"
        : withAlpha(APP_COLOR + "FF", "14"),
      marginBottom: 6,
    },
    dragHandle: {
      width: 40,
      height: 5,
      backgroundColor: APP_COLOR,
      borderRadius: 3,
    },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDarkMode ? "#2B2226" : "#FFFFFF",
      borderRadius: 25,
      paddingHorizontal: 20,
      height: 58,
      marginBottom: 20,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: isDarkMode ? "#3D3035" : withAlpha(APP_COLOR + "FF", "40"),
      borderBottomColor: isDarkMode
        ? "#120E10"
        : withAlpha(APP_COLOR + "FF", "66"),
      shadowColor: isDarkMode ? "#000" : APP_COLOR,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDarkMode ? 0.4 : 0.12,
      shadowRadius: 6,
      elevation: 3,
    },
    searchInput: { flex: 1, height: "100%", color: colors.text, fontSize: 16 },
    searchLoadingRow: {
      paddingVertical: 14,
      alignItems: "center",
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? "#3D3035" : colors.border,
      backgroundColor: isDarkMode ? "#2B2226" : "#FCFCFC",
    },
    searchLoadingText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontStyle: "italic",
      textAlign: "center",
      paddingHorizontal: 15,
    },

    startingPointCard: {
      backgroundColor: isDarkMode
        ? withAlpha(INFO_COLOR + "FF", "14")
        : "#F0F5FF",
      borderRadius: 15,
      padding: 15,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: isDarkMode ? withAlpha(INFO_COLOR + "FF", "33") : "#D6E4FF",
    },
    cardHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    startingPointBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: INFO_COLOR,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
    },
    startingPointBadgeText: {
      color: "#FFF",
      fontSize: 10,
      fontWeight: "bold",
      textTransform: "uppercase",
    },
    nameThisLocationText: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 10,
    },
    quickTagsContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 12,
    },
    quickTagButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: INFO_COLOR,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginRight: 8,
      marginBottom: 8,
    },
    quickTagText: { color: INFO_COLOR, fontSize: 13, fontWeight: "600" },
    customNameInput: {
      backgroundColor: colors.card,
      borderRadius: 10,
      paddingHorizontal: 15,
      height: 45,
      fontSize: 15,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
    },
    detectedAddressText: {
      color: colors.textSecondary,
      fontSize: 13,
      marginBottom: 15,
      paddingHorizontal: 5,
    },
    removeLocationButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 5,
    },
    removeLocationText: {
      color: DANGER_COLOR,
      fontSize: 14,
      fontWeight: "600",
    },

    confirmLocationBtnText: { color: "#FFF", fontSize: 15, fontWeight: "bold" },
    confirmedNameBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDarkMode
        ? withAlpha(SUCCESS_COLOR + "FF", "1A")
        : "#EAF5EA",
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: isDarkMode
        ? withAlpha(SUCCESS_COLOR + "FF", "33")
        : "#CDE3CD",
      marginBottom: 12,
    },
    confirmedNameText: {
      color: isDarkMode ? "#8FD98F" : "#3C763D",
      fontSize: 16,
      fontWeight: "bold",
    },

    editNameCardBtnText: { color: INFO_COLOR, fontSize: 15, fontWeight: "600" },

    scanButtonText: { color: WARNING_COLOR, fontSize: 16, fontWeight: "600" },
    directionsHeader: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 12,
    },
    directionRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingVertical: 10,
      paddingHorizontal: 12,
      backgroundColor: isDarkMode ? "rgba(255,255,255,0.03)" : "#FAFAFA",
      borderRadius: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    directionArrow: { marginRight: 10, marginTop: 1 },
    directionText: {
      fontSize: 14,
      color: colors.text,
      fontWeight: "500",
      lineHeight: 20,
    },
    directionDist: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },

    // CTA wrappers
    saveButtonWrapper: { marginBottom: 16 },
    saveButtonText: { color: "white", fontWeight: "700", fontSize: 16 },
    orDividerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
    },
    orLine: { flex: 1, height: 1, backgroundColor: colors.border },
    orText: {
      marginHorizontal: 12,
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: "600",
    },
    locationButtonsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 20,
    },
    iconCircle: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    locationSquareText: {
      textAlign: "center",
      color: colors.textSecondary,
      fontSize: 14,
      paddingHorizontal: 8,
    },

    mainButtonWrapper: { marginTop: 10 },
    mainButtonText: {
      color: "white",
      fontWeight: "700",
      fontSize: 18,
      letterSpacing: 0.3,
    },
    dividerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 20,
      marginBottom: 4,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
    savedRoutesLink: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
    },
    savedRoutesLinkText: {
      color: APP_COLOR,
      fontSize: 15,
      fontWeight: "600",
    },

    searchResultsList: {
      backgroundColor: isDarkMode ? "#261D21" : "#FFFFFF",
      borderRadius: 18,
      marginTop: 4,
      marginBottom: 21,
      shadowColor: isDarkMode ? "#000" : APP_COLOR,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDarkMode ? 0.45 : 0.12,
      shadowRadius: 8,
      elevation: 4,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: isDarkMode ? "#3D3035" : withAlpha(APP_COLOR + "FF", "26"),
    },
    searchResultItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? "#3D3035" : colors.border,
    },
    searchResultIcon: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: withAlpha(APP_COLOR + "FF", "1A"),
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    searchResultName: { fontSize: 14, fontWeight: "600", color: colors.text },
    searchResultSub: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 1,
    },
    nearestBadge: {
      backgroundColor: withAlpha(APP_COLOR + "FF", "1A"),
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginLeft: 6,
    },
    nearestBadgeText: {
      fontSize: 10,
      fontWeight: "700",
      color: APP_COLOR,
      letterSpacing: 0.3,
    },
    paginationRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 4,
    },
    pageArrowBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: isDarkMode ? "#33292D" : "#F7F7F7",
      alignItems: "center",
      justifyContent: "center",
    },
    pageArrowDisabled: {
      backgroundColor: isDarkMode ? "#2B2226" : "#FAFAFA",
    },
    pageDot: {
      minWidth: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: isDarkMode ? "#33292D" : "#F7F7F7",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 6,
    },
    pageDotActive: { backgroundColor: APP_COLOR },
    pageDotText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    pageDotTextActive: { color: "#FFF" },

    replaceLocationCardBtnText: {
      color: isDarkMode ? "#F0C94A" : "#8A6A10",
      fontSize: 15,
      fontWeight: "600",
    },
    locationSquareTextShiny: {
      textAlign: "center",
      color: "#FFF",
      fontSize: 14,
      fontWeight: "600",
      paddingHorizontal: 8,
    },
    scanButtonTextShiny: { color: "#5C2000", fontSize: 16, fontWeight: "700" },
    changePinBtnText: {
      color: SUCCESS_COLOR_DARK,
      fontSize: 15,
      fontWeight: "600",
    },
    changePinBtnTextShiny: {
      color: "#FFF",
      fontSize: 15,
      fontWeight: "600",
    },
    editNameCardBtnTextShiny: {
      color: "#FFF",
      fontSize: 15,
      fontWeight: "600",
    },
    replaceLocationCardBtnTextShiny: {
      color: "#3A2C05",
      fontSize: 15,
      fontWeight: "700",
    },
    navMarkerCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: "white",
      justifyContent: "center",
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 5,
      borderWidth: 2,
      borderColor: "#3A7BD5",
    },
    navTriangle: {
      width: 0,
      height: 0,
      backgroundColor: "transparent",
      borderStyle: "solid",
      borderLeftWidth: 8,
      borderRightWidth: 8,
      borderBottomWidth: 16,
      borderLeftColor: "transparent",
      borderRightColor: "transparent",
      borderBottomColor: "#3A7BD5",
      marginBottom: 2,
    },
    // New Flat Road Works Button Styles
    roadWorksButton: {
      width: "100%",
      height: SCAN_BUTTON_HEIGHT,
      borderRadius: 15,
      backgroundColor: "#FFF7ED",
      borderWidth: 1.5,
      borderColor: "#FDBA74",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 20,
    },
    roadWorksButtonText: {
      color: WARNING_COLOR,
      fontSize: 16,
      fontWeight: "700",
    },
  });

const darkStyles = StyleSheet.create({
  navMarkerDark: { backgroundColor: "#0B1120" },
  roadWorksButtonDark: {
    backgroundColor: "rgba(217, 122, 53, 0.15)", // Equivalent to WARNING_COLOR with opacity
    borderColor: "rgba(217, 122, 53, 0.4)",
  },
  roadWorksButtonTextDark: {
    color: "#FDBA74",
  },
});
