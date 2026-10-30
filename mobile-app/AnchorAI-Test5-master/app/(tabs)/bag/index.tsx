import { useUser } from "@clerk/clerk-expo";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, {
  useCallback,
  useMemo,
  useRef,
  useEffect,
  useState,
} from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { BagItem, useBag } from "./bag-content";
import { useTheme } from "../../../context/ThemeContext";
import ToGoBagTrash from "../../components/ToGoBagTrash";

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
const EXPIRED_RED = "#EF4444";
const WARNING_YELLOW = "#F59E0B";
const BUTTON_BASE_COLOR = "#9C2836";
const BUTTON_HEIGHT = 54;
const BUTTON_DEPTH = 6;
const MAX_BAG_ITEMS = 500;

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getThemeColors = (isDarkMode: boolean) => ({
  background: isDarkMode ? "#0B1120" : "#FAFAFA",
  card: isDarkMode ? "#1E293B" : "#FFFFFF",
  border: isDarkMode ? "#334155" : "#EFEFEF",
  text: isDarkMode ? "#F8FAFC" : "#333333",
  textSecondary: isDarkMode ? "#94A3B8" : "#666666",
  c1: isDarkMode ? "rgba(240, 112, 127, 0.10)" : "rgba(222, 74, 91, 0.07)",
  c2: isDarkMode ? "rgba(148, 163, 184, 0.07)" : "rgba(222, 74, 91, 0.04)",
  c3: isDarkMode ? "rgba(240, 112, 127, 0.08)" : "rgba(222, 74, 91, 0.06)",
});

const getCategoryIcon = (
  category: string,
): keyof typeof MaterialCommunityIcons.glyphMap => {
  switch (category) {
    case "Food":
      return "silverware-fork-knife";
    case "Water":
      return "water";
    case "Medicine":
      return "pill";
    case "Clothing":
      return "tshirt-crew";
    case "Flashlight":
      return "flashlight";
    case "Documents":
      return "file-document";
    case "First Aid Kit":
      return "medical-bag";
    case "Electronics":
      return "battery-charging";
    default:
      return "circle-small";
  }
};

const getCategoryColor = (category: string): string => {
  switch (category) {
    case "Food":
      return "#3ca81eff";
    case "Water":
      return "#3B82F6";
    case "Medicine":
      return "#cb13bbff";
    case "First Aid Kit":
      return "#EF4444";
    case "Clothing":
      return "#777437ff";
    case "Flashlight":
      return "#FBBF24";
    case "Documents":
      return "#6B7280";
    case "Electronics":
      return "#0cb8d6ff";
    default:
      return "#666666";
  }
};

export default function BagDashboard() {
  const router = useRouter();
  const { user } = useUser();
  const { items, isLoading, isSyncing, syncOfflineData } = useBag();
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);

  const activeItems = useMemo(
    () => items.filter((i: BagItem) => !i.isTrashed),
    [items],
  );
  const trashedItems = useMemo(
    () => items.filter((i: BagItem) => i.isTrashed),
    [items],
  );

  const currentActiveTotal = activeItems.reduce(
    (sum: number, item: BagItem) => sum + (parseInt(item.quantity, 10) || 0),
    0,
  );

  const lastBackPress = useRef(0);
  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const shimmer = useRef(new Animated.Value(0)).current;
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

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

  const [expandedWarningId, setExpandedWarningId] = useState<string | null>(
    null,
  );
  const [showTrashModal, setShowTrashModal] = useState(false);

  const toggleWarning = (id: string) => {
    setExpandedWarningId((prev: string | null) => (prev === id ? null : id));
  };

  const handleButtonPressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: true,
    }).start();
  };

  const handleButtonPressOut = () => {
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

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        const currentTime = Date.now();
        if (currentTime - lastBackPress.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPress.current = currentTime;
        if (Platform.OS === "android")
          ToastAndroid.show("Click again to exit", ToastAndroid.SHORT);
        return true;
      };
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );
      return () => subscription.remove();
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      syncOfflineData();
    }, [syncOfflineData]),
  );

  const totalQuantity = useMemo(
    () =>
      activeItems.reduce(
        (acc: number, item: BagItem) =>
          acc + (parseInt(item.quantity, 10) || 0),
        0,
      ),
    [activeItems],
  );

  const ratio = Math.min(totalQuantity / MAX_BAG_ITEMS, 1);
  const isBagFull = totalQuantity >= MAX_BAG_ITEMS;
  const capacityMessage = isBagFull
    ? "Your bag is full"
    : totalQuantity === 0
      ? "Start packing your essentials"
      : `Room for ${MAX_BAG_ITEMS - totalQuantity} more`;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: ratio,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [ratio, progressAnim]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    activeItems.forEach((item: BagItem) => {
      const qty = parseInt(item.quantity, 10) || 0;
      counts[item.category] = (counts[item.category] || 0) + qty;
    });
    return counts;
  }, [activeItems]);

  const warnings = useMemo(() => {
    return activeItems
      .map((item: BagItem) => {
        if (!item.expiryDate) return null;
        const { mm, dd, yyyy } = item.expiryDate;
        if (!mm || !dd || !yyyy) return null;

        const expiryDate = new Date(
          parseInt(yyyy),
          parseInt(mm) - 1,
          parseInt(dd),
        );
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        expiryDate.setHours(0, 0, 0, 0);
        const diffDays = Math.round(
          (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );

        if (diffDays <= 0) {
          const daysAgo = Math.abs(diffDays);
          return {
            ...item,
            status: "Expired",
            color: EXPIRED_RED,
            days: diffDays === 0 ? "Expired Today" : `${daysAgo} days ago`,
          };
        }
        if (diffDays <= 60) {
          return {
            ...item,
            status: "Near expiry",
            color: WARNING_YELLOW,
            days: `${diffDays} days left`,
          };
        }
        return null;
      })
      .filter((w: any): w is NonNullable<typeof w> => Boolean(w));
  }, [activeItems]);

  const groupByCategory = (list: typeof warnings) => {
    const groups: Record<string, typeof warnings> = {};
    list.forEach((i: NonNullable<(typeof warnings)[0]>) => {
      if (!groups[i.category]) groups[i.category] = [];
      groups[i.category].push(i);
    });
    return groups;
  };

  const expiredList = warnings.filter(
    (w: NonNullable<(typeof warnings)[0]>) => w.status === "Expired",
  );
  const nearExpiryList = warnings.filter(
    (w: NonNullable<(typeof warnings)[0]>) => w.status === "Near expiry",
  );
  const expiredGroups = groupByCategory(expiredList);
  const nearExpiryGroups = groupByCategory(nearExpiryList);

  const shimmerOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  const handleTrashStateChange = useCallback(
    async (action: "restore" | "delete", targetIds: string[]) => {
      if (action === "restore") {
        const idSet = new Set(targetIds.map(String));
        const itemsToRestore = trashedItems.filter(
          (item: BagItem) =>
            idSet.has(String(item.id)) ||
            (item._id && idSet.has(String(item._id))),
        );

        const restoreQty = itemsToRestore.reduce(
          (acc: number, item: BagItem) =>
            acc + (parseInt(item.quantity, 10) || 0),
          0,
        );

        if (currentActiveTotal + restoreQty > MAX_BAG_ITEMS) {
          Alert.alert(
            "Capacity Limit Reached",
            `Cannot restore these items. You only have space for ${Math.max(0, MAX_BAG_ITEMS - currentActiveTotal)} more items in your Go Bag.`,
          );
          return false;
        }
      }

      setTimeout(() => {
        syncOfflineData();
      }, 400);

      return true;
    },
    [trashedItems, currentActiveTotal, syncOfflineData],
  );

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
          borderRadius: 8,
          backgroundColor: isDarkMode ? "#334155" : "#E5E7EB",
          opacity: shimmerOpacity,
        },
        style,
      ]}
    />
  );

  const renderWarningGroups = (
    groups: Record<string, typeof warnings>,
    emptyMessage: string,
  ) => {
    const entries = Object.entries(groups);
    if (entries.length === 0) {
      return (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {emptyMessage}
          </Text>
        </View>
      );
    }
    return entries.map(([category, groupItems]) => {
      const catColor = getCategoryColor(category);
      return (
        <View key={category} style={styles.categoryGroupWrapper}>
          <Text style={[styles.categoryHeader, { color: catColor }]}>
            {category}
          </Text>
          {groupItems.map((w) => (
            <View key={w.id}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => toggleWarning(w.id)}
                style={[
                  styles.warningCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  expandedWarningId === w.id && {
                    borderBottomLeftRadius: 4,
                    borderBottomRightRadius: 4,
                    marginBottom: 0,
                  },
                ]}
              >
                <View
                  style={[styles.warningEdge, { backgroundColor: w.color }]}
                />
                <View
                  style={[
                    styles.warningIconTile,
                    { backgroundColor: withAlpha(catColor, "1F") },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={getCategoryIcon(category)}
                    size={20}
                    color={catColor}
                  />
                </View>
                <View style={styles.warningInfo}>
                  <Text
                    style={[styles.warningItemName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {w.name}
                  </Text>
                  <Text
                    style={[
                      styles.warningItemQty,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {w.quantity}{" "}
                    {parseInt(w.quantity, 10) === 1 ? "item" : "items"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: withAlpha(w.color, "1F") },
                  ]}
                >
                  <Text style={[styles.statusPillTitle, { color: w.color }]}>
                    {w.status}
                  </Text>
                  <Text style={[styles.statusPillDays, { color: w.color }]}>
                    {w.days}
                  </Text>
                </View>
              </TouchableOpacity>

              {expandedWarningId === w.id && (
                <View
                  style={[
                    styles.warningDetails,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {w.servingSize ? (
                    <Text
                      style={[
                        styles.warningDetailText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      <Text style={{ fontWeight: "bold" }}>Serving:</Text>{" "}
                      {w.servingSize}
                    </Text>
                  ) : null}
                  {w.notes ? (
                    <Text
                      style={[
                        styles.warningDetailText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      <Text style={{ fontWeight: "bold" }}>Notes:</Text>{" "}
                      {w.notes}
                    </Text>
                  ) : null}

                  {!w.servingSize && !w.notes && (
                    <Text
                      style={[
                        styles.warningDetailText,
                        { color: colors.textSecondary, fontStyle: "italic" },
                      ]}
                    >
                      No additional notes.
                    </Text>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>
      );
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.header, { marginTop: 10 }]}>
            <SkeletonBox w="50%" h={32} />
            <SkeletonBox w={40} h={40} style={{ borderRadius: 20 }} />
          </View>
          <Animated.View
            style={{
              height: 220,
              borderRadius: 28,
              backgroundColor: isDarkMode ? "#1E293B" : "#E5E7EB",
              marginTop: 10,
              opacity: shimmerOpacity,
            }}
          />
          <View style={{ marginTop: 30 }}>
            <SkeletonBox w="40%" h={24} style={{ marginBottom: 16 }} />
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
              }}
            >
              {[1, 2, 3, 4].map((i) => (
                <SkeletonBox
                  key={i}
                  w="48%"
                  h={64}
                  style={{ marginBottom: 12, borderRadius: 20 }}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: colors.c1,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: colors.c2,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: colors.c3,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={syncOfflineData}
            colors={[APP_COLOR]}
            tintColor={APP_COLOR}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              My Go Bag
            </Text>
            <View style={styles.titleLine} />
          </View>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <TouchableOpacity
              style={[
                styles.iconButton,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => setShowTrashModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons
                name="trash-outline"
                size={20}
                color={colors.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.iconButton,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => safePush("/(tabs)/bag/tutorial-bag")}
              activeOpacity={0.8}
            >
              <Ionicons
                name="help-circle-outline"
                size={22}
                color={colors.textSecondary}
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
            <Text style={styles.heroLabel}>Bag capacity</Text>
            <View style={styles.heroCountRow}>
              <Text style={styles.heroCount}>{totalQuantity}</Text>
              <Text style={styles.heroCountMax}> / {MAX_BAG_ITEMS}</Text>
            </View>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[styles.progressFill, { width: progressWidth }]}
              />
            </View>
            <Text style={styles.heroMessage}>{capacityMessage}</Text>
          </View>
          <Image
            source={require("../../../assets/images/to-go-bag.png")}
            style={styles.heroImage}
          />
        </LinearGradient>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Items inside
          </Text>
        </View>

        {activeItems.length === 0 ? (
          <View
            style={[
              styles.emptyBagCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <MaterialCommunityIcons
              name="bag-personal-outline"
              size={34}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyBagTitle, { color: colors.text }]}>
              Your bag is empty
            </Text>
            <Text style={[styles.emptyBagSub, { color: colors.textSecondary }]}>
              Tap Manage Bag to add food, water, medicine and other essentials.
            </Text>
          </View>
        ) : (
          <View style={styles.tileGrid}>
            {Object.entries(stats).map(([cat, count]) => {
              const catColor = getCategoryColor(cat);
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() =>
                    safePush({
                      pathname: "/bag/view-bag",
                      params: { category: cat },
                    })
                  }
                >
                  <View
                    style={[
                      styles.tileIcon,
                      { backgroundColor: withAlpha(catColor, "1F") },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={getCategoryIcon(cat)}
                      size={20}
                      color={catColor}
                    />
                  </View>
                  <View style={styles.tileTextCol}>
                    <Text style={[styles.tileCount, { color: colors.text }]}>
                      {count}
                    </Text>
                    <Text
                      style={[
                        styles.tileLabel,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {cat}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.manageButtonWrapper}>
          <View style={styles.manageButtonBase} />
          <Animated.View
            style={[
              styles.manageButtonCap,
              { transform: [{ translateY: buttonTranslateY }] },
            ]}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => safePush("/bag/view-bag")}
              onPressIn={handleButtonPressIn}
              onPressOut={handleButtonPressOut}
              style={styles.manageButtonPressable}
            >
              <LinearGradient
                colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.manageButton}
              >
                <Text style={styles.manageButtonText}>Manage Bag</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Warnings
          </Text>
          {warnings.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{warnings.length}</Text>
            </View>
          )}
        </View>

        <View style={styles.subHeaderRow}>
          <View style={[styles.statusDot, { backgroundColor: EXPIRED_RED }]} />
          <Text style={[styles.subHeader, { color: colors.text }]}>
            Expired
          </Text>
          <Text
            style={[styles.subHeaderCount, { color: colors.textSecondary }]}
          >
            {expiredList.length}
          </Text>
        </View>
        {renderWarningGroups(expiredGroups, "No expired items")}

        <View style={[styles.subHeaderRow, { marginTop: 12 }]}>
          <View
            style={[styles.statusDot, { backgroundColor: WARNING_YELLOW }]}
          />
          <Text style={[styles.subHeader, { color: colors.text }]}>
            Near expiry
          </Text>
          <Text
            style={[styles.subHeaderCount, { color: colors.textSecondary }]}
          >
            {nearExpiryList.length}
          </Text>
        </View>
        {renderWarningGroups(nearExpiryGroups, "No items near expiry")}

        <View style={{ height: 130 }} />
      </ScrollView>

      <ToGoBagTrash
        visible={showTrashModal}
        onClose={() => setShowTrashModal(false)}
        items={trashedItems}
        currentActiveTotal={currentActiveTotal}
        limit={MAX_BAG_ITEMS}
        onRefresh={syncOfflineData}
        onActionComplete={handleTrashStateChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  scrollContent: {
    paddingBottom: 30,
    zIndex: 1,
    paddingHorizontal: 20,
    paddingTop: 56,
  },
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
  headerTitle: { fontSize: 30, fontWeight: "bold" },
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
    borderWidth: 1,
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
    shadowRadius: 14,
    shadowOpacity: 0.3,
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
  heroTextCol: { flex: 1, paddingRight: 8 },
  heroLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 14,
    fontWeight: "600",
  },
  heroCountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 4,
    marginBottom: 14,
  },
  heroCount: {
    color: "#FFFFFF",
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: -1,
  },
  heroCountMax: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 20,
    fontWeight: "600",
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.28)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 4, backgroundColor: "#FFFFFF" },
  heroMessage: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 10,
  },
  heroImage: { width: 120, height: 120, resizeMode: "contain" },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 20, fontWeight: "800" },
  countBadge: {
    marginLeft: 10,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: EXPIRED_RED,
    justifyContent: "center",
    alignItems: "center",
  },
  countBadgeText: { color: "#FFFFFF", fontSize: 12, fontWeight: "bold" },
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  tile: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  tileIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  tileTextCol: { flex: 1 },
  tileCount: { fontSize: 20, fontWeight: "800" },
  tileLabel: { fontSize: 12, marginTop: 1 },
  emptyBagCard: {
    alignItems: "center",
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderWidth: 1,
  },
  emptyBagTitle: { fontSize: 16, fontWeight: "700", marginTop: 10 },
  emptyBagSub: {
    fontSize: 13,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 19,
  },
  manageButtonWrapper: {
    width: "100%",
    height: BUTTON_HEIGHT + BUTTON_DEPTH,
    marginTop: 8,
  },
  manageButtonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: BUTTON_DEPTH,
    height: BUTTON_HEIGHT,
    borderRadius: 9999,
    backgroundColor: BUTTON_BASE_COLOR,
  },
  manageButtonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: BUTTON_HEIGHT,
  },
  manageButtonPressable: { flex: 1, borderRadius: 9999 },
  manageButton: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  manageButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  subHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  subHeader: { fontSize: 16, fontWeight: "700" },
  subHeaderCount: { fontSize: 14, fontWeight: "600", marginLeft: 8 },
  categoryGroupWrapper: { marginBottom: 6 },
  categoryHeader: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
    marginLeft: 2,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 14,
    marginBottom: 6,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, marginLeft: 10 },
  warningCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 18,
    marginBottom: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  warningEdge: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  warningIconTile: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  warningInfo: { flex: 1, paddingRight: 8 },
  warningItemName: { fontSize: 15, fontWeight: "600" },
  warningItemQty: { fontSize: 12, marginTop: 2 },
  statusPill: {
    alignItems: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  statusPillTitle: { fontSize: 12, fontWeight: "bold" },
  statusPillDays: { fontSize: 11, fontWeight: "500", marginTop: 1 },
  warningDetails: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderWidth: 1,
    borderTopWidth: 0,
    marginBottom: 10,
    marginLeft: 4,
  },
  warningDetailText: { fontSize: 13, marginTop: 2, lineHeight: 18 },
});
