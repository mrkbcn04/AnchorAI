import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, {
  ComponentProps,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../../../context/ThemeContext";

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
    skeleton: "#E9E4E8",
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
    skeleton: "#334155",
  },
};
type Colors = typeof palette.light;
const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const SkeletonItem = ({ style, color }: { style?: any; color: string }) => {
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [opacity]);
  return (
    <Animated.View
      style={[{ opacity, backgroundColor: color, borderRadius: 6 }, style]}
    />
  );
};

const TextSkeleton = ({ color }: { color: string }) => (
  <View>
    <SkeletonItem
      color={color}
      style={{ width: "95%", height: 14, marginBottom: 8 }}
    />
    <SkeletonItem
      color={color}
      style={{ width: "80%", height: 14, marginBottom: 8 }}
    />
    <SkeletonItem color={color} style={{ width: "60%", height: 14 }} />
  </View>
);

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

const sanitizeText = (raw: string): string => {
  if (!raw) return "";
  return raw
    .replace(/\u00C2([\u0080-\u00BF\u00A0-\u00FF])/g, "$1")
    .replace(/\u00C2/g, "")
    .replace(/[\u00A0\u202F\u2009\u2007\u2008\u200A\u200B\u2060]/g, " ")
    .replace(/[\u2018\u2019\u02BC\u0060]/g, "'")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
};

const parseInlineBold = (
  text: string,
  baseStyle: any,
  key: string | number,
  isDarkMode: boolean,
) => {
  if (!text) return <Text key={key} style={baseStyle} />;
  const parts = text.split(/(\*\*[^*]+?\*\*|\*[^*\n]+?\*)/g);
  return (
    <Text key={key} style={baseStyle}>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <Text key={i} style={[baseStyle, { fontWeight: "700" }]}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return (
            <Text key={i} style={[baseStyle, { fontWeight: "700" }]}>
              {part.slice(1, -1)}
            </Text>
          );
        }
        return (
          <Text key={i} style={baseStyle}>
            {part}
          </Text>
        );
      })}
    </Text>
  );
};

const getStatusConfig = (status: string) => {
  const lower = (status || "").toLowerCase();
  if (
    lower.includes("excellent") ||
    lower.includes("good") ||
    lower.includes("safe")
  )
    return { color: "#10B981", icon: "checkmark-circle" };
  if (lower.includes("poor") || lower.includes("caution"))
    return { color: "#F59E0B", icon: "warning" };
  return { color: "#EF4444", icon: "warning" };
};

const SectionCard = ({
  title,
  icon,
  items,
  tone,
  loading,
  delay,
  c,
  isDarkMode,
}: {
  title: string;
  icon: MCIName;
  items: string[];
  tone?: "warning";
  loading: boolean;
  delay: number;
  c: Colors;
  isDarkMode: boolean;
}) => {
  const isWarning = tone === "warning";
  return (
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
          <MaterialCommunityIcons name={icon} size={22} color={c.accentText} />
        </View>
        <Text style={[styles.cardTitle, { color: c.text }]}>{title}</Text>
      </View>
      {loading ? (
        <TextSkeleton color={c.skeleton} />
      ) : (
        <FadeInView delay={delay}>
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
                {parseInlineBold(
                  item,
                  [styles.rowText, { color: c.text }],
                  index,
                  isDarkMode,
                )}
              </View>
            ))}
          </View>
        </FadeInView>
      )}
    </View>
  );
};

export default function GuestSingleScanResult() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const safeBack = withPreventDoubleTap(() => router.back());

  const imageUri = params.uri as string;

  const [loading, setLoading] = useState(true);
  const [isImageExpanded, setIsImageExpanded] = useState(false);

  const [scanResult] = useState({
    classification: (params.classification as string) || "Unknown Hazard",
    condition: (params.condition as string) || "Unknown",
    definition: (params.definition as string) || "No definition available.",
    causes: (params.causes as string) || "No causes available.",
    effects: (params.effects as string) || "No effects available.",
    action: (params.action as string) || "No action available.",
  });

  const hasAllData = !!(
    params.definition &&
    params.causes &&
    params.effects &&
    params.action
  );

  useEffect(() => {
    const timer = setTimeout(() => setLoading(!hasAllData), 1500);
    return () => clearTimeout(timer);
  }, [hasAllData]);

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

  const { color: conditionColor, icon: conditionIcon } = getStatusConfig(
    scanResult.condition,
  );

  const prepareList = (text: string) => {
    return sanitizeText(text)
      .replace(/\\n/g, "\n")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) =>
        line
          .replace(/^[-\u2022\u2023\u25E6\u2043\u2219•·]\s+/, "")
          .replace(/^\*(?!\*)\s+/, "")
          .replace(/^\d+[.)]\s+/, "")
          .trim(),
      )
      .filter((line) => /[a-zA-Z0-9]/.test(line));
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor="#C53646" />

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
              onPress={safeBack}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Hazard Scan Result
            </Text>
            <View style={styles.headerSpacer} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.imageCard,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              shadowOpacity: isDarkMode ? 0 : 0.07,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.imageTouch}
            activeOpacity={imageUri ? 0.9 : 1}
            onPress={() => imageUri && setIsImageExpanded(true)}
            disabled={!imageUri}
          >
            {imageUri ? (
              <>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.resultImage}
                  resizeMode="cover"
                />
                <View style={styles.expandBadge}>
                  <Ionicons name="expand-outline" size={16} color="white" />
                </View>
              </>
            ) : (
              <View style={styles.imagePlaceholder}>
                <MaterialCommunityIcons
                  name="image-off-outline"
                  size={34}
                  color={c.textMuted}
                />
              </View>
            )}
          </TouchableOpacity>
        </View>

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
                name="line-scan"
                size={22}
                color={c.accentText}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.hazardName, { color: c.text }]}
                numberOfLines={2}
              >
                Single assessment scan
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.classificationRow,
              { backgroundColor: withAlpha(conditionColor, "14") },
            ]}
          >
            <Ionicons
              name={conditionIcon as any}
              size={20}
              color={conditionColor}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text
                style={[styles.classificationLabel, { color: c.textMuted }]}
              >
                Hazard classification
              </Text>
              <Text
                style={[styles.classificationValue, { color: conditionColor }]}
              >
                {scanResult.condition}
              </Text>
            </View>
          </View>
        </View>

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
                name="information-outline"
                size={22}
                color={c.accentText}
              />
            </View>
            <Text style={[styles.cardTitle, { color: c.text }]}>
              Definition
            </Text>
          </View>
          {loading ? (
            <TextSkeleton color={c.skeleton} />
          ) : (
            <FadeInView delay={100}>
              {parseInlineBold(
                sanitizeText(scanResult.definition),
                [styles.description, { color: c.textMuted }],
                "def",
                isDarkMode,
              )}
            </FadeInView>
          )}
        </View>

        <SectionCard
          title="Possible Causes"
          icon="text-box-search-outline"
          items={prepareList(scanResult.causes)}
          loading={loading}
          delay={250}
          c={c}
          isDarkMode={isDarkMode}
        />
        <SectionCard
          title="Potential Effects"
          icon="alert-outline"
          items={prepareList(scanResult.effects)}
          tone="warning"
          loading={loading}
          delay={400}
          c={c}
          isDarkMode={isDarkMode}
        />
        <SectionCard
          title="Recommended Actions"
          icon="clipboard-check-outline"
          items={prepareList(scanResult.action)}
          loading={loading}
          delay={550}
          c={c}
          isDarkMode={isDarkMode}
        />
      </ScrollView>

      <Modal
        visible={isImageExpanded}
        transparent
        animationType="fade"
        onRequestClose={() => setIsImageExpanded(false)}
        statusBarTranslucent
      >
        <View style={styles.viewerBackdrop}>
          <TouchableOpacity
            style={styles.viewerCloseButton}
            onPress={() => setIsImageExpanded(false)}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={26} color="white" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.viewerImageTouchArea}
            activeOpacity={1}
            onPress={() => setIsImageExpanded(false)}
          >
            {imageUri && (
              <Image
                source={{ uri: imageUri }}
                style={styles.viewerImage}
                resizeMode="contain"
              />
            )}
          </TouchableOpacity>
        </View>
      </Modal>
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
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 140 },
  imageCard: {
    height: 240,
    borderRadius: 26,
    borderWidth: 1,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  imageTouch: { flex: 1 },
  resultImage: { width: "100%", height: "100%" },
  imagePlaceholder: { flex: 1, justifyContent: "center", alignItems: "center" },
  expandBadge: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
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
  cardTitle: { fontSize: 17, fontWeight: "bold", letterSpacing: -0.2 },
  eyebrow: { fontSize: 12, marginBottom: 2 },
  hazardName: { fontSize: 18, fontWeight: "bold", letterSpacing: -0.2 },
  description: { fontSize: 14, lineHeight: 22 },
  classificationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  classificationLabel: { fontSize: 11 },
  classificationValue: { fontSize: 15, fontWeight: "bold", marginTop: 1 },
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
  viewerBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)" },
  viewerCloseButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  viewerImageTouchArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  viewerImage: { width: "100%", height: "100%" },
});
