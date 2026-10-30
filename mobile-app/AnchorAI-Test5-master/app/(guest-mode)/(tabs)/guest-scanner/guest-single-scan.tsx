import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Svg, { Circle } from "react-native-svg";
import ScanProgressModal from "../../../components/ScanProgressModal";
import SingleScanCaptured from "../../../components/SingleScanCaptured";
import SingleScanBackWarning from "../../../components/SingleScanBackWarning";
import SingleScanInfo from "../../../components/SingleScanInfo";

const APP_COLOR = "#DF475A";
const { width: SCREEN_WIDTH } = Dimensions.get("window");

const SCANNER_SIZE = SCREEN_WIDTH * 0.75;
const BORDER_LENGTH = 40;
const BORDER_THICKNESS = 4;

const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const API_BASE_URL = process.env.EXPO_PUBLIC_SS; // ✅ FIX: Updated from EXPO_PUBLIC_MB to EXPO_PUBLIC_SS to target the AI Server

const CUSTOM_TAB_BAR_STYLE = {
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
  display: "flex",
};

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
};

const SHUTTER_SIZE = 76;
const COOLDOWN_RADIUS = 34;
const COOLDOWN_CIRCUMFERENCE = 2 * Math.PI * COOLDOWN_RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// --- SAME CLASSIFICATION LOGIC AS single-scan.tsx ---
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
    return "No hazard indentified";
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

export default function GuestSingleScan() {
  const router = useRouter();
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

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

  const [zoom, setZoom] = useState(0);
  const startZoomRef = useRef(0);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [cameraKey, setCameraKey] = useState(0);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const hazardAnim = useRef(new Animated.Value(0)).current;
  const bubbleFadeAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;
  const topBannerAnim = useRef(new Animated.Value(-100)).current;

  const bubbleTimerRef = useRef<any>(null);
  const bannerTimerRef = useRef<any>(null);
  const [bannerType, setBannerType] = useState<"success" | "error">("success");

  const resultIconHazardOffset = hazardAnim.interpolate({
    inputRange: [0, 150],
    outputRange: [0, 65],
    extrapolate: "clamp",
  });
  const resultIconTranslateY = Animated.add(slideAnim, resultIconHazardOffset);

  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(15);
  const cooldownAnim = useRef(new Animated.Value(0)).current;
  const cooldownIntervalRef = useRef<any>(null);
  const cooldownEndTimeRef = useRef<number | null>(null);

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

  const pinchGesture = Gesture.Pinch()
    .runOnJS(true)
    .onStart(() => {
      startZoomRef.current = zoom;
    })
    .onUpdate((event) => {
      const velocity = event.scale - 1;
      let newZoom = startZoomRef.current + velocity;
      if (newZoom < 0) newZoom = 0;
      if (newZoom > 1) newZoom = 1;
      setZoom(newZoom);
    });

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
      setZoom(0);

      if (
        cooldownEndTimeRef.current &&
        Date.now() < cooldownEndTimeRef.current
      ) {
        const remainingMs = cooldownEndTimeRef.current - Date.now();
        const remainingSec = Math.ceil(remainingMs / 1000);
        const progress = (15000 - remainingMs) / 15000;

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
        cooldownEndTimeRef.current = null;
        setCooldownActive(false);
        setCooldownSeconds(15);
        cooldownAnim.setValue(0);
        if (cooldownIntervalRef.current)
          clearInterval(cooldownIntervalRef.current);
      }

      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);

      slideAnim.setValue(100);
      fadeAnim.setValue(0);
      bubbleFadeAnim.setValue(0);
      topBannerAnim.setValue(-100);

      const parent = navigation.getParent();
      parent?.setOptions({ tabBarStyle: { display: "none" } });
      return () => {
        backSubscription.remove();
        setIsCameraActive(false);
        setEnableTorch(false);
        parent?.setOptions({ tabBarStyle: CUSTOM_TAB_BAR_STYLE });
      };
    }, [navigation]),
  );

  useEffect(() => {
    if (selectedHazard !== "Structural") setIsStructureDropdownOpen(false);
    if (capturedImage) {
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
    Animated.timing(hazardAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();
    setIsOptionsVisible(!isOptionsVisible);
  };

  const handleViewResult = () => {
    if (capturedImage && aiResult) {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      Animated.timing(bubbleFadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();

      setEnableTorch(false);
      // ✅ FIXED: Explicitly route to absolute guest results path
      router.push({
        pathname:
          "/(guest-mode)/(tabs)/guest-scanner/guest-single-scan-results",
        params: {
          uri: capturedImage,
          type: selectedHazard,
          classification: aiResult.label,
          condition: aiResult.classification,
          definition: aiResult.definition,
          causes: aiResult.causes,
          effects: aiResult.effects,
          action: aiResult.action,
        },
      });
    }
  };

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

  const startCooldown = () => {
    if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current);
    const DURATION = 15000;
    cooldownEndTimeRef.current = Date.now() + DURATION;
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

  const takePicture = async () => {
    hideBubble(0);
    if (cameraRef.current && !isCapturing && !progressText) {
      setIsCapturing(true);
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
        });

        setProgressText("Formatting image...");
        await new Promise((resolve) => setTimeout(resolve, 100));

        if (!photo) {
          setIsCapturing(false);
          return;
        }

        // ✅ FIXED: Prevents the Android crash by falling back to Screen Width if undefined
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
            { resize: { width: 224, height: 224 } },
          ],
          {
            compress: 1,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          },
        );

        setCapturedImage(croppedPhoto.uri);

        setProgressText("Uploading to AnchorAI...");
        await new Promise((resolve) => setTimeout(resolve, 50));

        const endpoint =
          selectedHazard === "Structural"
            ? "/predict/structure"
            : "/predict/firelec";

        try {
          const controller = new AbortController();
          const fetchTimeout = setTimeout(() => controller.abort(), 90000);

          const scanTimer = setTimeout(
            () => setProgressText("Scanning..."),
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

          const response = await fetch(
            `${API_BASE_URL}${endpoint}?token=${HF_API_TOKEN}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({
                image_base64: croppedPhoto.base64,
                structure_type: structureType,
              }),
              signal: controller.signal,
            },
          );

          clearTimeout(fetchTimeout);
          clearTimeout(scanTimer);
          clearTimeout(analyzeTimer);
          clearTimeout(llamaTimer);

          if (!response.ok) {
            const errorText = await response.text();
            console.error(
              `API ${response.status}:`,
              errorText.substring(0, 200),
            );
            if (response.status === 401 || response.status === 403)
              throw new Error("AUTH_ERROR");
            else if (response.status === 503) throw new Error("AbortError");
            else throw new Error(`SERVER_${response.status}`);
          }

          setProgressText("Finalizing Results...");
          await new Promise((resolve) => setTimeout(resolve, 500));

          const data = await response.json();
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
              showBanner("Valid Photo Identified", 10000, "success");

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
          } else {
            setProgressText(null);
            showBanner("Unknown Hazard", 4000);
          }
        } catch (apiError: any) {
          setProgressText(null);
          const isTimeout =
            apiError?.name === "AbortError" ||
            apiError?.message === "AbortError";
          const isAuth = apiError?.message === "AUTH_ERROR";

          if (isTimeout)
            showBanner("Server is busy. Please try again.", 5000, "error");
          else if (isAuth)
            showBanner("Access Denied. Check Space settings.", 5000, "error");
          else
            showBanner(
              `Failed: ${apiError?.message || "Network error"}`,
              5000,
              "error",
            );
        }
      } catch (error) {
        console.error("Capture failed", error);
        setProgressText(null);
      } finally {
        setIsCapturing(false);
      }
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
            // ✅ FIXED: Replaces back to explicit Guest Scanner menu
            router.replace("/(guest-mode)/(tabs)/guest-scanner");
          }}
        />

        <ScanProgressModal
          visible={progressText !== null}
          progressText={progressText || ""}
        />

        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "white", opacity: flashAnim, zIndex: 100 },
          ]}
          pointerEvents="none"
        />

        <SafeAreaView style={styles.uiContainer}>
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => setShowExitWarning(true)}
              style={styles.headerIcon}
            >
              <Ionicons name="chevron-back" size={28} color="white" />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Single Hazard Scan</Text>

            <View style={styles.headerRight}>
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

          {/* MIDDLE AREA */}
          <View style={styles.middleContainer}>
            <Animated.View
              style={[
                styles.topBannerContainer,
                { transform: [{ translateY: topBannerAnim }] },
              ]}
            >
              <View style={styles.topBanner}>
                <Ionicons
                  name={
                    bannerType === "error" ? "alert-circle" : "checkmark-circle"
                  }
                  size={20}
                  color={bannerType === "error" ? "#DF475A" : "#10B981"}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.topBannerText}>{bannerText}</Text>
              </View>
            </Animated.View>

            <GestureDetector gesture={pinchGesture}>
              <View
                style={{
                  flex: 1,
                  position: "relative",
                  overflow: "hidden",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isCameraActive && (
                  <CameraView
                    key={cameraKey}
                    ref={cameraRef}
                    style={StyleSheet.absoluteFill}
                    facing={facing}
                    enableTorch={enableTorch}
                    zoom={zoom}
                    mode="picture"
                  />
                )}

                <View style={styles.scannerContainer} pointerEvents="none">
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />
                  <View style={styles.crosshair} />
                </View>

                <Animated.View
                  style={[
                    styles.bottomControlsWrapper,
                    { transform: [{ translateY: hazardAnim }] },
                  ]}
                >
                  {selectedHazard === "Structural" && (
                    <View style={styles.structureDropdownContainer}>
                      {isStructureDropdownOpen && (
                        <View style={styles.structureDropdownList}>
                          {(
                            [
                              "General",
                              "Post",
                              "Beam",
                              "Ceiling",
                              "Floor",
                              "Wall",
                            ] as StructureType[]
                          ).map((item) => (
                            <TouchableOpacity
                              key={item}
                              style={[
                                styles.structureDropdownItem,
                                structureType === item &&
                                  styles.structureDropdownItemActive,
                              ]}
                              onPress={() => {
                                setStructureType(item);
                                setIsStructureDropdownOpen(false);
                              }}
                            >
                              <Text
                                style={[
                                  styles.structureDropdownText,
                                  structureType === item &&
                                    styles.structureDropdownTextActive,
                                ]}
                              >
                                {item}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.structureDropdownHeader}
                        activeOpacity={0.8}
                        onPress={() =>
                          setIsStructureDropdownOpen(!isStructureDropdownOpen)
                        }
                      >
                        <Text style={styles.structureDropdownHeaderText}>
                          Structure: {structureType}
                        </Text>
                        <Ionicons
                          name={
                            isStructureDropdownOpen
                              ? "chevron-up"
                              : "chevron-down"
                          }
                          size={16}
                          color="#666"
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
                      activeOpacity={0.9}
                    >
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
                      activeOpacity={0.9}
                    >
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
                    style={{ alignItems: "center" }}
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
              </View>
            </GestureDetector>
          </View>

          {/* FOOTER */}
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
                    AI Scanner Cooldown — {cooldownSeconds}s
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.footerRow}>
              <View style={styles.footerSideItem} />
              <TouchableOpacity
                style={[styles.shutterOuter, isCapturing && { opacity: 0.5 }]}
                onPress={takePicture}
                disabled={isCapturing || cooldownActive}
              >
                <View
                  style={[
                    styles.shutterInner,
                    cooldownActive && {
                      backgroundColor: "rgba(200,200,200,0.4)",
                    },
                  ]}
                />
                {cooldownActive && (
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
                        {cooldownSeconds}
                      </Text>
                    </View>
                  </>
                )}
              </TouchableOpacity>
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

        <SingleScanCaptured
          visible={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
        />
        <SingleScanInfo
          visible={showInfoModal}
          onClose={() => setShowInfoModal(false)}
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
  },
  topBannerContainer: {
    position: "absolute",
    top: 10,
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  topBannerText: { color: "#333", fontWeight: "600", fontSize: 14 },
  scannerContainer: {
    width: SCANNER_SIZE,
    height: SCANNER_SIZE,
    position: "absolute",
    zIndex: 10,
    top: "50%",
    left: "50%",
    marginTop: -(SCANNER_SIZE / 2) - 30,
    marginLeft: -(SCANNER_SIZE / 2),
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
    marginBottom: 8,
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
    marginLeft: 33,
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
    marginLeft: 50,
  },
  bottomControlsWrapper: {
    position: "absolute",
    bottom: 20,
    left: 15,
    right: 15,
    zIndex: 20,
  },
  structureDropdownContainer: { marginBottom: 10, alignItems: "center" },
  structureDropdownHeader: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  structureDropdownHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#444",
    marginRight: 6,
  },
  structureDropdownList: {
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: 8,
    width: 140,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    overflow: "hidden",
  },
  structureDropdownItem: {
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  structureDropdownItemActive: { backgroundColor: "rgba(222, 74, 91, 0.1)" },
  structureDropdownText: { fontSize: 14, color: "#666", fontWeight: "500" },
  structureDropdownTextActive: { color: APP_COLOR, fontWeight: "bold" },
  hazardBarInner: {
    backgroundColor: "white",
    flexDirection: "row",
    padding: 6,
    borderRadius: 30,
    elevation: 4,
  },
  hazardPill: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 25,
  },
  hazardPillActive: { backgroundColor: "rgba(222, 74, 91, 0.15)" },
  hazardText: { fontSize: 13, color: "#666", fontWeight: "600" },
  hazardTextActive: { color: APP_COLOR, fontWeight: "bold" },
  footer: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 40,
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
    paddingHorizontal: 30,
    marginTop: 10,
  },
  footerSideItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "white",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
    marginBottom: 10,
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
