import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../../../context/ThemeContext";
import {
  ScoreBadge,
  lookupConditionScore,
  toScore,
} from "../../components/ConditionScore";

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

const { width } = Dimensions.get("window");
const HEADER_EDGE = "#9A1F2E";
const HEADER_EDGE_DEPTH = 6;

const palette = {
  light: {
    bg: "#F7F5F7",
    surface: "#FFFFFF",
    border: "#EDE8EC",
    text: "#1C1B20",
    textMuted: "#6E6A74",
    accentText: "#C53646",
    accentSoft: "#FDECEE",
    row: "#F9F5F7",
    headerShadow: "#9CA3AF",
  },
  dark: {
    bg: "#0B1120",
    surface: "#1E293B",
    border: "#334155",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    accentText: "#F0707F",
    accentSoft: "#2A161A",
    row: "#172033",
    headerShadow: "#000000",
  },
};

// Same rejection rule used by the gallery
const isPhotoRejected = (photoData: any) => {
  if (!photoData?.aiData) return false;
  const pred = (photoData.aiData.prediction || "").toLowerCase();
  const cond = (photoData.aiData.condition || "").toLowerCase();
  const piiRegex = /\b(pii|face|people|person)\b/i;
  return (
    photoData.aiData.is_flagged_pii ||
    piiRegex.test(pred) ||
    cond === "not classified" ||
    pred === "not classified"
  );
};

const getPhotoScore = (photo: any): number | null =>
  toScore(photo?.aiData?.condition_score) ??
  lookupConditionScore(photo?.aiData?.prediction || photo?.aiData?.issue || "");

// Electrical photos: show only the category (Safe / Caution / Dangerous)
const getElectricalCategory = (ai: any): string | null => {
  const status = (ai?.status || "").trim();
  if (status) return status; // backend already returns Safe / Caution / Dangerous

  // Fallback: derive it from the label prefix, e.g. "Dangerous_Burned_Outlet"
  const pred = (ai?.prediction || "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .trim();
  if (pred.startsWith("immediate danger") || pred.startsWith("dangerous"))
    return "Dangerous";
  if (pred.startsWith("caution")) return "Caution";
  if (pred.startsWith("safe") || pred.startsWith("good")) return "Safe";
  return null;
};

// Same status colors as the Full Assessment results screen.
// Returns null for labels that aren't a status (e.g. a structural defect name),
// so those keep the app's accent color.
const getStatusConfig = (status: string) => {
  const s = (status || "").toLowerCase();
  if (s.includes("excellent") || s.includes("safe"))
    return { color: "#10B981", icon: "shield-check" }; // green
  if (s.includes("good")) return { color: "#F59E0B", icon: "shield-check" };
  if (s.includes("caution")) return { color: "#EAB308", icon: "alert-circle" }; // yellow
  if (s.includes("poor")) return { color: "#F97316", icon: "alert-circle" };
  if (s.includes("intervention") || s.includes("dangerous"))
    return { color: "#EF4444", icon: "alert-octagon" }; // red
  return null;
};

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getDescription = (photo: any): string => {
  const ai = photo?.aiData;
  if (!ai) return "No scan details available for this photo.";
  return (
    ai.specific_description ||
    ai.description ||
    ai.definition ||
    ai.hazard ||
    "Description not provided by AI."
  );
};

export default function FullAssessmentSingle() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const safeBack = withPreventDoubleTap(() => router.back());

  const structureName = (params.name as string) || "Structure";
  const hazardType = (params.hazardType as string) || "Structural";

  const photos: any[] = useMemo(() => {
    try {
      return params.results ? JSON.parse(params.results as string) : [];
    } catch {
      return [];
    }
  }, [params.results]);

  const startIndex = Math.min(
    Math.max(Number(params.initialIndex) || 0, 0),
    Math.max(photos.length - 1, 0),
  );
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const listRef = useRef<FlatList>(null);

  const photo = photos[currentIndex];
  const meta = photo?.metadata;
  const rejected = isPhotoRejected(photo);
  const condition =
    hazardType !== "Structural"
      ? getElectricalCategory(photo?.aiData) ||
        photo?.aiData?.prediction ||
        "Unclassified"
      : photo?.aiData?.prediction ||
        photo?.aiData?.condition ||
        photo?.aiData?.issue ||
        "Unclassified";

  // Safe / Caution / Dangerous etc. get their own color; rejected photos and
  // non-status labels keep the accent color.
  const statusConfig = rejected ? null : getStatusConfig(String(condition));
  const conditionColor = statusConfig?.color ?? c.accentText;
  const conditionChipBg = statusConfig
    ? withAlpha(statusConfig.color, "1F")
    : c.accentSoft;

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    if (idx !== currentIndex) setCurrentIndex(idx);
  };

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= photos.length) return;
    listRef.current?.scrollToIndex({ index: idx, animated: true });
    setCurrentIndex(idx);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor="#C53646" />

      <View style={[styles.headerShadowWrap, { shadowColor: c.headerShadow }]}>
        <View style={styles.headerContainer}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={safeBack}
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Photo {photos.length ? currentIndex + 1 : 0} of {photos.length}
            </Text>
            <View style={styles.headerSpacer} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {photos.length > 0 ? (
          <FlatList
            ref={listRef}
            data={photos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={startIndex}
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            keyExtractor={(_, i) => String(i)}
            onMomentumScrollEnd={onScrollEnd}
            renderItem={({ item }) => (
              <View style={{ width, paddingHorizontal: 20 }}>
                <View
                  style={[
                    styles.imageCard,
                    { backgroundColor: c.surface, borderColor: c.border },
                  ]}
                >
                  <Image
                    source={{ uri: item?.uri }}
                    style={[
                      styles.image,
                      isPhotoRejected(item) && { opacity: 0.5 },
                    ]}
                  />
                </View>
              </View>
            )}
          />
        ) : (
          <Text
            style={[styles.description, { color: c.textMuted, padding: 20 }]}
          >
            No photos available.
          </Text>
        )}

        {photos.length > 1 && (
          <View style={styles.navRow}>
            <Pressable
              onPress={() => goTo(currentIndex - 1)}
              disabled={currentIndex === 0}
              style={[
                styles.navBtn,
                {
                  backgroundColor: c.surface,
                  borderColor: c.border,
                  opacity: currentIndex === 0 ? 0.4 : 1,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={20} color={c.text} />
            </Pressable>
            <Text
              style={[styles.navText, { color: c.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              Swipe or tap to switch photos
            </Text>
            <Pressable
              onPress={() => goTo(currentIndex + 1)}
              disabled={currentIndex === photos.length - 1}
              style={[
                styles.navBtn,
                {
                  backgroundColor: c.surface,
                  borderColor: c.border,
                  opacity: currentIndex === photos.length - 1 ? 0.4 : 1,
                },
              ]}
            >
              <Ionicons name="chevron-forward" size={20} color={c.text} />
            </Pressable>
          </View>
        )}

        {photo && (
          <View style={{ paddingHorizontal: 20 }}>
            <View
              style={[
                styles.card,
                { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.iconChip,
                    { backgroundColor: conditionChipBg },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      rejected
                        ? "alert-circle-outline"
                        : ((statusConfig?.icon ??
                            "image-search-outline") as React.ComponentProps<
                            typeof MaterialCommunityIcons
                          >["name"])
                    }
                    size={22}
                    color={conditionColor}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.eyebrow, { color: c.textMuted }]}>
                    Detected condition
                  </Text>
                  <Text
                    style={[styles.conditionText, { color: conditionColor }]}
                    numberOfLines={2}
                  >
                    {condition}
                  </Text>
                </View>
              </View>

              <View style={styles.scoreRow}>
                <Text style={[styles.eyebrow, { color: c.textMuted, flex: 1 }]}>
                  Score for photo #{currentIndex + 1}
                </Text>
                <ScoreBadge
                  score={getPhotoScore(photo)}
                  size="lg"
                  mutedColor={c.textMuted}
                />
              </View>

              {rejected && (
                <View
                  style={[
                    styles.row,
                    { backgroundColor: c.accentSoft, marginTop: 12 },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={18}
                    color={c.accentText}
                  />
                  <Text style={[styles.rowText, { color: c.text }]}>
                    This photo could not be classified (it may contain people or
                    no visible structure).
                  </Text>
                </View>
              )}
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <View style={styles.summaryTiles}>
                <View style={[styles.summaryTile, { backgroundColor: c.row }]}>
                  <Text style={[styles.summaryLabel, { color: c.textMuted }]}>
                    Structure
                  </Text>
                  <Text
                    style={[styles.summaryValue, { color: c.text }]}
                    numberOfLines={2}
                  >
                    {structureName}
                  </Text>
                </View>
                <View
                  style={[
                    styles.summaryTile,
                    { backgroundColor: c.accentSoft },
                  ]}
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
              {meta && (
                <View style={[styles.row, { backgroundColor: c.row }]}>
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color={c.accentText}
                  />
                  <Text style={[styles.rowText, { color: c.text }]}>
                    Floor {meta.floor}, Room {meta.roomNumber}
                    {meta.roomType ? ` (${meta.roomType})` : ""}
                    {meta.structurePart ? ` • ${meta.structurePart}` : ""}
                  </Text>
                </View>
              )}
            </View>

            <View
              style={[
                styles.card,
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
              <Text style={[styles.description, { color: c.text }]}>
                {getDescription(photo)}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  },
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
  scrollContent: { paddingTop: 24, paddingBottom: 100 },
  imageCard: { borderRadius: 24, borderWidth: 1, overflow: "hidden" },
  image: { width: "100%", height: 280, resizeMode: "cover" },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginVertical: 14,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  navText: { fontSize: 12, flex: 1, textAlign: "center", marginHorizontal: 8 },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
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
  summaryTiles: { flexDirection: "row", gap: 10, marginBottom: 12 },
  summaryTile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  summaryLabel: { fontSize: 11, marginBottom: 4 },
  summaryValue: { fontSize: 15, fontWeight: "bold" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  rowText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
