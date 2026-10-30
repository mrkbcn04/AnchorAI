import FileStoragePermission from "@/app/components/FileStoragePermission";
import PhotoAccessAlertModal from "@/app/components/PhotoAccessAlertModal";
import { hasAskedGalleryPermission } from "@/app/utils/galleryPermission";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Image,
  LayoutAnimation,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Svg, { Circle } from "react-native-svg";
import CameraWiggleModal from "../../components/CameraWiggleModal";
import ScanProgressModal from "../../components/ScanProgressModal";
import SingleScanBackWarning from "../../components/SingleScanBackWarning";
import SingleScanCaptured from "../../components/SingleScanCaptured";
import SingleScanInfo from "../../components/SingleScanInfo";

// Lets the banner stack glide when one banner appears/disappears
if (
  Platform.OS === "android" &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

// --- BULLETPROOF JSON PARSER ---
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

const SCANNER_SIZE = SCREEN_WIDTH * 0.75;
const BORDER_LENGTH = 40;
const BORDER_THICKNESS = 4;
const MAX_GALLERY_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const API_BASE_URL = process.env.EXPO_PUBLIC_SS;
const NODE_API_URL = process.env.EXPO_PUBLIC_MB;

type HazardType = "Structural" | "Fire/Electrical";
type StructureType = "Post" | "Beam" | "Ceiling" | "Floor" | "Wall" | "General";

type AiResult = {
  label: string;
  confidence: number;
  classification: string;
  causes: string;
  effects: string;
  definition: string;
  action: string;
  score: number | null;
};

const SHUTTER_SIZE = 76;
const COOLDOWN_RADIUS = 34;
const COOLDOWN_CIRCUMFERENCE = 2 * Math.PI * COOLDOWN_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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

const getRejectionReason = (
  hazardName: string,
  status?: string,
): string | null => {
  const normalizedHazard = (hazardName || "").trim().toLowerCase();
  const normalizedStatus = (status || "").trim().toLowerCase();

  if (
    normalizedHazard.startsWith("not classified-") ||
    normalizedHazard.startsWith("not classified_") ||
    normalizedHazard === "not classified" ||
    normalizedStatus === "not classified"
  )
    return "No hazard identified";

  return null;
};

const getElectricalHazard = (hazardName: string): string => {
  return hazardName
    .replace(/^Safe[_-]/i, "")
    .replace(/^Caution[_-]/i, "")
    .replace(/^Dangerous[_-]/i, "")
    .replace(/^Immediate[_-]Danger[_-]/i, "")
    .replace(/_/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const getGeneralStatus = (hazardName: string): string => {
  const lower = hazardName.toLowerCase();
  if (lower.includes("not classified") || lower.includes("pii"))
    return "Not Classified";
  if (lower.includes("excellent")) return "Excellent Condition";
  if (lower.includes("good")) return "Good Condition";
  if (lower.includes("poor")) return "Poor Condition";
  return "Need Professional Intervention";
};

const getSpecificHazard = (hazardName: string): string => {
  let specific = hazardName;
  const lower = specific.toLowerCase();

  if (lower.startsWith("excellent-") || lower.startsWith("excellent_"))
    specific = specific.substring(10);
  else if (lower.startsWith("good-") || lower.startsWith("good_"))
    specific = specific.substring(5);
  else if (lower.startsWith("poor-") || lower.startsWith("poor_"))
    specific = specific.substring(5);
  else if (lower.startsWith("dangerous-") || lower.startsWith("dangerous_"))
    specific = specific.substring(10);
  else if (
    lower.startsWith("need professional intervention-") ||
    lower.startsWith("need professional intervention_")
  )
    specific = specific.substring(31);
  else if (
    lower.startsWith("not classified-") ||
    lower.startsWith("not classified_")
  )
    specific = specific.substring(15);
  else if (specific.includes("-"))
    specific = specific.split("-").slice(1).join("-");

  specific = specific.replace(/_/g, " ").trim();
  return specific.replace(/\b\w/g, (c) => c.toUpperCase());
};

export default function SingleScan() {
  const router = useRouter();
  const navigation = useNavigation();
  const [permission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [isConnected, setIsConnected] = useState(true);
  const [facing, setFacing] = useState<CameraType>("back");
  const [enableTorch, setEnableTorch] = useState(false);
  const [selectedHazard, setSelectedHazard] =
    useState<HazardType>("Structural");
  const [isCapturing, setIsCapturing] = useState(false);

  const [structureType, setStructureType] = useState<StructureType>("General");
  const [isStructureDropdownOpen, setIsStructureDropdownOpen] = useState(false);

  const [isOptionsVisible, setIsOptionsVisible] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [showExitWarning, setShowExitWarning] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiResult | null>(null);
  const [bannerText, setBannerText] = useState("Scan Complete");

  const [isCameraActive, setIsCameraActive] = useState(true);
  const [cameraKey, setCameraKey] = useState(0);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [frozenFrame, setFrozenFrame] = useState<string | null>(null);

  const [galleryImage, setGalleryImage] = useState<string | null>(null);
  const [isPickingImage, setIsPickingImage] = useState(false);

  const [isProcessingCrop, setIsProcessingCrop] = useState(false);
  const [imageLayout, setImageLayout] = useState({ width: 0, height: 0 });
  const [imgNaturalSize, setImgNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [showFileStoragePermission, setShowFileStoragePermission] =
    useState(false);
  const [showPermissionAlert, setShowPermissionAlert] = useState(false);

  const [cropBoxRel, setCropBoxRel] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const cropStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const MIN_CROP_FRACTION = 0.12;

  const slideAnim = useRef(new Animated.Value(100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const hazardAnim = useRef(new Animated.Value(0)).current;
  const bubbleFadeAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;
  const topBannerAnim = useRef(new Animated.Value(-100)).current;

  // --- NETWORK LISTENER ---
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected ?? true);
    });
    return () => unsubscribe();
  }, []);

  // --- AUTOMATED DISTANCE BANNER STATE & ANIMATION ---
  const [distanceStatus, setDistanceStatus] = useState<
    "idle" | "good" | "bad" | "unsure"
  >("idle");

  const lastDistanceStatusRef = useRef<"idle" | "good" | "bad" | "unsure">(
    "idle",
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

  const bubbleTimerRef = useRef<any>(null);
  const bannerTimerRef = useRef<any>(null);
  const [bannerType, setBannerType] = useState<"success" | "error">("success");

  const [isWiggling, setIsWiggling] = useState(false);
  const wiggleStartRef = useRef<number | null>(null);

  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(15);
  const cooldownAnim = useRef(new Animated.Value(0)).current;
  const cooldownIntervalRef = useRef<any>(null);
  const cooldownEndTimeRef = useRef<number | null>(null);

  const measureDistance = async (
    photoUri: string,
  ): Promise<"good" | "bad" | "unsure" | null> => {
    const depthBaseUrl = API_BASE_URL;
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

  const stateRefs = useRef({
    isConnected,
    isCameraActive,
    isCapturing,
    cooldownActive,
    isWiggling,
    progressText,
    galleryImage,
    capturedImage,
    showExitWarning,
    showInfoModal,
    distanceStatus,
  });
  useEffect(() => {
    stateRefs.current = {
      isConnected,
      isCameraActive,
      isCapturing,
      cooldownActive,
      isWiggling,
      progressText,
      galleryImage,
      capturedImage,
      showExitWarning,
      showInfoModal,
      distanceStatus,
    };
  });

  useEffect(() => {
    let isMounted = true;
    let timeoutId: any;

    const pollDistance = async () => {
      if (!isMounted) return;
      const {
        isConnected,
        isCameraActive,
        isCapturing,
        cooldownActive,
        isWiggling,
        progressText,
        galleryImage,
        showExitWarning,
        showInfoModal,
        distanceStatus,
      } = stateRefs.current;

      const shouldCheck =
        isConnected &&
        isCameraActive &&
        !isCapturing &&
        !cooldownActive &&
        !isWiggling &&
        progressText === null &&
        !galleryImage &&
        !showExitWarning &&
        !showInfoModal;

      if (!shouldCheck) {
        if (distanceStatus !== "good") setDistanceStatus("idle");
        timeoutId = setTimeout(pollDistance, 1000);
        return;
      }

      if (distanceStatus === "good") {
        timeoutId = setTimeout(pollDistance, 1500);
        return;
      }

      try {
        if (cameraRef.current) {
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.1,
            skipProcessing: true,
            shutterSound: false,
          });

          if (photo?.uri && isMounted) {
            const verdict = await measureDistance(photo.uri);
            if (isMounted) {
              setDistanceStatus(verdict || "idle");
            }
          }
        }
      } catch (err) {
        if (isMounted) setDistanceStatus("idle");
      } finally {
        if (isMounted) {
          timeoutId = setTimeout(pollDistance, 1500);
        }
      }
    };

    pollDistance();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const [distanceMounted, setDistanceMounted] = useState(false);
  const [resultMounted, setResultMounted] = useState(false);
  useEffect(() => {
    const track = (anim: Animated.Value, setMounted: (v: boolean) => void) => {
      let mounted = false;
      const id = anim.addListener(({ value }) => {
        const shouldMount = value > -99;
        if (shouldMount === mounted) return;
        mounted = shouldMount;
        LayoutAnimation.configureNext(
          LayoutAnimation.create(
            220,
            LayoutAnimation.Types.easeInEaseOut,
            LayoutAnimation.Properties.opacity,
          ),
        );
        setMounted(shouldMount);
      });
      return () => anim.removeListener(id);
    };
    const offDistance = track(distanceBannerAnim, setDistanceMounted);
    const offResult = track(topBannerAnim, setResultMounted);
    return () => {
      offDistance();
      offResult();
    };
  }, []);
  const bannerSlide = (anim: Animated.Value) => ({
    opacity: anim.interpolate({
      inputRange: [-100, -60, 0],
      outputRange: [0, 0, 1],
      extrapolate: "clamp",
    }),
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [-100, 0],
          outputRange: [-24, 0],
          extrapolateLeft: "clamp",
        }),
      },
    ],
  });

  useEffect(() => {
    const shouldShow =
      distanceStatus !== "idle" &&
      !isCapturing &&
      progressText === null &&
      !galleryImage &&
      !isWiggling &&
      isCameraActive &&
      !showExitWarning &&
      !showInfoModal;

    Animated.timing(distanceBannerAnim, {
      toValue: shouldShow ? 0 : -100,
      duration: 320,
      easing: shouldShow
        ? Easing.out(Easing.back(1.2))
        : Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [
    distanceStatus,
    isCapturing,
    progressText,
    galleryImage,
    capturedImage,
    isWiggling,
    isCameraActive,
    showExitWarning,
    showInfoModal,
  ]);

  // --- SLOW CONNECTION TOAST (distance check taking too long) ---
  const SLOW_CHECK_TOAST_DELAY_MS = 10000;
  const slowToastTranslateY = useRef(new Animated.Value(-100)).current;
  const [slowToastMounted, setSlowToastMounted] = useState(false);

  // True while the "Checking Distance..." label is showing and no banner has appeared yet
  const isStillCheckingDistance =
    isConnected &&
    distanceStatus === "idle" &&
    isCameraActive &&
    !isCapturing &&
    !cooldownActive &&
    !isWiggling &&
    progressText === null &&
    !galleryImage &&
    !showExitWarning &&
    !showInfoModal;

  useEffect(() => {
    if (!isStillCheckingDistance) {
      // Banner appeared (or checking paused): hide the toast and reset the timer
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

  useFocusEffect(
    useCallback(() => {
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
          if (stateRefs.current.distanceStatus === "good") {
            setDistanceStatus("idle");
          }
          if (wiggleStartRef.current === null) {
            wiggleStartRef.current = Date.now();
          } else if (Date.now() - wiggleStartRef.current >= 2500) {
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
        setDistanceStatus("idle");
        wiggleStartRef.current = null;
      };
    }, []),
  );

  const resultIconHazardOffset = hazardAnim.interpolate({
    inputRange: [0, 150],
    outputRange: [0, 65],
    extrapolate: "clamp",
  });

  const resultIconTranslateY = Animated.add(slideAnim, resultIconHazardOffset);

  const startCooldown = async () => {
    if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);
    const DURATION = 15000;
    const endTime = Date.now() + DURATION;
    cooldownEndTimeRef.current = endTime;

    await AsyncStorage.setItem("singleScanCooldown", endTime.toString());

    setCooldownActive(true);
    setCooldownSeconds(15);
    cooldownAnim.setValue(0);

    Animated.timing(cooldownAnim, {
      toValue: 1,
      duration: DURATION,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        setCooldownActive(false);
        setCooldownSeconds(15);
        cooldownEndTimeRef.current = null;
        lastDistanceStatusRef.current = "idle";
        setDistanceStatus("idle");
        AsyncStorage.removeItem("singleScanCooldown");
      }
    });

    let remaining = 15;
    cooldownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      setCooldownSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(cooldownIntervalRef.current);
        cooldownIntervalRef.current = null;
      }
    }, 1000);
  };

  const restoreCooldown = async () => {
    try {
      const savedTime = await AsyncStorage.getItem("singleScanCooldown");
      if (savedTime) {
        const endTime = parseInt(savedTime, 10);
        if (Date.now() < endTime) {
          const remainingMs = endTime - Date.now();
          const remainingSec = Math.ceil(remainingMs / 1000);
          const elapsed = 15000 - remainingMs;
          const progress = elapsed / 15000;

          cooldownEndTimeRef.current = endTime;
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
              setCooldownSeconds(15);
              cooldownEndTimeRef.current = null;
              lastDistanceStatusRef.current = "idle";
              setDistanceStatus("idle");
              AsyncStorage.removeItem("singleScanCooldown");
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
            }
          }, 1000);
        } else {
          await AsyncStorage.removeItem("singleScanCooldown");
          cooldownEndTimeRef.current = null;
          setCooldownActive(false);
          setCooldownSeconds(15);
          cooldownAnim.setValue(0);
        }
      }
    } catch (e) {}
  };

  const clearBubbleTimer = () => {
    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
  };

  const hideBubble = (duration = 250) => {
    clearBubbleTimer();
    bubbleFadeAnim.stopAnimation();
    Animated.timing(bubbleFadeAnim, {
      toValue: 0,
      duration,
      useNativeDriver: true,
    }).start();
  };

  const showBubble = () => {
    clearBubbleTimer();
    bubbleFadeAnim.stopAnimation();
    bubbleFadeAnim.setValue(0);
    Animated.timing(bubbleFadeAnim, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      bubbleTimerRef.current = setTimeout(() => {
        hideBubble(400);
      }, 5000);
    });
  };

  const imageDisplayMetrics = useMemo(() => {
    if (!imgNaturalSize || !imageLayout.width || !imageLayout.height) {
      return null;
    }
    const scale = Math.min(
      imageLayout.width / imgNaturalSize.width,
      imageLayout.height / imgNaturalSize.height,
    );
    const displayWidth = imgNaturalSize.width * scale;
    const displayHeight = imgNaturalSize.height * scale;
    const offsetX = (imageLayout.width - displayWidth) / 2;
    const offsetY = (imageLayout.height - displayHeight) / 2;
    return { scale, displayWidth, displayHeight, offsetX, offsetY };
  }, [imgNaturalSize, imageLayout]);

  const cropBox = useMemo(() => {
    if (!cropBoxRel || !imageDisplayMetrics) return null;
    const { offsetX, offsetY, displayWidth, displayHeight } =
      imageDisplayMetrics;
    return {
      x: offsetX + cropBoxRel.x * displayWidth,
      y: offsetY + cropBoxRel.y * displayHeight,
      width: cropBoxRel.width * displayWidth,
      height: cropBoxRel.height * displayHeight,
    };
  }, [cropBoxRel, imageDisplayMetrics]);

  useEffect(() => {
    if (galleryImage && imageDisplayMetrics && !cropBoxRel) {
      setCropBoxRel({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
    }
    if (!galleryImage && cropBoxRel) {
      setCropBoxRel(null);
    }
  }, [galleryImage, imageDisplayMetrics]);

  const cropMoveGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart(() => {
      if (cropBoxRel) cropStartRef.current = { ...cropBoxRel };
    })
    .onUpdate((event) => {
      if (!cropBoxRel || !imageDisplayMetrics) return;
      const { displayWidth, displayHeight } = imageDisplayMetrics;
      const start = cropStartRef.current;
      let newX = start.x + event.translationX / displayWidth;
      let newY = start.y + event.translationY / displayHeight;
      newX = Math.max(0, Math.min(newX, 1 - start.width));
      newY = Math.max(0, Math.min(newY, 1 - start.height));
      setCropBoxRel({
        x: newX,
        y: newY,
        width: start.width,
        height: start.height,
      });
    });

  const makeResizeGesture = (corner: "tl" | "tr" | "bl" | "br") =>
    Gesture.Pan()
      .runOnJS(true)
      .onStart(() => {
        if (cropBoxRel) cropStartRef.current = { ...cropBoxRel };
      })
      .onUpdate((event) => {
        if (!imageDisplayMetrics) return;
        const { displayWidth, displayHeight } = imageDisplayMetrics;
        const start = cropStartRef.current;
        let { x, y, width, height } = start;
        const dx = event.translationX / displayWidth;
        const dy = event.translationY / displayHeight;

        if (corner === "tl" || corner === "bl") {
          const newX = start.x + dx;
          const clampedX = Math.max(
            0,
            Math.min(newX, start.x + start.width - MIN_CROP_FRACTION),
          );
          width = start.x + start.width - clampedX;
          x = clampedX;
        }
        if (corner === "tr" || corner === "br") {
          const newWidth = start.width + dx;
          width = Math.max(MIN_CROP_FRACTION, Math.min(newWidth, 1 - start.x));
        }
        if (corner === "tl" || corner === "tr") {
          const newY = start.y + dy;
          const clampedY = Math.max(
            0,
            Math.min(newY, start.y + start.height - MIN_CROP_FRACTION),
          );
          height = start.y + start.height - clampedY;
          y = clampedY;
        }
        if (corner === "bl" || corner === "br") {
          const newHeight = start.height + dy;
          height = Math.max(
            MIN_CROP_FRACTION,
            Math.min(newHeight, 1 - start.y),
          );
        }

        setCropBoxRel({ x, y, width, height });
      });

  const resizeTLGesture = makeResizeGesture("tl");
  const resizeTRGesture = makeResizeGesture("tr");
  const resizeBLGesture = makeResizeGesture("bl");
  const resizeBRGesture = makeResizeGesture("br");

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        setShowExitWarning(true);
        return true;
      };
      const backSubscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      setIsCameraActive(true);
      setCameraKey((prev) => prev + 1);
      setCapturedImage(null);
      setAiResult(null);
      setGalleryImage(null);
      setImgNaturalSize(null);
      setCropBoxRel(null);

      restoreCooldown();

      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);

      slideAnim.setValue(100);
      fadeAnim.setValue(0);
      bubbleFadeAnim.setValue(0);
      topBannerAnim.setValue(-100);

      return () => {
        backSubscription.remove();
        setIsCameraActive(false);
        setEnableTorch(false);
        setGalleryImage(null);
        setImgNaturalSize(null);
        setCropBoxRel(null);
        if (cooldownIntervalRef.current)
          clearInterval(cooldownIntervalRef.current);
      };
    }, [navigation]),
  );

  useEffect(() => {
    if (selectedHazard !== "Structural") {
      setIsStructureDropdownOpen(false);
    }
    if (galleryImage && aiResult) {
      setAiResult(null);
      setCapturedImage(null);
    }
    if (capturedImage && !galleryImage) {
      setCapturedImage(null);
      setAiResult(null);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 100,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(bubbleFadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(topBannerAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [selectedHazard]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (cooldownIntervalRef.current)
        clearInterval(cooldownIntervalRef.current);
    };
  }, []);

  const toggleCameraFacing = () =>
    setFacing((current) => (current === "back" ? "front" : "back"));
  const toggleTorch = () => setEnableTorch((prev) => !prev);

  const toggleOptions = () => {
    const toValue = isOptionsVisible ? 150 : 0;
    if (isOptionsVisible) {
      setIsStructureDropdownOpen(false);
    }

    Animated.timing(hazardAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
    setIsOptionsVisible(!isOptionsVisible);
  };

  const handleViewResult = withPreventDoubleTap(() => {
    if (capturedImage && aiResult) {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      Animated.timing(bubbleFadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();

      setEnableTorch(false);
      router.push({
        pathname: "/scanner/single-scan-result",
        params: {
          uri: capturedImage,
          type: selectedHazard,
          classification: aiResult.label,
          condition: aiResult.classification,
          score: aiResult.score != null ? String(aiResult.score) : "",
          definition: aiResult.definition,
          causes: aiResult.causes,
          effects: aiResult.effects,
          action: aiResult.action,
        },
      });
    }
  });

  const showBanner = (
    text: string,
    autoHideMs = 10000,
    type: "success" | "error" = "success",
  ) => {
    setBannerText(text);
    setBannerType(type);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    Animated.timing(topBannerAnim, {
      toValue: 0,
      duration: 500,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();
    bannerTimerRef.current = setTimeout(() => {
      Animated.timing(topBannerAnim, {
        toValue: -100,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, autoHideMs);
  };

  const performHazardAnalysis = async (
    localCroppedUri: string,
    base64Provided?: string,
  ) => {
    Animated.parallel([
      Animated.timing(topBannerAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      setProgressText("Uploading to AnchorAI...");

      let base64Data = base64Provided;
      if (!base64Data) {
        base64Data = await FileSystem.readAsStringAsync(localCroppedUri, {
          encoding: "base64",
        });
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
            image_base64: `data:image/jpeg;base64,${base64Data}`,
          }),
        },
        "Upload Server",
      );

      if (!uploadData?.image_url) throw new Error("UPLOAD_FAILED");

      setCapturedImage(uploadData.image_url);

      const endpoint =
        selectedHazard === "Structural"
          ? "/predict/structure"
          : "/predict/firelec";

      const controller = new AbortController();
      const fetchTimeout = setTimeout(() => controller.abort(), 90000);

      const scanTimer = setTimeout(
        () => setProgressText("Scanning photo..."),
        1500,
      );
      const analyzeTimer = setTimeout(
        () => setProgressText("Analyzing..."),
        4000,
      );
      const llamaTimer = setTimeout(
        () => setProgressText("Writing AI Assessment..."),
        8000,
      );

      const data = await fetchWithSafeJson(
        `${API_BASE_URL}${endpoint}?token=${HF_API_TOKEN}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            image_url: uploadData.image_url,
            structure_type: structureType,
          }),
          signal: controller.signal,
        },
        "AI Assessment Server",
      );

      clearTimeout(fetchTimeout);
      clearTimeout(scanTimer);
      clearTimeout(analyzeTimer);
      clearTimeout(llamaTimer);
      setProgressText("Finalizing Results...");
      await new Promise((resolve) => setTimeout(resolve, 500));

      setProgressText(null);

      if (data.hazard) {
        const hazardName = data.hazard;

        const rejectionReason = getRejectionReason(hazardName, data.status);
        if (rejectionReason) {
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
          ]).start(() => {
            showBanner(rejectionReason, 6000, "error");
          });
          return;
        }

        const generalStatus =
          selectedHazard === "Fire/Electrical"
            ? data.status || "Safe"
            : getGeneralStatus(hazardName);

        const specificHazard =
          selectedHazard === "Fire/Electrical"
            ? getElectricalHazard(hazardName)
            : getSpecificHazard(hazardName);

        const extractedDefinition =
          data.definition || data.Definition || "Definition not available.";
        const extractedCauses =
          data.causes ||
          data.possible_causes ||
          data.Possible_Causes ||
          "Causes not available.";
        const extractedEffects =
          data.effects ||
          data.possible_effects ||
          data.Possible_Effects ||
          "Effects not available.";
        const extractedAction =
          data.recommended_action ||
          data.recommended_actions ||
          data.Recommended_Actions ||
          "No action available.";

        setAiResult({
          label: specificHazard,
          confidence: data.confidence,
          classification: generalStatus,
          score:
            typeof data.condition_score === "number"
              ? data.condition_score
              : null,
          definition: extractedDefinition,
          causes: extractedCauses,
          effects: extractedEffects,
          action: extractedAction,
        });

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
        ]).start(() => {
          showBanner("Result Identified", 10000, "success");

          Animated.parallel([
            Animated.timing(slideAnim, {
              toValue: 0,
              duration: 500,
              easing: Easing.out(Easing.back(1.5)),
              useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start(() => {
            showBubble();
            startCooldown();
          });
        });
        return true;
      } else {
        setProgressText(null);
        showBanner("Unknown Hazard", 4000);
        return false;
      }
    } catch (apiError: any) {
      console.error("API Error:", apiError?.name, apiError?.message);
      setProgressText(null);

      const isTimeout =
        apiError?.name === "AbortError" || apiError?.message === "AbortError";

      if (isTimeout)
        showBanner("Server is busy. Please try again.", 5000, "error");
      else
        showBanner(
          `Failed: ${apiError?.message || "Network error"}`,
          5000,
          "error",
        );
    }
  };

  const resetForNewScan = () => {
    setAiResult(null);
    setCooldownActive(false);
    cooldownAnim.stopAnimation();
    cooldownAnim.setValue(0);
    cooldownEndTimeRef.current = null;
    if (cooldownIntervalRef.current) {
      clearInterval(cooldownIntervalRef.current);
      cooldownIntervalRef.current = null;
    }
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
  };

  useEffect(() => {
    if (progressText === null) setFrozenFrame(null);
  }, [progressText]);

  const takePicture = async () => {
    hideBubble(0);
    if (
      cameraRef.current &&
      !isCapturing &&
      !progressText &&
      !cooldownActive &&
      distanceStatus === "good" &&
      isConnected
    ) {
      setIsCapturing(true);
      setFrozenFrame(null);
      resetForNewScan();

      Animated.parallel([
        Animated.timing(topBannerAnim, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 100,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      try {
        setProgressText("Capturing image...");
        await new Promise((resolve) => setTimeout(resolve, 100));

        const photo = await cameraRef.current.takePictureAsync({
          quality: 1,
          mirror: false,
        });

        if (photo?.uri) setFrozenFrame(photo.uri);

        setProgressText("Formatting image...");
        await new Promise((resolve) => setTimeout(resolve, 100));

        const imgWidth = photo.width;
        const imgHeight = photo.height;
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
          [{ crop: { originX, originY, width: cropSize, height: cropSize } }],
          {
            compress: 0.6,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          },
        );

        await performHazardAnalysis(croppedPhoto.uri, croppedPhoto.base64);
      } catch (error) {
        console.error("Capture failed", error);
        setProgressText(null);
      } finally {
        setIsCapturing(false);
        setFrozenFrame(null);
      }
    }
  };

  const pickFromGallery = async () => {
    if (
      isPickingImage ||
      isCapturing ||
      progressText ||
      cooldownActive ||
      !isConnected
    )
      return;

    const alreadyAsked = await hasAskedGalleryPermission();
    if (!alreadyAsked) {
      setShowFileStoragePermission(true);
      return;
    }

    try {
      setIsPickingImage(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: false,
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];

      let fileSize = asset.fileSize;
      if (!fileSize) {
        try {
          const info = await FileSystem.getInfoAsync(asset.uri);
          fileSize = info.exists && "size" in info ? info.size : undefined;
        } catch {
          fileSize = undefined;
        }
      }

      if (fileSize && fileSize > MAX_GALLERY_FILE_SIZE) {
        Alert.alert(
          "File Too Large",
          "Please choose a photo that is 5MB or smaller.",
        );
        return;
      }

      setEnableTorch(false);
      hideBubble(0);
      resetForNewScan();
      setCapturedImage(null);
      setImgNaturalSize(null);
      setCropBoxRel(null);
      slideAnim.setValue(100);
      fadeAnim.setValue(0);
      bubbleFadeAnim.setValue(0);
      topBannerAnim.setValue(-100);

      setProgressText("Uploading the image...");
      try {
        const normalized = await ImageManipulator.manipulateAsync(
          asset.uri,
          [],
          { compress: 1, format: ImageManipulator.SaveFormat.JPEG },
        );
        setGalleryImage(normalized.uri);
        setImgNaturalSize({
          width: normalized.width,
          height: normalized.height,
        });
      } catch (err) {
        console.error("Failed to normalize photo", err);
        Alert.alert("Error", "Could not read the selected photo.");
      } finally {
        setProgressText(null);
      }
    } catch (error) {
      console.error("Gallery pick failed", error);
      Alert.alert("Error", "Something went wrong while selecting the photo.");
    } finally {
      setIsPickingImage(false);
    }
  };

  const handleCancelGalleryImage = () => {
    if (progressText || isProcessingCrop) return;
    setGalleryImage(null);
    setImgNaturalSize(null);
    setCropBoxRel(null);
    setCapturedImage(null);
    setAiResult(null);
  };

  const handleAnalyzeGalleryImage = async () => {
    if (aiResult && aiResult.classification !== "Not Classified") {
      handleViewResult();
      return;
    }

    if (
      !galleryImage ||
      isProcessingCrop ||
      progressText ||
      cooldownActive ||
      !isConnected
    )
      return;

    if (!cropBoxRel || !imgNaturalSize) return;

    hideBubble(0);
    setIsProcessingCrop(true);
    resetForNewScan();

    try {
      setProgressText("Cropping image...");
      await new Promise((resolve) => setTimeout(resolve, 100));

      let originX = Math.round(cropBoxRel.x * imgNaturalSize.width);
      let originY = Math.round(cropBoxRel.y * imgNaturalSize.height);
      let width = Math.round(cropBoxRel.width * imgNaturalSize.width);
      let height = Math.round(cropBoxRel.height * imgNaturalSize.height);

      originX = Math.max(0, Math.min(originX, imgNaturalSize.width - 1));
      originY = Math.max(0, Math.min(originY, imgNaturalSize.height - 1));
      width = Math.min(width, imgNaturalSize.width - originX);
      height = Math.min(height, imgNaturalSize.height - originY);

      setProgressText("Formatting image...");
      await new Promise((resolve) => setTimeout(resolve, 100));

      const cropped = await ImageManipulator.manipulateAsync(
        galleryImage,
        [{ crop: { originX, originY, width, height } }],
        {
          compress: 0.6,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        },
      );

      await performHazardAnalysis(cropped.uri, cropped.base64);
    } catch (error) {
      console.error("Crop failed", error);
      setProgressText(null);
      Alert.alert("Error", "Could not crop the photo. Please try again.");
    } finally {
      setIsProcessingCrop(false);
    }
  };

  if (!permission || !permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ color: "white", marginBottom: 20 }}>
          Camera permission is required.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButtonSimple}
        >
          <Text style={{ color: APP_COLOR }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="black" />

        <SingleScanBackWarning
          visible={showExitWarning}
          onClose={() => setShowExitWarning(false)}
          onConfirm={() => {
            setShowExitWarning(false);
            router.navigate("/(tabs)/scanner");
          }}
        />

        <ScanProgressModal
          visible={progressText !== null}
          progressText={progressText || ""}
          mode="single"
          onCancel={() => setProgressText(null)}
        />

        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "white", opacity: flashAnim, zIndex: 100 },
          ]}
          pointerEvents="none"
        />

        <SafeAreaView style={styles.uiContainer}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => setShowExitWarning(true)}
              style={styles.headerIcon}
            >
              <Ionicons name="chevron-back" size={28} color="white" />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Single Hazard Scan</Text>

            <View style={styles.headerRight}>
              {!galleryImage && (
                <TouchableOpacity
                  onPress={toggleTorch}
                  style={styles.headerIcon}
                >
                  <MaterialCommunityIcons
                    name={enableTorch ? "flash" : "flash-off"}
                    size={24}
                    color={enableTorch ? APP_COLOR : "white"}
                  />
                </TouchableOpacity>
              )}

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

            <View pointerEvents="none" style={styles.bannerStack}>
              <Animated.View
                style={[
                  styles.stackedBanner,
                  { display: distanceMounted ? "flex" : "none" },
                  bannerSlide(distanceBannerAnim),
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
                        ? "Couldn't measure the distance. Try an area with more detail. See the info button for tips."
                        : "Not at a good distance (0.5–1 m). Move closer or farther. See the info button for tips."}
                  </Text>
                </View>
              </Animated.View>

              <Animated.View
                style={[
                  styles.stackedBanner,
                  { display: resultMounted ? "flex" : "none" },
                  bannerSlide(topBannerAnim),
                ]}
              >
                <View style={styles.topBanner}>
                  <Ionicons
                    name={
                      bannerType === "error"
                        ? "alert-circle"
                        : "checkmark-circle"
                    }
                    size={20}
                    color={bannerType === "error" ? "#DF475A" : "#10B981"}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.topBannerText}>{bannerText}</Text>
                </View>
              </Animated.View>
            </View>

            <View
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
              onLayout={(e) =>
                setImageLayout({
                  width: e.nativeEvent.layout.width,
                  height: e.nativeEvent.layout.height,
                })
              }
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

              {galleryImage ? (
                <Image
                  source={{ uri: galleryImage }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="contain"
                />
              ) : (
                isCameraActive && (
                  <CameraView
                    key={cameraKey}
                    ref={cameraRef}
                    style={StyleSheet.absoluteFill}
                    facing={facing}
                    enableTorch={enableTorch}
                    zoom={0}
                    mode="picture"
                    animateShutter={false} // no screen flash on background distance checks
                  />
                )
              )}

              {frozenFrame && !galleryImage && progressText !== null && (
                <Image
                  source={{ uri: frozenFrame }}
                  style={[
                    StyleSheet.absoluteFill,
                    facing === "front" && { transform: [{ scaleX: -1 }] },
                  ]}
                  resizeMode="cover"
                />
              )}

              {!galleryImage && (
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
              )}

              {galleryImage && cropBox && imageDisplayMetrics && (
                <>
                  <View
                    pointerEvents="none"
                    style={[
                      styles.cropMask,
                      { top: 0, left: 0, right: 0, height: cropBox.y },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      styles.cropMask,
                      {
                        top: cropBox.y + cropBox.height,
                        left: 0,
                        right: 0,
                        bottom: 0,
                      },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      styles.cropMask,
                      {
                        top: cropBox.y,
                        left: 0,
                        width: cropBox.x,
                        height: cropBox.height,
                      },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      styles.cropMask,
                      {
                        top: cropBox.y,
                        left: cropBox.x + cropBox.width,
                        right: 0,
                        height: cropBox.height,
                      },
                    ]}
                  />

                  <GestureDetector gesture={cropMoveGesture}>
                    <View
                      style={[
                        styles.cropBoxBorder,
                        {
                          left: cropBox.x,
                          top: cropBox.y,
                          width: cropBox.width,
                          height: cropBox.height,
                        },
                      ]}
                    >
                      <View style={styles.cropGridLineVertical1} />
                      <View style={styles.cropGridLineVertical2} />
                      <View style={styles.cropGridLineHorizontal1} />
                      <View style={styles.cropGridLineHorizontal2} />
                    </View>
                  </GestureDetector>

                  <GestureDetector gesture={resizeTLGesture}>
                    <View
                      style={[
                        styles.cropHandle,
                        { left: cropBox.x - 14, top: cropBox.y - 14 },
                      ]}
                    />
                  </GestureDetector>
                  <GestureDetector gesture={resizeTRGesture}>
                    <View
                      style={[
                        styles.cropHandle,
                        {
                          left: cropBox.x + cropBox.width - 14,
                          top: cropBox.y - 14,
                        },
                      ]}
                    />
                  </GestureDetector>
                  <GestureDetector gesture={resizeBLGesture}>
                    <View
                      style={[
                        styles.cropHandle,
                        {
                          left: cropBox.x - 14,
                          top: cropBox.y + cropBox.height - 14,
                        },
                      ]}
                    />
                  </GestureDetector>
                  <GestureDetector gesture={resizeBRGesture}>
                    <View
                      style={[
                        styles.cropHandle,
                        {
                          left: cropBox.x + cropBox.width - 14,
                          top: cropBox.y + cropBox.height - 14,
                        },
                      ]}
                    />
                  </GestureDetector>
                </>
              )}

              {!galleryImage && (
                <Animated.View
                  style={[
                    styles.bottomControlsWrapper,
                    { transform: [{ translateY: hazardAnim }] },
                  ]}
                >
                  {selectedHazard === "Structural" && (
                    <View style={styles.floatingDropdownContainer}>
                      {isStructureDropdownOpen && (
                        <View style={styles.floatingDropdownList}>
                          {(
                            [
                              "General",
                              "Post",
                              "Beam",
                              "Ceiling",
                              "Floor",
                              "Wall",
                            ] as StructureType[]
                          ).map((item) => {
                            const isActive = structureType === item;
                            return (
                              <TouchableOpacity
                                key={item}
                                style={[
                                  styles.floatingDropdownItem,
                                  isActive && styles.floatingDropdownItemActive,
                                ]}
                                onPress={() => {
                                  setStructureType(item);
                                  setIsStructureDropdownOpen(false);
                                }}
                                activeOpacity={0.85}
                              >
                                {isActive && (
                                  <Ionicons
                                    name="checkmark-circle"
                                    size={14}
                                    color={APP_COLOR}
                                    style={{ marginRight: 6 }}
                                  />
                                )}
                                <Text
                                  style={[
                                    styles.floatingDropdownItemText,
                                    isActive &&
                                      styles.floatingDropdownItemTextActive,
                                  ]}
                                >
                                  {item}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.floatingDropdownHeader}
                        activeOpacity={0.85}
                        onPress={() =>
                          setIsStructureDropdownOpen(!isStructureDropdownOpen)
                        }
                      >
                        <Ionicons
                          name="layers-outline"
                          size={15}
                          color="#CCCCCC"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.floatingDropdownHeaderText}>
                          Structure: {structureType}
                        </Text>
                        <Ionicons
                          name={
                            isStructureDropdownOpen
                              ? "chevron-up"
                              : "chevron-down"
                          }
                          size={16}
                          color="#9A9A9A"
                          style={{ marginLeft: 6 }}
                        />
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.hazardBarInner}>
                    <TouchableOpacity
                      style={[
                        styles.hazardPill,
                        selectedHazard === "Structural" &&
                          styles.hazardPillActive,
                      ]}
                      onPress={() => setSelectedHazard("Structural")}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name="construct-outline"
                        size={15}
                        color={
                          selectedHazard === "Structural" ? "white" : "#9A9A9A"
                        }
                      />
                      <Text
                        style={[
                          styles.hazardText,
                          selectedHazard === "Structural" &&
                            styles.hazardTextActive,
                        ]}
                      >
                        Structural
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.hazardPill,
                        selectedHazard === "Fire/Electrical" &&
                          styles.hazardPillActive,
                      ]}
                      onPress={() => setSelectedHazard("Fire/Electrical")}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name="flash-outline"
                        size={15}
                        color={
                          selectedHazard === "Fire/Electrical"
                            ? "white"
                            : "#9A9A9A"
                        }
                      />
                      <Text
                        style={[
                          styles.hazardText,
                          selectedHazard === "Fire/Electrical" &&
                            styles.hazardTextActive,
                        ]}
                      >
                        Fire/Electrical
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              )}

              {!galleryImage && (
                <Animated.View
                  pointerEvents={capturedImage && aiResult ? "auto" : "none"}
                  style={[
                    styles.resultIconFloating,
                    {
                      transform: [{ translateY: resultIconTranslateY }],
                      opacity: fadeAnim,
                    },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      hideBubble();
                      handleViewResult();
                    }}
                    style={{ alignItems: "flex-end" }}
                  >
                    <Animated.View
                      style={[styles.textBubble, { opacity: bubbleFadeAnim }]}
                    >
                      <Text style={styles.textBubbleLabel}>
                        See Results here
                      </Text>
                      <View style={styles.textBubbleArrow} />
                    </Animated.View>
                    <View style={styles.floatingDetailsButton}>
                      <MaterialCommunityIcons
                        name="text-box-search-outline"
                        size={24}
                        color="white"
                      />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}
            </View>
          </View>

          <View style={[styles.footer, galleryImage && styles.footerExpanded]}>
            {!galleryImage && (
              <TouchableOpacity
                onPress={toggleOptions}
                style={{ padding: 10, marginBottom: 5 }}
              >
                <Ionicons
                  name={isOptionsVisible ? "chevron-down" : "chevron-up"}
                  size={24}
                  color="#AAA"
                />
              </TouchableOpacity>
            )}

            <View
              style={{
                height: 30,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {cooldownActive && (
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
              )}
            </View>

            {galleryImage && (
              <>
                <View style={styles.cropInstructionContainer}>
                  <Ionicons
                    name="move-outline"
                    size={14}
                    color="#9A9A9A"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.cropInstructionText}>
                    Drag the cropper to crop image
                  </Text>
                </View>

                <View style={styles.galleryHazardSection}>
                  <View style={styles.galleryHazardCard}>
                    <Text style={styles.gallerySectionLabel}>HAZARD TYPE</Text>
                    <View style={styles.gallerySegment}>
                      <TouchableOpacity
                        style={[
                          styles.gallerySegmentPill,
                          selectedHazard === "Structural" &&
                            styles.gallerySegmentPillActive,
                        ]}
                        onPress={() => setSelectedHazard("Structural")}
                        activeOpacity={0.85}
                      >
                        <Ionicons
                          name="construct-outline"
                          size={16}
                          color={
                            selectedHazard === "Structural"
                              ? "white"
                              : "#9A9A9A"
                          }
                        />
                        <Text
                          style={[
                            styles.gallerySegmentText,
                            selectedHazard === "Structural" &&
                              styles.gallerySegmentTextActive,
                          ]}
                        >
                          Structural
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.gallerySegmentPill,
                          selectedHazard === "Fire/Electrical" &&
                            styles.gallerySegmentPillActive,
                        ]}
                        onPress={() => setSelectedHazard("Fire/Electrical")}
                        activeOpacity={0.85}
                      >
                        <Ionicons
                          name="flash-outline"
                          size={16}
                          color={
                            selectedHazard === "Fire/Electrical"
                              ? "white"
                              : "#9A9A9A"
                          }
                        />
                        <Text
                          style={[
                            styles.gallerySegmentText,
                            selectedHazard === "Fire/Electrical" &&
                              styles.gallerySegmentTextActive,
                          ]}
                        >
                          Fire/Electrical
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {selectedHazard === "Structural" && (
                      <>
                        <Text
                          style={[
                            styles.gallerySectionLabel,
                            { marginTop: 16 },
                          ]}
                        >
                          STRUCTURE DETAIL
                        </Text>
                        <View style={styles.structureChipsRow}>
                          {(
                            [
                              "General",
                              "Post",
                              "Beam",
                              "Ceiling",
                              "Floor",
                              "Wall",
                            ] as StructureType[]
                          ).map((item) => {
                            const isActive = structureType === item;
                            return (
                              <TouchableOpacity
                                key={item}
                                style={[
                                  styles.structureChip,
                                  isActive && styles.structureChipActive,
                                ]}
                                onPress={() => setStructureType(item)}
                                activeOpacity={0.85}
                              >
                                {isActive && (
                                  <Ionicons
                                    name="checkmark-circle"
                                    size={13}
                                    color={APP_COLOR}
                                    style={{ marginRight: 4 }}
                                  />
                                )}
                                <Text
                                  style={[
                                    styles.structureChipText,
                                    isActive && styles.structureChipTextActive,
                                  ]}
                                >
                                  {item}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </>
                    )}
                  </View>
                </View>
              </>
            )}

            <View style={styles.footerRow}>
              <View style={styles.footerSideItem}>
                <TouchableOpacity
                  onPress={pickFromGallery}
                  style={[
                    styles.galleryButton,
                    (isPickingImage ||
                      progressText ||
                      isProcessingCrop ||
                      cooldownActive ||
                      isCapturing ||
                      !isConnected) && {
                      opacity: 0.5,
                    },
                  ]}
                  disabled={
                    isPickingImage ||
                    isCapturing ||
                    isProcessingCrop ||
                    progressText !== null ||
                    cooldownActive ||
                    !isConnected
                  }
                >
                  <Ionicons name="images-outline" size={24} color="#CCCCCC" />
                </TouchableOpacity>
              </View>

              {galleryImage ? (
                <TouchableOpacity
                  style={[
                    styles.analyzeButton,
                    (isProcessingCrop ||
                      progressText !== null ||
                      !isConnected ||
                      (cooldownActive &&
                        !(
                          aiResult &&
                          aiResult.classification !== "Not Classified"
                        ))) && {
                      opacity: 0.6,
                    },
                  ]}
                  onPress={handleAnalyzeGalleryImage}
                  activeOpacity={0.85}
                  disabled={
                    isProcessingCrop ||
                    progressText !== null ||
                    !isConnected ||
                    (cooldownActive &&
                      !(
                        aiResult && aiResult.classification !== "Not Classified"
                      ))
                  }
                >
                  <MaterialCommunityIcons
                    name={
                      aiResult && aiResult.classification !== "Not Classified"
                        ? "text-box-check-outline"
                        : "text-box-search-outline"
                    }
                    size={18}
                    color="white"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.analyzeButtonText}>
                    {isProcessingCrop || progressText
                      ? "Analyzing..."
                      : aiResult && aiResult.classification !== "Not Classified"
                        ? "See Results"
                        : "Analyze Hazard"}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ alignItems: "center" }}>
                  {distanceStatus !== "good" &&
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
                        cooldownActive ||
                        distanceStatus !== "good" ||
                        !isConnected) && { opacity: 0.5 },
                    ]}
                    onPress={takePicture}
                    disabled={
                      isCapturing ||
                      isWiggling ||
                      cooldownActive ||
                      distanceStatus !== "good" ||
                      !isConnected
                    }
                  >
                    <View
                      style={[
                        styles.shutterInner,
                        (cooldownActive ||
                          distanceStatus !== "good" ||
                          !isConnected) && {
                          backgroundColor: "rgba(200,200,200,0.4)",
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
              )}

              <View style={styles.footerSideItem}>
                {galleryImage ? (
                  <TouchableOpacity
                    onPress={handleCancelGalleryImage}
                    style={[
                      styles.switchCameraButton,
                      (isProcessingCrop || progressText !== null) && {
                        opacity: 0.5,
                      },
                    ]}
                    disabled={isProcessingCrop || progressText !== null}
                  >
                    <MaterialCommunityIcons
                      name="camera-retake-outline"
                      size={24}
                      color={APP_COLOR}
                    />
                  </TouchableOpacity>
                ) : (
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
                )}
              </View>
            </View>
          </View>
        </SafeAreaView>

        <SingleScanCaptured
          visible={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
        />

        <SingleScanInfo
          visible={showInfoModal}
          onClose={() => setShowInfoModal(false)}
        />

        <FileStoragePermission
          visible={showFileStoragePermission}
          onAllow={() => {
            setShowFileStoragePermission(false);
            setTimeout(async () => {
              await AsyncStorage.setItem("fileStoragePermissionAsked", "true");
              await pickFromGallery();
            }, 500);
          }}
          onDeny={async () => {
            setShowFileStoragePermission(false);
            await AsyncStorage.removeItem("fileStoragePermissionAsked");
          }}
        />

        <PhotoAccessAlertModal
          visible={showPermissionAlert}
          onClose={() => setShowPermissionAlert(false)}
        />

        <CameraWiggleModal
          visible={
            isWiggling &&
            !galleryImage &&
            progressText === null &&
            !showExitWarning &&
            !showInfoModal
          }
        />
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
  backButtonSimple: { padding: 10, backgroundColor: "white", borderRadius: 5 },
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
  headerTitleContainer: { alignItems: "center", marginRight: -25 },
  headerTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Gabarito",
  },
  headerRight: { flexDirection: "row", alignItems: "center" },
  headerIcon: { padding: 5 },
  middleContainer: {
    flex: 1,
    position: "relative",
    backgroundColor: "black",
    zIndex: 5,
    overflow: "hidden",
  },
  bannerStack: {
    position: "absolute",
    top: 10,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 8,
    zIndex: 55,
  },
  stackedBanner: {
    width: "92%", // fixed width so text is measured correctly on every device
    alignItems: "center",
  },
  distanceBanner: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(16, 185, 129, 0.95)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    minHeight: 40,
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
    top: 10,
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
  topBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  topBannerText: {
    color: "#333",
    fontWeight: "600",
    fontSize: 14,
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
    transform: [{ translateY: -20 }],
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

  bottomControlsWrapper: {
    position: "absolute",
    bottom: 20,
    left: 15,
    right: 15,
    zIndex: 20,
  },
  resultIconFloating: {
    position: "absolute",
    bottom: 80,
    right: 15,
    zIndex: 30,
    alignItems: "center",
  },
  textBubble: {
    backgroundColor: "white",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    paddingBottom: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  textBubbleLabel: { color: APP_COLOR, fontWeight: "bold", fontSize: 12 },
  textBubbleArrow: {
    position: "absolute",
    bottom: -6,
    right: 22,
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "white",
  },
  floatingDetailsButton: {
    backgroundColor: APP_COLOR,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 2,
    borderColor: "white",
  },
  submitBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#10B981",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "white",
  },

  floatingDropdownContainer: { marginBottom: 10, alignItems: "center" },
  floatingDropdownList: {
    backgroundColor: "rgba(20,20,20,0.92)",
    borderRadius: 16,
    marginBottom: 8,
    width: 160,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    overflow: "hidden",
  },
  floatingDropdownItem: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  floatingDropdownItemActive: { backgroundColor: "rgba(222, 74, 91, 0.18)" },
  floatingDropdownItemText: {
    fontSize: 14,
    color: "#CCCCCC",
    fontWeight: "500",
  },
  floatingDropdownItemTextActive: { color: APP_COLOR, fontWeight: "bold" },
  floatingDropdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20,20,20,0.85)",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  floatingDropdownHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#EEEEEE",
  },

  hazardBarInner: {
    backgroundColor: "rgba(20,20,20,0.75)",
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  hazardPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  hazardPillActive: { backgroundColor: APP_COLOR },
  hazardText: {
    color: "#CCCCCC",
    fontWeight: "600",
    fontSize: 13,
    marginLeft: 6,
  },
  hazardTextActive: { color: "white", fontWeight: "700" },

  cropMask: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 15,
  },
  cropBoxBorder: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "white",
    zIndex: 16,
  },
  cropGridLineVertical1: {
    position: "absolute",
    left: "33.33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineVertical2: {
    position: "absolute",
    left: "66.66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineHorizontal1: {
    position: "absolute",
    top: "33.33%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropGridLineHorizontal2: {
    position: "absolute",
    top: "66.66%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  cropHandle: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: APP_COLOR,
    zIndex: 17,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
  },

  footer: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 30,
    paddingTop: 5,
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 30,
  },
  footerExpanded: { paddingTop: 16 },

  galleryHazardSection: {
    width: "100%",
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  galleryHazardCard: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  gallerySectionLabel: {
    color: "#8A8A8A",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  gallerySegment: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 16,
    padding: 4,
  },
  gallerySegmentPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  gallerySegmentPillActive: {
    backgroundColor: APP_COLOR,
    elevation: 3,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
  },
  gallerySegmentText: {
    color: "#9A9A9A",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 6,
  },
  gallerySegmentTextActive: { color: "white", fontWeight: "700" },
  structureChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  structureChip: {
    width: "31%",
    flexDirection: "row",
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  structureChipActive: {
    backgroundColor: "rgba(222, 74, 91, 0.18)",
    borderColor: APP_COLOR,
  },
  structureChipText: { fontSize: 13, color: "#CCCCCC", fontWeight: "500" },
  structureChipTextActive: { color: APP_COLOR, fontWeight: "bold" },
  cropInstructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  cropInstructionText: { color: "#9A9A9A", fontSize: 12, fontWeight: "500" },

  footerRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 30,
    marginTop: 10,
  },
  footerSideItem: { flex: 1, alignItems: "center", justifyContent: "center" },

  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 30,
  },
  switchCameraButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(222, 74, 91, 0.12)",
    borderWidth: 1,
    borderColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
  },
  analyzeButton: {
    flexDirection: "row",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  analyzeButtonText: { color: "white", fontWeight: "700", fontSize: 14 },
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
    marginLeft: 30,
  },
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
    marginBottom: 4,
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
  cooldownLabelText: { color: "#DF475A", fontSize: 20, fontWeight: "800" },
});
