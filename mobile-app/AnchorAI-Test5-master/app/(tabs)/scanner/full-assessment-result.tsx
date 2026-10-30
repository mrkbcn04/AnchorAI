import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, {
  ComponentProps,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  ScoreBadge,
  averageScore,
  lookupConditionScore,
  toScore,
} from "../../components/ConditionScore";
import { useTheme } from "../../../context/ThemeContext";
import FullAssessmentDetailSelect from "../../components/FullAssessmentDetailSelect";
import FullAssessmentRestartNotice from "../../components/FullAssessmentRestartNotice";
import SaveResultSuccess from "../../components/SaveResultSuccess";
import SavedResultLimitReached from "../../components/SavedResultLimitReached";

type MCIName = ComponentProps<typeof MaterialCommunityIcons>["name"];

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

const HEADER_EDGE = "#9A1F2E";
const HEADER_EDGE_DEPTH = 6;
const API_BASE_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const MAX_SAVED_LIMIT = 20;

const palette = {
  light: {
    bg: "#F7F5F7",
    surface: "#FFFFFF",
    border: "#EDE8EC",
    text: "#1C1B20",
    textMuted: "#6E6A74",
    accent: "#C53646",
    accentText: "#C53646",
    accentSoft: "#FDECEE",
    row: "#F9F5F7",
    headerShadow: "#9CA3AF",
    bgCircle: "rgba(197, 54, 70, 0.07)",
    bgCircleAlt: "rgba(197, 54, 70, 0.04)",
  },
  dark: {
    bg: "#0B1120",
    surface: "#1E293B",
    border: "#334155",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    accent: "#C53646",
    accentText: "#F0707F",
    accentSoft: "#2A161A",
    row: "#172033",
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

type Colors = typeof palette.light;
const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const extractBase64 = async (uri: string): Promise<string | undefined> => {
  if (!uri) return undefined;
  if (uri.startsWith("http")) return undefined;
  if (uri.startsWith("data:image"))
    return uri.replace(/^data:image\/[a-z]+;base64,/, "");

  try {
    const compressed = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 500 } }],
      { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
    if (compressed.base64) return compressed.base64;
    return await FileSystem.readAsStringAsync(compressed.uri, {
      encoding: "base64",
    });
  } catch (err) {
    try {
      return await FileSystem.readAsStringAsync(uri, { encoding: "base64" });
    } catch (fsErr) {
      return undefined;
    }
  }
};

const buildRoomTypeLabels = (photos: any[]): Record<string, string> => {
  const roomTypeByKey: Record<string, string> = {};
  photos.forEach((photo) => {
    const key = `${photo.metadata.floor}-${photo.metadata.roomNumber}`;
    if (!(key in roomTypeByKey) && photo.metadata.roomType)
      roomTypeByKey[key] = photo.metadata.roomType;
  });

  const groups: Record<string, { roomNumber: number; key: string }[]> = {};
  Object.entries(roomTypeByKey).forEach(([key, type]) => {
    const [floor, roomNumber] = key.split("-");
    const groupKey = `${floor}|${type}`;
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push({ roomNumber: Number(roomNumber), key });
  });

  const labels: Record<string, string> = {};
  Object.entries(groups).forEach(([groupKey, rooms]) => {
    const type = groupKey.split("|")[1];
    if (rooms.length === 1) labels[rooms[0].key] = type;
    else {
      [...rooms]
        .sort((a, b) => a.roomNumber - b.roomNumber)
        .forEach((room, idx) => {
          labels[room.key] = `${type} ${idx + 1}`;
        });
    }
  });
  return labels;
};

const FadeInView = ({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
      ]),
    ]).start();
  }, []);
  return (
    <Animated.View
      style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
    >
      {children}
    </Animated.View>
  );
};

const BouncyButton = ({
  onPress,
  faceColor,
  edgeColor,
  disabled,
  depth = 6,
  radius = 22,
  children,
}: {
  onPress: () => void;
  faceColor: string;
  edgeColor: string;
  disabled?: boolean;
  depth?: number;
  radius?: number;
  children: ReactNode;
}) => {
  const press = useRef(new Animated.Value(0)).current;
  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };
  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => !disabled && animateTo(1)}
      onPressOut={() => animateTo(0)}
      disabled={disabled}
      style={{ paddingBottom: depth }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={{
          backgroundColor: faceColor,
          borderRadius: radius,
          paddingVertical: 15,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          transform: [{ translateY }],
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

const SectionTitle = ({ title, color }: { title: string; color: string }) => (
  <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
);

const SectionCard = ({
  title,
  icon,
  items,
  tone,
  delay,
  c,
  isDarkMode,
}: {
  title: string;
  icon: MCIName;
  items: string[];
  tone?: "warning";
  delay: number;
  c: Colors;
  isDarkMode: boolean;
}) => {
  const isWarning = tone === "warning";
  return (
    <FadeInView delay={delay}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: c.surface,
            borderColor: c.border,
            shadowOpacity: isDarkMode ? 0 : 0.07,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconChip, { backgroundColor: c.accentSoft }]}>
            <MaterialCommunityIcons
              name={icon}
              size={22}
              color={c.accentText}
            />
          </View>
          <Text style={[styles.cardTitle, { color: c.text }]}>{title}</Text>
        </View>
        <View style={styles.rowList}>
          {items.map((item, index) => (
            <View
              key={index}
              style={[
                styles.row,
                { backgroundColor: isWarning ? c.accentSoft : c.row },
              ]}
            >
              {isWarning ? (
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={c.accentText}
                />
              ) : (
                <View style={[styles.dot, { backgroundColor: c.accent }]} />
              )}
              <Text style={[styles.rowText, { color: c.text }]}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </FadeInView>
  );
};

export default function FullAssessmentResult() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useUser();
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const safeBack = withPreventDoubleTap(() => router.back());
  const safePush = withPreventDoubleTap((route: any) => router.push(route));
  const safeReplace = withPreventDoubleTap((route: any) =>
    router.replace(route),
  );

  const structureName = (params.name as string) || "Structure";
  const hazardType = (params.hazardType as string) || "Structural";
  const structureType = (params.structureType as string) || "Residential";
  const isSaved = params.isSaved === "true" || params.viewOnly === "true";

  const [capturedPhotos, setCapturedPhotos] = useState<any[]>([]);
  const [apiData, setApiData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedLocal, setHasSavedLocal] = useState(false);
  const [showRestartNotice, setShowRestartNotice] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(
    0,
  );
  const [showPhotoSelectModal, setShowPhotoSelectModal] = useState(false);

  const roomTypeLabels = useMemo(
    () => buildRoomTypeLabels(capturedPhotos),
    [capturedPhotos],
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isSaved && params.results) {
          let parsedPhotos = JSON.parse(params.results as string);
          if (parsedPhotos.length === 0 && params.coverImage) {
            parsedPhotos = [
              {
                uri: params.coverImage as string,
                metadata: {
                  floor: params.totalFloors || "1",
                  roomNumber: params.totalRooms || "1",
                  structurePart: "Cover Photo",
                },
                aiData: {
                  specific_description:
                    "Individual scan photos are only saved locally to conserve data and were not backed up to the cloud. This cover photo was successfully recovered from the server.",
                },
              },
            ];
          }
          setCapturedPhotos(parsedPhotos);

          let foundInDb = false;
          const userEmail =
            user?.primaryEmailAddress?.emailAddress ||
            (await AsyncStorage.getItem("userEmail"));
          if (userEmail) {
            try {
              const res = await fetch(
                `${API_BASE_URL}/api/savedAssessments/get-items?email=${encodeURIComponent(userEmail)}`,
                { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
              );
              if (res.ok) {
                const dbItems = await res.json();
                const matchedItem = dbItems.find(
                  (item: any) =>
                    item.classification === params.name &&
                    (item.imageBase64 === params.coverImage ||
                      item.imageUri === params.coverImage ||
                      String(item.totalFloors) === String(params.totalFloors)),
                );
                if (matchedItem) {
                  setApiData({
                    overall_status:
                      matchedItem.condition ||
                      params.condition ||
                      "Assessment Processing",
                    general_report: matchedItem.definition,
                    causes: matchedItem.causes,
                    effects: matchedItem.effects,
                    actions: matchedItem.action,
                  });
                  foundInDb = true;
                }
              }
            } catch (dbErr) {
              console.error("Failed to restore from DB:", dbErr);
            }
          }
          if (!foundInDb) {
            setApiData({
              overall_status: params.condition || "Assessment Processing",
              general_report: params.general_report,
            });
          }
        } else {
          const stored = await AsyncStorage.getItem("TEMP_FULL_ASSESSMENT");
          if (stored) {
            const parsed = JSON.parse(stored);
            setApiData({
              overall_status: parsed.overall_status,
              general_report: parsed.general_report,
              average_score: parsed.average_score,
            });
            setCapturedPhotos(parsed.enrichedPhotos);
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchData();
  }, []);

  const getStatusConfig = (status: string) => {
    const s = (status || "Unknown").toLowerCase();
    if (s.includes("excellent") || s.includes("safe"))
      return { color: "#10B981", icon: "shield-check" };
    if (s.includes("good")) return { color: "#F59E0B", icon: "shield-check" };
    if (s.includes("caution"))
      return { color: "#EAB308", icon: "alert-circle" }; // yellow
    if (s.includes("poor")) return { color: "#F97316", icon: "alert-circle" };
    if (s.includes("intervention") || s.includes("dangerous"))
      return { color: "#EF4444", icon: "alert-octagon" };
    return { color: "#6B7280", icon: "help-circle" };
  };

  const parseReport = (report: string) => {
    if (!report) return { desc: "N/A", causes: [], effects: [], actions: [] };
    const clean = report.replace(/[*#]/g, "").trim();

    // A keyword only counts as a section header when it starts a line and is
    // followed by a colon (or ends the line). Matching the bare words anywhere
    // used to cut paragraphs mid-sentence whenever the text itself contained
    // "causes", "effects" or "actions".
    const headerRegex =
      /^[ \t]*(General Description|Definition|Possible Causes|Causes|Possible Effects|Effects|Recommended Actions|Actions)[ \t]*(?::[ \t]*|$)/gim;

    const keyOf = (name: string) => {
      const n = name.toLowerCase();
      if (n.includes("description") || n.includes("definition")) return "desc";
      if (n.includes("causes")) return "causes";
      if (n.includes("effects")) return "effects";
      return "actions";
    };

    const headers: { key: string; start: number; end: number }[] = [];
    let m: RegExpExecArray | null;
    while ((m = headerRegex.exec(clean)) !== null) {
      headers.push({
        key: keyOf(m[1]),
        start: m.index,
        end: m.index + m[0].length,
      });
      if (m[0].length === 0) headerRegex.lastIndex++;
    }

    const sections: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (sections[h.key] !== undefined) return; // keep the first occurrence
      const stop = i + 1 < headers.length ? headers[i + 1].start : clean.length;
      sections[h.key] = clean.substring(h.end, stop).trim();
    });

    const extract = (key: string): string | string[] => {
      const text = sections[key];
      if (!text) return "Data not generated.";
      if (text.includes("- ")) {
        const listItems = text
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l.startsWith("-"))
          .map((l) => l.replace(/^- /, "").trim())
          .filter((l) => /[a-zA-Z0-9]/.test(l));
        if (listItems.length > 0) return listItems;
      }
      return text;
    };

    const parsed = {
      desc: extract("desc"),
      causes: extract("causes"),
      effects: extract("effects"),
      actions: extract("actions"),
    };
    if (parsed.desc === "Data not generated." && report.length > 20) {
      return { desc: report, causes: [], effects: [], actions: [] };
    }
    return parsed;
  };

  const reportParts = useMemo(() => {
    if (apiData?.causes || apiData?.effects || apiData?.actions) {
      const safeSplit = (text: any) => {
        if (!text) return [];
        if (Array.isArray(text)) return text;
        return text
          .split("\n")
          .map((l: string) => l.replace(/^- /, "").trim())
          .filter((l: string) => l.length > 0);
      };
      return {
        desc: apiData.general_report || "N/A",
        causes: safeSplit(apiData.causes),
        effects: safeSplit(apiData.effects),
        actions: safeSplit(apiData.actions),
      };
    }
    return parseReport(apiData?.general_report);
  }, [apiData]);

  const statusConfig = getStatusConfig(apiData?.overall_status);

  // Per-photo score: API value, or label lookup for older saved photos.
  const getPhotoScore = (photo: any): number | null =>
    toScore(photo?.aiData?.condition_score) ??
    lookupConditionScore(
      photo?.aiData?.prediction || photo?.aiData?.issue || "",
    );

  // Average is computed from the final photos (so re-checked photos count correctly).
  const scoreSummary = useMemo(() => {
    const s = averageScore(capturedPhotos.map((p: any) => getPhotoScore(p)));
    if (s.average === null && toScore(apiData?.average_score) !== null) {
      return {
        average: toScore(apiData?.average_score),
        count: capturedPhotos.length,
        total: capturedPhotos.length,
      };
    }
    return s;
  }, [capturedPhotos, apiData]);
  const defaultPhoto = capturedPhotos.length > 0 ? capturedPhotos[0] : null;
  const selectedPhoto =
    selectedPhotoIndex !== null && capturedPhotos[selectedPhotoIndex]
      ? capturedPhotos[selectedPhotoIndex]
      : defaultPhoto;

  const getSpecificDescription = () => {
    if (selectedPhotoIndex === null || !capturedPhotos[selectedPhotoIndex])
      return "Please select a photo above to view specific scan details.";
    const ai = capturedPhotos[selectedPhotoIndex].aiData;
    if (!ai) return "Scanning for description...";
    return (
      ai.specific_description ||
      ai.description ||
      ai.definition ||
      ai.hazard ||
      "Description not provided by AI."
    );
  };

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (isSaved) router.back();
        else setShowRestartNotice(true);
        return true;
      },
    );
    return () => backHandler.remove();
  }, [isSaved]);

  const handleSaveAll = async () => {
    if (isSaving || hasSavedLocal) return;
    setIsSaving(true);

    try {
      const userEmail =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail")) ||
        null;

      let isLimitReached = false;

      // 1. Fetch exact backend count safely
      if (userEmail) {
        try {
          const countRes = await fetch(
            `${API_BASE_URL}/api/savedAssessments/count?email=${encodeURIComponent(userEmail)}`,
            { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
          );
          if (countRes.ok) {
            const countData = await countRes.json();
            if (countData.success && countData.count >= MAX_SAVED_LIMIT) {
              isLimitReached = true;
            }
          }
        } catch (countErr) {
          console.log("Failed to fetch server count:", countErr);
        }
      }

      // 2. Fallback checking the Local arrays
      const existingData = await AsyncStorage.getItem("SAVED_RESULTS");
      const results = existingData ? JSON.parse(existingData) : [];

      if (isLimitReached || results.length >= MAX_SAVED_LIMIT) {
        setShowLimitModal(true);
        setIsSaving(false);
        return;
      }

      const uniqueFloors = new Set(
        capturedPhotos.map((p) => p.metadata?.floor || "1"),
      ).size;
      const uniqueRooms = new Set(
        capturedPhotos.map((p) => p.metadata?.roomNumber || "1"),
      ).size;

      const newRecord = {
        id: Date.now().toString(),
        type: "Full Assessment",
        structureName,
        structureType,
        hazardType,
        category: hazardType,
        date: new Date().toISOString(),
        photoCount: capturedPhotos.length,
        totalFloors: uniqueFloors,
        totalRooms: uniqueRooms,
        photos: capturedPhotos,
        status: "Completed",
        condition: apiData?.overall_status,
        conditionColor: statusConfig.color,
        general_report: apiData?.general_report,
      };

      const extractedBase64 = await extractBase64(defaultPhoto?.uri || "");
      const rawBase64ToSend =
        extractedBase64 && extractedBase64.length > 100
          ? extractedBase64
          : undefined;

      // 3. Attempt Server Save First to ensure server accepts it
      if (userEmail) {
        try {
          const response = await fetch(
            `${API_BASE_URL}/api/savedAssessments/save`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({
                email: userEmail,
                id: newRecord.id,
                imageUri: defaultPhoto?.uri || "",
                imageBase64: rawBase64ToSend,
                hazardType: "Full Assessment",
                date: newRecord.date,
                category: hazardType,
                classification: structureName,
                condition: apiData?.overall_status || "Unknown",
                definition:
                  typeof reportParts.desc === "string"
                    ? reportParts.desc
                    : reportParts.desc.join("\n"),
                causes: Array.isArray(reportParts.causes)
                  ? reportParts.causes.join("\n")
                  : reportParts.causes,
                effects: Array.isArray(reportParts.effects)
                  ? reportParts.effects.join("\n")
                  : reportParts.effects,
                action: Array.isArray(reportParts.actions)
                  ? reportParts.actions.join("\n")
                  : reportParts.actions,
                totalFloors: uniqueFloors,
                totalRooms: uniqueRooms,
                photoCount: capturedPhotos.length,
                photos: capturedPhotos,
              }),
            },
          );

          const responseData = await response.json();

          // Reject local save if the backend blocked it for limit reasons
          if (!response.ok && responseData.code === "STORAGE_LIMIT") {
            setShowLimitModal(true);
            setIsSaving(false);
            return;
          }
        } catch (networkError) {
          console.error("Backend sync failed:", networkError);
        }
      }

      // 4. Safely update local application cache
      if (rawBase64ToSend) {
        try {
          await AsyncStorage.setItem(
            `IMG_CACHE_${newRecord.id}`,
            rawBase64ToSend,
          );
        } catch (e) {}
      }

      results.unshift(newRecord);
      await AsyncStorage.setItem("SAVED_RESULTS", JSON.stringify(results));

      setIsSaving(false);
      setHasSavedLocal(true);
      setShowSuccessModal(true);
    } catch (error) {
      setIsSaving(false);
      Alert.alert("Error", "Failed to save assessment.");
    }
  };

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
  }, []);

  const cardBase = {
    backgroundColor: c.surface,
    borderColor: c.border,
    shadowOpacity: isDarkMode ? 0 : 0.07,
  };

  const ensureArray = (data: any) => {
    if (Array.isArray(data)) return data;
    if (typeof data === "string")
      return data.split("\n").filter((s) => s.trim().length > 0);
    return [];
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor="#C53646" />

      <FullAssessmentRestartNotice
        visible={showRestartNotice}
        onClose={() => setShowRestartNotice(false)}
        onConfirm={() => safeReplace("/(tabs)/scanner/full-assessment")}
        title="Redo Assessment?"
        message="Are you sure you want to go back? You will redo the whole assessment."
        confirmText="Yes, Redo"
      />
      <SaveResultSuccess
        visible={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        onViewResults={() => {
          setShowSuccessModal(false);
          safeReplace("/(tabs)/scanner/saved-results");
        }}
        onKeepScanning={() => {
          setShowSuccessModal(false);
          safeReplace("/(tabs)/scanner/full-assessment");
        }}
      />
      <FullAssessmentDetailSelect
        visible={showPhotoSelectModal}
        onClose={() => setShowPhotoSelectModal(false)}
        photos={capturedPhotos}
        selectedPhotoIndex={selectedPhotoIndex}
        onSelectPhoto={setSelectedPhotoIndex}
        roomTypeLabels={roomTypeLabels}
      />
      <SavedResultLimitReached
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        maxLimit={MAX_SAVED_LIMIT}
      />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: c.bgCircle,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: c.bgCircleAlt,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: c.bgCircle,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <View style={[styles.headerShadowWrap, { shadowColor: c.headerShadow }]}>
        <View style={styles.headerContainer}>
          <View pointerEvents="none" style={styles.headerBackground}>
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle1,
                { transform: [{ translateY: circle1Anim }] },
              ]}
            />
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle2,
                { transform: [{ translateY: circle2Anim }] },
              ]}
            />
            <Animated.View
              style={[
                styles.headerCircle,
                styles.headerCircle3,
                { transform: [{ translateY: circle3Anim }] },
              ]}
            />
          </View>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() =>
                showRestartNotice ? setShowRestartNotice(true) : safeBack()
              }
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text
              style={styles.headerTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              Full Assessment Result
            </Text>
            <View style={styles.headerSpacer} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SectionTitle title="Visual Evidence" color={c.text} />
        <FadeInView delay={100}>
          <TouchableOpacity
            style={[styles.card, styles.pictureCard, cardBase]}
            activeOpacity={0.9}
            onPress={() =>
              safePush({
                pathname: "/(tabs)/scanner/full-assessment-gallery",
                params: {
                  name: structureName,
                  hazardType,
                  results: JSON.stringify(capturedPhotos),
                  totalFloors: params.totalFloors,
                },
              })
            }
          >
            <View style={styles.imageWrapper}>
              {defaultPhoto ? (
                <Image
                  source={{ uri: defaultPhoto.uri }}
                  style={styles.image}
                />
              ) : (
                <View
                  style={[
                    styles.image,
                    {
                      backgroundColor: c.row,
                      justifyContent: "center",
                      alignItems: "center",
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="image-off-outline"
                    size={34}
                    color={c.textMuted}
                  />
                </View>
              )}
              <View style={styles.overlay}>
                <Text style={styles.viewMoreText}>View All Photos</Text>
                <Ionicons name="images-outline" size={18} color="white" />
              </View>
            </View>
            <View style={styles.pictureFooter}>
              <Text style={[styles.pictureFooterText, { color: c.text }]}>
                Tap to view gallery ({capturedPhotos.length} items)
              </Text>
              <Ionicons name="arrow-forward" size={18} color={c.textMuted} />
            </View>
          </TouchableOpacity>
        </FadeInView>

        <SectionTitle title="Structure Overview" color={c.text} />

        <FadeInView delay={150}>
          <View style={[styles.card, cardBase]}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconChip,
                  { backgroundColor: withAlpha(statusConfig.color, "1F") },
                ]}
              >
                <MaterialCommunityIcons
                  name={statusConfig.icon as MCIName}
                  size={24}
                  color={statusConfig.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.eyebrow, { color: c.textMuted }]}>
                  Hazard classification
                </Text>
                <Text
                  style={[styles.conditionText, { color: statusConfig.color }]}
                >
                  {apiData?.overall_status || "Analyzing..."}
                </Text>
              </View>
            </View>
            <View style={styles.scoreRow}>
              <Text style={[styles.eyebrow, { color: c.textMuted, flex: 1 }]}>
                {scoreSummary.average !== null
                  ? `Averaged from ${scoreSummary.count} of ${scoreSummary.total} photos${
                      scoreSummary.count < scoreSummary.total
                        ? " (unclassified photos excluded)"
                        : ""
                    }`
                  : "No scored photos yet"}
              </Text>
              <ScoreBadge
                score={scoreSummary.average}
                size="lg"
                label="Average score"
                mutedColor={c.textMuted}
              />
            </View>
          </View>
        </FadeInView>

        <FadeInView delay={200}>
          <View style={[styles.card, cardBase]}>
            <View style={styles.summaryTiles}>
              <View style={[styles.summaryTile, { backgroundColor: c.row }]}>
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>
                  Structure name
                </Text>
                <Text
                  style={[styles.summaryValue, { color: c.text }]}
                  numberOfLines={2}
                >
                  {structureName}
                </Text>
              </View>
              <View
                style={[styles.summaryTile, { backgroundColor: c.accentSoft }]}
              >
                <Text style={[styles.summaryLabel, { color: c.textMuted }]}>
                  Hazard type
                </Text>
                <Text
                  style={[styles.summaryValue, { color: c.accentText }]}
                  numberOfLines={2}
                >
                  {hazardType}
                </Text>
              </View>
            </View>
            <Text style={[styles.selectLabel, { color: c.textMuted }]}>
              Select photo to view details
            </Text>
            <TouchableOpacity
              style={[
                styles.selectPhotoButton,
                { backgroundColor: c.row, borderColor: c.border },
              ]}
              onPress={() => setShowPhotoSelectModal(true)}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.selectPhotoLabel, { color: c.text }]}>
                  {selectedPhotoIndex !== null
                    ? `Photo #${selectedPhotoIndex + 1}`
                    : "Select a photo"}
                </Text>
                {selectedPhoto?.metadata && (
                  <Text
                    style={[styles.selectPhotoSub, { color: c.textMuted }]}
                    numberOfLines={1}
                  >
                    Floor {selectedPhoto.metadata.floor}, Room{" "}
                    {selectedPhoto.metadata.roomNumber}
                    {(() => {
                      const key = `${selectedPhoto.metadata.floor}-${selectedPhoto.metadata.roomNumber}`;
                      const label = roomTypeLabels[key];
                      return label ? ` (${label})` : "";
                    })()}{" "}
                    • {selectedPhoto.metadata.structurePart}
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-down" size={20} color={c.textMuted} />
            </TouchableOpacity>
          </View>
        </FadeInView>

        {!isSaved && (
          <FadeInView delay={225}>
            <View style={{ marginBottom: 16 }}>
              <BouncyButton
                onPress={handleSaveAll}
                disabled={isSaving || hasSavedLocal}
                faceColor={hasSavedLocal ? "#9CA3AF" : "#D8404F"}
                edgeColor={hasSavedLocal ? "#6B7280" : HEADER_EDGE}
              >
                {isSaving ? (
                  <Text style={styles.saveAllText}>Saving Assessment...</Text>
                ) : hasSavedLocal ? (
                  <>
                    <Ionicons
                      name="checkmark-done-circle"
                      size={22}
                      color="white"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.saveAllText}>Assessment Saved</Text>
                  </>
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name="content-save-check"
                      size={22}
                      color="white"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.saveAllText}>Save Assessment</Text>
                  </>
                )}
              </BouncyButton>
            </View>
          </FadeInView>
        )}

        <FadeInView delay={250}>
          <View
            style={[
              styles.card,
              cardBase,
              { backgroundColor: c.accentSoft, borderColor: c.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconChip,
                  { backgroundColor: isDarkMode ? "#3A1F26" : "#FFFFFF" },
                ]}
              >
                <Ionicons name="scan-circle" size={24} color={c.accentText} />
              </View>
              <Text style={[styles.cardTitle, { color: c.accentText }]}>
                Specific Scan Description
              </Text>
            </View>
            <View style={[styles.scoreRow, { marginBottom: 12 }]}>
              <Text style={[styles.eyebrow, { color: c.textMuted, flex: 1 }]}>
                {selectedPhotoIndex !== null
                  ? `Photo #${selectedPhotoIndex + 1}`
                  : "Selected photo"}
              </Text>
              <ScoreBadge
                score={selectedPhoto ? getPhotoScore(selectedPhoto) : null}
                size="sm"
                mutedColor={c.textMuted}
              />
            </View>
            <Text style={[styles.description, { color: c.text }]}>
              {getSpecificDescription()}
            </Text>
          </View>
        </FadeInView>

        <FadeInView delay={300}>
          <View style={[styles.card, cardBase]}>
            <View style={styles.cardHeader}>
              <View
                style={[styles.iconChip, { backgroundColor: c.accentSoft }]}
              >
                <MaterialCommunityIcons
                  name="information-outline"
                  size={22}
                  color={c.accentText}
                />
              </View>
              <Text style={[styles.cardTitle, { color: c.text }]}>
                Full Assessment Description
              </Text>
            </View>
            <Text style={[styles.description, { color: c.textMuted }]}>
              {typeof reportParts.desc === "string"
                ? reportParts.desc
                : reportParts.desc.join("\n")}
            </Text>
          </View>
        </FadeInView>

        <SectionCard
          title="Possible Causes"
          icon="text-box-search-outline"
          items={ensureArray(reportParts.causes)}
          delay={350}
          c={c}
          isDarkMode={isDarkMode}
        />
        <SectionCard
          title="Possible Effects"
          icon="alert-outline"
          items={ensureArray(reportParts.effects)}
          tone="warning"
          delay={400}
          c={c}
          isDarkMode={isDarkMode}
        />
        <SectionCard
          title="Recommended Actions"
          icon="clipboard-check-outline"
          items={ensureArray(reportParts.actions)}
          delay={450}
          c={c}
          isDarkMode={isDarkMode}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 260, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 560, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },
  headerShadowWrap: {
    backgroundColor: HEADER_EDGE,
    paddingBottom: HEADER_EDGE_DEPTH,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
    zIndex: 10,
  },
  headerContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingTop: 50,
    paddingBottom: 22,
    paddingHorizontal: 20,
    overflow: "hidden",
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  headerCircle1: { width: 140, height: 140, top: -40, left: -40 },
  headerCircle2: { width: 90, height: 90, top: 40, right: "30%" },
  headerCircle3: { width: 180, height: 180, top: -60, right: -50 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerSpacer: { width: 42 },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 140 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 14,
    marginTop: 4,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
  },
  iconChip: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: { flex: 1, fontSize: 17, fontWeight: "bold", letterSpacing: -0.2 },
  eyebrow: { fontSize: 12, marginBottom: 2 },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  conditionText: { fontSize: 17, fontWeight: "bold", letterSpacing: -0.2 },
  description: { fontSize: 14, lineHeight: 22 },
  pictureCard: { padding: 0, overflow: "hidden" },
  imageWrapper: { height: 190, width: "100%", position: "relative" },
  image: { width: "100%", height: "100%", resizeMode: "cover" },
  overlay: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  viewMoreText: { color: "white", fontSize: 12, fontWeight: "bold" },
  pictureFooter: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pictureFooterText: { fontSize: 13, fontWeight: "600" },
  summaryTiles: { flexDirection: "row", gap: 10, marginBottom: 16 },
  summaryTile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  summaryLabel: { fontSize: 11, marginBottom: 4 },
  summaryValue: { fontSize: 15, fontWeight: "bold" },
  selectLabel: { fontSize: 12, marginBottom: 8 },
  selectPhotoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  selectPhotoLabel: { fontSize: 15, fontWeight: "bold", marginBottom: 2 },
  selectPhotoSub: { fontSize: 12 },
  rowList: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowText: { flex: 1, fontSize: 14, lineHeight: 20 },
  saveAllText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 16 },
});
