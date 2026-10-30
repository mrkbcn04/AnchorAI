import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Alert,
  Animated,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";
import ConfirmDeleteResults from "../../components/ConfirmDeleteResults";
import LoadingDots from "../../components/LoadingDots";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import SavedResultsInfo from "../../components/SavedResultsInfo";
import SavedResultsExitWarning from "../../components/SavedResultsExitWarning";
import SavedResultsTrash from "../../components/SavedResultsTrash";
import AssessmentSortingModal, {
  AssessmentSortOption,
} from "../../components/AssessmentSortingModal";

const APP_COLOR = "#DF475A";
const API_BASE_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const MAX_SAVED_LIMIT = 20;

const TAB_ACCENTS = {
  Structural: "#2F6FED",
  "Fire/Electrical": "#F26B21",
};

type TabName = "Structural" | "Fire/Electrical";

const withAlpha = (hex: string, alpha: string) =>
  hex && hex.startsWith("#") && hex.length >= 7
    ? `${hex.slice(0, 7)}${alpha}`
    : hex;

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

interface SavedItem {
  id: string;
  _id?: string;
  hazardType?: string;
  category?: string;
  date: string;
  type?: "Full Assessment";
  imageUri?: string;
  classification?: string;
  definition?: string;
  causes?: string;
  effects?: string;
  action?: string;
  structureName?: string;
  structureType?: string;
  totalFloors?: string | number;
  totalRooms?: string | number;
  photoCount?: number;
  condition?: string;
  conditionColor?: string;
  status?: string;
  photos?: any[];
  general_report?: string;
  isTrashed?: boolean;
  trashedAt?: string;
}

const getIconForStructure = (type?: string) => {
  const lowerType = type?.toLowerCase() || "";
  if (lowerType.includes("residential") || lowerType.includes("house"))
    return "home";
  if (lowerType.includes("apartment")) return "office-building";
  if (lowerType.includes("commercial")) return "store";
  if (lowerType.includes("school")) return "school";
  if (lowerType.includes("industrial")) return "factory";
  return "domain";
};

const getStatusColor = (status: string) => {
  const s = (status || "Unknown").toLowerCase();
  if (s.includes("excellent") || s.includes("safe")) return "#10B981";
  if (s.includes("good")) return "#F59E0B";
  if (s.includes("caution")) return "#EAB308";
  if (s.includes("poor")) return "#F97316";
  if (s.includes("intervention") || s.includes("dangerous")) return "#EF4444";
  return "#6B7280";
};

const SkeletonPulse = ({
  style,
  isDarkMode,
}: {
  style: any;
  isDarkMode: boolean;
}) => {
  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulseAnim]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: pulseAnim,
          backgroundColor: isDarkMode ? "#334155" : "#E5E7EB",
        },
      ]}
    />
  );
};

export default function SavedResults() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? darkColors : lightColors;
  const { user } = useUser();
  const { width: screenWidth } = useWindowDimensions();
  const isCompactBar = screenWidth < 400;

  const [activeTab, setActiveTab] = useState<TabName>("Structural");
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOpeningItem, setIsOpeningItem] = useState(false);

  const [infoVisible, setInfoVisible] = useState(false);
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isConfirmDeleteVisible, setIsConfirmDeleteVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  const [showExitWarning, setShowExitWarning] = useState(false);

  const [sortOrder, setSortOrder] = useState<AssessmentSortOption>("DateDesc");
  const [showSortModal, setShowSortModal] = useState(false);
  const [visibleQuickCount, setVisibleQuickCount] = useState(2);
  const [visibleFullCount, setVisibleFullCount] = useState(2);

  useEffect(() => {
    setVisibleQuickCount(2);
    setVisibleFullCount(2);
  }, [activeTab, sortOrder]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSavedResults();
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (isSelectionMode) {
          setIsSelectionMode(false);
          setSelectedIds(new Set());
        } else {
          setShowExitWarning(true);
        }
        return true;
      });
      return () => sub.remove();
    }, [isSelectionMode]),
  );

  const loadSavedResults = async () => {
    try {
      if (!isRefreshing) setLoading(true);
      const localDataRaw = await AsyncStorage.getItem("SAVED_RESULTS");
      let localData: SavedItem[] = localDataRaw ? JSON.parse(localDataRaw) : [];

      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user?.id) accountId = user.id;
      const userEmail =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail"));

      const netInfo = await NetInfo.fetch();

      if (netInfo.isConnected && (userEmail || accountId)) {
        try {
          const queryParams = new URLSearchParams();
          if (userEmail) queryParams.append("email", userEmail);
          if (accountId) queryParams.append("accountId", accountId);

          const response = await fetch(
            `${API_BASE_URL}/api/savedAssessments/get-items?${queryParams.toString()}`,
            { headers: { Authorization: `Bearer ${HF_API_TOKEN}` } },
          );
          if (response.ok) {
            const serverData = await response.json();
            const serverMapped: SavedItem[] = serverData.map((s: any) => {
              let finalImageUri = s.imageBase64 || s.imageUri;
              if (
                finalImageUri &&
                !finalImageUri.startsWith("http") &&
                !finalImageUri.startsWith("file://") &&
                !finalImageUri.startsWith("data:image")
              ) {
                finalImageUri = `data:image/jpeg;base64,${finalImageUri}`;
              }
              let finalCondition = s.condition;
              if (s.hazardType === "Full Assessment") {
                if (!finalCondition || finalCondition === s.classification)
                  finalCondition = "Assessment Complete";
              } else {
                finalCondition = s.condition || s.classification;
              }
              const normalizedId = String(s.id || s._id);
              return {
                id: normalizedId,
                _id: s._id ? String(s._id) : undefined,
                type:
                  s.hazardType === "Full Assessment"
                    ? "Full Assessment"
                    : undefined,
                hazardType: s.hazardType,
                category: s.category,
                date: s.date || s.createdAt || new Date().toISOString(),
                imageUri: finalImageUri,
                classification: s.classification,
                condition: finalCondition,
                conditionColor:
                  s.conditionColor || getStatusColor(finalCondition),
                definition: s.definition,
                causes: s.causes,
                effects: s.effects,
                action: s.action,
                structureName:
                  s.hazardType === "Full Assessment"
                    ? s.classification
                    : undefined,
                general_report: s.definition,
                totalFloors: s.totalFloors,
                totalRooms: s.totalRooms,
                photoCount: s.photoCount,
                photos: s.photos,
                isTrashed: Boolean(s.isTrashed),
                trashedAt: s.trashedAt || undefined,
              };
            });

            // Use server list as authoritative truth when online; only enrich display fields from localMatch
            const merged: SavedItem[] = serverMapped.map((sm) => {
              const localMatch = localData.find(
                (l) =>
                  String(l.id) === String(sm.id) ||
                  (l._id && sm._id && String(l._id) === String(sm._id)),
              );
              return localMatch
                ? {
                    ...localMatch,
                    ...sm,
                    id: sm.id,
                    _id: sm._id,
                    isTrashed: sm.isTrashed,
                    trashedAt: sm.trashedAt,
                  }
                : sm;
            });

            merged.sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            );
            setSavedItems(merged);
            await AsyncStorage.setItem("SAVED_RESULTS", JSON.stringify(merged));
            return;
          }
        } catch (syncError) {
          console.log("Failed to sync with server:", syncError);
        }
      }
      localData.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
      setSavedItems(localData);
    } catch (error) {
      console.error("Failed to load saved results", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadSavedResults();
    setIsRefreshing(false);
  }, [user]);

  const activeItems = savedItems.filter((item) => !item.isTrashed);
  const trashedItems = savedItems.filter((item) => item.isTrashed);

  const filteredItems = activeItems.filter((item) => {
    const itemType = item.category || item.hazardType || "Structural";
    return itemType === activeTab;
  });

  const getConditionRank = (cond?: string) => {
    const s = (cond || "unknown").toLowerCase();
    if (s.includes("excellent") || s.includes("safe") || s.includes("complete"))
      return 1;
    if (s.includes("good")) return 2;
    if (s.includes("poor")) return 3;
    if (s.includes("caution")) return 3.5;
    if (
      s.includes("intervention") ||
      s.includes("dangerous") ||
      s.includes("critical")
    )
      return 4;
    return 5;
  };

  const sortItemsArray = (items: SavedItem[]) => {
    return [...items].sort((a, b) => {
      if (sortOrder === "DateDesc")
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortOrder === "DateAsc")
        return new Date(a.date).getTime() - new Date(b.date).getTime();

      if (sortOrder === "NameAsc") {
        const nameA = a.structureName || a.classification || "";
        const nameB = b.structureName || b.classification || "";
        return nameA.localeCompare(nameB);
      }
      if (sortOrder === "NameDesc") {
        const nameA = a.structureName || a.classification || "";
        const nameB = b.structureName || b.classification || "";
        return nameB.localeCompare(nameA);
      }

      if (sortOrder === "CondAsc")
        return getConditionRank(a.condition) - getConditionRank(b.condition);
      if (sortOrder === "CondDesc")
        return getConditionRank(b.condition) - getConditionRank(a.condition);

      return 0;
    });
  };

  const singleScans = sortItemsArray(
    filteredItems.filter((item) => item.type !== "Full Assessment"),
  );
  const fullAssessments = sortItemsArray(
    filteredItems.filter((item) => item.type === "Full Assessment"),
  );

  const accent = TAB_ACCENTS[activeTab];

  const handleLongPress = (id: string) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedIds(new Set([id]));
    }
  };

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
    if (newSelected.size === 0) setIsSelectionMode(false);
  };

  const handleDelete = async () => {
    setIsConfirmDeleteVisible(false);
    setIsDeleting(true);
    try {
      const now = new Date().toISOString();
      const targetItems = savedItems.filter((item) => selectedIds.has(item.id));

      // Collect both custom `id` and MongoDB `_id`
      const serverIds = Array.from(
        new Set(
          targetItems
            .flatMap((item) => [item.id, item._id])
            .filter((v): v is string => Boolean(v)),
        ),
      );

      const newItems = savedItems.map((item) =>
        selectedIds.has(item.id)
          ? { ...item, isTrashed: true, trashedAt: now }
          : item,
      );
      setSavedItems(newItems);
      await AsyncStorage.setItem("SAVED_RESULTS", JSON.stringify(newItems));

      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user?.id) accountId = user.id;
      const userEmail =
        user?.primaryEmailAddress?.emailAddress ||
        (await AsyncStorage.getItem("userEmail"));

      await fetch(`${API_BASE_URL}/api/savedAssessments/trash`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          ids: serverIds,
          accountId,
          email: userEmail,
        }),
      });

      setIsSelectionMode(false);
      setSelectedIds(new Set());
    } catch (error) {
      Alert.alert("Error", "Failed to move items to trash.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Direct state updater when items are restored or permanently deleted inside Trash Modal
  const handleTrashStateChange = useCallback(
    async (action: "restore" | "delete", targetIds: string[]) => {
      const idSet = new Set(targetIds.map(String));
      setSavedItems((prev) => {
        let updated: SavedItem[];
        if (action === "restore") {
          updated = prev.map((item) =>
            idSet.has(String(item.id)) ||
            (item._id && idSet.has(String(item._id)))
              ? { ...item, isTrashed: false, trashedAt: undefined }
              : item,
          );
        } else {
          updated = prev.filter(
            (item) =>
              !idSet.has(String(item.id)) &&
              !(item._id && idSet.has(String(item._id))),
          );
        }
        AsyncStorage.setItem("SAVED_RESULTS", JSON.stringify(updated)).catch(
          () => {},
        );
        return updated;
      });
    },
    [],
  );

  const handleSingleScanPress = withPreventDoubleTap((item: SavedItem) => {
    if (isSelectionMode) return;
    setIsOpeningItem(true);
    setTimeout(() => {
      setIsOpeningItem(false);
      router.push({
        pathname: "/(tabs)/scanner/single-scan-result",
        params: {
          uri: item.imageUri,
          classification: item.classification,
          condition: item.condition,
          category: item.category || item.hazardType,
          type: item.category || item.hazardType,
          definition: item.definition,
          causes: item.causes,
          effects: item.effects,
          action: item.action,
          date: item.date,
          isSaved: "true",
          viewOnly: "true",
        },
      });
    }, 600);
  });

  const handleFullAssessmentPress = withPreventDoubleTap((item: SavedItem) => {
    if (isSelectionMode) return;
    setIsOpeningItem(true);
    setTimeout(() => {
      setIsOpeningItem(false);
      router.push({
        pathname: "/(tabs)/scanner/full-assessment-result",
        params: {
          name: item.structureName,
          hazardType: item.hazardType,
          results: JSON.stringify(item.photos || []),
          condition: item.condition,
          general_report: item.general_report,
          totalFloors: item.totalFloors?.toString(),
          totalRooms: item.totalRooms?.toString(),
          coverImage: item.imageUri,
          isSaved: "true",
          viewOnly: "true",
        },
      });
    }, 600);
  });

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

  const styles = createStyles(colors, isDarkMode);
  const isEmpty = singleScans.length === 0 && fullAssessments.length === 0;

  const renderCheckbox = (selected: boolean) => (
    <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
      {selected && <Ionicons name="checkmark" size={14} color="white" />}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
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
      <Modal transparent visible={isOpeningItem} animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={APP_COLOR} />
            <Text style={styles.loadingText}>Opening Assessment...</Text>
          </View>
        </View>
      </Modal>

      <SavedResultsInfo
        visible={infoVisible}
        onClose={() => setInfoVisible(false)}
      />
      <ConfirmDeleteResults
        visible={isConfirmDeleteVisible}
        count={selectedIds.size}
        onCancel={() => setIsConfirmDeleteVisible(false)}
        onConfirm={handleDelete}
      />
      <AssessmentSortingModal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
      />
      <LoadingDots visible={isDeleting} label="Moving to Trash..." />
      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />

      <SavedResultsExitWarning
        visible={showExitWarning}
        onClose={() => setShowExitWarning(false)}
        onConfirm={() => {
          setShowExitWarning(false);
          router.dismissTo("/(tabs)/scanner");
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={["#DF475A"]}
            tintColor="#DF475A"
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={() => setShowExitWarning(true)}
              style={styles.iconButton}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={{ marginLeft: 14, flex: 1, paddingRight: 10 }}>
              <Text
                style={styles.headerTitle}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Saved Results
              </Text>
              <View style={styles.titleLine} />
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <TouchableOpacity
              onPress={() => setShowSortModal(true)}
              style={[styles.iconButton, { marginRight: 8 }]}
            >
              <MaterialCommunityIcons
                name="sort-variant"
                size={22}
                color={colors.text}
              />
            </TouchableOpacity>

            {!isSelectionMode && (
              <TouchableOpacity
                onPress={() => setShowTrashModal(true)}
                style={[styles.iconButton, { marginRight: 8 }]}
              >
                <Ionicons name="trash-outline" size={20} color={colors.text} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => setInfoVisible(true)}
              style={styles.iconButton}
            >
              <Ionicons
                name="information-circle-outline"
                size={22}
                color={colors.text}
              />
            </TouchableOpacity>
          </View>
        </View>

        <LinearGradient
          colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroCircleBig} />
          <View style={styles.heroCircleSmall} />
          <View style={styles.heroTextCol}>
            <Text style={styles.heroLabel}>{activeTab} results</Text>
            <Text style={styles.heroTitle}>
              {filteredItems.length}{" "}
              {filteredItems.length === 1 ? "saved result" : "saved results"}
            </Text>
            <Text style={styles.heroMessage}>
              Open any scan to review its hazard reading. Press and hold a card
              to select and move to trash.
            </Text>
            <View style={styles.heroPillRow}>
              <View style={styles.heroStatusPill}>
                <MaterialCommunityIcons
                  name="line-scan"
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={styles.heroStatusText}>
                  {singleScans.length} Quick
                </Text>
              </View>
              <View style={styles.heroStatusPill}>
                <MaterialCommunityIcons
                  name="clipboard-text-outline"
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={styles.heroStatusText}>
                  {fullAssessments.length} Full
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.heroIconWrap}>
            <MaterialCommunityIcons
              name="folder-star-outline"
              size={54}
              color="rgba(255,255,255,0.9)"
            />
          </View>
        </LinearGradient>

        <View style={styles.limitHeader}>
          <View style={styles.limitTextRow}>
            <Text style={styles.limitTextLabel}>Saved Assessments Limit</Text>
            <Text style={styles.limitTextLabel}>
              <Text
                style={{
                  fontWeight: "bold",
                  color:
                    activeItems.length >= MAX_SAVED_LIMIT
                      ? "#EF4444"
                      : APP_COLOR,
                }}
              >
                {activeItems.length}
              </Text>{" "}
              / {MAX_SAVED_LIMIT}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min((activeItems.length / MAX_SAVED_LIMIT) * 100, 100)}%`,
                },
                activeItems.length >= MAX_SAVED_LIMIT && {
                  backgroundColor: "#EF4444",
                },
              ]}
            />
          </View>
          {activeItems.length >= MAX_SAVED_LIMIT && (
            <Text style={styles.limitWarningText}>
              Storage full. Move assessments to trash to save new scans.
            </Text>
          )}
        </View>

        <View style={styles.tabContainer}>
          {(["Structural", "Fire/Electrical"] as TabName[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                activeOpacity={0.85}
                style={[
                  styles.tab,
                  isActive && { backgroundColor: TAB_ACCENTS[tab] },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <MaterialCommunityIcons
                  name={tab === "Structural" ? "home-city-outline" : "fire"}
                  size={16}
                  color={isActive ? "#FFFFFF" : colors.textSecondary}
                />
                <Text
                  style={[styles.tabText, isActive && styles.activeTabText]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading && !isRefreshing ? (
          <View style={{ marginTop: 30 }}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Loading Scans</Text>
            </View>
            <View style={styles.card}>
              <SkeletonPulse isDarkMode={isDarkMode} style={styles.cardImage} />
              <View style={styles.cardContent}>
                <SkeletonPulse
                  isDarkMode={isDarkMode}
                  style={{
                    width: "80%",
                    height: 18,
                    borderRadius: 4,
                    marginBottom: 8,
                  }}
                />
                <SkeletonPulse
                  isDarkMode={isDarkMode}
                  style={{
                    width: "50%",
                    height: 12,
                    borderRadius: 4,
                    marginBottom: 8,
                  }}
                />
                <View style={{ flex: 1 }} />
                <SkeletonPulse
                  isDarkMode={isDarkMode}
                  style={{ width: "100%", height: 32, borderRadius: 8 }}
                />
              </View>
            </View>
          </View>
        ) : (
          <>
            {isEmpty && (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyIconWrap,
                    { backgroundColor: withAlpha(accent, "1F") },
                  ]}
                >
                  <Ionicons
                    name="folder-open-outline"
                    size={34}
                    color={accent}
                  />
                </View>
                <Text style={styles.emptyTitle}>No saved results yet</Text>
                <Text style={styles.emptyText}>
                  Run a scan and save the result. It will show up here.
                </Text>
              </View>
            )}

            {singleScans.length > 0 && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Quick Scans</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>
                      {singleScans.length}
                    </Text>
                  </View>
                </View>
                {singleScans.slice(0, visibleQuickCount).map((item) => {
                  const selected = isSelectionMode && selectedIds.has(item.id);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        if (isSelectionMode) {
                          toggleSelection(item.id);
                        } else {
                          handleSingleScanPress(item);
                        }
                      }}
                      onLongPress={() => handleLongPress(item.id)}
                      delayLongPress={800}
                      style={({ pressed }) => [
                        styles.card,
                        selected && styles.selectedCard,
                        pressed && styles.cardPressed,
                      ]}
                    >
                      <Image
                        source={{ uri: item.imageUri }}
                        style={styles.cardImage}
                      />
                      <View style={styles.cardContent}>
                        <View style={styles.cardHeader}>
                          <View
                            style={[
                              styles.categoryChip,
                              { backgroundColor: withAlpha(accent, "1F") },
                            ]}
                          >
                            <Text
                              style={[
                                styles.categoryChipText,
                                { color: accent },
                              ]}
                            >
                              {item.category || item.hazardType || "Structural"}
                            </Text>
                          </View>
                          {isSelectionMode && renderCheckbox(selected)}
                        </View>
                        <Text style={styles.classification} numberOfLines={2}>
                          {item.condition || "Unknown Hazard"}
                        </Text>
                        <View style={styles.metaRow}>
                          <Ionicons
                            name="calendar-outline"
                            size={13}
                            color={colors.textSecondary}
                          />
                          <Text style={styles.date}>
                            Scanned on{" "}
                            {new Date(item.date).toLocaleDateString()}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.viewButton,
                            isSelectionMode && { opacity: 0.5 },
                          ]}
                        >
                          <Text style={styles.viewButtonText}>
                            View Details
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={14}
                            color={APP_COLOR}
                          />
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
                {singleScans.length > visibleQuickCount && (
                  <TouchableOpacity
                    style={{ paddingVertical: 15, alignItems: "center" }}
                    onPress={() => setVisibleQuickCount((prev) => prev + 2)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontWeight: "bold",
                      }}
                    >
                      -- TAP TO LOAD MORE --
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {fullAssessments.length > 0 && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Full Assessments</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>
                      {fullAssessments.length}
                    </Text>
                  </View>
                </View>
                {fullAssessments.slice(0, visibleFullCount).map((item) => {
                  const selected = isSelectionMode && selectedIds.has(item.id);
                  const conditionColor =
                    item.conditionColor || colors.textSecondary;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        if (isSelectionMode) {
                          toggleSelection(item.id);
                        } else {
                          handleFullAssessmentPress(item);
                        }
                      }}
                      onLongPress={() => handleLongPress(item.id)}
                      delayLongPress={800}
                      style={({ pressed }) => [
                        styles.fullCard,
                        selected && styles.selectedCard,
                        pressed && styles.cardPressed,
                      ]}
                    >
                      <View style={styles.fullCardHeader}>
                        <View
                          style={[
                            styles.iconContainer,
                            { backgroundColor: withAlpha(accent, "1F") },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name={getIconForStructure(item.structureType)}
                            size={22}
                            color={accent}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.fullCardTitle} numberOfLines={1}>
                            {item.structureName}
                          </Text>
                          <Text style={styles.fullCardDate}>
                            {item.structureType || "Structure"} •{" "}
                            {new Date(item.date).toLocaleDateString()}
                          </Text>
                        </View>
                        {isSelectionMode && renderCheckbox(selected)}
                      </View>
                      <View style={styles.fullCardBody}>
                        <View
                          style={[
                            styles.conditionPill,
                            {
                              backgroundColor: withAlpha(conditionColor, "1F"),
                            },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name="shield-check"
                            size={15}
                            color={conditionColor}
                          />
                          <Text
                            style={[
                              styles.conditionText,
                              { color: conditionColor },
                            ]}
                          >
                            {item.condition || "Assessment Complete"}
                          </Text>
                        </View>
                        <View style={styles.statRow}>
                          <View style={styles.statChip}>
                            <MaterialCommunityIcons
                              name="stairs"
                              size={14}
                              color={colors.textSecondary}
                            />
                            <Text style={styles.statText}>
                              {item.totalFloors || "?"} Floors
                            </Text>
                          </View>
                          <View style={styles.statChip}>
                            <MaterialCommunityIcons
                              name="door"
                              size={14}
                              color={colors.textSecondary}
                            />
                            <Text style={styles.statText}>
                              {item.totalRooms || "?"} Rooms
                            </Text>
                          </View>
                          <View style={styles.statChip}>
                            <Ionicons
                              name="images-outline"
                              size={14}
                              color={colors.textSecondary}
                            />
                            <Text style={styles.statText}>
                              {item.photoCount ?? 0} Photos
                            </Text>
                          </View>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.fullViewButton,
                          isSelectionMode && { opacity: 0.5 },
                        ]}
                      >
                        <Text style={styles.fullViewButtonText}>
                          View Assessment Report
                        </Text>
                        <Ionicons
                          name="arrow-forward"
                          size={16}
                          color={APP_COLOR}
                        />
                      </View>
                    </Pressable>
                  );
                })}

                {fullAssessments.length > visibleFullCount && (
                  <TouchableOpacity
                    style={{ paddingVertical: 15, alignItems: "center" }}
                    onPress={() => setVisibleFullCount((prev) => prev + 2)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontWeight: "bold",
                      }}
                    >
                      -- TAP TO LOAD MORE --
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}
        <View style={{ height: 200 }} />
      </ScrollView>

      {isSelectionMode && (
        <View style={styles.deleteBarContainer}>
          <View style={styles.deleteBarCount}>
            <View style={styles.deleteBarDot} />
            <Text style={styles.deleteBarCountText} numberOfLines={1}>
              {selectedIds.size} selected
            </Text>
          </View>
          <View style={styles.deleteBarActions}>
            <TouchableOpacity
              onPress={() => {
                setIsSelectionMode(false);
                setSelectedIds(new Set());
              }}
              style={styles.deleteBarCancel}
            >
              <Text style={styles.deleteBarCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (isOffline) {
                  setShowOfflineModal(true);
                  return;
                }
                setIsConfirmDeleteVisible(true);
              }}
              disabled={selectedIds.size === 0}
              style={[
                styles.deleteBarDelete,
                selectedIds.size === 0 && { opacity: 0.5 },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
              <Text style={styles.deleteBarDeleteText} numberOfLines={1}>
                {isCompactBar ? "Trash" : "Trash"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <SavedResultsTrash
        visible={showTrashModal}
        onClose={() => setShowTrashModal(false)}
        items={trashedItems}
        activeCount={activeItems.length}
        onActionComplete={handleTrashStateChange}
        onSuccess={loadSavedResults}
      />
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingHorizontal: 20, paddingTop: 56 },
    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 240, height: 240, top: -60, right: -90 },
    pageCircle2: { width: 190, height: 190, top: 480, left: -80 },
    pageCircle3: { width: 260, height: 260, bottom: -100, right: -70 },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    headerLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
    headerTitle: { fontSize: 22, fontWeight: "bold", color: colors.text },
    titleLine: {
      width: 48,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 8,
      borderRadius: 2,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    heroCard: {
      borderRadius: 28,
      padding: 22,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      elevation: 6,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: isDarkMode ? 0.35 : 0.3,
      shadowRadius: 14,
    },
    heroCircleBig: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(255,255,255,0.10)",
      top: -70,
      right: -50,
    },
    heroCircleSmall: {
      position: "absolute",
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: "rgba(255,255,255,0.08)",
      bottom: -20,
      left: 90,
    },
    heroTextCol: { flex: 1, paddingRight: 10 },
    heroLabel: {
      color: "rgba(255,255,255,0.85)",
      fontSize: 13,
      fontWeight: "600",
    },
    heroTitle: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "800",
      letterSpacing: -0.3,
      marginTop: 4,
      marginBottom: 6,
    },
    heroMessage: {
      color: "rgba(255,255,255,0.92)",
      fontSize: 12.5,
      lineHeight: 17,
    },
    heroPillRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginTop: 12,
      gap: 8,
    },
    heroStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.16)",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 14,
    },
    heroStatusText: {
      color: "#FFFFFF",
      fontSize: 11.5,
      fontWeight: "600",
      marginLeft: 6,
    },
    heroIconWrap: {
      width: 84,
      height: 84,
      borderRadius: 24,
      backgroundColor: "rgba(255,255,255,0.14)",
      justifyContent: "center",
      alignItems: "center",
    },
    limitHeader: { marginTop: 22, marginBottom: 8 },
    limitTextRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    limitTextLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      fontWeight: "600",
    },
    progressBarBg: {
      height: 6,
      backgroundColor: isDarkMode ? "#334155" : "#E5E7EB",
      borderRadius: 3,
      overflow: "hidden",
    },
    progressBarFill: {
      height: "100%",
      backgroundColor: APP_COLOR,
      borderRadius: 3,
    },
    limitWarningText: {
      color: "#EF4444",
      fontSize: 12,
      marginTop: 6,
      fontWeight: "500",
    },
    tabContainer: {
      flexDirection: "row",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 22,
      padding: 4,
      marginTop: 22,
    },
    tab: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: 18,
    },
    tabText: {
      color: colors.textSecondary,
      fontWeight: "600",
      fontSize: 13,
      marginLeft: 6,
    },
    activeTabText: { color: "#FFFFFF", fontWeight: "700" },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 26,
      marginBottom: 14,
    },
    sectionTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
    countBadge: {
      marginLeft: 10,
      minWidth: 24,
      height: 24,
      paddingHorizontal: 8,
      borderRadius: 12,
      backgroundColor: withAlpha(APP_COLOR, "1F"),
      justifyContent: "center",
      alignItems: "center",
    },
    countBadgeText: { color: APP_COLOR, fontSize: 12, fontWeight: "700" },
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      marginBottom: 12,
      flexDirection: "row",
      padding: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    cardImage: {
      width: 100,
      height: 128,
      borderRadius: 14,
      backgroundColor: colors.border,
    },
    cardContent: { flex: 1, marginLeft: 14, justifyContent: "space-between" },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    categoryChip: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    categoryChipText: { fontSize: 11, fontWeight: "700" },
    classification: {
      fontSize: 15.5,
      fontWeight: "700",
      color: colors.text,
      lineHeight: 20,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 4,
      marginBottom: 10,
    },
    date: { fontSize: 12, color: colors.textSecondary, marginLeft: 5 },
    viewButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "flex-start",
      backgroundColor: withAlpha(APP_COLOR, "1F"),
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 14,
    },
    viewButtonText: {
      color: APP_COLOR,
      fontWeight: "700",
      fontSize: 12,
      marginRight: 6,
    },
    fullCard: {
      backgroundColor: colors.card,
      borderRadius: 22,
      marginBottom: 12,
      overflow: "hidden",
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    fullCardHeader: { flexDirection: "row", padding: 14, alignItems: "center" },
    iconContainer: {
      width: 42,
      height: 42,
      borderRadius: 21,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    fullCardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
    fullCardDate: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    fullCardBody: { paddingHorizontal: 14, paddingBottom: 14 },
    conditionPill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 14,
      marginBottom: 10,
    },
    conditionText: { fontSize: 12, fontWeight: "700", marginLeft: 6 },
    statRow: { flexDirection: "row", flexWrap: "wrap" },
    statChip: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDarkMode
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.04)",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      marginRight: 8,
      marginBottom: 6,
    },
    statText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginLeft: 5,
      fontWeight: "500",
    },
    fullViewButton: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 13,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: withAlpha(APP_COLOR, "0F"),
    },
    fullViewButtonText: {
      color: APP_COLOR,
      fontWeight: "700",
      fontSize: 13,
      marginRight: 6,
    },
    selectedCard: {
      borderColor: APP_COLOR,
      backgroundColor: withAlpha(APP_COLOR, isDarkMode ? "22" : "12"),
    },
    cardPressed: { opacity: 0.92 },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    checkboxSelected: { backgroundColor: APP_COLOR, borderColor: APP_COLOR },
    emptyState: { alignItems: "center", marginTop: 48, paddingHorizontal: 30 },
    emptyIconWrap: {
      width: 76,
      height: 76,
      borderRadius: 38,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 6,
    },
    emptyText: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 18,
      textAlign: "center",
    },
    deleteBarContainer: {
      position: "absolute",
      bottom: 110,
      left: 20,
      right: 20,
      backgroundColor: colors.card,
      borderRadius: 50,
      paddingVertical: 12,
      paddingLeft: 18,
      paddingRight: 10,
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 8,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDarkMode ? 0.4 : 0.15,
      shadowRadius: 12,
      elevation: 10,
      zIndex: 100,
    },
    deleteBarCount: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      minWidth: 0,
    },
    deleteBarDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: APP_COLOR,
      marginRight: 8,
    },
    deleteBarCountText: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 14,
      flexShrink: 1,
    },
    deleteBarActions: {
      flexDirection: "row",
      alignItems: "center",
      flexShrink: 0,
    },
    deleteBarCancel: { paddingHorizontal: 10, paddingVertical: 10 },
    deleteBarCancelText: {
      color: colors.textSecondary,
      fontWeight: "700",
      fontSize: 14,
    },
    deleteBarDelete: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: APP_COLOR,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 24,
      flexShrink: 0,
    },
    deleteBarDeleteText: {
      color: "#FFFFFF",
      fontWeight: "700",
      fontSize: 14,
      marginLeft: 6,
    },
    loadingOverlay: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      justifyContent: "center",
      alignItems: "center",
    },
    loadingBox: {
      backgroundColor: colors.card,
      padding: 24,
      borderRadius: 20,
      alignItems: "center",
      gap: 12,
    },
    loadingText: {
      color: colors.textSecondary,
      fontWeight: "600",
      fontSize: 14,
    },
  });
