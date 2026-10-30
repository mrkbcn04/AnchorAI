import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";
import FullAssessmentRecap from "../../components/FullAssessmentRecap";
import FullAssessmentReqInfo from "../../components/FullAssessmentReqInfo";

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

const APP_COLOR = "#DF475A";
const DANGER_COLOR = "#DC2626";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 54;
const BUTTON_DEPTH = 6;
const MAX_PHOTOS = 50;
const MAX_ROOMS_PER_FLOOR = 20;

type StructureType =
  | "Residential"
  | "Apartment"
  | "Commercial"
  | "School"
  | "Others";
type HazardType = "Structural" | "Fire/Electrical";

interface AssessmentForm {
  structureType: StructureType;
  name: string;
  floorCount: string;
  roomsPerFloor: string[];
  hazardType: HazardType;
  photoLimit: string;
}

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getStructureIcon = (
  type: StructureType,
): keyof typeof MaterialCommunityIcons.glyphMap => {
  switch (type) {
    case "Residential":
      return "home";
    case "Apartment":
      return "office-building";
    case "Commercial":
      return "store";
    case "School":
      return "school";
    case "Others":
      return "domain";
    default:
      return "home";
  }
};

const getStructureColor = (type: StructureType): string => {
  switch (type) {
    case "Residential":
      return "#3ca81eff";
    case "Apartment":
      return "#3B82F6";
    case "Commercial":
      return "#FBBF24";
    case "School":
      return "#cb13bbff";
    case "Others":
      return "#70a290";
    default:
      return "#8B8B8B";
  }
};

const getMaxFloors = (type: StructureType): number => {
  if (type === "Residential" || type === "Commercial") return 5;
  return 10;
};

export default function FullAssessmentReq() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? darkColors : lightColors;
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const safeBack = withPreventDoubleTap(() => router.back());

  const [step, setStep] = useState<"type-selection" | "form">("type-selection");
  const [showRecap, setShowRecap] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const [formData, setFormData] = useState<AssessmentForm>({
    structureType: "Residential",
    name: "",
    floorCount: "",
    roomsPerFloor: [],
    hazardType: "Structural",
    photoLimit: "",
  });

  const [errors, setErrors] = useState<{
    name?: string;
    floorCount?: string;
    photoLimit?: string;
    rooms?: string;
  }>({});

  const structureTypes: StructureType[] = [
    "Residential",
    "Apartment",
    "Commercial",
    "School",
    "Others",
  ];

  const isFormValid = (() => {
    const hasName = formData.name.trim().length > 0;
    const floorCountNum = parseInt(formData.floorCount, 10);
    const hasFloorCount =
      formData.floorCount !== "" && !isNaN(floorCountNum) && floorCountNum > 0;
    const hasAllRoomCounts =
      formData.roomsPerFloor.length > 0 &&
      formData.roomsPerFloor.every((rooms) => {
        const roomsNum = parseInt(rooms, 10);
        return rooms !== "" && !isNaN(roomsNum) && roomsNum > 0;
      });
    const photoLimitNum = parseInt(formData.photoLimit, 10);
    const hasPhotoLimit =
      formData.photoLimit !== "" && !isNaN(photoLimitNum) && photoLimitNum > 0;

    return hasName && hasFloorCount && hasAllRoomCounts && hasPhotoLimit;
  })();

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
  }, [circle1Anim, circle2Anim, circle3Anim]);

  const circleColors = isDarkMode
    ? {
        c1: "rgba(240, 112, 127, 0.10)",
        c2: "rgba(148, 163, 184, 0.07)",
        c3: "rgba(240, 112, 127, 0.08)",
      }
    : {
        c1: "rgba(222, 74, 91, 0.07)",
        c2: "rgba(222, 74, 91, 0.04)",
        c3: "rgba(222, 74, 91, 0.06)",
      };

  const pressAnim = useRef(new Animated.Value(0)).current;
  const handleButtonPressIn = () => {
    if (!isFormValid) return;
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };
  const handleButtonPressOut = () => {
    if (!isFormValid) return;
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

  const handleTypeSelect = (type: StructureType) => {
    setFormData({
      structureType: type,
      name: "",
      floorCount: "",
      roomsPerFloor: [],
      hazardType: "Structural",
      photoLimit: "",
    });
    setErrors({});
    setStep("form");
  };

  const handleFloorChange = (text: string) => {
    let cleanedText = text.replace(/[^0-9]/g, "");
    const maxAllowed = getMaxFloors(formData.structureType);
    if (cleanedText !== "") {
      const count = parseInt(cleanedText, 10);
      if (count > maxAllowed) cleanedText = maxAllowed.toString();
    }
    setFormData((prev) => ({ ...prev, floorCount: cleanedText }));

    const count = parseInt(cleanedText, 10);
    if (!isNaN(count) && count > 0 && count <= maxAllowed) {
      const newRoomsArray = Array(count).fill("");
      const preserved = newRoomsArray.map(
        (_, i) => formData.roomsPerFloor[i] || "",
      );
      setFormData((prev) => ({ ...prev, roomsPerFloor: preserved }));
    } else {
      setFormData((prev) => ({ ...prev, roomsPerFloor: [] }));
    }
    if (errors.floorCount) {
      setErrors((prev) => ({ ...prev, floorCount: undefined }));
    }
  };

  const handlePhotoLimitChange = (text: string) => {
    let cleanedText = text.replace(/[^0-9]/g, "");
    if (cleanedText !== "") {
      const count = parseInt(cleanedText, 10);
      if (count > MAX_PHOTOS) cleanedText = MAX_PHOTOS.toString();
    }
    setFormData((prev) => ({ ...prev, photoLimit: cleanedText }));
    if (errors.photoLimit) {
      setErrors((prev) => ({ ...prev, photoLimit: undefined }));
    }
  };

  const handleRoomCountChange = (index: number, value: string) => {
    let cleanedValue = value.replace(/[^0-9]/g, "");
    if (cleanedValue !== "") {
      const count = parseInt(cleanedValue, 10);
      if (count > MAX_ROOMS_PER_FLOOR) {
        cleanedValue = MAX_ROOMS_PER_FLOOR.toString();
      }
    }
    const updatedRooms = [...formData.roomsPerFloor];
    updatedRooms[index] = cleanedValue;
    setFormData((prev) => ({ ...prev, roomsPerFloor: updatedRooms }));
  };

  const handleStart = () => {
    if (isFormValid) setShowRecap(true);
  };

  const confirmStartScan = withPreventDoubleTap(() => {
    setShowRecap(false);
    const roomsString = formData.roomsPerFloor.join(",");
    router.push({
      pathname: "/(tabs)/scanner/full-assessment",
      params: {
        name: formData.name,
        hazardType: formData.hazardType,
        photoLimit: formData.photoLimit,
        structureType: formData.structureType,
        floorCount: formData.floorCount,
        roomsPerFloor: roomsString,
      },
    });
  });

  const structureColor = getStructureColor(formData.structureType);

  return (
    <View style={styles.container}>
      <FullAssessmentReqInfo
        visible={showInfo}
        onClose={() => setShowInfo(false)}
      />
      <FullAssessmentRecap
        isVisible={showRecap}
        data={formData}
        onConfirm={confirmStartScan}
        onCancel={() => setShowRecap(false)}
      />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: circleColors.c1,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: circleColors.c2,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: circleColors.c3,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() =>
            step === "form" ? setStep("type-selection") : safeBack()
          }
        >
          <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {step === "type-selection"
            ? "Select Structure"
            : "Assessment Details"}
        </Text>
        <TouchableOpacity onPress={() => setShowInfo(true)}>
          <Ionicons
            name="information-circle-outline"
            size={26}
            color={APP_COLOR}
          />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {step === "type-selection" ? (
          <ScrollView contentContainerStyle={styles.gridContainer}>
            <Text style={styles.gridIntro}>
              What type of structure are you assessing?
            </Text>
            <View style={styles.gridRow}>
              {structureTypes.map((type) => {
                const typeColor = getStructureColor(type);
                return (
                  <TouchableOpacity
                    key={type}
                    style={styles.categoryCard}
                    activeOpacity={0.85}
                    onPress={() => handleTypeSelect(type)}
                  >
                    <View
                      style={[
                        styles.categoryIconTile,
                        { backgroundColor: withAlpha(typeColor, "1F") },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={getStructureIcon(type)}
                        size={30}
                        color={typeColor}
                      />
                    </View>
                    <Text style={styles.categoryText}>{type}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.formContainer}>
            <LinearGradient
              colors={[
                withAlpha(structureColor, "33"),
                withAlpha(structureColor, "0D"),
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.imageWrapper}
            >
              <MaterialCommunityIcons
                name={getStructureIcon(formData.structureType)}
                size={54}
                color={structureColor}
              />
            </LinearGradient>
            <Text style={styles.selectedTypeText}>
              {formData.structureType}
            </Text>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Structure Name</Text>
                <Text style={styles.charCount}>{formData.name.length}/50</Text>
              </View>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                value={formData.name}
                maxLength={50}
                placeholder={`e.g. My ${formData.structureType}`}
                placeholderTextColor={colors.textSecondary}
                onChangeText={(t) => {
                  setFormData((prev) => ({ ...prev, name: t.slice(0, 50) }));
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
              {errors.name && (
                <Text style={styles.errorText}>{errors.name}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Assessment Focus</Text>
              <View style={styles.toggleContainer}>
                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    formData.hazardType === "Structural" && styles.toggleActive,
                  ]}
                  onPress={() =>
                    setFormData({ ...formData, hazardType: "Structural" })
                  }
                >
                  <MaterialCommunityIcons
                    name="wall"
                    size={20}
                    color={
                      formData.hazardType === "Structural"
                        ? "white"
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      formData.hazardType === "Structural" &&
                        styles.toggleTextActive,
                    ]}
                  >
                    Structural
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    formData.hazardType === "Fire/Electrical" &&
                      styles.toggleActive,
                  ]}
                  onPress={() =>
                    setFormData({ ...formData, hazardType: "Fire/Electrical" })
                  }
                >
                  <MaterialCommunityIcons
                    name="flash-alert"
                    size={20}
                    color={
                      formData.hazardType === "Fire/Electrical"
                        ? "white"
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      formData.hazardType === "Fire/Electrical" &&
                        styles.toggleTextActive,
                    ]}
                  >
                    Electrical/Fire
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Number of Floors</Text>
              <TextInput
                style={[styles.input, errors.floorCount && styles.inputError]}
                value={formData.floorCount}
                placeholder={`Total floors (Max ${getMaxFloors(
                  formData.structureType,
                )})`}
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                onChangeText={handleFloorChange}
              />
              {errors.floorCount && (
                <Text style={styles.errorText}>{errors.floorCount}</Text>
              )}
            </View>

            {formData.roomsPerFloor.length > 0 && (
              <View style={styles.dynamicSection}>
                <Text style={styles.subLabel}>
                  Number of Rooms per Floor (Max: {MAX_ROOMS_PER_FLOOR})
                </Text>
                {formData.roomsPerFloor.map((rooms, index) => (
                  <View key={index} style={styles.roomRow}>
                    <Text style={styles.roomLabel}>Floor {index + 1}:</Text>
                    <TextInput
                      style={styles.roomInput}
                      value={rooms}
                      placeholder={`Max ${MAX_ROOMS_PER_FLOOR}`}
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="numeric"
                      onChangeText={(val) => handleRoomCountChange(index, val)}
                    />
                  </View>
                ))}
              </View>
            )}

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Photo Limit</Text>
                <Text style={styles.charCount}>Max: {MAX_PHOTOS}</Text>
              </View>
              <TextInput
                style={[styles.input, errors.photoLimit && styles.inputError]}
                value={formData.photoLimit}
                placeholder="50"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                onChangeText={handlePhotoLimitChange}
              />
              {errors.photoLimit && (
                <Text style={styles.errorText}>{errors.photoLimit}</Text>
              )}
            </View>

            <View style={styles.saveButtonWrapper}>
              <View
                style={[
                  styles.saveButtonBase,
                  !isFormValid && { backgroundColor: "#9CA3AF" },
                ]}
              />
              <Animated.View
                style={[
                  styles.saveButtonCap,
                  { transform: [{ translateY: buttonTranslateY }] },
                ]}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={handleStart}
                  onPressIn={handleButtonPressIn}
                  onPressOut={handleButtonPressOut}
                  disabled={!isFormValid}
                  style={styles.saveButtonPressable}
                >
                  <LinearGradient
                    colors={
                      isFormValid
                        ? ["#EB5C6D", APP_COLOR, "#C23A4B"]
                        : ["#D1D5DB", "#D1D5DB", "#D1D5DB"]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.saveButton}
                  >
                    <Text style={styles.saveButtonText}>Start Assessment</Text>
                    <Ionicons
                      name="scan-outline"
                      size={19}
                      color="#fff"
                      style={{ marginLeft: 8 }}
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 220, height: 220, top: -60, right: -80 },
    pageCircle2: { width: 180, height: 180, top: 420, left: -80 },
    pageCircle3: { width: 240, height: 240, bottom: -100, right: -70 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 50,
      paddingBottom: 20,
      paddingHorizontal: 20,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      zIndex: 10,
    },
    headerTitle: { fontSize: 18, fontWeight: "bold", color: colors.text },
    gridContainer: { padding: 20, paddingBottom: 140 },
    gridIntro: { fontSize: 14, color: colors.textSecondary, marginBottom: 16 },
    gridRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    categoryCard: {
      width: "48%",
      backgroundColor: colors.card,
      padding: 16,
      borderRadius: 20,
      alignItems: "center",
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 2,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDarkMode ? 0.25 : 0.06,
      shadowRadius: 4,
    },
    categoryIconTile: {
      width: 64,
      height: 64,
      borderRadius: 32,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    categoryText: { fontWeight: "600", color: colors.text, fontSize: 14 },
    formContainer: { padding: 20, paddingBottom: 120 },
    imageWrapper: {
      alignSelf: "center",
      marginBottom: 12,
      width: 108,
      height: 108,
      borderRadius: 28,
      justifyContent: "center",
      alignItems: "center",
    },
    selectedTypeText: {
      alignSelf: "center",
      marginBottom: 25,
      fontWeight: "700",
      color: colors.text,
      fontSize: 16,
    },
    inputGroup: { marginBottom: 20 },
    labelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    label: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
    subLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
      marginBottom: 10,
    },
    charCount: { fontSize: 12, color: colors.textSecondary },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      fontSize: 16,
      backgroundColor: colors.card,
      color: colors.text,
    },
    inputError: { borderColor: DANGER_COLOR, borderWidth: 1.5 },
    errorText: { fontSize: 13, color: DANGER_COLOR, marginTop: 4 },
    toggleContainer: { flexDirection: "row", gap: 12 },
    toggleButton: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      gap: 8,
    },
    toggleActive: { backgroundColor: APP_COLOR, borderColor: APP_COLOR },
    toggleText: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    toggleTextActive: { color: "white" },
    dynamicSection: {
      backgroundColor: isDarkMode ? "rgba(255,255,255,0.03)" : "#F3F4F6",
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    roomRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
      justifyContent: "space-between",
    },
    roomLabel: { fontSize: 14, color: colors.text, width: "30%" },
    roomInput: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 10,
      width: "65%",
      textAlign: "center",
      color: colors.text,
    },
    saveButtonWrapper: {
      width: "100%",
      height: BUTTON_HEIGHT + BUTTON_DEPTH,
      marginTop: 10,
    },
    saveButtonBase: {
      position: "absolute",
      left: 0,
      right: 0,
      top: BUTTON_DEPTH,
      height: BUTTON_HEIGHT,
      borderRadius: 9999,
      backgroundColor: BUTTON_BASE_COLOR,
    },
    saveButtonCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: BUTTON_HEIGHT,
    },
    saveButtonPressable: { flex: 1, borderRadius: 9999 },
    saveButton: {
      flex: 1,
      width: "100%",
      flexDirection: "row",
      borderRadius: 9999,
      alignItems: "center",
      justifyContent: "center",
    },
    saveButtonText: {
      color: "white",
      fontWeight: "700",
      fontSize: 17,
      letterSpacing: 0.3,
    },
  });
