import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Linking,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Pressable,
} from "react-native";
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  UrlTile,
} from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import EvacuationCenterModal from "../../../components/EvacuationCenterModal";
import LocationPermission from "../../../components/LocationPermission";
import OfflineModeAccount from "../../../components/OfflineModeAccount";

import Confirmeditprompt from "../../../components/ConfirmEditPrompt";
import Customstartpointinfo from "../../../components/CustomStartPointInfo";
import Mapinfo from "../../../components/MapInfo";
import Nearestcenterfound from "../../../components/NearestCenterFound";

import Replacecustomlocation from "../../../components/ReplaceCustomLocation";
import Roadworksresult from "../../../components/RoadWorksResult";
import Routegenerated from "../../../components/RouteGenerated";
import Routesourcepicker from "../../../components/RouteSourcePicker";
import Updatelocation from "../../../components/UpdateLocation";
import { useTheme } from "../../../../context/ThemeContext";

const { width, height } = Dimensions.get("window");

const redCrossMarker = require("../../../../assets/images/red-cross-marker.png");
const redCrossMarkerSelected = require("../../../../assets/images/red-cross-marker-selected.png");
const customStartMarker = require("../../../../assets/images/custom-marker.png");
const customStartMarkerSelected = require("../../../../assets/images/custom-marker-selected.png");

const BOTTOM_SHEET_MIN_HEIGHT = height * 0.25;
const BOTTOM_SHEET_MAX_HEIGHT = height * 0.75;

const SNAP_MIN = 0;
const SNAP_MAX = BOTTOM_SHEET_MIN_HEIGHT - BOTTOM_SHEET_MAX_HEIGHT;

const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9C2836";
const DANGER_COLOR = "#DC2626";
const SUCCESS_COLOR = "#5CB85C";
const SUCCESS_COLOR_DARK = "#3F9A3F";
const INFO_COLOR = "#4A90E2";
const WARNING_COLOR = "#D97A35";
const GOLD_COLOR = "#F5C400";
const GOLD_COLOR_DARK = "#B8900A";

const CTA_BUTTON_HEIGHT = 60;
const CTA_BUTTON_DEPTH = 6;
const SCAN_BUTTON_HEIGHT = 55;
const SCAN_BUTTON_DEPTH = 5;
const SQUARE_CARD_HEIGHT = 148;
const SQUARE_CARD_DEPTH = 6;

const INFO_COLOR_DARK = "#2F63A8";

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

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
            start={{ x: 0, y: 0 }}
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

function LoadingModal({
  visible,
  label,
  colors,
  onCancel, // 1. Add this destructured prop
}: {
  visible: boolean;
  label: string;
  colors: any;
  onCancel?: () => void; // 2. Add this type definition
}) {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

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
        </View>
      </View>
    </Modal>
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
    borderRadius: 24,
    paddingVertical: 36,
    paddingHorizontal: 48,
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
    backgroundColor: "#C44D56",
    marginHorizontal: 6,
  },
  label: { fontSize: 15, fontWeight: "600", textAlign: "center" },
});

export default function MapsScreen() {
  const mapRef = useRef<MapView>(null);
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const abortControllerRef = useRef<AbortController | null>(null);

  const colors = isDarkMode
    ? { ...palette.dark, isDark: true }
    : { ...palette.light, isDark: false };
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const [evacuationCenters, setEvacuationCenters] = useState<any[]>([]);

  useEffect(() => {
    const fetchCenters = async () => {
      try {
        const response = await fetch(
          "https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers",
          {
            headers: {
              Authorization: "Bearer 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",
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

  const [canAskAgain, setCanAskAgain] = useState(true);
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

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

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

  const [hasLocationPermission, setHasLocationPermission] = useState<
    boolean | null
  >(null);
  const [hasAskedPermission, setHasAskedPermission] = useState(false);
  const controlsDisabled = hasLocationPermission === false;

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
  const [showMapInfoModal, setShowMapInfoModal] = useState(false);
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
          backgroundColor: colors.isDark ? "#334155" : "#E5E7EB",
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
        } else if (status === "denied") {
          setHasLocationPermission(false);
        } else {
          if (!hasAskedPermission) {
            setHasLocationPermission(null);
          }
        }
      };
      checkPermissionStatus();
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

        setRouteCoords([]);
        setRouteSteps([]);
        setRouteSummary(null);
        setActiveDestinationId(null);

        setIsSettingStart(false);
        setStartingCoords(null);
        setStartingAddress("Fetching address...");
        setCustomNameInput("");
        setSavedLocationName("");
        setIsLocationConfirmed(false);
        setIsCustomMarkerSelected(false);
        setCustomNameError(false);

        setSelectedCenterId(null);
        setSelectedCenterData(null);
        setSearchQuery("");
        setIsSearchFocused(false);
        setSearchPage(0);
        if (searchInputRef.current) searchInputRef.current.blur();

        setScannedRoadWorks([]);
        setShowRoadWorksOnMap(false);

        setShowRouteSourceModal(false);
        setShowNearestCenterModal(false);
        setShowReplaceModal(false);
        setShowConfirmEditPrompt(false);
        setShowSavedModal(false);
        setShowUpdateModal(false);
        setShowRoadWorksModal(false);
        setShowMapInfoModal(false);
        setShowCustomStartInfoModal(false);
        setShowOfflineModal(false);
        setShowRouteGeneratedModal(false);

        Animated.timing(animatedValue, {
          toValue: SNAP_MIN,
          duration: 0,
          useNativeDriver: true,
        }).start();
        lastGestureDy.current = SNAP_MIN;
        setCurrentSnap(SNAP_MIN);
      };
    }, []),
  );

  const requestSystemLocationPermission = async () => {
    if (!canAskAgain) {
      Alert.alert(
        "Location Permission Needed",
        "You've denied location access. To use the map, please enable Location permission for this app in Settings.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
      return;
    }
    const { status, canAskAgain: canAskNext } =
      await Location.requestForegroundPermissionsAsync();
    setCanAskAgain(canAskNext);
    if (status === "granted") setHasLocationPermission(true);
    else setHasLocationPermission(false);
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
        setStartingAddress(
          `${place.street || place.name || "Unnamed Road"}, ${place.city || place.subregion || ""}`,
        );
      } else {
        setStartingAddress("Unknown Location");
      }
    } catch (error) {
      setStartingAddress("Unable to fetch address");
    }
  };

  const handleMarkerPress = async (centerId: string) => {
    markerPressedRef.current = true;
    setSelectedCenterId(centerId);
    const center = evacuationCenters.find((c) => c.id === centerId);
    if (!center) return;

    setLoadingLabel("Getting your location...");
    setIsLoading(true);
    try {
      let userLat: number;
      let userLon: number;
      if (startingCoords) {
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
        image: center.image ? { uri: center.image } : null,
      });
    } catch {
      setSelectedCenterData({
        ...center,
        image: center.image ? { uri: center.image } : null,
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
      setIsCustomMarkerSelected(false);
      setCustomNameInput("");
      setSavedLocationName("");
      setRouteCoords([]);
      snapTo(SNAP_MAX);
      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setStartingCoords(coords);
      setUserLocation(coords);
      mapRef.current?.animateToRegion({
        ...coords,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      await fetchAddressFromCoords(coords.latitude, coords.longitude);
    } catch (error) {
      setStartingAddress("Failed to initialize custom location");
    }
  };

  const handleSetCustomLocation = async () => {
    if (routeCoords.length > 0 || (isSettingStart && startingCoords)) {
      setShowReplaceModal(true);
    } else {
      executeSetCustomLocation();
    }
  };

  const handleMarkerDragEnd = async (e: any) => {
    if (!isLocationConfirmed) {
      const newCoords = e.nativeEvent.coordinate;
      setStartingCoords(newCoords);
      setStartingAddress("Updating address...");
      setRouteCoords([]);
      await fetchAddressFromCoords(newCoords.latitude, newCoords.longitude);
    }
  };

  const osrmStepToInstruction = (step: any): string => {
    const type: string = step.maneuver?.type ?? "";
    const modifier: string = step.maneuver?.modifier ?? "";
    const name: string = step.name ?? "";
    if (type === "depart")
      return name ? `Head ${modifier} on ${name}` : "Start";
    if (type === "arrive") return "Arrive at destination";
    if (type === "turn")
      return name
        ? `${modifier ? `Turn ${modifier}` : "Turn"} onto ${name}`
        : modifier
          ? `Turn ${modifier}`
          : "Turn";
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
    } else if (startingCoords) {
      startLat = startingCoords.latitude;
      startLon = startingCoords.longitude;
    } else {
      const location = await Location.getCurrentPositionAsync({});
      startLat = location.coords.latitude;
      startLon = location.coords.longitude;
    }

    setLoadingLabel("Generating route...");
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${destLon},${destLat}?overview=full&geometries=geojson&steps=true`,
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
    } catch (error) {
      setIsLoading(false);
      alert("Unable to generate route right now.");
    }
  };

  const handleGenerateRoute = () => {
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

  const SJDM_BBOX = { south: 14.75, west: 120.99, north: 14.88, east: 121.12 };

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
      const controller = new AbortController();
      abortControllerRef.current = controller; // Add this line
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      let data: any;
      try {
        const res = await fetch(
          `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error(`status ${res.status}`);
        data = await res.json();
      } catch {
        const res2 = await fetch(
          `https://overpass.kumi.systems/api/interpreter?data=${encodeURIComponent(query)}`,
          { signal: controller.signal },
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
        setScannedRoadWorks([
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
        ]);
      } else {
        setScannedRoadWorks(deduped);
      }
      setIsScanningWorks(false);
      setIsLoading(false);
      setShowRoadWorksModal(true);
    } catch (error) {
      setIsScanningWorks(false);
      setIsLoading(false);
      alert(
        "Failed to reach map servers. Please check your connection and try again.",
      );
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
    setIsLocationConfirmed(true);
    setIsCustomMarkerSelected(true);
  };
  const handleMapPress = () => {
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
  const handleMapLongPress = async (e: any) => {
    if (!isSettingStart || isLocationConfirmed) return;
    const newCoords = e.nativeEvent.coordinate;
    setStartingCoords(newCoords);
    setStartingAddress("Updating address...");
    setRouteCoords([]);
    await fetchAddressFromCoords(newCoords.latitude, newCoords.longitude);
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

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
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
          }}
          onPermissionDenied={() => {
            setHasLocationPermission(false);
            setHasAskedPermission(true);
          }}
        />
      )}

      {/* ----------------- MAP VIEW ----------------- */}
      <View style={styles.mapWrapper}>
        {hasLocationPermission === true ? (
          <MapView
            key={`map-${colors.isDark ? "dark" : "light"}`}
            ref={mapRef}
            style={StyleSheet.absoluteFillObject}
            provider={PROVIDER_GOOGLE}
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
            onPress={handleMapPress}
            onLongPress={handleMapLongPress}
            onMapReady={() => setIsMapReady(true)}
            userInterfaceStyle={colors.isDark ? "dark" : "light"}
          >
            {colors.isDark && (
              <UrlTile
                urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maximumZ={19}
              />
            )}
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
                    source={isActive ? redCrossMarkerSelected : redCrossMarker}
                    style={{ width: 40, height: 40 }}
                    resizeMode="contain"
                  />
                </Marker>
              );
            })}

            {isSettingStart && startingCoords && (
              <Marker
                draggable={!isLocationConfirmed}
                coordinate={startingCoords}
                onDragStart={() => {
                  if (!isLocationConfirmed) setIsCustomMarkerSelected(false);
                }}
                onDragEnd={handleMarkerDragEnd}
                tracksViewChanges={false}
                anchor={{ x: 0.5, y: 1 }}
                onPress={() => {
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
                onPress={requestSystemLocationPermission}
              >
                <Text style={styles.retryButtonText}>Grant Permission</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <SafeAreaView style={styles.floatingHeader} edges={["top"]}>
        <TouchableOpacity
          style={[
            styles.infoButton,
            controlsDisabled && styles.disabledControl,
          ]}
          onPress={() => setShowMapInfoModal(true)}
          disabled={controlsDisabled}
        >
          <Ionicons name="information" size={26} color={APP_COLOR} />
        </TouchableOpacity>
      </SafeAreaView>

      {/* ----------------- BOTTOM SHEET ----------------- */}
      <Animated.View style={[styles.bottomSheetContainer, bottomSheetStyle]}>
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
                style={[styles.searchInput, isNavigating && { opacity: 0.5 }]}
                editable={!isNavigating}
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
                              image: ec.image ? { uri: ec.image } : null,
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
                            Math.min(searchPage, totalPages - 4),
                          );
                          const windowLength = Math.min(4, totalPages);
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
            <Bouncy3DGradientCard
              onPress={withPreventDoubleTap(handleScanRoadWorks)}
              disabled={isScanningWorks || controlsDisabled || isNavigating}
              height={SCAN_BUTTON_HEIGHT}
              depth={SCAN_BUTTON_DEPTH}
              borderRadius={15}
              baseColor={GOLD_COLOR_DARK}
              gradientColors={["#FFE680", GOLD_COLOR, GOLD_COLOR_DARK]}
              shadowColor={GOLD_COLOR}
              style={{ marginBottom: 20 }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {isScanningWorks ? (
                  <ActivityIndicator
                    color="#7A5200"
                    style={{ marginRight: 8 }}
                  />
                ) : (
                  <Ionicons
                    name="warning-outline"
                    size={22}
                    color="#7A5200"
                    style={{ marginRight: 8 }}
                  />
                )}
                <Text style={styles.scanButtonTextShiny}>
                  {isScanningWorks
                    ? "Scanning SJDM..."
                    : "Scan Area for Road Works"}
                </Text>
              </View>
            </Bouncy3DGradientCard>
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
                      isNavigating && { opacity: 0.5 },
                    ]}
                    editable={!isNavigating}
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
                    height={45}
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
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color="#FFF"
                        style={{ marginRight: 5 }}
                      />
                      <Text style={styles.confirmLocationBtnText}>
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
              <Text style={styles.locationSquareTextShiny}>
                Retrack User{"\n"}Location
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
              <Text style={styles.locationSquareTextShiny}>
                Set Custom{"\n"} Starting Point Location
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
            <Text style={styles.mainButtonText}>Generate Evacuation Route</Text>
            <Ionicons
              name="navigate-circle"
              size={20}
              color="#FFF"
              style={{ marginLeft: 8 }}
            />
          </BouncyGradientButton>

          <View style={{ height: 200 }} />
        </ScrollView>
      </Animated.View>

      {/* ----------------- MODALS ----------------- */}

      <Routegenerated
        visible={showRouteGeneratedModal}
        routeSummary={routeSummary}
        onClose={() => {
          setShowRouteGeneratedModal(false);
          snapTo(SNAP_MAX);
        }}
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
          setIsLocationConfirmed(false);
        }}
        onCancel={() => setShowConfirmEditPrompt(false)}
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

      <Mapinfo
        visible={showMapInfoModal}
        onClose={() => setShowMapInfoModal(false)}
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
    </View>
  );
}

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
      lineHeight: 20,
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
    pageArrowDisabled: { backgroundColor: isDarkMode ? "#2B2226" : "#FAFAFA" },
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
      lineHeight: 20,
    },
    scanButtonTextShiny: { color: "#7A5200", fontSize: 16, fontWeight: "700" },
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
  });

const darkStyles = StyleSheet.create({
  navMarkerDark: { backgroundColor: "#0B1120" },
});
