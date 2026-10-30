import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Image,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Svg, { Circle } from "react-native-svg";

import CameraWiggleModal from "../../components/CameraWiggleModal";
import FullAssessmentAlbum from "../../components/FullAssessmentAlbum";
import FullAssessmentAnalysisFailedModal from "../../components/FullAssessmentAnalysisFailedModal";
import FullAssessmentBackWarning from "../../components/FullAssessmentBackWarning";
import FullAssessmentContext from "../../components/FullAssessmentContext";
import FullAssessmentEmptyGallery from "../../components/FullAssessmentEmptyGallery";
import FullAssessmentInfo from "../../components/FullAssessmentInfo";
import ScanProgressModal from "../../components/ScanProgressModal";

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

const fetchWithSafeJson = async (
  url: string,
  options: any,
  serverName: string,
) => {
  let response;
  try {
    response = await fetch(url, options);
  } catch (networkError) {
    throw new Error(
      `Failed to connect to ${serverName}. Check your internet connection.`,
    );
  }

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    console.error(
      `[${serverName}] HTML/Invalid Response:`,
      text.substring(0, 150),
    );
    throw new Error(
      `The ${serverName} is currently asleep or offline. Please wait a moment and try again.`,
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || `${serverName} returned an error.`,
    );
  }

  return data;
};

const APP_COLOR = "#DF475A";
const { width: SCREEN_WIDTH } = Dimensions.get("window");

const NODE_API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const STRUCT_API_URL = process.env.EXPO_PUBLIC_FSS;
const ELEC_API_URL = process.env.EXPO_PUBLIC_FSE;
const DEPTH_API_URL = process.env.EXPO_PUBLIC_SS;

const SCANNER_SIZE = SCREEN_WIDTH * 0.75;
const BORDER_LENGTH = 40;
const BORDER_THICKNESS = 4;

const SHUTTER_SIZE = 76;
const COOLDOWN_RADIUS = 34;
const COOLDOWN_CIRCUMFERENCE = 2 * Math.PI * COOLDOWN_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface PhotoMetadata {
  floor: number;
  roomNumber: number;
  roomType: string;
  structurePart: string;
}

interface CapturedPhoto {
  uri: string;
  originalUri?: string;
  metadata: PhotoMetadata;
  aiData?: any;
}

interface PayloadPhoto {
  image_url: string;
  floor: number;
  room: number;
  room_type: string;
  structure: string;
}

const isPhotoRejected = (photo: CapturedPhoto): boolean => {
  const ai = photo.aiData || {};
  const pred = (ai.prediction || "").toLowerCase();
  return (
    ai.is_flagged_pii === true ||
    ai.is_flagged_not_classified === true ||
    pred.includes("pii") ||
    pred.includes("not classified") ||
    pred.includes("invalid")
  );
};

const getFlaggedIndexes = (list: CapturedPhoto[]): number[] =>
  list.map((p, i) => (isPhotoRejected(p) ? i : -1)).filter((i) => i !== -1);

const getRejectionReasonsList = (list: CapturedPhoto[]): string | null => {
  const counts: Record<string, number> = {};
  let hasRejections = false;

  list.forEach((p) => {
    const ai = p.aiData || {};
    const pred = ai.prediction || "";

    if (isPhotoRejected(p)) {
      hasRejections = true;
      if (pred.includes("Face / People"))
        counts["Faces / People"] = (counts["Faces / People"] || 0) + 1;
      else if (pred.includes("Text / Documents"))
        counts["Text / Documents"] = (counts["Text / Documents"] || 0) + 1;
      else if (pred.includes("Plate Number"))
        counts["Plate Numbers"] = (counts["Plate Numbers"] || 0) + 1;
      else if (pred.includes("Not Classified"))
        counts["General Not Classified"] =
          (counts["General Not Classified"] || 0) + 1;
      else counts["Invalid Photo"] = (counts["Invalid Photo"] || 0) + 1;
    }
  });

  if (!hasRejections) return null;
  return Object.keys(counts)
    .map((key) => `• ${counts[key]} photo(s) flagged as: ${key}`)
    .join("\n");
};

const formatTimeInner = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

const formatTimeOuter = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

export default function FullAssessmentCamera() {
  const { user } = useUser();
  const router = useRouter();
  const navigation = useNavigation();
  const [permission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const params = useLocalSearchParams();
  const structureName = String(params.name || "Structure");
  const hazardType = String(params.hazardType || "Structural");
  const structureType = String(params.structureType || "Residential");
  const maxPhotos = parseInt(String(params.photoLimit), 10) || 20;
  const totalFloors = parseInt(String(params.floorCount), 10) || 1;

  const roomsPerFloorArray = useMemo(() => {
    if (Array.isArray(params.roomsPerFloor))
      return params.roomsPerFloor.map(Number);
    if (typeof params.roomsPerFloor === "string")
      return params.roomsPerFloor.split(",").map(Number);
    return [];
  }, [params.roomsPerFloor]);

  const [isConnected, setIsConnected] = useState(true);
  const [facing, setFacing] = useState<CameraType>("back");
  const [enableTorch, setEnableTorch] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("Loading...");

  const [weeklyPhotoCount, setWeeklyPhotoCount] = useState(0);
  const [isCheckingLimit, setIsCheckingLimit] = useState(true);

  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [showEmptyGalleryModal, setShowEmptyGalleryModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showBackWarningModal, setShowBackWarningModal] = useState(false);

  const [showAnalysisFailedModal, setShowAnalysisFailedModal] = useState(false);
  const [analysisFailedReason, setAnalysisFailedReason] = useState<
    string | null
  >(null);

  const [currentContext, setCurrentContext] = useState<PhotoMetadata>({
    floor: 1,
    roomNumber: 1,
    roomType: "Bedroom",
    structurePart: "Wall",
  });

  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [frozenFrame, setFrozenFrame] = useState<string | null>(null);

  // --- NETWORK LISTENER ---
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected ?? true);
    });
    return () => unsubscribe();
  }, []);

  // --- AUTOMATED DISTANCE BANNER STATE & ANIMATION ---
  const [isCheckingDistance, setIsCheckingDistance] = useState(false);
  const [distanceStatus, setDistanceStatus] = useState<
    "idle" | "good" | "bad" | "unsure"
  >("unsure");

  const lastDistanceStatusRef = useRef<"idle" | "good" | "bad" | "unsure">(
    "unsure",
  );
  useEffect(() => {
    lastDistanceStatusRef.current = distanceStatus;
  }, [distanceStatus]);
  const displayedDistanceStatus = distanceStatus;

  const checkingDistancePulseAnim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    checkingDistancePulseAnim.setValue(0.4);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(checkingDistancePulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(checkingDistancePulseAnim, {
          toValue: 0.4,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [checkingDistancePulseAnim]);

  // Scanner grid box: app red by default, green once the 0.3-1.2m check passes
  const gridColorAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(gridColorAnim, {
      toValue: distanceStatus === "good" ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [distanceStatus]);

  const gridColor = gridColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [APP_COLOR, "#10B981"],
  });
  const distanceBannerAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    if (!isCapturing && !isLoading) setFrozenFrame(null);
  }, [isCapturing, isLoading]);

  const freezeCurrentFrame = async () => {
    try {
      const snap = (await cameraRef.current?.takePictureAsync({
        quality: 0.3,
        shutterSound: false,
      } as any)) as unknown as { uri?: string } | undefined;
      if (snap?.uri) setFrozenFrame(snap.uri);
    } catch {}
  };

  const flashAnim = useRef(new Animated.Value(0)).current;
  const bubbleFadeAnim = useRef(new Animated.Value(0)).current;

  const [isWiggling, setIsWiggling] = useState(false);
  const wiggleStartRef = useRef<number | null>(null);

  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownAnim = useRef(new Animated.Value(0)).current;
  const cooldownIntervalRef = useRef<any>(null);

  const MAX_WEEKLY_LIMIT = 500;
  const totalWeeklyPhotos = photos.length + weeklyPhotoCount;
  const isWeeklyLimitReached = totalWeeklyPhotos >= MAX_WEEKLY_LIMIT;

  // Slide banner down from header when checking range
  useEffect(() => {
    const shouldShow =
      distanceStatus !== "idle" &&
      !isCapturing &&
      !isLoading &&
      !isWiggling &&
      !cooldownActive &&
      isCameraActive &&
      !showLocationModal &&
      !showAlbumModal &&
      !showInfoModal &&
      !showBackWarningModal;

    Animated.timing(distanceBannerAnim, {
      toValue: shouldShow ? 14 : -100,
      duration: 320,
      easing: shouldShow
        ? Easing.out(Easing.back(1.2))
        : Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [
    distanceStatus,
    isCapturing,
    isLoading,
    isWiggling,
    cooldownActive,
    isCameraActive,
    showLocationModal,
    showAlbumModal,
    showInfoModal,
    showBackWarningModal,
  ]);

  // --- SLOW CONNECTION TOAST (distance check taking too long) ---
  const SLOW_CHECK_TOAST_DELAY_MS = 10000;
  const slowToastTranslateY = useRef(new Animated.Value(-100)).current;
  const [slowToastMounted, setSlowToastMounted] = useState(false);

  // True while "Checking Distance..." is showing and no banner has appeared yet
  const isStillCheckingDistance =
    isConnected &&
    distanceStatus === "idle" &&
    isCameraActive &&
    !isCapturing &&
    !isLoading &&
    !isWiggling &&
    !cooldownActive &&
    !showLocationModal &&
    !showAlbumModal &&
    !showInfoModal &&
    !showBackWarningModal;

  useEffect(() => {
    if (!isStillCheckingDistance) {
      Animated.timing(slowToastTranslateY, {
        toValue: -100,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setSlowToastMounted(false);
      });
      return;
    }

    const id = setTimeout(() => {
      setSlowToastMounted(true);
      Animated.spring(slowToastTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
      }).start();
    }, SLOW_CHECK_TOAST_DELAY_MS);

    return () => clearTimeout(id);
  }, [isStillCheckingDistance, slowToastTranslateY]);

  const measureDistance = async (
    photoUri: string,
  ): Promise<"good" | "bad" | "unsure" | null> => {
    const depthBaseUrl = DEPTH_API_URL;
    if (!depthBaseUrl) return null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const small = await ImageManipulator.manipulateAsync(
        photoUri,
        [{ resize: { width: 640 } }],
        {
          compress: 0.5,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        },
      );
      if (!small.base64) return null;

      const res = await fetch(
        `${depthBaseUrl}/predict/depth?token=${HF_API_TOKEN}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ image_base64: small.base64 }),
          signal: controller.signal,
        },
      );
      if (!res.ok) return null;

      const data = await res.json();
      if (data.in_range) return "good";
      return data.reliable === false || data.distance_m == null
        ? "unsure"
        : "bad";
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  };

  // --- AUTOMATED DISTANCE CHECK LOOP ---
  useEffect(() => {
    let isMounted = true;
    let timeoutId: ReturnType<typeof setTimeout>;
    let isChecking = false;

    const checkDistanceLoop = async () => {
      if (!isMounted) return;

      const canCheck =
        isConnected &&
        isCameraActive &&
        !isCapturing &&
        !isLoading &&
        !cooldownActive &&
        !isWiggling &&
        !showLocationModal &&
        !showAlbumModal &&
        !showInfoModal &&
        !showBackWarningModal &&
        cameraRef.current;

      if (canCheck && !isChecking) {
        if (lastDistanceStatusRef.current === "good") {
          // Do nothing, we've locked on to a good distance until the camera moves
        } else {
          isChecking = true;
          setIsCheckingDistance(true);
          try {
            const photo = await cameraRef.current?.takePictureAsync({
              quality: 0.1,
              skipProcessing: true,
              shutterSound: false,
            });

            if (photo && isMounted) {
              const verdict = await measureDistance(photo.uri);
              if (isMounted) {
                setDistanceStatus(verdict || "idle");
              }
            }
          } catch (e) {
            if (isMounted) setDistanceStatus("idle");
          } finally {
            isChecking = false;
            if (isMounted) setIsCheckingDistance(false);
          }
        }
      }

      if (isMounted) {
        timeoutId = setTimeout(checkDistanceLoop, 1500);
      }
    };

    checkDistanceLoop();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [
    isConnected,
    isCameraActive,
    isCapturing,
    isLoading,
    cooldownActive,
    isWiggling,
    showLocationModal,
    showAlbumModal,
    showInfoModal,
    showBackWarningModal,
  ]);

  const resolveWeeklyUsage = useCallback(async () => {
    setIsCheckingLimit(true);
    try {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;

      if (!finalEmail) return;

      const data = await fetchWithSafeJson(
        `${NODE_API_URL}/api/savedAssessments/weekly-usage?email=${encodeURIComponent(
          finalEmail,
        )}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
        "Weekly Limit Server",
      );

      if (data.success) {
        setWeeklyPhotoCount(data.count);
      }
    } catch (e) {
      console.error("Failed to fetch weekly usage:", e);
    } finally {
      setIsCheckingLimit(false);
    }
  }, [user]);

  const restoreCooldown = async () => {
    try {
      const savedData = await AsyncStorage.getItem("fullAssessmentCooldown");
      if (savedData) {
        const { endTime, durationMs } = JSON.parse(savedData);
        if (Date.now() < endTime) {
          const remainingMs = endTime - Date.now();
          const remainingSec = Math.ceil(remainingMs / 1000);
          const elapsed = durationMs - remainingMs;
          const progress = elapsed / durationMs;

          setCooldownActive(true);
          setCooldownSeconds(remainingSec);
          cooldownAnim.setValue(progress);

          Animated.timing(cooldownAnim, {
            toValue: 1,
            duration: remainingMs,
            useNativeDriver: false,
          }).start(({ finished }) => {
            if (finished) {
              setCooldownActive(false);
              setCooldownSeconds(0);
              lastDistanceStatusRef.current = "idle";
              setDistanceStatus("idle");
              AsyncStorage.removeItem("fullAssessmentCooldown");
            }
          });

          if (cooldownIntervalRef.current)
            clearInterval(cooldownIntervalRef.current);
          let rem = remainingSec;
          cooldownIntervalRef.current = setInterval(() => {
            rem -= 1;
            setCooldownSeconds(rem);
            if (rem <= 0) {
              clearInterval(cooldownIntervalRef.current);
              cooldownIntervalRef.current = null;
              setCooldownActive(false);
              lastDistanceStatusRef.current = "idle";
              setDistanceStatus("idle");
            }
          }, 1000);
        } else {
          await AsyncStorage.removeItem("fullAssessmentCooldown");
          setCooldownActive(false);
          setCooldownSeconds(0);
          lastDistanceStatusRef.current = "idle";
          setDistanceStatus("idle");
          cooldownAnim.setValue(0);
        }
      } else {
        setCooldownActive(false);
        setCooldownSeconds(0);
        lastDistanceStatusRef.current = "idle";
        setDistanceStatus("idle");
        cooldownAnim.setValue(0);
      }
    } catch (e) {
      console.error("Error restoring cooldown", e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      resolveWeeklyUsage();

      Accelerometer.setUpdateInterval(250);
      let lastX = 0;
      let lastY = 0;
      let lastZ = 0;
      const SHAKE_THRESHOLD = 0.1;

      const subscription = Accelerometer.addListener(({ x, y, z }) => {
        const deltaX = Math.abs(lastX - x);
        const deltaY = Math.abs(lastY - y);
        const deltaZ = Math.abs(lastZ - z);

        const isCurrentlyMoving =
          deltaX > SHAKE_THRESHOLD ||
          deltaY > SHAKE_THRESHOLD ||
          deltaZ > SHAKE_THRESHOLD;

        if (isCurrentlyMoving) {
          if (lastDistanceStatusRef.current === "good") {
            lastDistanceStatusRef.current = "idle";
            setDistanceStatus("idle");
          }
          if (wiggleStartRef.current === null) {
            wiggleStartRef.current = Date.now();
          } else if (Date.now() - wiggleStartRef.current >= 3000) {
            setIsWiggling(true);
          }
        } else {
          wiggleStartRef.current = null;
          setIsWiggling(false);
        }

        lastX = x;
        lastY = y;
        lastZ = z;
      });

      return () => {
        subscription.remove();
        setIsWiggling(false);
        wiggleStartRef.current = null;
      };
    }, [resolveWeeklyUsage]),
  );

  useFocusEffect(
    useCallback(() => {
      setIsCameraActive(true);
      restoreCooldown();
      return () => {
        setIsCameraActive(false);
        setEnableTorch(false);
        if (cooldownIntervalRef.current)
          clearInterval(cooldownIntervalRef.current);
      };
    }, [navigation]),
  );

  const toggleCameraFacing = () =>
    setFacing((current) => (current === "back" ? "front" : "back"));
  const toggleTorch = () => setEnableTorch((prev) => !prev);

  const handleFinish = withPreventDoubleTap(async () => {
    if (!isConnected) {
      Alert.alert(
        "Network Required",
        "Please connect to the internet to analyze the assessment.",
      );
      return;
    }
    if (photos.length === 0) {
      Alert.alert("No Photos", "Please take at least one photo to proceed.");
      return;
    }
    setEnableTorch(false);
    const totalRooms = roomsPerFloorArray.reduce((a, b) => a + b, 0);

    setIsLoading(true);
    setLoadingStatus("Connecting to Server...");
    setFrozenFrame(null);
    await freezeCurrentFrame();

    try {
      const payloadPhotos: PayloadPhoto[] = [];
      const updatedPhotosWithCloudinary: CapturedPhoto[] = [];

      for (let i = 0; i < photos.length; i++) {
        const p = photos[i];

        if (i % 2 === 0 || i === photos.length - 1) {
          setLoadingStatus(`Uploading photo ${i + 1} of ${photos.length}...`);
        }

        await (async () => {
          if (p.uri.startsWith("http")) {
            payloadPhotos.push({
              image_url: p.uri,
              floor: p.metadata.floor,
              room: p.metadata.roomNumber,
              room_type: p.metadata.roomType,
              structure: p.metadata.structurePart || "Unknown",
            });
            updatedPhotosWithCloudinary.push({
              uri: p.uri,
              metadata: p.metadata,
            });
            return;
          }

          let base64Data = "";
          try {
            if (p.uri.startsWith("data:image")) {
              base64Data = p.uri;
            } else {
              const compressed = await ImageManipulator.manipulateAsync(
                p.uri,
                [{ resize: { width: 600 } }],
                {
                  compress: 0.6,
                  format: ImageManipulator.SaveFormat.JPEG,
                  base64: true,
                },
              );
              base64Data = `data:image/jpeg;base64,${compressed.base64}`;
            }
          } catch (manipulateError) {
            const fsBase64 = await FileSystem.readAsStringAsync(p.uri, {
              encoding: "base64",
            });
            base64Data = `data:image/jpeg;base64,${fsBase64}`;
          }

          const uploadData = await fetchWithSafeJson(
            `${NODE_API_URL}/api/assessments/upload-scan`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({
                image_base64: base64Data,
              }),
            },
            "Upload Server",
          );

          payloadPhotos.push({
            image_url: uploadData.image_url,
            floor: p.metadata.floor,
            room: p.metadata.roomNumber,
            room_type: p.metadata.roomType,
            structure: p.metadata.structurePart || "Unknown",
          });

          updatedPhotosWithCloudinary.push({
            uri: uploadData.image_url,
            metadata: p.metadata,
          });
        })();

        await new Promise((resolve) => setTimeout(resolve, 350));
      }

      const baseUrl =
        hazardType === "Structural" ? STRUCT_API_URL : ELEC_API_URL;
      const endpoint =
        hazardType === "Structural"
          ? "/predict/full_assessment"
          : "/predict/electrical_full_assessment";

      setLoadingStatus(`Analyzing ${payloadPhotos.length} Hazard Scans...`);

      const controller = new AbortController();
      const fetchTimeout = setTimeout(() => controller.abort(), 120000);

      const data = await fetchWithSafeJson(
        `${baseUrl}${endpoint}?token=${HF_API_TOKEN}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            building_type: structureType,
            photos: payloadPhotos,
          }),
          signal: controller.signal,
        },
        "AI Server",
      );

      clearTimeout(fetchTimeout);
      setLoadingStatus("Generating AI Safety Report...");

      let updatedLocalPhotos = updatedPhotosWithCloudinary.map((p, i) => {
        let aiData = data.detailed_photo_analysis
          ? data.detailed_photo_analysis[i]
          : null;

        if (!aiData) {
          aiData = {
            specific_description:
              data.hazard || "Hazard detected in this area.",
          };
        } else if (typeof aiData === "string") {
          aiData = { specific_description: aiData };
        }

        return {
          uri: p.uri,
          metadata: p.metadata,
          aiData,
        };
      });

      let flaggedIdx = getFlaggedIndexes(updatedLocalPhotos);

      if (flaggedIdx.length > 0) {
        setLoadingStatus(
          flaggedIdx.length === 1
            ? "Re-checking 1 flagged photo..."
            : `Re-checking ${flaggedIdx.length} flagged photos...`,
        );

        const recheckResults: { idx: number; cleared: boolean; aiData: any }[] =
          [];

        for (const idx of flaggedIdx) {
          const p = updatedLocalPhotos[idx];
          try {
            const soloData = await fetchWithSafeJson(
              `${baseUrl}${endpoint}?token=${HF_API_TOKEN}`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Accept: "application/json",
                  Authorization: `Bearer ${HF_API_TOKEN}`,
                },
                body: JSON.stringify({
                  building_type: structureType,
                  photos: [payloadPhotos[idx]],
                }),
              },
              "AI Re-Check Server",
            );

            let soloAiData = soloData.detailed_photo_analysis?.[0] ?? null;
            if (typeof soloAiData === "string") {
              soloAiData = { specific_description: soloAiData };
            }

            const stillFlagged = soloAiData
              ? isPhotoRejected({ ...p, aiData: soloAiData })
              : true;

            recheckResults.push({
              idx,
              cleared: !stillFlagged,
              aiData: soloAiData,
            });
          } catch {
            recheckResults.push({ idx, cleared: false, aiData: null });
          }
        }

        updatedLocalPhotos = updatedLocalPhotos.map((p, i) => {
          const result = recheckResults.find((r) => r.idx === i);
          return result?.cleared && result.aiData
            ? { ...p, aiData: result.aiData }
            : p;
        });

        flaggedIdx = getFlaggedIndexes(updatedLocalPhotos);
      }

      setPhotos(updatedLocalPhotos);

      if (flaggedIdx.length > 0 || data.overall_status === "Not Classified") {
        setIsLoading(false);
        const reasonList =
          getRejectionReasonsList(updatedLocalPhotos) ||
          "• General Not Classified (Hazards are unclear in all photos)";
        setAnalysisFailedReason(reasonList);
        setShowAnalysisFailedModal(true);
        return;
      }

      const validCount = updatedLocalPhotos.length;
      let durationSec = 15;
      if (validCount <= 1) durationSec = 15;
      else if (validCount <= 20) durationSec = 180;
      else if (validCount <= 35) durationSec = 300;
      else if (validCount <= 50) durationSec = 600;
      else durationSec = 600;

      const durationMs = durationSec * 1000;
      const endTime = Date.now() + durationMs;

      await AsyncStorage.setItem(
        "fullAssessmentCooldown",
        JSON.stringify({ endTime, durationMs }),
      );

      let generalReport = data.general_report;
      if (!generalReport && data.definition) {
        generalReport = `General Description:\n${data.definition}\n\nPossible Causes:\n${data.causes}\n\nPossible Effects:\n${data.effects}\n\nRecommended Actions:\n${data.recommended_action}`;
      }

      const finalResultData = {
        overall_status:
          data.overall_status ||
          data.status ||
          data.classification ||
          "Assessment Complete",
        general_report: generalReport,
        average_score:
          typeof data.average_score === "number" ? data.average_score : null,
        enrichedPhotos: updatedLocalPhotos,
      };

      await AsyncStorage.setItem(
        "TEMP_FULL_ASSESSMENT",
        JSON.stringify(finalResultData),
      );

      setIsLoading(false);
      router.replace({
        pathname: "/(tabs)/scanner/full-assessment-result",
        params: {
          name: structureName,
          hazardType: hazardType,
          structureType: structureType,
          totalFloors: String(totalFloors),
          totalRooms: String(totalRooms),
          photoLimit: String(params.photoLimit || "50"),
          floorCount: String(params.floorCount || "1"),
          roomsPerFloor: String(params.roomsPerFloor || ""),
        },
      });
    } catch (error: any) {
      setIsLoading(false);
      Alert.alert("Analysis Failed", error.message);
    }
  });

  const handleBackPress = () => {
    setShowBackWarningModal(true);
    return true;
  };

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress,
    );
    return () => backHandler.remove();
  }, []);

  const handleAlbumPress = () => {
    setShowAlbumModal(true);
  };

  const handleUploadedPhotos = (uploaded: CapturedPhoto[]) => {
    setPhotos((prev) => [...prev, ...uploaded]);
  };

  const handleUpdatePhotoMetadata = (
    index: number,
    metadata: PhotoMetadata,
    updatedUri?: string,
    _updatedBase64?: string,
  ) => {
    const oldPhoto = photos[index];

    setPhotos((prev) =>
      prev.map((p, i) =>
        i === index
          ? {
              ...p,
              metadata,
              ...(updatedUri ? { uri: updatedUri } : {}),
            }
          : p,
      ),
    );

    if (oldPhoto) {
      setCurrentContext((prevContext) => {
        const matchesOld =
          prevContext.floor === oldPhoto.metadata.floor &&
          prevContext.roomNumber === oldPhoto.metadata.roomNumber;
        const matchesNew =
          prevContext.floor === metadata.floor &&
          prevContext.roomNumber === metadata.roomNumber;
        return matchesOld || matchesNew ? { ...metadata } : prevContext;
      });
    }
  };

  const handleDeletePhoto = (index: number) => {
    setPhotos((prev) => {
      const deleted = prev[index];
      const updated = prev.filter((_, i) => i !== index);

      if (deleted) {
        const roomKey = `${deleted.metadata.floor}-${deleted.metadata.roomNumber}`;
        const roomStillHasPhotos = updated.some(
          (p) => `${p.metadata.floor}-${p.metadata.roomNumber}` === roomKey,
        );

        if (!roomStillHasPhotos) {
          setCurrentContext((prevContext) =>
            prevContext.floor === deleted.metadata.floor &&
            prevContext.roomNumber === deleted.metadata.roomNumber
              ? { ...prevContext, roomType: "Bedroom" }
              : prevContext,
          );
        }
      }

      return updated;
    });
  };

  const lockedRooms = useMemo(() => {
    const mapping: Record<string, string> = {};
    photos.forEach((photo) => {
      const key = `${photo.metadata.floor}-${photo.metadata.roomNumber}`;
      if (!mapping[key]) {
        mapping[key] = photo.metadata.roomType;
      }
    });
    return mapping;
  }, [photos]);

  const takePicture = async () => {
    if (
      cameraRef.current &&
      !isCapturing &&
      !isLoading &&
      !cooldownActive &&
      isConnected
    ) {
      if (isCheckingLimit) {
        Alert.alert("Please wait", "Checking your weekly limit...");
        return;
      }
      if (isWeeklyLimitReached) {
        Alert.alert(
          "Weekly Limit Reached",
          `You have reached the weekly limit of ${MAX_WEEKLY_LIMIT} photos.`,
        );
        return;
      }
      if (photos.length >= maxPhotos) {
        Alert.alert("Limit Reached", `Max ${maxPhotos} photos.`);
        return;
      }

      // Wait briefly if the automated distance check is actively snapping to prevent camera conflict
      let retries = 0;
      while (isCheckingDistance && retries < 5) {
        await new Promise((r) => setTimeout(r, 100));
        retries++;
      }

      setIsCapturing(true);
      setDistanceStatus("unsure"); // lock the shutter for the next shot immediately
      setFrozenFrame(null);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
        });
        if (!photo) {
          setIsCapturing(false);
          return;
        }

        setFrozenFrame(photo.uri);

        const imgWidth = photo.width || SCREEN_WIDTH;
        const imgHeight = photo.height || Math.floor((SCREEN_WIDTH * 4) / 3);

        let cropSize = Math.floor(imgWidth * (SCANNER_SIZE / SCREEN_WIDTH));

        if (cropSize > imgWidth) cropSize = imgWidth;
        if (cropSize > imgHeight) cropSize = imgHeight;

        let originX = Math.floor((imgWidth - cropSize) / 2);
        let originY = Math.floor((imgHeight - cropSize) / 2);

        if (originX < 0) originX = 0;
        if (originY < 0) originY = 0;
        if (originX + cropSize > imgWidth) cropSize = imgWidth - originX;
        if (originY + cropSize > imgHeight) cropSize = imgHeight - originY;

        const croppedPhoto = await ImageManipulator.manipulateAsync(
          photo.uri,
          [
            { crop: { originX, originY, width: cropSize, height: cropSize } },
            { resize: { width: 800 } },
          ],
          {
            compress: 0.7,
            format: ImageManipulator.SaveFormat.JPEG,
          },
        );

        const newPhoto: CapturedPhoto = {
          uri: croppedPhoto.uri,
          originalUri: croppedPhoto.uri,
          metadata: { ...currentContext },
        };

        setPhotos((prev) => [...prev, newPhoto]);

        Animated.sequence([
          Animated.timing(flashAnim, {
            toValue: 1,
            duration: 50,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 50,
            useNativeDriver: true,
          }),
        ]).start();

        Animated.sequence([
          Animated.timing(bubbleFadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.delay(1000),
          Animated.timing(bubbleFadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      } catch (error) {
        Alert.alert(
          "Processing Error",
          "Failed to process the image correctly.",
        );
      } finally {
        setIsCapturing(false);
      }
    }
  };

  if (!permission || !permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ color: "white" }}>Permission required.</Text>
      </View>
    );
  }

  const lastPhoto = photos.length > 0 ? photos[photos.length - 1] : null;
  const isDistanceBlock =
    distanceStatus === "unsure" || distanceStatus === "bad";

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="black" />

        <ScanProgressModal
          visible={isLoading}
          progressText={loadingStatus}
          mode="full"
          onCancel={() => setIsLoading(false)}
        />

        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "white", opacity: flashAnim, zIndex: 100 },
          ]}
          pointerEvents="none"
        />

        <FullAssessmentContext
          visible={showLocationModal}
          onClose={() => setShowLocationModal(false)}
          currentContext={currentContext}
          onUpdateContext={setCurrentContext}
          totalFloors={totalFloors}
          roomsPerFloorArray={roomsPerFloorArray}
          lockedRooms={lockedRooms}
        />

        <FullAssessmentEmptyGallery
          visible={showEmptyGalleryModal}
          onClose={() => setShowEmptyGalleryModal(false)}
        />

        <FullAssessmentInfo
          visible={showInfoModal}
          onClose={() => setShowInfoModal(false)}
        />

        <FullAssessmentAlbum
          visible={showAlbumModal}
          onClose={() => setShowAlbumModal(false)}
          photos={photos}
          onDeletePhoto={handleDeletePhoto}
          maxPhotos={maxPhotos}
          totalFloors={totalFloors}
          roomsPerFloorArray={roomsPerFloorArray}
          lockedRooms={lockedRooms}
          onUploadPhotos={handleUploadedPhotos}
          onUpdatePhotoMetadata={handleUpdatePhotoMetadata}
          weeklyPhotoCount={weeklyPhotoCount}
        />

        <FullAssessmentBackWarning
          visible={showBackWarningModal}
          onClose={() => setShowBackWarningModal(false)}
          onConfirm={() => {
            setShowBackWarningModal(false);
            router.back();
          }}
        />

        <FullAssessmentAnalysisFailedModal
          visible={showAnalysisFailedModal}
          reason={analysisFailedReason}
          onClose={() => setShowAnalysisFailedModal(false)}
        />

        <CameraWiggleModal
          visible={
            isWiggling &&
            !isLoading &&
            !showBackWarningModal &&
            !showAlbumModal &&
            !showInfoModal
          }
        />

        <SafeAreaView style={styles.uiContainer}>
          <View style={styles.header}>
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <TouchableOpacity
                onPress={handleBackPress}
                style={styles.headerIcon}
              >
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            </View>

            <View
              style={{ flex: 3, alignItems: "center", paddingHorizontal: 5 }}
            >
              <Text style={styles.headerTitle} numberOfLines={1}>
                {structureName}
              </Text>

              {isCheckingLimit ? (
                <Text style={styles.headerSubtitle}>Checking limit...</Text>
              ) : (
                <View style={styles.statsContainer}>
                  <Text
                    style={styles.statText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    Weekly: {totalWeeklyPhotos}/{MAX_WEEKLY_LIMIT} • Scans:{" "}
                    {photos.length}/{maxPhotos}
                  </Text>
                </View>
              )}
            </View>

            <View
              style={{
                flex: 1,
                flexDirection: "row",
                justifyContent: "flex-end",
                alignItems: "center",
              }}
            >
              <TouchableOpacity onPress={toggleTorch} style={styles.headerIcon}>
                <MaterialCommunityIcons
                  name={enableTorch ? "flash" : "flash-off"}
                  size={24}
                  color={enableTorch ? APP_COLOR : "white"}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowInfoModal(true)}
                style={[styles.headerIcon, { marginLeft: 10 }]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={26}
                  color="white"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.middleContainer}>
            {slowToastMounted && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slowToastContainer,
                  { transform: [{ translateY: slowToastTranslateY }] },
                ]}
              >
                <Feather name="wifi-off" size={20} color="white" />
                <Text style={styles.slowToastText}>
                  Your connection may be slow. It might take a while to respond.
                </Text>
              </Animated.View>
            )}

            {/* REAL-TIME AUTOMATED DISTANCE BANNER */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.distanceBannerContainer,
                { transform: [{ translateY: distanceBannerAnim }] },
              ]}
            >
              <View
                style={[
                  styles.distanceBanner,
                  displayedDistanceStatus === "bad" && {
                    backgroundColor: "rgba(217, 119, 6, 0.95)",
                  },
                  displayedDistanceStatus === "unsure" && {
                    backgroundColor: "rgba(75, 85, 99, 0.95)",
                  },
                ]}
              >
                <Ionicons
                  name={
                    displayedDistanceStatus === "good"
                      ? "checkmark-circle"
                      : displayedDistanceStatus === "unsure"
                        ? "information-circle"
                        : "alert-circle"
                  }
                  size={18}
                  color="white"
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={styles.distanceBannerText}
                  maxFontSizeMultiplier={1.15}
                >
                  {displayedDistanceStatus === "good"
                    ? "Good Distance • Hold Steady, then capture"
                    : displayedDistanceStatus === "unsure"
                      ? "Couldn't measure the distance here. Try an area with more detail, and see the info button for distance tips."
                      : "Not at a good distance. Move forward or backward for better results. See the info button for distance tips."}
                </Text>
              </View>
            </Animated.View>

            <Animated.View
              style={[styles.infoBubble, { opacity: bubbleFadeAnim }]}
            >
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={APP_COLOR}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.infoBubbleText}>
                Saved to Floor {currentContext.floor}
              </Text>
            </Animated.View>

            <View
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {!isConnected && (
                <View style={styles.offlineContainer}>
                  <Feather
                    name="wifi-off"
                    size={48}
                    color="#DF475A"
                    style={{ marginBottom: 15 }}
                  />
                  <Text style={styles.offlineText}>
                    You are currently not connected to the internet, this
                    feature requires an internet connection.
                  </Text>
                </View>
              )}

              {isCameraActive && (
                <CameraView
                  ref={cameraRef}
                  style={StyleSheet.absoluteFill}
                  facing={facing}
                  enableTorch={enableTorch}
                  zoom={0}
                  mode="picture"
                  animateShutter={false} // no screen flash on background distance checks
                />
              )}

              {frozenFrame && (isCapturing || isLoading) && (
                <Image
                  source={{ uri: frozenFrame }}
                  style={[
                    StyleSheet.absoluteFill,
                    facing === "front" && { transform: [{ scaleX: -1 }] },
                  ]}
                  resizeMode="cover"
                />
              )}

              <View style={styles.scannerContainer} pointerEvents="none">
                <Animated.View
                  style={[
                    styles.corner,
                    styles.cornerTL,
                    { borderColor: gridColor },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.corner,
                    styles.cornerTR,
                    { borderColor: gridColor },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.corner,
                    styles.cornerBL,
                    { borderColor: gridColor },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.corner,
                    styles.cornerBR,
                    { borderColor: gridColor },
                  ]}
                />
                <View style={styles.crosshair} />
              </View>

              {photos.length > 0 && (
                <TouchableOpacity
                  style={styles.floatingFinishButton}
                  activeOpacity={0.8}
                  onPress={handleFinish}
                >
                  <Text style={styles.finishButtonText}>
                    Finish ({photos.length})
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="white" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.contextBar,
                // constant spacing (room for the "Checking Distance..." label) so the shutter never jumps
                { marginBottom: cooldownActive ? 10 : 30 },
              ]}
              onPress={() => setShowLocationModal(true)}
              activeOpacity={0.8}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
              >
                <View style={styles.contextIcon}>
                  <MaterialCommunityIcons
                    name="map-marker-radius"
                    size={16}
                    color="white"
                  />
                </View>
                <View>
                  <Text style={styles.contextTitle}>
                    Floor {currentContext.floor}, Room{" "}
                    {currentContext.roomNumber}
                  </Text>
                  <Text style={styles.contextSubtitle}>
                    {currentContext.roomType} • {currentContext.structurePart}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-down" size={20} color="#AAA" />
            </TouchableOpacity>

            {cooldownActive ? (
              <View style={styles.cooldownLabel}>
                <MaterialCommunityIcons
                  name="timer-sand"
                  size={13}
                  color={APP_COLOR}
                />
                <Text style={styles.cooldownLabelTitle}>
                  AI Scanner Cooldown — {formatTimeOuter(cooldownSeconds)}
                </Text>
              </View>
            ) : null}

            <View style={styles.footerRow}>
              <View style={styles.footerSideItem}>
                <TouchableOpacity
                  onPress={handleAlbumPress}
                  style={[
                    styles.albumButton,
                    (isCapturing ||
                      isWiggling ||
                      cooldownActive ||
                      isCheckingLimit ||
                      isWeeklyLimitReached ||
                      !isConnected) && {
                      opacity: 0.5,
                    },
                  ]}
                  activeOpacity={0.7}
                  disabled={
                    isCapturing ||
                    isWiggling ||
                    cooldownActive ||
                    isCheckingLimit ||
                    isWeeklyLimitReached ||
                    !isConnected
                  }
                >
                  {lastPhoto ? (
                    <>
                      <Image
                        source={{ uri: lastPhoto.uri }}
                        style={styles.albumThumbnail}
                      />
                      <View style={styles.albumBadge}>
                        <Text style={styles.albumBadgeText}>
                          {photos.length}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View
                      style={[
                        styles.albumThumbnail,
                        {
                          backgroundColor: "#333",
                          justifyContent: "center",
                          alignItems: "center",
                        },
                      ]}
                    >
                      <Ionicons name="images-outline" size={20} color="#888" />
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <View style={{ alignItems: "center" }}>
                {isDistanceBlock &&
                  !isCheckingLimit &&
                  !isWeeklyLimitReached &&
                  !cooldownActive &&
                  isConnected && (
                    <Animated.View
                      pointerEvents="none"
                      style={{
                        opacity: checkingDistancePulseAnim,
                        position: "absolute",
                        top: -26,
                        left: "50%",
                        width: 200,
                        marginLeft: -100, // centers the 200px box over the shutter
                        alignItems: "center",
                        zIndex: 10,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          color: "#FFFFFF",
                          fontSize: 12,
                          fontWeight: "700",
                          letterSpacing: 0.4,
                          textAlign: "center",
                          textShadowColor: "rgba(0,0,0,0.6)",
                          textShadowOffset: { width: 0, height: 1 },
                          textShadowRadius: 3,
                        }}
                      >
                        Checking Distance...
                      </Text>
                    </Animated.View>
                  )}
                <TouchableOpacity
                  style={[
                    styles.shutterOuter,
                    { marginBottom: 10 },
                    (isCapturing ||
                      isWiggling ||
                      photos.length >= maxPhotos ||
                      cooldownActive ||
                      isCheckingLimit ||
                      isWeeklyLimitReached ||
                      isDistanceBlock ||
                      !isConnected) && {
                      opacity: 0.5,
                    },
                  ]}
                  onPress={takePicture}
                  disabled={
                    isCapturing ||
                    isWiggling ||
                    photos.length >= maxPhotos ||
                    cooldownActive ||
                    isCheckingLimit ||
                    isWeeklyLimitReached ||
                    isDistanceBlock ||
                    !isConnected
                  }
                >
                  <View
                    style={[
                      styles.shutterInner,
                      (photos.length >= maxPhotos ||
                        cooldownActive ||
                        isCheckingLimit ||
                        isWeeklyLimitReached ||
                        isDistanceBlock ||
                        !isConnected) && {
                        backgroundColor:
                          cooldownActive || isDistanceBlock || !isConnected
                            ? "rgba(200,200,200,0.4)"
                            : "#888",
                      },
                    ]}
                  />
                  {cooldownActive ? (
                    <>
                      <View
                        style={styles.cooldownRingWrapper}
                        pointerEvents="none"
                      >
                        <Svg width={SHUTTER_SIZE} height={SHUTTER_SIZE}>
                          <AnimatedCircle
                            cx={38}
                            cy={38}
                            r={COOLDOWN_RADIUS}
                            stroke="#DF475A"
                            strokeWidth={4}
                            fill="none"
                            strokeDasharray={COOLDOWN_CIRCUMFERENCE}
                            strokeDashoffset={cooldownAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, COOLDOWN_CIRCUMFERENCE],
                            })}
                            strokeLinecap="round"
                            rotation="-90"
                            origin="38, 38"
                          />
                        </Svg>
                      </View>
                      <View
                        style={styles.cooldownLabelWrapper}
                        pointerEvents="none"
                      >
                        <Text style={styles.cooldownLabelText}>
                          {formatTimeInner(cooldownSeconds)}
                        </Text>
                      </View>
                    </>
                  ) : null}
                </TouchableOpacity>
              </View>

              <View style={styles.footerSideItem}>
                <TouchableOpacity
                  onPress={toggleCameraFacing}
                  style={styles.flipButton}
                >
                  <Ionicons
                    name="camera-reverse-outline"
                    size={26}
                    color="#CCCCCC"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1A1A1A" },
  permissionContainer: {
    flex: 1,
    backgroundColor: "black",
    justifyContent: "center",
    alignItems: "center",
  },
  uiContainer: { flex: 1, justifyContent: "space-between" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: Platform.OS === "android" ? 40 : 10,
    backgroundColor: "#1A1A1A",
    zIndex: 10,
  },
  headerTitleContainer: { alignItems: "center" },
  headerTitle: { color: "white", fontSize: 16, fontWeight: "700" },
  headerSubtitle: {
    color: "#AAA",
    fontSize: 12,
    marginTop: 2,
    textAlign: "center",
  },
  statsContainer: {
    marginTop: 4,
    backgroundColor: "#2A2A2A",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    maxWidth: "100%",
  },
  statText: {
    color: "#CCC",
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  headerIcon: { padding: 5 },
  middleContainer: {
    flex: 1,
    position: "relative",
    backgroundColor: "black",
    zIndex: 5,
    overflow: "hidden",
  },
  distanceBannerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 45,
  },
  distanceBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "92%",
    maxWidth: "92%",
    minHeight: 40,
    backgroundColor: "rgba(16, 185, 129, 0.95)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  distanceBannerText: {
    color: "white",
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
    textAlign: "center",
  },
  slowToastContainer: {
    position: "absolute",
    top: 14,
    alignSelf: "center",
    maxWidth: "92%",
    backgroundColor: "rgba(35, 35, 35, 0.95)",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 30,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 60,
    gap: 12,
  },
  slowToastText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    flexShrink: 1,
  },
  offlineContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
    padding: 30,
  },
  offlineText: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "600",
    lineHeight: 24,
  },
  scannerContainer: {
    width: SCANNER_SIZE,
    height: SCANNER_SIZE,
    position: "absolute",
    zIndex: 10,
  },
  corner: {
    position: "absolute",
    width: BORDER_LENGTH,
    height: BORDER_LENGTH,
    borderColor: "white",
    borderWidth: 0,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: BORDER_THICKNESS,
    borderLeftWidth: BORDER_THICKNESS,
    borderTopLeftRadius: 15,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: BORDER_THICKNESS,
    borderRightWidth: BORDER_THICKNESS,
    borderTopRightRadius: 15,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: BORDER_THICKNESS,
    borderLeftWidth: BORDER_THICKNESS,
    borderBottomLeftRadius: 15,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: BORDER_THICKNESS,
    borderRightWidth: BORDER_THICKNESS,
    borderBottomRightRadius: 15,
  },
  crosshair: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 10,
    height: 10,
    marginLeft: -5,
    marginTop: -5,
    backgroundColor: "rgba(255,255,255,0.5)",
    borderRadius: 5,
  },
  infoBubble: {
    position: "absolute",
    top: 56,
    alignSelf: "center",
    backgroundColor: "white",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 50,
    elevation: 5,
  },
  infoBubbleText: { fontSize: 12, fontWeight: "600", color: "#333" },
  floatingFinishButton: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    backgroundColor: APP_COLOR,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 50,
    elevation: 6,
    borderWidth: 2,
    borderColor: "white",
  },
  finishButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 15,
    marginRight: 8,
  },
  footer: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 40,
    paddingTop: 10,
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 30,
  },
  contextBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#333",
    width: "90%",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#444",
  },
  contextIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  contextTitle: { color: "white", fontWeight: "bold", fontSize: 14 },
  contextSubtitle: { color: "#CCC", fontSize: 12 },
  footerRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 40,
  },
  footerSideItem: { width: 50, alignItems: "center", justifyContent: "center" },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "white",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "white",
  },
  flipButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  albumButton: {
    width: 50,
    height: 50,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "white",
    backgroundColor: "#333",
  },
  albumThumbnail: { width: "100%", height: "100%" },
  albumBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: APP_COLOR,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "white",
  },
  albumBadgeText: { color: "white", fontSize: 10, fontWeight: "bold" },
  cooldownRingWrapper: {
    position: "absolute",
    top: -4,
    left: -4,
    width: SHUTTER_SIZE,
    height: SHUTTER_SIZE,
  },
  cooldownLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(223,71,90,0.12)",
    borderWidth: 1,
    borderColor: "rgba(223,71,90,0.35)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 10,
  },
  cooldownLabelTitle: {
    color: APP_COLOR,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  cooldownLabelWrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  cooldownLabelText: {
    color: "#DF475A",
    fontSize: 16,
    fontWeight: "800",
  },
});
