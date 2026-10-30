import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import * as Print from "expo-print";
import { useNavigation, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Linking,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Polyline, UrlTile } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTheme } from "../../../context/ThemeContext";
import FileManagerAndroidSecurity from "../../components/FileManagerAndroidSecurity";
import FilePermission from "../../components/FilePermission";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import { buildEvacuationPdfHtml } from "./Buildevacuationpdfhtml";
import LocationPermissionDeniedAccess from "../../components/LocationPermissionDeniedAccess";

import { darkColors, lightColors } from "../../../constants/colors";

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

const { height } = Dimensions.get("window");

const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9C2836";
const SUCCESS_COLOR = "#5CB85C";
const SUCCESS_COLOR_DARK = "#3F9A3F";
const INFO_COLOR = "#4A90E2";
const INFO_COLOR_DARK = "#2F63A8";

const CTA_BUTTON_HEIGHT = 54;
const CTA_BUTTON_DEPTH = 5;

const SHEET_MIN = height * 0.25;
const SHEET_MAX = height * 0.7;
const SNAP_MIN = 0;
const SNAP_MAX = SHEET_MIN - SHEET_MAX;
const SHEET_OVERFLOW = 500;

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

// ── Bouncy 3D gradient button ───────────────────────────────────────────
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
    if (disabled) return;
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

  return (
    <View
      style={[
        { width: "100%", height: height + depth, opacity: disabled ? 0.6 : 1 },
        style,
      ]}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: depth,
          height,
          borderRadius: 9999,
          backgroundColor: baseColor,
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
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              flex: 1,
              flexDirection: "row",
              borderRadius: 9999,
              alignItems: "center",
              justifyContent: "center",
              shadowColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            {children}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ── Step icon helper ──────────────────────────────────────────────────
function getStepIcon(instruction: string): {
  name: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
} {
  const i = instruction.toLowerCase();
  if (i.includes("arrive")) return { name: "location-sharp", color: APP_COLOR };
  if (i.includes("left"))
    return { name: "arrow-back-circle", color: INFO_COLOR };
  if (i.includes("right"))
    return { name: "arrow-forward-circle", color: INFO_COLOR };
  if (i.includes("roundabout"))
    return { name: "refresh-circle", color: INFO_COLOR };
  return { name: "arrow-up-circle", color: INFO_COLOR };
}

// ── Types ─────────────────────────────────────────────────────────────
interface ViewMapRoute {
  destLat: number;
  destLon: number;
  originLat: number | null;
  originLon: number | null;
  fromLabel: string;
  toLabel: string;
  centerName: string;
  centerAddress: string;
  distanceKm: string;
  durationMin: string;
  sourceType: "current" | "custom";
  customLocationName: string | null;
  centerId?: string;
  id?: string;
}

interface Step {
  instruction: string;
  distance: string;
}

function stepToInstruction(step: any): string {
  const type: string = step.maneuver?.type ?? "";
  const modifier: string = step.maneuver?.modifier ?? "";
  const name: string = step.name ?? "";
  if (type === "depart") return name ? `Head ${modifier} on ${name}` : "Start";
  if (type === "arrive") return "Arrive at destination";
  if (type === "turn") {
    const dir = modifier ? `Turn ${modifier}` : "Turn";
    return name ? `${dir} onto ${name}` : dir;
  }
  if (type === "new name") return name || "Continue";
  if (type === "continue") return name ? `Continue on ${name}` : "Continue";
  if (type === "merge") return name ? `Merge onto ${name}` : "Merge";
  if (type === "fork")
    return modifier?.includes("left") ? "Keep left" : "Keep right";
  if (type === "end of road")
    return modifier?.includes("left") ? "Turn left" : "Turn right";
  if (type === "roundabout" || type === "rotary") return "Enter roundabout";
  if (type === "exit roundabout")
    return name ? `Exit roundabout onto ${name}` : "Exit roundabout";
  return name ? `Continue on ${name}` : "Continue";
}

export default function ViewMapScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const mapRef = useRef<MapView>(null);
  const { user } = useUser();
  const { isDarkMode } = useTheme();

  const colors = isDarkMode ? darkColors : lightColors;
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const [evacuationCenters, setEvacuationCenters] = useState<any[]>([]);
  const [hasLocationPermission, setHasLocationPermission] = useState<
    boolean | null
  >(null);

  useEffect(() => {
    const parent = navigation.getParent();
    parent?.setOptions({ tabBarStyle: { display: "none" } });

    return () => {
      parent?.setOptions({
        tabBarStyle: {
          display: "flex",
          backgroundColor: "#FFFFFF",
          height: 100,
          paddingBottom: 30,
          paddingTop: 10,
          borderTopLeftRadius: 30,
          borderTopRightRadius: 30,
          borderTopWidth: 0,
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
        },
      });
    };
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

  const [routeData, setRouteData] = useState<ViewMapRoute | null>(null);
  const [polyline, setPolyline] = useState<
    { latitude: number; longitude: number }[]
  >([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [originCoords, setOriginCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSheetExpanded, setIsSheetExpanded] = useState(false);

  const [showFilePermissionModal, setShowFilePermissionModal] = useState(false);
  const [showPdfGeneratingModal, setShowPdfGeneratingModal] = useState(false);
  const [showFolderPickerModal, setShowFolderPickerModal] = useState(false);
  const [showPdfSuccessModal, setShowPdfSuccessModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [savedPdfUri, setSavedPdfUri] = useState<string | null>(null);
  const [pdfSafeName, setPdfSafeName] = useState("Route");
  const [pendingPdfUri, setPendingPdfUri] = useState<string | null>(null);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfProgressLabel, setPdfProgressLabel] = useState("Preparing...");
  const [hasFilePermission, setHasFilePermission] = useState(false);
  const [showPermissionDeniedModal, setShowPermissionDeniedModal] =
    useState(false);

  const [isOffline, setIsOffline] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  const animValue = useRef(new Animated.Value(0)).current;
  const lastDy = useRef(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const checkFilePermission = async () => {
      try {
        const stored = await AsyncStorage.getItem("hasAllowedFilePermission");
        if (stored === "true") {
          setHasFilePermission(true);
        }
      } catch (e) {}
    };
    checkFilePermission();
  }, []);

  const snapTo = (toValue: number) => {
    Animated.spring(animValue, {
      toValue,
      useNativeDriver: true,
      damping: 18,
      stiffness: 120,
      mass: 0.6,
    }).start();
    lastDy.current = toValue;
    setIsSheetExpanded(toValue === SNAP_MAX);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        animValue.setOffset(lastDy.current);
        animValue.setValue(0);
      },
      onPanResponderMove: (_, gs) => animValue.setValue(gs.dy),
      onPanResponderRelease: (_, gs) => {
        animValue.flattenOffset();
        lastDy.current += gs.dy;
        const cur = lastDy.current;
        let target = SNAP_MIN;
        if (gs.vy < -0.5) target = SNAP_MAX;
        else if (gs.vy > 0.5) target = SNAP_MIN;
        else {
          const d0 = Math.abs(cur - SNAP_MIN);
          const d1 = Math.abs(cur - SNAP_MAX);
          target = d0 <= d1 ? SNAP_MIN : SNAP_MAX;
        }
        snapTo(target);
      },
    }),
  ).current;

  const panResponderExtended = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gs) => Math.abs(gs.dy) > 5,
      onPanResponderGrant: () => {
        animValue.setOffset(lastDy.current);
        animValue.setValue(0);
      },
      onPanResponderMove: (_, gs) => animValue.setValue(gs.dy),
      onPanResponderRelease: (_, gs) => {
        animValue.flattenOffset();
        lastDy.current += gs.dy;
        const cur = lastDy.current;
        let target = SNAP_MIN;
        if (gs.vy < -0.5) target = SNAP_MAX;
        else if (gs.vy > 0.5) target = SNAP_MIN;
        else {
          const d0 = Math.abs(cur - SNAP_MIN);
          const d1 = Math.abs(cur - SNAP_MAX);
          target = d0 <= d1 ? SNAP_MIN : SNAP_MAX;
        }
        snapTo(target);
      },
    }),
  ).current;

  useEffect(() => {
    const checkPermsAndLoad = async () => {
      setIsLoading(true);
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status === "granted") {
        setHasLocationPermission(true);
        loadAndFetch();
      } else {
        const { status: reqStatus, canAskAgain } =
          await Location.requestForegroundPermissionsAsync();
        if (reqStatus === "granted") {
          setHasLocationPermission(true);
          loadAndFetch();
        } else {
          setHasLocationPermission(false);
          setIsLoading(false);
          if (!canAskAgain) setShowPermissionDeniedModal(true);
        }
      }
    };
    checkPermsAndLoad();
  }, []);

  const requestSystemLocationPermission = async () => {
    const { status, canAskAgain } =
      await Location.requestForegroundPermissionsAsync();
    if (status === "granted") {
      setHasLocationPermission(true);
      setError(null);
      loadAndFetch();
    } else {
      setHasLocationPermission(false);
      if (!canAskAgain) {
        setShowPermissionDeniedModal(true);
      }
    }
  };

  const loadAndFetch = async () => {
    try {
      setIsLoading(true);
      const raw = await AsyncStorage.getItem("viewMapRoute");
      if (!raw) {
        setError("No route data found.");
        setIsLoading(false);
        return;
      }
      const data: ViewMapRoute = JSON.parse(raw);
      setRouteData(data);
      let oLat: number;
      let oLon: number;

      if (data.sourceType === "custom" && data.originLat && data.originLon) {
        oLat = data.originLat;
        oLon = data.originLon;
      } else {
        const loc = await Location.getCurrentPositionAsync({});
        oLat = loc.coords.latitude;
        oLon = loc.coords.longitude;
      }
      setOriginCoords({ latitude: oLat, longitude: oLon });
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${oLon},${oLat};${data.destLon},${data.destLat}?overview=full&geometries=geojson&steps=true`,
      );
      const json = await res.json();
      if (json.routes?.length > 0) {
        const route = json.routes[0];
        const pts = route.geometry.coordinates.map((c: [number, number]) => ({
          latitude: c[1],
          longitude: c[0],
        }));
        setPolyline(pts);
        const allSteps: Step[] = [];
        (route.legs ?? []).forEach((leg: any) => {
          (leg.steps ?? []).forEach((step: any) => {
            const distM: number = step.distance ?? 0;
            allSteps.push({
              instruction: stepToInstruction(step),
              distance:
                distM >= 1000
                  ? `(${(distM / 1000).toFixed(1)} km)`
                  : `(${Math.round(distM)} m)`,
            });
          });
        });
        setSteps(allSteps);

        const totalDistKm = ((route.distance ?? 0) / 1000).toFixed(1);
        const totalDurMin = Math.ceil((route.duration ?? 0) / 60);
        setRouteData((prev) =>
          prev
            ? {
                ...prev,
                distanceKm: `${totalDistKm} km`,
                durationMin: `${totalDurMin} min`,
              }
            : null,
        );

        setTimeout(() => {
          mapRef.current?.fitToCoordinates(
            [
              { latitude: oLat, longitude: oLon },
              { latitude: data.destLat, longitude: data.destLon },
            ],
            {
              edgePadding: { top: 80, right: 50, bottom: 80, left: 50 },
              animated: true,
            },
          );
        }, 400);
      }
      setIsLoading(false);
      snapTo(SNAP_MAX);
    } catch (e) {
      setError("Failed to load route. Check your connection.");
      setIsLoading(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!routeData || !originCoords) return;
    const center = evacuationCenters.find(
      (c) => c.id === routeData.centerId || c.name === routeData.centerName,
    );
    setShowPdfGeneratingModal(true);
    try {
      setPdfProgress(30);
      setPdfProgressLabel("Capturing map snapshot...");
      let mapSnapshot: string | null = null;
      try {
        const snapCoords =
          polyline.length > 0
            ? polyline
            : [
                {
                  latitude: originCoords.latitude,
                  longitude: originCoords.longitude,
                },
                { latitude: routeData.destLat, longitude: routeData.destLon },
              ];
        await new Promise<void>((resolve) => {
          mapRef.current?.fitToCoordinates(snapCoords, {
            edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
            animated: false,
          });
          setTimeout(resolve, 2500);
        });
        const snap = await mapRef.current?.takeSnapshot({
          format: "png",
          quality: 0.6,
          result: "base64",
        });
        if (snap) {
          mapSnapshot = "data:image/png;base64," + snap;
        }
      } catch (e) {}

      setPdfProgress(60);
      setPdfProgressLabel("Loading center photo...");
      let centerPhoto: string | null = null;
      try {
        const targetId = routeData.centerId || center?.id || center?._id;
        if (targetId) {
          const cacheKey = `center_image_${targetId}`;
          let cachedImg = await AsyncStorage.getItem(cacheKey);
          if (!cachedImg) {
            const imgRes = await fetch(
              `https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers/${targetId}/image`,
              {
                headers: {
                  Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
                },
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
          centerPhoto = cachedImg || null;
        }
      } catch (e) {}

      setPdfProgress(80);
      setPdfProgressLabel("Building PDF document...");
      const today = new Date();
      const dateStr = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1).toString().padStart(2, "0")}/${today.getFullYear()}`;
      const html = buildEvacuationPdfHtml({
        centerName: routeData.centerName,
        centerAddress: routeData.centerAddress ?? "SJDM, Bulacan",
        centerCoords: `${routeData.destLat}, ${routeData.destLon}`,
        fromLabel: routeData.fromLabel,
        distanceKm: routeData.distanceKm,
        durationMin: routeData.durationMin,
        steps: steps,
        originLat: originCoords.latitude,
        originLon: originCoords.longitude,
        mapSnapshot: mapSnapshot,
        centerPhoto: centerPhoto,
        date: dateStr,
      });

      setPdfProgress(90);
      setPdfProgressLabel("Rendering PDF...");
      const originName =
        routeData.sourceType === "custom"
          ? (routeData.customLocationName ?? "Custom Location")
          : "Current Location";

      const safeFrom = originName.replace(/ to /gi, " towards ");
      const rawFileName = `Route from ${safeFrom} to ${routeData.centerName}`;
      const safeName = rawFileName
        .replace(/[^a-zA-Z0-9 \-–]/g, "")
        .trim()
        .replace(/\s+/g, " ");
      const fileSafeName = safeName.replace(/\s+/g, "_");

      const { uri } = await Print.printToFileAsync({ html, base64: false });

      let finalUri = uri;
      try {
        const dir = uri.substring(0, uri.lastIndexOf("/") + 1);
        const destUri = dir + fileSafeName + ".pdf";
        await FileSystem.copyAsync({ from: uri, to: destUri });
        finalUri = destUri;
      } catch (e) {
        console.warn("Could not rename PDF file internally");
      }

      setPdfProgress(100);
      setPendingPdfUri(finalUri);

      try {
        const pdfBase64 = await FileSystem.readAsStringAsync(finalUri, {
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
          (r: any) =>
            r.id === routeData?.id || r.centerName === routeData?.centerName,
        );
        const routeId =
          matchedRouteIndex !== -1
            ? savedRoutes[matchedRouteIndex].id
            : routeData?.id;

        await fetch(
          `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/save-pdf`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
            },
            body: JSON.stringify({
              accountId: pdfAccountId,
              email: pdfEmail,
              routeId: routeId,
              pdfSafeName: safeName,
              pdfBase64: pdfBase64,
              pdfGeneratedAt: new Date().toISOString(),
            }),
          },
        );

        if (matchedRouteIndex !== -1) {
          await AsyncStorage.setItem(
            `pdf_cache_${savedRoutes[matchedRouteIndex].id}`,
            finalUri,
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
      } catch (e) {
        console.log("Failed to sync pdf update to backend", e);
      }

      setPdfSafeName(safeName);
      setTimeout(() => {
        setShowPdfGeneratingModal(false);
        setShowFolderPickerModal(true);
      }, 500);
    } catch (e) {
      setShowPdfGeneratingModal(false);
      alert("Failed to generate PDF. Please try again.");
    }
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
          setShowPdfSuccessModal(true);
        } else {
          alert("Storage permission is required to save the file.");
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

  const handleOpenSavedPdf = async () => {
    if (!pendingPdfUri) return;
    setShowPdfSuccessModal(false);
    setTimeout(async () => {
      try {
        const sharableUri = await getSharablePdfUri(pendingPdfUri, pdfSafeName);
        if (Platform.OS === "android") {
          await Sharing.shareAsync(sharableUri, {
            mimeType: "application/pdf",
            dialogTitle: "Open PDF",
          });
        } else {
          await Sharing.shareAsync(sharableUri);
        }
      } catch (e) {
        setShowSecurityModal(true);
      }
    }, 800);
  };

  const isCustom = routeData?.sourceType === "custom";
  const sourceColor = isCustom ? "#3A7BD5" : "#C44D56";

  return (
    <View style={styles.container}>
      {hasLocationPermission === true ? (
        <View style={StyleSheet.absoluteFillObject}>
          <MapView
            key={`map-${isDarkMode ? "dark" : "light"}`}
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
            userInterfaceStyle={isDarkMode ? "dark" : "light"}
          >
            <UrlTile
              urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maximumZ={19}
            />
            {originCoords && (
              <Marker coordinate={originCoords} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={[styles.originDot, { borderColor: sourceColor }]}>
                  <View
                    style={[
                      styles.originDotInner,
                      { backgroundColor: sourceColor },
                    ]}
                  />
                </View>
              </Marker>
            )}
            {routeData && (
              <Marker
                coordinate={{
                  latitude: routeData.destLat,
                  longitude: routeData.destLon,
                }}
                anchor={{ x: 0.5, y: 1 }}
              >
                <View style={styles.destMarker}>
                  <Ionicons name="location-sharp" size={32} color="#C44D56" />
                </View>
              </Marker>
            )}
            {polyline.length > 0 && (
              <Polyline
                coordinates={polyline}
                strokeColor="#4CAF50"
                strokeWidth={6}
                lineJoin="round"
                lineCap="round"
              />
            )}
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
              <View style={{ justifyContent: "center", alignItems: "center" }}>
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
        </View>
      ) : (
        <View style={styles.mapPlaceholderPattern}>
          <Ionicons
            name={
              hasLocationPermission === false ? "location-outline" : "location"
            }
            size={40}
            color={hasLocationPermission === false ? "#999" : "#C44D56"}
            style={{ top: -20 }}
          />
          <Text style={styles.mapPlaceholderText}>
            {hasLocationPermission === null
              ? "Checking permissions..."
              : "Location permission is needed to \nview the map."}
          </Text>
          {hasLocationPermission === false && (
            <TouchableOpacity
              style={styles.grantBtn}
              onPress={withPreventDoubleTap(requestSystemLocationPermission)}
            >
              <Text style={styles.grantBtnText}>Grant Permission</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <SafeAreaView style={styles.backWrapper} edges={["top"]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={withPreventDoubleTap(() => router.back())}
        >
          <Ionicons name="chevron-back" size={22} color={APP_COLOR} />
        </TouchableOpacity>
      </SafeAreaView>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicatorDots />
            <Text style={styles.loadingText}>Loading route...</Text>
          </View>
        </View>
      )}

      {error && !isLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <Ionicons
              name="warning-outline"
              size={36}
              color="#C44D56"
              style={{ marginBottom: 10 }}
            />
            <Text style={[styles.loadingText, { color: "#C44D56" }]}>
              {error}
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={withPreventDoubleTap(() => {
                if (isOffline) {
                  setShowOfflineModal(true);
                  return;
                }
                setError(null);
                setIsLoading(true);
                loadAndFetch();
              })}
              disabled={isOffline}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {!isLoading && !error && hasLocationPermission === true && (
        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [
                {
                  translateY: animValue.interpolate({
                    inputRange: [SNAP_MAX, SNAP_MIN],
                    outputRange: [SNAP_MAX, SNAP_MIN],
                    extrapolate: "clamp",
                  }),
                },
              ],
            },
          ]}
        >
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
              isDarkMode
                ? ["#2E2226", "#211A1D", "#181415"]
                : ["#FFF1F3", "#FFFFFF", "#FFF8EC"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.sheetBody}
          />

          <View style={styles.dragArea} {...panResponder.panHandlers}>
            <View style={styles.dragHandleTrack}>
              <View style={styles.dragHandle} />
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
            bounces={false}
            scrollEnabled={isSheetExpanded}
            nestedScrollEnabled={true}
          >
            {routeData && (
              <View {...panResponderExtended.panHandlers}>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <View
                      style={[
                        styles.summaryPill,
                        { backgroundColor: isDarkMode ? "#1F3322" : "#EAF5EA" },
                      ]}
                    >
                      <Ionicons
                        name="navigate-outline"
                        size={16}
                        color={isDarkMode ? "#8FD98F" : "#2E7D32"}
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={[
                          styles.summaryPillText,
                          { color: isDarkMode ? "#8FD98F" : "#2E7D32" },
                        ]}
                      >
                        {routeData.distanceKm}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.summaryPill,
                        { backgroundColor: isDarkMode ? "#1B2A3F" : "#EAF2FF" },
                      ]}
                    >
                      <Ionicons
                        name="time-outline"
                        size={16}
                        color={INFO_COLOR}
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={[styles.summaryPillText, { color: INFO_COLOR }]}
                      >
                        {routeData.durationMin}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.destName}>{routeData.centerName}</Text>
                  <Text style={styles.destAddress}>
                    {routeData.centerAddress}
                  </Text>
                  <View
                    style={[
                      styles.fromRow,
                      {
                        borderColor: withAlpha(sourceColor + "FF", "55"),
                        backgroundColor: isDarkMode
                          ? "#2B2226"
                          : withAlpha(sourceColor + "FF", "12"),
                      },
                    ]}
                  >
                    <Ionicons
                      name={isCustom ? "pin" : "navigate-circle"}
                      size={16}
                      color={sourceColor}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.fromText, { color: sourceColor }]}>
                      {isCustom
                        ? `From: ${routeData.customLocationName ?? "Custom Location"}`
                        : "From: Current Location"}
                    </Text>
                  </View>

                  <BouncyGradientButton
                    onPress={withPreventDoubleTap(() => {
                      if (hasFilePermission) handleGeneratePdf();
                      else setShowFilePermissionModal(true);
                    })}
                    disabled={isOffline}
                    gradientColors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                    baseColor={APP_COLOR_DARK}
                    shadowColor={APP_COLOR}
                  >
                    <Ionicons
                      name="download-outline"
                      size={20}
                      color="#FFF"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.pdfButtonText}>Generate PDF Guide</Text>
                  </BouncyGradientButton>
                </View>
              </View>
            )}

            {steps.length > 0 && (
              <View style={styles.directionsSection}>
                <Text style={styles.directionsHeader}>
                  Turn-by-Turn Directions
                </Text>
                {steps.map((step, i) => {
                  const icon = getStepIcon(step.instruction);
                  return (
                    <View key={i} style={styles.stepRow}>
                      <View
                        style={[
                          styles.stepIconWrap,
                          {
                            backgroundColor: withAlpha(icon.color + "FF", "1F"),
                          },
                        ]}
                      >
                        <Ionicons
                          name={icon.name}
                          size={22}
                          color={icon.color}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.stepInstruction}>
                          {step.instruction}
                        </Text>
                        <Text style={styles.stepDist}>{step.distance}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <View style={{ height: 100 }} />
          </ScrollView>
        </Animated.View>
      )}

      {/* ─────────── MODALS ─────────── */}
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
      <Modal
        visible={showPdfGeneratingModal}
        transparent
        animationType="fade"
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pdfModalContainer}>
            <View style={styles.pdfDot} />
            <Text style={styles.pdfModalTitle}>Generating PDF Guide</Text>
            <Text style={styles.pdfModalLabel}>{pdfProgressLabel}</Text>
            <View style={styles.pdfProgressTrack}>
              <View
                style={[styles.pdfProgressFill, { width: `${pdfProgress}%` }]}
              />
            </View>
            <Text style={styles.pdfProgressPct}>{pdfProgress}%</Text>
            <Text style={styles.pdfModalNote}>
              Please wait while we create your{"\n"}evacuation route document
            </Text>
          </View>
        </View>
      </Modal>
      <Modal
        visible={showFolderPickerModal}
        transparent
        animationType="fade"
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.savedModalContainer}>
            <View
              style={[
                styles.savedModalIconWrapper,
                isDarkMode
                  ? { backgroundColor: "#3F1D24" }
                  : { backgroundColor: "#FCECEC" },
              ]}
            >
              <Ionicons name="folder" size={35} color="#C44D56" />
            </View>
            <Text style={styles.savedModalTitle}>
              Set Your Default Save Folder
            </Text>
            <Text style={styles.pickerDesc}>
              To keep all your evacuation guides in one place, please select or
              create a folder named{" "}
              <Text style={{ color: "#C44D56", fontWeight: "700" }}>
                "AnchorAI"
              </Text>{" "}
              inside your <Text style={{ fontWeight: "700" }}>Downloads</Text>{" "}
              folder on the next screen.
            </Text>
            <TouchableOpacity
              style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
              onPress={withPreventDoubleTap(handleSavePdfToDevice)}
            >
              <Ionicons
                name="folder-open-outline"
                size={20}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.gotItButtonText}>Choose Folder</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.editNameButton, { marginTop: 8 }]}
              onPress={withPreventDoubleTap(handleSkipFolderPicker)}
            >
              <Text style={styles.editNameText}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={showPdfSuccessModal}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.savedModalContainer}>
            <View
              style={[
                styles.savedModalIconWrapper,
                { backgroundColor: "#5CB85C" },
              ]}
            >
              <Ionicons name="checkmark" size={35} color="#FFF" />
            </View>
            <Text style={styles.savedModalTitle}>PDF Saved!</Text>
            <Text style={styles.pickerDesc}>
              Your evacuation guide has been saved successfully to your folder.
            </Text>

            <BouncyGradientButton
              onPress={handleOpenSavedPdf}
              gradientColors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
              baseColor={APP_COLOR_DARK}
              shadowColor={APP_COLOR}
              style={{ marginBottom: 6 }}
            >
              <Ionicons
                name="document-text-outline"
                size={20}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.pdfButtonText}>Open PDF File</Text>
            </BouncyGradientButton>

            <TouchableOpacity
              style={styles.editNameButton}
              onPress={withPreventDoubleTap(() =>
                setShowPdfSuccessModal(false),
              )}
            >
              <Text style={styles.editNameText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />
      <FileManagerAndroidSecurity
        visible={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
      />
      <LocationPermissionDeniedAccess
        visible={showPermissionDeniedModal}
        onGoToSettings={() => {
          setShowPermissionDeniedModal(false);
          router.push("/(tabs)/account/location-settings?from=maps");
        }}
        onNotNow={() => setShowPermissionDeniedModal(false)}
      />
    </View>
  );
}

function ActivityIndicatorDots() {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(d, {
            toValue: -10,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(d, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.delay(300),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => {
      anims.forEach((a) => a.stop());
      dots.forEach((d) => d.setValue(0));
    };
  }, []);
  return (
    <View
      style={{
        flexDirection: "row",
        marginBottom: 14,
        height: 22,
        alignItems: "flex-end",
      }}
    >
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: "#C44D56",
            marginHorizontal: 5,
            transform: [{ translateY: d }],
          }}
        />
      ))}
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) => {
  const surface = isDarkMode ? "#261D21" : "#FFFFFF";
  const surfaceBorder = isDarkMode
    ? "#3D3035"
    : withAlpha(APP_COLOR + "FF", "40");

  return StyleSheet.create({
    container: { flex: 1 },
    backWrapper: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    backBtn: {
      margin: 16,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.card,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: APP_COLOR,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDarkMode ? 0.4 : 0.25,
      shadowRadius: 6,
      elevation: 6,
    },
    originDot: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: "#FFF",
      borderWidth: 3,
      justifyContent: "center",
      alignItems: "center",
    },
    originDotInner: { width: 8, height: 8, borderRadius: 4 },
    destMarker: { alignItems: "center" },
    mapPlaceholderPattern: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "#EAEAEA",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 0,
    },
    mapPlaceholderText: {
      marginTop: 10,
      color: "#888",
      fontWeight: "600",
      textAlign: "center",
      fontSize: 16,
    },
    grantBtn: {
      marginTop: 20,
      backgroundColor: "#C44D56",
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 25,
      shadowColor: "#C44D56",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 5,
      elevation: 5,
    },
    grantBtnText: { color: "#FFF", fontWeight: "700", fontSize: 15 },
    loadingOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 20,
    },
    loadingCard: {
      backgroundColor: colors.card,
      borderRadius: 24,
      paddingVertical: 34,
      paddingHorizontal: 46,
      alignItems: "center",
      borderTopWidth: 3,
      borderTopColor: APP_COLOR,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 12,
    },
    loadingText: { fontSize: 15, fontWeight: "600", color: colors.text },
    retryBtn: {
      marginTop: 16,
      backgroundColor: APP_COLOR,
      paddingHorizontal: 26,
      paddingVertical: 10,
      borderRadius: 20,
      borderBottomWidth: 4,
      borderBottomColor: APP_COLOR_DARK,
    },
    retryText: { color: "#FFF", fontWeight: "700" },
    sheet: {
      position: "absolute",
      left: 0,
      right: 0,
      top: height - SHEET_MIN,
      height: SHEET_MAX + SHEET_OVERFLOW + 150,
      paddingBottom: SHEET_OVERFLOW,
      backgroundColor: isDarkMode ? "#181415" : "#FFFFFF",
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: isDarkMode ? 0.5 : 0.3,
      shadowRadius: 16,
      elevation: 18,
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
    dragArea: { alignItems: "center", paddingTop: 12, paddingBottom: 6 },
    dragHandleTrack: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: isDarkMode
        ? "#2B2226"
        : withAlpha(APP_COLOR + "FF", "14"),
    },
    dragHandle: {
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: APP_COLOR,
    },
    sheetContent: { paddingHorizontal: 20, paddingBottom: 60, paddingTop: 6 },
    summaryCard: {
      backgroundColor: surface,
      borderRadius: 22,
      padding: 16,
      marginBottom: 20,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: surfaceBorder,
      borderBottomColor: isDarkMode
        ? "#120E10"
        : withAlpha(APP_COLOR + "FF", "66"),
      shadowColor: isDarkMode ? "#000" : APP_COLOR,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDarkMode ? 0.4 : 0.12,
      shadowRadius: 6,
      elevation: 3,
    },
    summaryRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
    summaryPill: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
    },
    summaryPillText: { fontSize: 14, fontWeight: "700" },
    destName: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 4,
    },
    destAddress: {
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 14,
    },
    fromRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      borderWidth: 1,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginBottom: 18,
    },
    fromText: { fontSize: 13, fontWeight: "700" },
    pdfButtonText: {
      color: "#FFF",
      fontWeight: "700",
      fontSize: 16,
      letterSpacing: 0.3,
    },
    directionsSection: { marginBottom: 20 },
    directionsHeader: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 12,
    },
    stepRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: surface,
      borderRadius: 16,
      padding: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderBottomWidth: 3,
      borderColor: isDarkMode ? "#3D3035" : withAlpha(APP_COLOR + "FF", "26"),
      borderBottomColor: isDarkMode
        ? "#120E10"
        : withAlpha(APP_COLOR + "FF", "40"),
    },
    stepIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    stepInstruction: {
      fontSize: 14,
      color: colors.text,
      fontWeight: "600",
      lineHeight: 20,
    },
    stepDist: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    pdfModalContainer: {
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 28,
      width: "82%",
      alignItems: "center",
      borderTopWidth: 3,
      borderTopColor: APP_COLOR,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 12,
    },
    pdfDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: APP_COLOR,
      marginBottom: 16,
    },
    pdfModalTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 6,
    },
    pdfModalLabel: {
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 18,
    },
    pdfProgressTrack: {
      width: "100%",
      height: 10,
      backgroundColor: isDarkMode ? "#33292D" : "#F1E3E5",
      borderRadius: 5,
      overflow: "hidden",
      marginBottom: 8,
    },
    pdfProgressFill: {
      height: "100%",
      backgroundColor: APP_COLOR,
      borderRadius: 5,
    },
    pdfProgressPct: {
      fontSize: 13,
      fontWeight: "700",
      color: APP_COLOR,
      marginBottom: 16,
    },
    pdfModalNote: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: 18,
    },
    savedModalContainer: {
      width: "85%",
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 25,
      alignItems: "center",
      borderTopWidth: 3,
      borderTopColor: SUCCESS_COLOR,
      shadowColor: SUCCESS_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 12,
    },
    savedModalIconWrapper: {
      width: 64,
      height: 64,
      borderRadius: 32,
      justifyContent: "center",
      alignItems: "center",
      marginTop: -56,
      marginBottom: 15,
      borderWidth: 4,
      borderColor: colors.card,
      shadowColor: SUCCESS_COLOR,
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 8,
    },
    savedModalTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 10,
    },
    pickerDesc: {
      textAlign: "center",
      color: colors.textSecondary,
      fontSize: 14,
      marginBottom: 24,
      lineHeight: 20,
    },
    gotItButton: {
      flexDirection: "row",
      backgroundColor: "#5CB85C",
      width: "100%",
      paddingVertical: 14,
      borderRadius: 10,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
    editNameButton: {
      width: "100%",
      paddingVertical: 12,
      alignItems: "center",
    },
    editNameText: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: "600",
    },
  });
};
