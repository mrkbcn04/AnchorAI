import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  DeviceEventEmitter,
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

import CameraWiggleModal from "../../components/CameraWiggleModal";
import ScanProgressModal from "../../components/ScanProgressModal";
import UserContributionBackWarning from "../../components/UserContributionBackWarning";
import UserContributionGallery from "../../components/UserContributionGallery";
import UserContributionInfo from "../../components/UserContributionInfo";
import UserContributionInvalidBatch from "../../components/UserContributionInvalidBatch";
import UserContributionLimitReach from "../../components/UserContributionLimitReach";
import UserContributionRecap from "../../components/UserContributionRecap";
import UserContributionSuccess from "../../components/UserContributionSuccess";
import UserContributionUploadError from "../../components/UserContributionUploadError";
import UserContributionWeeklyLimit from "../../components/UserContributionWeeklyLimit";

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

const NODE_API_URL = process.env.EXPO_PUBLIC_MB;
const API_URL = `${NODE_API_URL}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const DEPTH_API_URL = process.env.EXPO_PUBLIC_SS;

const getDepthBaseUrl = (hazard: string) => {
  const contribUrl =
    hazard === "Structural"
      ? process.env.EXPO_PUBLIC_UCS || ""
      : process.env.EXPO_PUBLIC_UCE || "";
  const root = contribUrl
    .replace(/\/predict\/[^/]*\/?$/, "")
    .replace(/\/+$/, "");
  return root || DEPTH_API_URL || "";
};

const APP_COLOR = "#DF475A";
const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SCANNER_SIZE = SCREEN_WIDTH * 0.75;
const BORDER_LENGTH = 40;
const BORDER_THICKNESS = 4;
const MAX_PHOTOS = 50;

type HazardType = "Structural" | "Fire/Electrical";
type StructureType = "Post" | "Beam" | "Ceiling" | "Floor" | "Wall" | "Default";

export interface ContributionPhoto {
  uri: string;
  cloudinaryUrl?: string;
  base64?: string;
  originalUri?: string;
  originalBase64?: string;
  hazardType: HazardType;
  structureType?: StructureType;
  analysisStatus: "pending" | "valid" | "invalid";
  cooldownUntil?: number;
}

const getRejectionReason = (aiData: any): string | null => {
  const isNotClassified = (value?: string) => {
    const normalized = (value || "").trim().toLowerCase();
    return (
      normalized.startsWith("not classified-") ||
      normalized.startsWith("not classified_") ||
      normalized === "not classified"
    );
  };

  if (aiData?.detailed_photo_analysis) {
    for (const photo of aiData.detailed_photo_analysis) {
      if (
        isNotClassified(photo.prediction) ||
        isNotClassified(photo.condition)
      ) {
        return "Invalid Photo";
      }
    }
  }

  if (isNotClassified(aiData?.overall_status)) {
    return "Invalid Photo";
  }

  return null;
};

export default function UserContribution() {
  const router = useRouter();
  const navigation = useNavigation();
  const [permission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { user } = useUser();

  const [isConnected, setIsConnected] = useState(true);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [enableTorch, setEnableTorch] = useState(false);
  const [selectedHazard, setSelectedHazard] =
    useState<HazardType>("Structural");

  const [structureType, setStructureType] = useState<StructureType>("Default");
  const [isStructureDropdownOpen, setIsStructureDropdownOpen] = useState(false);

  const [photos, setPhotos] = useState<ContributionPhoto[]>([]);
  const [isOptionsVisible, setIsOptionsVisible] = useState(true);

  const [isCapturing, setIsCapturing] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "loading" | "success">(
    "idle",
  );
  const [progressText, setProgressText] = useState("");

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showBackWarningModal, setShowBackWarningModal] = useState(false);

  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showInvalidBatchModal, setShowInvalidBatchModal] = useState(false);
  const [showLimitReachModal, setShowLimitReachModal] = useState(false);
  const [showWeeklyLimitModal, setShowWeeklyLimitModal] = useState(false);
  const [weeklyLimitMessage, setWeeklyLimitMessage] = useState("");
  const [showUploadErrorModal, setShowUploadErrorModal] = useState(false);
  const [uploadErrorMessage, setUploadErrorMessage] = useState("");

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

  const BANNER_TOP = 14;
  const BANNER_GAP = 8;
  const BANNER_EXIT_MS = 320;
  const [distanceBannerHeight, setDistanceBannerHeight] = useState(34);
  const isDistanceShownRef = useRef(false);
  const isResultBannerVisibleRef = useRef(false);

  useEffect(() => {
    if (scanStatus === "idle") setFrozenFrame(null);
  }, [scanStatus]);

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
  const topBannerAnim = useRef(new Animated.Value(-100)).current;
  const hazardAnim = useRef(new Animated.Value(0)).current;
  const bannerTimerRef = useRef<any>(null);
  const bubbleFadeAnim = useRef(new Animated.Value(0)).current;
  const bubbleTimerRef = useRef<any>(null);

  const [isWiggling, setIsWiggling] = useState(false);
  const wiggleStartRef = useRef<number | null>(null);

  const isProcessing = isCapturing || scanStatus !== "idle";
  const isProcessingRef = useRef(false);
  isProcessingRef.current = isProcessing;

  const [accountId, setAccountId] = useState<string | null>(null);
  const [existingPhotoCount, setExistingPhotoCount] = useState(0);
  const [weeklyPhotoCount, setWeeklyPhotoCount] = useState(0);

  const [isCheckingLimit, setIsCheckingLimit] = useState(true);

  const totalWeeklyPhotos = photos.length + weeklyPhotoCount;
  const isWeeklyLimitReached = totalWeeklyPhotos >= MAX_PHOTOS;

  const measureDistance = async (
    photoUri: string,
  ): Promise<"good" | "bad" | "unsure" | null> => {
    const depthBaseUrl = getDepthBaseUrl(selectedHazard);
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
    scanStatus,
    isWiggling,
    showGalleryModal,
    showRecapModal,
    showInfoModal,
    showBackWarningModal,
    isResultBannerVisible: isResultBannerVisibleRef.current,
    distanceStatus,
  });
  useEffect(() => {
    stateRefs.current = {
      isConnected,
      isCameraActive,
      isCapturing,
      scanStatus,
      isWiggling,
      showGalleryModal,
      showRecapModal,
      showInfoModal,
      showBackWarningModal,
      isResultBannerVisible: isResultBannerVisibleRef.current,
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
        scanStatus,
        isWiggling,
        showGalleryModal,
        showRecapModal,
        showInfoModal,
        showBackWarningModal,
        isResultBannerVisible,
        distanceStatus,
      } = stateRefs.current;

      const isAppProcessing = isCapturing || scanStatus !== "idle";

      const shouldCheck =
        isConnected &&
        isCameraActive &&
        !isAppProcessing &&
        !isWiggling &&
        !showGalleryModal &&
        !showRecapModal &&
        !showInfoModal &&
        !showBackWarningModal &&
        !isResultBannerVisible; // Force hide distance banner when result banner displays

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

  const shouldShowDistanceBanner =
    distanceStatus !== "idle" &&
    !isProcessing &&
    !isWiggling &&
    isCameraActive &&
    !showGalleryModal &&
    !showRecapModal &&
    !showInfoModal &&
    !showBackWarningModal &&
    !isResultBannerVisibleRef.current;

  isDistanceShownRef.current = shouldShowDistanceBanner;
  const stackedBannerTop = BANNER_TOP + distanceBannerHeight + BANNER_GAP;

  useEffect(() => {
    Animated.timing(distanceBannerAnim, {
      toValue: shouldShowDistanceBanner ? BANNER_TOP : -100,
      duration: BANNER_EXIT_MS,
      easing: shouldShowDistanceBanner
        ? Easing.out(Easing.back(1.2))
        : Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [shouldShowDistanceBanner]);

  useEffect(() => {
    if (!isResultBannerVisibleRef.current) return;
    Animated.timing(topBannerAnim, {
      toValue: shouldShowDistanceBanner ? stackedBannerTop : BANNER_TOP,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [shouldShowDistanceBanner, stackedBannerTop]);

  // --- SLOW CONNECTION TOAST (distance check taking too long) ---
  const SLOW_CHECK_TOAST_DELAY_MS = 10000;
  const slowToastTranslateY = useRef(new Animated.Value(-100)).current;
  const [slowToastMounted, setSlowToastMounted] = useState(false);

  // True while "Checking Distance..." is showing and no banner has appeared yet
  const isStillCheckingDistance =
    isConnected &&
    distanceStatus === "idle" &&
    isCameraActive &&
    !isProcessing &&
    !isWiggling &&
    !showGalleryModal &&
    !showRecapModal &&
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

  const resolveAccountAndContributions = useCallback(async () => {
    setIsCheckingLimit(true);
    try {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || null;

      if (!finalEmail) return;

      const accountRes = await fetch(
        `${API_URL}/accounts/by-email?email=${encodeURIComponent(finalEmail)}`,
        { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
      );
      const accountData = await accountRes.json();

      if (accountData.success && accountData.data?._id) {
        const resolvedAccountId = accountData.data._id;
        setAccountId(resolvedAccountId);

        const contribRes = await fetch(
          `${API_URL}/contributions?accountId=${resolvedAccountId}`,
          { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
        );

        if (!contribRes.ok) return;

        const contribData = await contribRes.json();
        if (contribData.success) {
          const allContributions = contribData.data;
          setExistingPhotoCount(allContributions.length);

          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

          const weeklyPhotos = allContributions.filter((item: any) => {
            const itemDateStr = item.createdAt || item.date || item.updatedAt;
            if (!itemDateStr) return false;
            return new Date(itemDateStr) >= oneWeekAgo;
          });

          const totalDbImagesThisWeek = weeklyPhotos.reduce(
            (acc: number, item: any) => {
              return (
                acc +
                (item.images?.length || 0) +
                (item.approved_classifications?.length || 0)
              );
            },
            0,
          );

          setWeeklyPhotoCount(totalDbImagesThisWeek);
        }
      }
    } catch (error) {
      console.error("Failed to resolve account details:", error);
    } finally {
      setIsCheckingLimit(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      resolveAccountAndContributions();

      Accelerometer.setUpdateInterval(250);
      let lastX = 0;
      let lastY = 0;
      let lastZ = 0;
      const SHAKE_THRESHOLD = 0.1;

      const subscription = Accelerometer.addListener(({ x, y, z }) => {
        if (isProcessingRef.current) {
          wiggleStartRef.current = null;
          setIsWiggling(false);
          lastX = x;
          lastY = y;
          lastZ = z;
          return;
        }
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
        setDistanceStatus("idle");
        wiggleStartRef.current = null;
      };
    }, [resolveAccountAndContributions]),
  );

  const [bannerConfig, setBannerConfig] = useState({
    type: "success",
    text: "Valid Photo Identified",
  });

  const submitButtonPosAnim = hazardAnim.interpolate({
    inputRange: [0, 150],
    outputRange: [0, 60],
  });

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      "UPDATE_CONTRIBUTION_PHOTOS",
      (updatedPhotos) => {
        setPhotos(updatedPhotos);
      },
    );
    const refreshSubscription = DeviceEventEmitter.addListener(
      "REFRESH_DB_LIMITS",
      () => {
        resolveAccountAndContributions();
      },
    );

    return () => {
      subscription.remove();
      refreshSubscription.remove();
    };
  }, [resolveAccountAndContributions]);

  useFocusEffect(
    useCallback(() => {
      setIsCameraActive(true);
      return () => {
        setIsCameraActive(false);
        setEnableTorch(false);
      };
    }, []),
  );

  useEffect(() => {
    if (selectedHazard !== "Structural") {
      setIsStructureDropdownOpen(false);
    }
  }, [selectedHazard]);

  const toggleCameraFacing = () =>
    setFacing((current) => (current === "back" ? "front" : "back"));
  const toggleTorch = () => setEnableTorch((prev) => !prev);

  const toggleOptions = () => {
    const toValue = isOptionsVisible ? 150 : 0;
    Animated.timing(hazardAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
    setIsOptionsVisible(!isOptionsVisible);
  };

  const showBanner = (type: "success" | "error", text: string) => {
    setBannerConfig({ type, text });
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);

    isResultBannerVisibleRef.current = true;

    Animated.timing(topBannerAnim, {
      toValue: isDistanceShownRef.current ? stackedBannerTop : BANNER_TOP,
      duration: 500,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();

    const displayTime = type === "error" ? 4500 : 3000;

    bannerTimerRef.current = setTimeout(() => {
      isResultBannerVisibleRef.current = false;
      lastDistanceStatusRef.current = "idle";
      setDistanceStatus("idle");

      Animated.timing(topBannerAnim, {
        toValue: -100,
        duration: BANNER_EXIT_MS,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start();
    }, displayTime);
  };

  const showBubble = () => {
    bubbleFadeAnim.setValue(1);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      Animated.timing(bubbleFadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 3500);
  };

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

  const takePicture = async () => {
    if (
      cameraRef.current &&
      !isCapturing &&
      scanStatus === "idle" &&
      distanceStatus === "good" &&
      isConnected
    ) {
      if (isCheckingLimit) {
        showBanner("error", "Validating account status, please wait...");
        return;
      }

      if (isWeeklyLimitReached) {
        setWeeklyLimitMessage(
          `You have reached the weekly limit of ${MAX_PHOTOS} photos.`,
        );
        setShowWeeklyLimitModal(true);
        return;
      }

      if (photos.length >= MAX_PHOTOS) {
        setShowLimitReachModal(true);
        return;
      }

      lastDistanceStatusRef.current = "idle";
      setDistanceStatus("idle");
      setIsCapturing(true);
      setScanStatus("loading");
      setFrozenFrame(null);

      try {
        setProgressText("Capturing photo...");
        const photo = await cameraRef.current.takePictureAsync({
          quality: 1,
          skipProcessing: true,
          mirror: false,
        });

        if (!photo || !photo.width || !photo.height) {
          throw new Error("Invalid photo object returned from camera");
        }

        setFrozenFrame(photo.uri);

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

        setProgressText("Formatting image...");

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

        const { uploadedUrl, croppedUri } = await (async () => {
          const croppedPhoto = await ImageManipulator.manipulateAsync(
            photo.uri,
            [{ crop: { originX, originY, width: cropSize, height: cropSize } }],
            {
              compress: 0.6,
              format: ImageManipulator.SaveFormat.JPEG,
            },
          );

          const base64Str = await FileSystem.readAsStringAsync(
            croppedPhoto.uri,
            {
              encoding: "base64",
            },
          );

          setProgressText("Uploading to AnchorAI...");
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
                image_base64: `data:image/jpeg;base64,${base64Str}`,
              }),
            },
            "Upload Server",
          );

          if (!uploadData.image_url) throw new Error("UPLOAD_FAILED");

          return {
            uploadedUrl: uploadData.image_url,
            croppedUri: croppedPhoto.uri,
          };
        })();

        setProgressText("Analyzing image...");
        const spaceUrl =
          selectedHazard === "Structural"
            ? process.env.EXPO_PUBLIC_UCS || ""
            : process.env.EXPO_PUBLIC_UCE || "";

        const aiData = await fetchWithSafeJson(
          spaceUrl,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              photos: [
                {
                  image_url: uploadedUrl,
                },
              ],
            }),
          },
          "AI Server",
        );

        const rejectionReason = getRejectionReason(aiData);

        if (rejectionReason) {
          setScanStatus("idle");
          showBanner("error", `Rejected: ${rejectionReason}`);
          setIsCapturing(false);
          return;
        }

        setScanStatus("idle");

        const newPhoto: ContributionPhoto = {
          uri: croppedUri,
          cloudinaryUrl: uploadedUrl,
          base64: uploadedUrl,
          originalUri: croppedUri,
          originalBase64: uploadedUrl,
          hazardType: selectedHazard,
          structureType:
            selectedHazard === "Structural" ? structureType : undefined,
          analysisStatus: "valid",
        };

        setPhotos((prev) => [...prev, newPhoto]);
        showBanner("success", "Valid Photo Identified");
        showBubble();
      } catch (error: any) {
        console.error("Capture/Validation failed:", error);
        setScanStatus("idle");

        if (error.message === "UPLOAD_FAILED") {
          showBanner("error", "Image upload failed. Please try again.");
        } else {
          showBanner("error", error.message || "Validation failed.");
        }
      } finally {
        setIsCapturing(false);
      }
    }
  };

  const handleOpenRecap = () => {
    const hasInvalidOrPending = photos.some(
      (p) => p.analysisStatus !== "valid" || !(p.cloudinaryUrl || p.base64),
    );
    if (hasInvalidOrPending) {
      setShowInvalidBatchModal(true);
      return;
    }
    setShowRecapModal(true);
  };

  const handleSubmit = async () => {
    setShowRecapModal(false);
    if (photos.length === 0) return;

    const hasInvalidOrPending = photos.some(
      (p) => p.analysisStatus !== "valid" || !(p.cloudinaryUrl || p.base64),
    );
    if (hasInvalidOrPending) {
      setShowInvalidBatchModal(true);
      return;
    }

    setScanStatus("loading");
    setProgressText("Uploading contributions...");
    setFrozenFrame(null);
    await freezeCurrentFrame();

    try {
      const clerkEmail = user?.primaryEmailAddress?.emailAddress;
      const cachedEmail = await AsyncStorage.getItem("userEmail");
      const finalEmail = clerkEmail || cachedEmail || "Unknown";

      const category = photos[0].hazardType;

      const imagesPayload = photos.map((p) => {
        const cleanUrl = p.cloudinaryUrl || p.base64 || p.originalBase64 || "";
        if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
          return cleanUrl;
        }
        return cleanUrl.startsWith("data:image")
          ? cleanUrl
          : `data:image/jpeg;base64,${cleanUrl}`;
      });

      const response = await fetch(`${API_URL}/contributions/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId: accountId,
          email: finalEmail,
          title: `Hazard Report: ${category}`,
          description: `User batch submitted ${photos.length} photos.`,
          category: category,
          location: "Location Default",
          images: imagesPayload,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        let errData;
        try {
          errData = JSON.parse(errText);
        } catch (e) {
          if (
            errText.includes("504") ||
            errText.includes("503") ||
            errText.includes("Timeout")
          ) {
            throw new Error(
              "Server Timeout: The batch is too large or the network is slow. Please try fewer photos.",
            );
          }
          throw new Error(
            "Server Error: The backend returned an invalid HTML response. Please try again.",
          );
        }

        if (errData && errData.code === "WEEKLY_LIMIT") {
          setScanStatus("idle");
          setWeeklyLimitMessage(errData.error || "Limit reached.");
          setShowWeeklyLimitModal(true);
          return;
        }

        throw new Error(
          errData && errData.error ? errData.error : "Upload failed",
        );
      }

      setScanStatus("idle");
      setPhotos([]);
      DeviceEventEmitter.emit("UPDATE_CONTRIBUTION_PHOTOS", []);

      resolveAccountAndContributions();
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error("Submit Error:", error);
      setScanStatus("idle");
      setUploadErrorMessage(error.message || "Failed to upload.");
      setShowUploadErrorModal(true);
    }
  };

  const openGallery = withPreventDoubleTap(() => {
    setShowGalleryModal(true);
  });

  if (!permission || !permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ color: "white" }}>Camera permission required.</Text>
      </View>
    );
  }

  const lastPhoto = photos.length > 0 ? photos[photos.length - 1].uri : null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="black" />

        <ScanProgressModal
          visible={scanStatus !== "idle"}
          progressText={progressText || "Processing..."}
          mode="contribution"
          onCancel={() => setScanStatus("idle")}
        />

        <CameraWiggleModal
          visible={
            isWiggling &&
            !isProcessing &&
            !showBackWarningModal &&
            !showGalleryModal &&
            !showInfoModal &&
            !showRecapModal &&
            !showSuccessModal &&
            !showUploadErrorModal &&
            !showInvalidBatchModal &&
            !showLimitReachModal &&
            !showWeeklyLimitModal
          }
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
              onPress={() => setShowBackWarningModal(true)}
              style={styles.headerIcon}
            >
              <Ionicons name="close" size={28} color="white" />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Contribute Data</Text>
              <Text style={styles.headerSubtitle}>
                {isCheckingLimit
                  ? "Checking limit..."
                  : `${totalWeeklyPhotos}/${MAX_PHOTOS} Weekly Limit`}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity onPress={toggleTorch} style={styles.headerIcon}>
                <MaterialCommunityIcons
                  name={enableTorch ? "flash" : "flash-off"}
                  size={24}
                  color={enableTorch ? APP_COLOR : "white"}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowInfoModal(true)}
                style={[styles.headerIcon, { marginRight: 1, paddingLeft: 15 }]}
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

            <Animated.View
              pointerEvents="none"
              style={[
                styles.distanceBannerContainer,
                { transform: [{ translateY: distanceBannerAnim }] },
              ]}
            >
              <View
                onLayout={(e) =>
                  setDistanceBannerHeight(e.nativeEvent.layout.height)
                }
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
              style={[
                styles.topBannerContainer,
                { transform: [{ translateY: topBannerAnim }] },
              ]}
            >
              <View
                style={[
                  styles.topBanner,
                  bannerConfig.type === "error" && {
                    backgroundColor: "#FFE4E6",
                  },
                ]}
              >
                <Ionicons
                  name={
                    bannerConfig.type === "success"
                      ? "checkmark-circle"
                      : "alert-circle"
                  }
                  size={20}
                  color={
                    bannerConfig.type === "success" ? "#10B981" : "#EF4444"
                  }
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.topBannerText,
                    bannerConfig.type === "error" && { color: "#9F1239" },
                  ]}
                >
                  {bannerConfig.text}
                </Text>
              </View>
            </Animated.View>

            <View
              style={{
                flex: 1,
                position: "relative",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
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
              {frozenFrame && scanStatus !== "idle" && (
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
                        {[
                          "Post",
                          "Beam",
                          "Ceiling",
                          "Floor",
                          "Wall",
                          "None",
                        ].map((item) => {
                          const isActive = structureType === item;
                          return (
                            <TouchableOpacity
                              key={item}
                              style={[
                                styles.floatingDropdownItem,
                                isActive && styles.floatingDropdownItemActive,
                              ]}
                              onPress={() => {
                                setStructureType(item as StructureType);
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

              {photos.length > 0 && (
                <Animated.View
                  style={[
                    styles.animatedResultWrapper,
                    { transform: [{ translateY: submitButtonPosAnim }] },
                  ]}
                >
                  <Animated.View
                    style={[styles.textBubble, { opacity: bubbleFadeAnim }]}
                  >
                    <Text style={styles.textBubbleLabel}>
                      Click here to submit
                    </Text>
                    <View style={styles.textBubbleArrow} />
                  </Animated.View>
                  <TouchableOpacity
                    style={styles.floatingDetailsButton}
                    onPress={handleOpenRecap}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="cloud-upload-outline"
                      size={26}
                      color="white"
                    />
                    <View style={styles.submitBadge}>
                      <Ionicons name="checkmark" size={12} color="white" />
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}
            </View>
          </View>

          <View style={styles.footer}>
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
            <View style={styles.footerRow}>
              <View style={styles.footerSideItem}>
                <TouchableOpacity
                  onPress={openGallery}
                  style={[
                    styles.albumButton,
                    (isCapturing || isWiggling || !isConnected) && {
                      opacity: 0.5,
                    },
                  ]}
                  disabled={isCapturing || isWiggling || !isConnected}
                  activeOpacity={0.7}
                >
                  {lastPhoto ? (
                    <>
                      <Image
                        source={{ uri: lastPhoto }}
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
                {distanceStatus !== "good" &&
                  !isCheckingLimit &&
                  isConnected &&
                  !isWeeklyLimitReached && (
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
                      isWeeklyLimitReached ||
                      isCheckingLimit ||
                      distanceStatus !== "good" ||
                      !isConnected) && { opacity: 0.5 },
                  ]}
                  onPress={takePicture}
                  disabled={
                    isCapturing ||
                    isWiggling ||
                    isCheckingLimit ||
                    isWeeklyLimitReached ||
                    distanceStatus !== "good" ||
                    !isConnected
                  }
                >
                  <View
                    style={[
                      styles.shutterInner,
                      (isWeeklyLimitReached ||
                        isCheckingLimit ||
                        distanceStatus !== "good" ||
                        !isConnected) && {
                        backgroundColor: "rgba(200,200,200,0.4)",
                      },
                    ]}
                  />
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

        <UserContributionSuccess
          visible={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
        />
        <UserContributionRecap
          visible={showRecapModal}
          photos={photos}
          onClose={() => setShowRecapModal(false)}
          onSubmit={handleSubmit}
        />
        <UserContributionInfo
          visible={showInfoModal}
          onClose={() => setShowInfoModal(false)}
        />
        <UserContributionBackWarning
          visible={showBackWarningModal}
          onClose={() => setShowBackWarningModal(false)}
          onConfirm={withPreventDoubleTap(() => {
            setShowBackWarningModal(false);
            router.back();
          })}
        />

        <UserContributionLimitReach
          visible={showLimitReachModal}
          onClose={() => setShowLimitReachModal(false)}
          maxPhotos={MAX_PHOTOS}
        />
        <UserContributionWeeklyLimit
          visible={showWeeklyLimitModal}
          onClose={() => setShowWeeklyLimitModal(false)}
          message={weeklyLimitMessage}
        />
        <UserContributionUploadError
          visible={showUploadErrorModal}
          onClose={() => setShowUploadErrorModal(false)}
          message={uploadErrorMessage}
        />

        <UserContributionInvalidBatch
          visible={showInvalidBatchModal}
          onClose={() => setShowInvalidBatchModal(false)}
          onOpenGallery={() => {
            setShowInvalidBatchModal(false);
            openGallery();
          }}
        />

        <UserContributionGallery
          visible={showGalleryModal}
          photos={photos}
          accountId={accountId}
          dbWeeklyCount={weeklyPhotoCount}
          onClose={() => setShowGalleryModal(false)}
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
  headerTitle: { color: "white", fontSize: 16, fontWeight: "700" },
  headerSubtitle: { color: "#AAA", fontSize: 12, marginTop: 2 },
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
    zIndex: 55,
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
  topBannerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 50,
  },
  topBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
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
  animatedResultWrapper: {
    position: "absolute",
    bottom: 110,
    right: 15,
    zIndex: 50,
    alignItems: "center",
  },
  textBubble: {
    backgroundColor: "white",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    top: 20,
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
    left: "50%",
    marginLeft: 48,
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
    marginLeft: 100,
    top: 30,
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
  footer: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 50,
    paddingTop: 5,
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 30,
  },
  footerRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 40,
    marginTop: 16, // reserved room for the "Checking Distance..." label so nothing shifts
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
});
