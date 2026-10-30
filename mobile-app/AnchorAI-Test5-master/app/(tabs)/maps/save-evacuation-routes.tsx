import { useUser } from "@clerk/clerk-expo";
import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";

import ConfrimSoftDeleteRoute from "../../components/ConfrimSoftDeleteRoute";
import InfoSavedRoute from "../../components/InfoSavedRoute";
import OfflineModeAccount from "../../components/OfflineModeAccount";
import SavedRoutesTrash from "../../components/SavedRoutesTrash";
import MapsSortingModal, {
  MapSortOption,
} from "../../components/MapsSortingModal";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    if (func) func(...args);
  };
};

const { width, height } = Dimensions.get("window");
const MAX_SAVED_LIMIT = 20;

const APP_COLOR = "#DF475A";

const withAlpha = (hex: string, alpha: string) =>
  hex && hex.startsWith("#") && hex.length >= 7
    ? `${hex.slice(0, 7)}${alpha}`
    : hex;

const SOURCE_THEME = {
  current: {
    main: "#DF475A",
    dark: "#9C2836",
    gradient: ["#F3808D", "#DF475A", "#9C2836"] as [string, string, string],
    tintLight: "#FFF1F3",
    tintDark: "#2E2226",
    label: "CURRENT LOCATION",
    icon: "navigate-circle" as const,
  },
  custom: {
    main: "#4A90E2",
    dark: "#2F63A8",
    gradient: ["#79C0FF", "#4A90E2", "#2F63A8"] as [string, string, string],
    tintLight: "#EEF5FF",
    tintDark: "#1B2A3F",
    label: "CUSTOM STARTING POINT",
    icon: "pin" as const,
  },
};

const SOURCE_ACCENTS = {
  current: SOURCE_THEME.current.main,
  custom: SOURCE_THEME.custom.main,
};

interface SavedRoute {
  id: string;
  _id?: string;
  centerId: string;
  centerName: string;
  centerAddress: string;
  distanceKm: string;
  durationMin: string;
  fromLabel: string;
  toLabel: string;
  sourceType: "current" | "custom";
  customLocationName: string | null;
  savedAt: string;
  hasPdf?: boolean;
  pdfBase64?: string | null;
  pdfSafeName?: string | null;
  pdfGeneratedAt?: string | null;
  destLat: number;
  destLon: number;
  originLat: number | null;
  originLon: number | null;
  isTrashed?: boolean;
  trashedAt?: string;
}

function BouncyPill({
  onPress,
  disabled,
  gradientColors,
  baseColor,
  height = 38,
  depth = 4,
  width = 145,
  children,
}: {
  onPress: () => void;
  disabled?: boolean;
  gradientColors: [string, string, string];
  baseColor: string;
  height?: number;
  depth?: number;
  width?: number;
  children: React.ReactNode;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const pressIn = () =>
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  const pressOut = () =>
    Animated.spring(pressAnim, {
      toValue: 0,
      friction: 3.5,
      tension: 180,
      useNativeDriver: true,
    }).start();

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });

  return (
    <View
      style={{ width, height: height + depth, opacity: disabled ? 0.5 : 1 }}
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
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={{ flex: 1, borderRadius: 9999 }}
        >
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 9999,
              paddingHorizontal: 16,
            }}
          >
            {children}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

export default function SavedEvacuationRoutes() {
  const router = useRouter();
  const { user } = useUser();
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? darkColors : lightColors;
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const scrollViewRef = useRef<ScrollView>(null);

  const [evacuationCenters, setEvacuationCenters] = useState<any[]>([]);
  const [routes, setRoutes] = useState<SavedRoute[]>([]);
  const [centerImages, setCenterImages] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isOffline, setIsOffline] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [showPdfUnavailableModal, setShowPdfUnavailableModal] = useState(false);

  // Trash and Selection State
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [showTrashConfirmModal, setShowTrashConfirmModal] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [infoModalVisible, setInfoModalVisible] = useState(false);

  // Sorting & Pagination States
  const [sortOrder, setSortOrder] = useState<MapSortOption>("Latest");
  const [showSortModal, setShowSortModal] = useState(false);
  const [visibleCurrentCount, setVisibleCurrentCount] = useState(2);
  const [visibleCustomCount, setVisibleCustomCount] = useState(2);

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

  useFocusEffect(
    useCallback(() => {
      loadRoutes();
    }, []),
  );

  const loadCenterImages = async (loadedRoutes: SavedRoute[]) => {
    const newImages: Record<string, string> = {};
    for (const route of loadedRoutes) {
      const cId = route.centerId;
      if (!cId) continue;

      const cacheKey = `center_image_${cId}`;
      const cached = await AsyncStorage.getItem(cacheKey);

      if (cached) {
        newImages[cId] = cached;
      } else {
        try {
          const imgRes = await fetch(
            `https://mrkbcn04-anchorai-backend.hf.space/api/evacuation-centers/${cId}/image`,
            {
              headers: {
                Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
              },
            },
          );
          if (imgRes.ok) {
            const data = await imgRes.json();
            if (data.image) {
              newImages[cId] = data.image;
              await AsyncStorage.setItem(cacheKey, data.image);
            }
          }
        } catch (e) {}
      }
    }
    setCenterImages((prev) => ({ ...prev, ...newImages }));
  };

  const loadRoutes = async () => {
    setIsRefreshing(true);
    try {
      const netInfo = await NetInfo.fetch();
      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user && user.id) accountId = user.id;
      let email = await AsyncStorage.getItem("userEmail");
      if (!email && user && user.primaryEmailAddress?.emailAddress)
        email = user.primaryEmailAddress.emailAddress;

      if (netInfo.isConnected && (accountId || email)) {
        const response = await fetch(
          `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/get-routes?accountId=${encodeURIComponent(accountId ?? "")}&email=${encodeURIComponent(email ?? "")}`,
          {
            headers: {
              Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
            },
          },
        );
        if (response.ok) {
          const serverRoutes = await response.json();
          setRoutes(serverRoutes);
          await AsyncStorage.setItem(
            "savedEvacRoutes",
            JSON.stringify(serverRoutes),
          );
          await loadCenterImages(serverRoutes);
        } else {
          const raw = await AsyncStorage.getItem("savedEvacRoutes");
          const parsed = raw ? JSON.parse(raw) : [];
          setRoutes(parsed);
          await loadCenterImages(parsed);
        }
      } else {
        const raw = await AsyncStorage.getItem("savedEvacRoutes");
        const parsed = raw ? JSON.parse(raw) : [];
        setRoutes(parsed);
        await loadCenterImages(parsed);
      }
    } catch {
      const raw = await AsyncStorage.getItem("savedEvacRoutes");
      const parsed = raw ? JSON.parse(raw) : [];
      setRoutes(parsed);
      await loadCenterImages(parsed);
    } finally {
      setIsRefreshing(false);
    }
  };

  // --- TRASH & DELETION LOGIC ---
  const executeTrash = async () => {
    const idsToTrash = selectedItems;
    setIsSelectionMode(false);
    setSelectedItems([]);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });

    try {
      const netInfo = await NetInfo.fetch();
      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user && user.id) accountId = user.id;
      let email = await AsyncStorage.getItem("userEmail");
      if (!email && user && user.primaryEmailAddress?.emailAddress)
        email = user.primaryEmailAddress.emailAddress;

      const updated = routes.map((r) =>
        idsToTrash.includes(r.id)
          ? { ...r, isTrashed: true, trashedAt: new Date().toISOString() }
          : r,
      );
      await AsyncStorage.setItem("savedEvacRoutes", JSON.stringify(updated));
      setRoutes(updated);

      if ((accountId || email) && netInfo.isConnected) {
        await fetch(
          `https://mrkbcn04-anchorai-backend.hf.space/api/evac-routes/trash-routes`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
            },
            body: JSON.stringify({ accountId, email, routeIds: idsToTrash }),
          },
        );
      }
    } catch {
      Alert.alert("Error", "Failed to move routes to trash.");
    }
  };

  const formatAddress = (text: string) => {
    if (!text) return "";
    const chunks = text.match(/.{1,21}/g);
    return chunks ? chunks.join("\n") : text;
  };

  const toggleSelection = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleCardLongPress = (id: string) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedItems([id]);
    }
  };

  const navigateToMap = useMemo(
    () =>
      withPreventDoubleTap(async (route: SavedRoute) => {
        if (isOffline) {
          setShowPdfUnavailableModal(true);
          return;
        }
        await AsyncStorage.setItem(
          "viewMapRoute",
          JSON.stringify({
            id: route.id,
            centerId: route.centerId,
            destLat: route.destLat,
            destLon: route.destLon,
            originLat: route.originLat ?? null,
            originLon: route.originLon ?? null,
            fromLabel: route.fromLabel,
            toLabel: route.toLabel,
            centerName: route.centerName,
            centerAddress: route.centerAddress,
            distanceKm: route.distanceKm,
            durationMin: route.durationMin,
            sourceType: route.sourceType,
            customLocationName: route.customLocationName,
          }),
        );
        router.push("/(tabs)/maps/view-map");
      }),
    [isOffline, router],
  );

  const handleCardPress = (route: SavedRoute) => {
    if (isSelectionMode) {
      toggleSelection(route.id);
    } else {
      navigateToMap(route);
    }
  };

  const cancelSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedItems([]);
  };

  useEffect(() => {
    setVisibleCurrentCount(2);
    setVisibleCustomCount(2);
  }, [search, sortOrder]);

  const getTime = (dateStr: string) => {
    const time = new Date(dateStr).getTime();
    return isNaN(time) ? 0 : time;
  };

  const sortRoutesArray = (arr: SavedRoute[]) => {
    return [...arr].sort((a, b) => {
      if (sortOrder === "Latest")
        return getTime(b.savedAt) - getTime(a.savedAt);
      if (sortOrder === "Oldest")
        return getTime(a.savedAt) - getTime(b.savedAt);
      if (sortOrder === "NameAsc")
        return a.centerName.localeCompare(b.centerName);
      if (sortOrder === "NameDesc")
        return b.centerName.localeCompare(a.centerName);
      return 0;
    });
  };

  const activeRoutes = routes.filter((r) => !r.isTrashed);
  const trashedRoutes = routes.filter((r) => r.isTrashed);

  const handleSelectAll = () => {
    const currentIds = activeRoutes.map((r) => r.id);
    if (selectedItems.length === currentIds.length) {
      setSelectedItems([]);
      setIsSelectionMode(false);
    } else {
      setSelectedItems(currentIds);
    }
  };

  const trimmed = search.trim();
  const filtered =
    trimmed.length === 0
      ? activeRoutes
      : activeRoutes.filter((r) =>
          r.centerName.toLowerCase().includes(trimmed.toLowerCase()),
        );

  const currentRoutes = sortRoutesArray(
    filtered.filter((r) => r.sourceType === "current"),
  );
  const customRoutes = sortRoutesArray(
    filtered.filter((r) => r.sourceType === "custom"),
  );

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

  const isEmpty = activeRoutes.length === 0;

  const renderCard = (route: SavedRoute) => {
    const isSelected = selectedItems.includes(route.id);
    const isCustom = route.sourceType === "custom";
    const theme = SOURCE_THEME[route.sourceType];
    const sourceColor = theme.main;
    const fromText = isCustom
      ? "From Custom Starting Point"
      : "From Current Location";
    const fromSub = isCustom
      ? `(${route.customLocationName ?? "Custom Location"})`
      : "(Unknown Area)";
    const center = evacuationCenters.find(
      (c) => c.id === route.centerId || c.name === route.centerName,
    );
    const fallbackImg = route.centerId ? centerImages[route.centerId] : null;
    const centerImage = fallbackImg
      ? { uri: fallbackImg }
      : center?.image
        ? { uri: center.image }
        : null;

    return (
      <Pressable
        key={route.id}
        onLongPress={() => handleCardLongPress(route.id)}
        onPress={() => handleCardPress(route)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: isDarkMode ? theme.tintDark : "#FFFFFF",
            borderColor: withAlpha(theme.main, "80"),
            borderBottomColor: theme.dark,
            shadowColor: theme.main,
          },
          isSelectionMode &&
            isSelected && { borderColor: theme.main, borderWidth: 3 },
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.imageContainer}>
          {centerImage ? (
            <Image
              source={centerImage}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="image-outline"
                size={36}
                color={colors.textSecondary}
              />
            </View>
          )}

          <LinearGradient
            colors={theme.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sourceBadge}
          >
            <Ionicons name={theme.icon} size={15} color="#FFF" />
          </LinearGradient>

          {isSelectionMode && (
            <View style={styles.checkboxOverlay}>
              {isSelected ? (
                <Ionicons name="checkmark-circle" size={32} color={APP_COLOR} />
              ) : (
                <Ionicons
                  name="ellipse-outline"
                  size={32}
                  color="rgba(255,255,255,0.85)"
                />
              )}
            </View>
          )}
        </View>

        <LinearGradient
          colors={[theme.gradient[2], theme.gradient[1], theme.gradient[0]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.sourceStrip}
        >
          <Ionicons name={theme.icon} size={14} color="#FFF" />
          <Text style={styles.sourceStripText}>{theme.label}</Text>
        </LinearGradient>

        <View style={styles.cardDetails}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {route.centerName}
          </Text>
          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <View style={styles.dottedLineContainer}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: colors.textSecondary },
                  ]}
                />
                <View
                  style={[styles.line, { backgroundColor: colors.border }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text>
                  <Text style={[styles.sourceLabel, { color: sourceColor }]}>
                    {fromText}{" "}
                  </Text>
                  <Text
                    style={[styles.sourceSub, { color: colors.textSecondary }]}
                  >
                    {fromSub}
                  </Text>
                </Text>
              </View>
            </View>
            <View style={styles.infoRight}>
              <FontAwesome5
                name="walking"
                size={14}
                color={colors.textSecondary}
                style={{ width: 15 }}
              />
              <Text style={[styles.timeText, { color: colors.text }]}>
                {route.durationMin}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <View style={styles.dottedLineContainer}>
                <Ionicons
                  name="location-sharp"
                  size={14}
                  color={colors.textSecondary}
                />
              </View>
              <Text
                style={[styles.addressText, { color: colors.textSecondary }]}
              >
                {formatAddress(route.centerAddress)}
              </Text>
            </View>
            <View style={styles.infoRight}>
              <Ionicons
                name="navigate-outline"
                size={14}
                color={colors.textSecondary}
                style={{ width: 15 }}
              />
              <Text style={[styles.timeText, { color: colors.text }]}>
                {route.distanceKm}
              </Text>
            </View>
          </View>

          <View style={[styles.actionRow, { borderTopColor: colors.border }]}>
            <View style={{ flex: 1, justifyContent: "center", marginRight: 8 }}>
              <Text
                numberOfLines={1}
                style={[styles.savedAtText, { color: colors.textSecondary }]}
              >
                {`Saved ${route.savedAt}`}
              </Text>
            </View>

            {!isOffline ? (
              <View pointerEvents="none">
                <BouncyPill
                  disabled={isSelectionMode}
                  gradientColors={theme.gradient}
                  baseColor={theme.dark}
                  onPress={() => {}}
                >
                  <Text style={styles.viewMapBtnText}>View on Map</Text>
                </BouncyPill>
              </View>
            ) : (
              <View style={styles.offlineButtonsRow}>
                <View
                  style={[
                    styles.seePdfButton,
                    isSelectionMode && styles.seePdfButtonDisabled,
                  ]}
                >
                  <Ionicons
                    name="folder-open-outline"
                    size={13}
                    color="#FFF"
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={styles.seePdfText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    Locate PDF
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isSelectionMode}
                  onPress={() => {}}
                  style={[
                    styles.seePdfButton,
                    styles.offlineViewMapButton,
                    { backgroundColor: theme.dark },
                    isSelectionMode && styles.seePdfButtonDisabled,
                  ]}
                >
                  <Ionicons
                    name="map-outline"
                    size={13}
                    color="#FFF"
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={styles.seePdfText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    View on Map
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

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

      <InfoSavedRoute
        visible={infoModalVisible}
        onClose={() => setInfoModalVisible(false)}
      />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={loadRoutes}
            colors={["#DF475A"]}
            tintColor="#DF475A"
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={() => {
                router.back();
              }}
              style={styles.iconButton}
              accessibilityRole="button"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={{ marginLeft: 14, flex: 1, paddingRight: 10 }}>
              <Text
                style={styles.headerTitle}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Saved Routes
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
            {isSelectionMode ? (
              <TouchableOpacity
                onPress={handleSelectAll}
                style={[
                  styles.iconButton,
                  { marginRight: 8, width: "auto", paddingHorizontal: 12 },
                ]}
              >
                <Text style={{ fontWeight: "bold", color: colors.text }}>
                  {selectedItems.length === activeRoutes.length
                    ? "Deselect All"
                    : "Select All"}
                </Text>
              </TouchableOpacity>
            ) : (
              <>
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

                <TouchableOpacity
                  onPress={() => setShowTrashModal(true)}
                  style={[styles.iconButton, { marginRight: 8 }]}
                >
                  <Ionicons
                    name="trash-bin-outline"
                    size={20}
                    color={colors.text}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setInfoModalVisible(true)}
                  style={styles.iconButton}
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={22}
                    color={colors.text}
                  />
                </TouchableOpacity>
              </>
            )}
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
            <Text style={styles.heroLabel}>Evacuation planning</Text>
            <Text style={styles.heroTitle}>
              {activeRoutes.length} saved route
              {activeRoutes.length === 1 ? "" : "s"}
            </Text>
            <Text style={styles.heroMessage}>
              Open a route to view it on the map. Press and hold a card to
              select and move to trash.
            </Text>
            <View style={styles.heroPillRow}>
              <View style={styles.heroStatusPill}>
                <Ionicons name="navigate-circle" size={13} color="#FFFFFF" />
                <Text style={styles.heroStatusText}>
                  {
                    activeRoutes.filter((r) => r.sourceType === "current")
                      .length
                  }{" "}
                  Current
                </Text>
              </View>
              <View style={styles.heroStatusPill}>
                <Ionicons name="pin" size={13} color="#FFFFFF" />
                <Text style={styles.heroStatusText}>
                  {activeRoutes.filter((r) => r.sourceType === "custom").length}{" "}
                  Custom
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.heroIconWrap}>
            <MaterialCommunityIcons
              name="map-marker-path"
              size={54}
              color="rgba(255,255,255,0.9)"
            />
          </View>
        </LinearGradient>

        <View style={styles.limitHeader}>
          <View style={styles.limitTextRow}>
            <Text style={styles.limitTextLabel}>Saved Routes Limit</Text>
            <Text style={styles.limitTextLabel}>
              <Text
                style={{
                  fontWeight: "bold",
                  color:
                    activeRoutes.length >= MAX_SAVED_LIMIT
                      ? "#EF4444"
                      : APP_COLOR,
                }}
              >
                {activeRoutes.length}
              </Text>{" "}
              / {MAX_SAVED_LIMIT}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min((activeRoutes.length / MAX_SAVED_LIMIT) * 100, 100)}%`,
                },
                activeRoutes.length >= MAX_SAVED_LIMIT && {
                  backgroundColor: "#EF4444",
                },
              ]}
            />
          </View>
          {activeRoutes.length >= MAX_SAVED_LIMIT && (
            <Text style={styles.limitWarningText}>
              Storage full. Move routes to trash to save new evacuation maps.
            </Text>
          )}
        </View>

        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color={colors.textSecondary}
            style={{ marginRight: 10 }}
          />
          <TextInput
            placeholder="Search routes..."
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        {isEmpty ? (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: withAlpha(APP_COLOR, "1F") },
              ]}
            >
              <Ionicons name="bookmark-outline" size={34} color={APP_COLOR} />
            </View>
            <Text style={styles.emptyTitle}>No Saved Routes</Text>
            <Text style={styles.emptyText}>
              You haven't saved any evacuation routes yet.
            </Text>
            <TouchableOpacity
              style={styles.goToMapBtn}
              onPress={() => router.back()}
            >
              <Ionicons
                name="map"
                size={18}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.goToMapText}>Go to Map</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {currentRoutes.length > 0 && (
              <View>
                <View
                  style={[
                    styles.sectionHeaderRow,
                    { justifyContent: "space-between" },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: SOURCE_ACCENTS.current },
                      ]}
                    />
                    <Text style={styles.sectionTitle}>Current Location</Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>
                        {currentRoutes.length}
                      </Text>
                    </View>
                  </View>
                </View>

                {currentRoutes.slice(0, visibleCurrentCount).map(renderCard)}

                {currentRoutes.length > visibleCurrentCount && (
                  <TouchableOpacity
                    style={{ paddingVertical: 15, alignItems: "center" }}
                    onPress={() => setVisibleCurrentCount((prev) => prev + 2)}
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

            {customRoutes.length > 0 && (
              <View>
                <View
                  style={[
                    styles.sectionHeaderRow,
                    { justifyContent: "space-between" },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: SOURCE_ACCENTS.custom },
                      ]}
                    />
                    <Text style={styles.sectionTitle}>
                      Custom Starting Point
                    </Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>
                        {customRoutes.length}
                      </Text>
                    </View>
                  </View>
                </View>

                {customRoutes.slice(0, visibleCustomCount).map(renderCard)}

                {customRoutes.length > visibleCustomCount && (
                  <TouchableOpacity
                    style={{ paddingVertical: 15, alignItems: "center" }}
                    onPress={() => setVisibleCustomCount((prev) => prev + 2)}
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

            {filtered.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No routes match "{search}"</Text>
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
            <Text style={styles.deleteBarCountText}>
              {selectedItems.length} selected
            </Text>
          </View>
          <View style={styles.deleteBarActions}>
            <TouchableOpacity
              onPress={cancelSelectionMode}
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
                setShowTrashConfirmModal(true);
              }}
              disabled={selectedItems.length === 0}
              style={[
                styles.deleteBarDelete,
                (selectedItems.length === 0 || isOffline) && { opacity: 0.5 },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
              <Text style={styles.deleteBarDeleteText}>Trash</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* CONFIRM MOVE TO TRASH */}
      <ConfrimSoftDeleteRoute
        visible={showTrashConfirmModal}
        count={selectedItems.length}
        onCancel={() => setShowTrashConfirmModal(false)}
        onConfirm={() => {
          setShowTrashConfirmModal(false);
          executeTrash();
        }}
      />

      {/* TRASH BIN */}
      <SavedRoutesTrash
        visible={showTrashModal}
        onClose={() => setShowTrashModal(false)}
        routes={trashedRoutes}
        activeCount={activeRoutes.length}
        limit={MAX_SAVED_LIMIT}
        onRefresh={loadRoutes}
      />

      <OfflineModeAccount
        visible={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
      />

      <MapsSortingModal
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
      />

      <Modal
        visible={showPdfUnavailableModal}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalContainer}>
            <View
              style={[
                styles.deleteModalIconWrap,
                { backgroundColor: isDarkMode ? "#1E3A8A" : "#EAF2FF" },
              ]}
            >
              <Ionicons name="folder-open" size={28} color="#3A7BD5" />
            </View>
            <Text style={styles.deleteModalTitle}>Locate PDF Map</Text>
            <Text style={styles.deleteModalMessage}>
              If you have previously generated and saved a PDF for this route,
              you can find it securely stored in your phone's File Manager or
              Downloads folder.{"\n\n"}
              If you haven't generated one yet, you will need an internet
              connection to view the route on the map and tap{" "}
              <Text style={{ fontWeight: "700", color: colors.text }}>
                Generate PDF
              </Text>
              .
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: "#3A7BD5",
                width: "100%",
                marginTop: 10,
                paddingVertical: 14,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
              }}
              onPress={() => setShowPdfUnavailableModal(false)}
            >
              <Text style={{ color: "#FFF", fontWeight: "700", fontSize: 15 }}>
                Got It
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    heroPillRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 12 },
    heroStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.16)",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 14,
      marginRight: 8,
      marginBottom: 8,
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
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 25,
      paddingHorizontal: 16,
      height: 50,
      marginTop: 22,
    },
    searchInput: { flex: 1, height: "100%", color: colors.text },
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
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 26,
      marginBottom: 14,
    },
    sectionDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
    sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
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
      borderRadius: 22,
      marginBottom: 16,
      overflow: "hidden",
      borderWidth: 1.5,
      borderBottomWidth: 6,
      elevation: 4,
    },
    cardPressed: { marginTop: 4, marginBottom: 12, borderBottomWidth: 2 },
    imageContainer: { height: 150, position: "relative" },
    cardImage: { width: "100%", height: "100%" },
    imagePlaceholder: {
      width: "100%",
      height: "100%",
      backgroundColor: isDarkMode
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.04)",
      justifyContent: "center",
      alignItems: "center",
    },
    sourceBadge: {
      position: "absolute",
      top: 12,
      left: 12,
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2.5,
      borderColor: "#FFF",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 4,
    },
    sourceStrip: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 15,
      paddingVertical: 7,
    },
    sourceStripText: {
      color: "#FFF",
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.8,
      marginLeft: 6,
    },
    viewMapBtnText: { color: "#FFF", fontSize: 13, fontWeight: "700" },
    checkboxOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.25)",
      justifyContent: "center",
      alignItems: "center",
    },
    cardDetails: { padding: 15 },
    cardTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 10,
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
      alignItems: "flex-start",
    },
    infoLeft: {
      flexDirection: "row",
      alignItems: "flex-start",
      flex: 1,
      paddingRight: 10,
    },
    dottedLineContainer: {
      width: 20,
      alignItems: "center",
      marginTop: 2,
      marginRight: 5,
    },
    dot: { width: 6, height: 6, borderRadius: 3, marginBottom: 2 },
    line: { width: 1, flex: 1, minHeight: 10 },
    sourceLabel: { fontSize: 13, fontWeight: "600", lineHeight: 18 },
    sourceSub: { fontSize: 13, fontWeight: "400" },
    addressText: { fontSize: 12, lineHeight: 16, flex: 1 },
    infoRight: {
      flexDirection: "row",
      alignItems: "center",
      width: 75,
      justifyContent: "flex-start",
      marginTop: 2,
    },
    timeText: { fontSize: 12, marginLeft: 4 },
    actionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
    },
    savedAtText: { fontSize: 11, fontWeight: "500" },
    textButtonRight: { flexDirection: "row", alignItems: "center" },
    directionsText: { color: APP_COLOR, fontWeight: "600", fontSize: 13 },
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
      marginBottom: 20,
    },
    goToMapBtn: {
      flexDirection: "row",
      backgroundColor: APP_COLOR,
      paddingHorizontal: 28,
      paddingVertical: 14,
      borderRadius: 28,
      alignItems: "center",
    },
    goToMapText: { color: "#FFF", fontSize: 15, fontWeight: "700" },
    deleteBarContainer: {
      position: "absolute",
      bottom: 110,
      left: 20,
      right: 20,
      backgroundColor: colors.card,
      borderRadius: 50,
      paddingVertical: 12,
      paddingLeft: 22,
      paddingRight: 12,
      flexDirection: "row",
      justifyContent: "space-between",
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
    deleteBarCount: { flexDirection: "row", alignItems: "center" },
    deleteBarDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: APP_COLOR,
      marginRight: 8,
    },
    deleteBarCountText: { color: colors.text, fontWeight: "700", fontSize: 14 },
    deleteBarActions: { flexDirection: "row", alignItems: "center" },
    deleteBarCancel: { paddingHorizontal: 14, paddingVertical: 10 },
    deleteBarCancelText: {
      color: colors.textSecondary,
      fontWeight: "700",
      fontSize: 14,
    },
    deleteBarDelete: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: APP_COLOR,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 24,
    },
    deleteBarDeleteText: {
      color: "#FFFFFF",
      fontWeight: "700",
      fontSize: 14,
      marginLeft: 6,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    deleteModalContainer: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 24,
      width: "90%",
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 10,
    },
    deleteModalIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: withAlpha(APP_COLOR, "1F"),
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    deleteModalTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 8,
    },
    deleteModalMessage: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: "center",
      marginBottom: 10,
      lineHeight: 20,
    },
    offlineButtonsRow: {
      flexDirection: "row",
      alignItems: "center",
      flexShrink: 1,
      gap: 6,
    },
    seePdfButton: {
      backgroundColor: "#3A7BD5",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 18,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 1,
    },
    offlineViewMapButton: { backgroundColor: APP_COLOR },
    seePdfButtonDisabled: { backgroundColor: "#AAA" },
    seePdfText: {
      color: "#FFF",
      fontWeight: "700",
      fontSize: 11,
      flexShrink: 1,
    },
  });
