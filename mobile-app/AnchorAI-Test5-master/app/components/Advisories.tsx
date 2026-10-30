import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  memo,
} from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import RenderHtml from "react-native-render-html";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 48, 380);
const APP_COLOR = "#DF475A";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface AdvisoriesProps {
  visible: boolean;
  advisories: any[];
  onCloseAdvisory: (advisoryId: string, doNotShow: boolean) => void;
}

const parseEmergencyBody = (body: string) => {
  if (!body) return [];

  const cleanStr = body.replace(/\s+/g, " ").trim();
  const match = cleanStr.match(
    /A magnitude ([\d.]+) earthquake was detected near (.*?) at (.*?)\.\s*(Please stay safe.*)/i,
  );

  if (match) {
    return [
      "⚠️ SEISMIC ACTIVITY DETECTED",
      "",
      `📍 Location: ${match[2]}`,
      `📈 Magnitude: ${match[1]}`,
      `🕒 Time: ${match[3]}`,
      "",
      match[4],
    ];
  }
  return body.split("\n").map((line) => line.replace(/ {2,}|\t+/g, " ").trim());
};

const formatContentForHtml = (text: string) => {
  if (!text) return "";
  if (!/<[a-z][\s\S]*>/i.test(text)) {
    return text.replace(/\n/g, "<br>");
  }
  return text;
};

const AdvisoryCard = memo(
  ({
    item,
    isDarkMode,
    doNotShow,
    onToggleDoNotShow,
    onCloseAdvisory,
  }: any) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }, [pulseAnim]);

    const isEmergency = item.category === "Emergency Alert";
    const displaySubject = (item.subject || "").replace(/Mag/g, "M");
    const hasHtml = /<[a-z][\s\S]*>/i.test(item.body || "");

    const tagsStyles = {
      body: {
        fontSize: 14,
        lineHeight: 22,
        color: isDarkMode ? "#94A3B8" : "#4B5563",
        textAlign: "center" as const,
        fontFamily: "Gabarito",
      },
      a: { color: "#3b82f6", textDecorationLine: "underline" as const },
      p: { marginVertical: 4 },
      ul: { marginVertical: 4, textAlign: "left" as const },
      li: { marginVertical: 2 },
    };

    const emergencyTagsStyles = {
      body: {
        fontSize: 14,
        lineHeight: 22,
        color: isDarkMode ? "#F3F4F6" : "#1F2937",
        textAlign: "left" as const,
        fontFamily: "Gabarito",
      },
      a: { color: "#60a5fa", textDecorationLine: "underline" as const },
      p: { marginVertical: 4 },
      ul: { marginVertical: 4 },
      li: { marginVertical: 2 },
    };

    const renderersProps = {
      a: {
        onPress: (_: any, href: string) => {
          Linking.openURL(href).catch((err) =>
            console.error("Couldn't load page", err),
          );
        },
      },
    };

    return (
      <View style={[styles.slide, { width: CARD_WIDTH }]} collapsable={false}>
        <Animated.View
          style={[
            styles.iconWrapper,
            isDarkMode && darkStyles.iconWrapper,
            isEmergency && styles.emergencyIconWrapper,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Ionicons
            name={isEmergency ? "warning" : "megaphone-outline"}
            size={42}
            color={isEmergency ? "#FFFFFF" : APP_COLOR}
          />
        </Animated.View>

        <Text style={[styles.title, isDarkMode && darkStyles.title]}>
          System Advisory
        </Text>
        <View style={styles.divider} />

        <View
          style={[
            styles.badge,
            isDarkMode && darkStyles.badge,
            isEmergency && styles.emergencyBadge,
          ]}
        >
          <Text style={[styles.badgeText, isEmergency && { color: "#FFFFFF" }]}>
            {item.category}
          </Text>
        </View>

        <Text style={[styles.subject, isDarkMode && darkStyles.subject]}>
          {displaySubject}
        </Text>

        <ScrollView
          style={styles.bodyScroll}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {isEmergency && !hasHtml ? (
            <View
              style={[
                styles.emergencyContainer,
                isDarkMode && darkStyles.darkEmergencyContainer,
              ]}
            >
              {parseEmergencyBody(item.body || "").map(
                (line: string, index: number) => {
                  if (line === "")
                    return <View key={index} style={{ height: 8 }} />;

                  let lineStyle: any = styles.emergencyListItem;
                  let darkLineStyle: any = darkStyles.darkEmergencyListItem;

                  if (line.includes("⚠️") || line.includes("🚨")) {
                    lineStyle = styles.emergencyHeader;
                    darkLineStyle = darkStyles.darkEmergencyHeader;
                  } else if (
                    !line.startsWith("📍") &&
                    !line.startsWith("📈") &&
                    !line.startsWith("🕒")
                  ) {
                    lineStyle = styles.emergencyFooter;
                    darkLineStyle = darkStyles.darkEmergencyFooter;
                  }

                  return (
                    <Text
                      key={index}
                      style={[lineStyle, isDarkMode && darkLineStyle]}
                    >
                      {line}
                    </Text>
                  );
                },
              )}
            </View>
          ) : isEmergency && hasHtml ? (
            <View
              style={[
                styles.emergencyContainer,
                isDarkMode && darkStyles.darkEmergencyContainer,
              ]}
            >
              <RenderHtml
                contentWidth={CARD_WIDTH - 88}
                source={{ html: item.body }}
                tagsStyles={emergencyTagsStyles}
                renderersProps={renderersProps}
              />
            </View>
          ) : (
            <RenderHtml
              contentWidth={CARD_WIDTH - 56}
              source={{ html: formatContentForHtml(item.body) }}
              tagsStyles={tagsStyles}
              renderersProps={renderersProps}
            />
          )}
        </ScrollView>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => onToggleDoNotShow(item._id)}
          activeOpacity={0.7}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: doNotShow }}
        >
          <View
            style={[
              styles.checkbox,
              isDarkMode && darkStyles.checkbox,
              doNotShow && styles.checkboxChecked,
            ]}
          >
            {doNotShow && <Ionicons name="checkmark" size={14} color="#FFF" />}
          </View>
          <Text
            style={[styles.checkboxText, isDarkMode && darkStyles.checkboxText]}
          >
            Don't show this again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => onCloseAdvisory(item._id, doNotShow)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Got it</Text>
        </TouchableOpacity>
      </View>
    );
  },
);

export default function Advisories({
  visible,
  advisories,
  onCloseAdvisory,
}: AdvisoriesProps) {
  const { isDarkMode } = useTheme();

  const flatListRef = useRef<FlatList>(null);
  const [dontShowMap, setDontShowMap] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);

  // Track previous length to know when an item is dismissed
  const prevLengthRef = useRef(0);

  const recentAdvisories = useMemo(() => {
    return (
      advisories?.filter((item) => {
        const dateString = item.createdAt || item.date;
        if (!dateString) return false;

        const advisoryDate = new Date(dateString).getTime();
        const now = Date.now();

        return now - advisoryDate < SEVEN_DAYS_MS;
      }) || []
    );
  }, [advisories]);

  // Fix: Programmatically adjust scroll position when list shrinks
  useEffect(() => {
    if (!visible || recentAdvisories.length === 0) {
      setDontShowMap({});
      setCurrentIndex(0);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    } else if (recentAdvisories.length < prevLengthRef.current) {
      setCurrentIndex((prevIndex) => {
        const validIndex = Math.min(prevIndex, recentAdvisories.length - 1);

        setTimeout(() => {
          flatListRef.current?.scrollToOffset({
            offset: validIndex * CARD_WIDTH,
            animated: true,
          });
        }, 50);

        return validIndex;
      });
    }

    prevLengthRef.current = recentAdvisories.length;
  }, [visible, recentAdvisories.length]);

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(e.nativeEvent.contentOffset.x / CARD_WIDTH);
      if (index !== currentIndex) {
        setCurrentIndex(index);
      }
    },
    [currentIndex],
  );

  const handleToggleDoNotShow = useCallback((id: string) => {
    setDontShowMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  if (!recentAdvisories || recentAdvisories.length === 0) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.cardContainer,
            { width: CARD_WIDTH },
            isDarkMode && darkStyles.cardContainer,
          ]}
        >
          {recentAdvisories.length > 1 && (
            <View
              style={[
                styles.paginationContainer,
                isDarkMode && darkStyles.paginationContainer,
              ]}
            >
              <Text
                style={[styles.swipeHint, isDarkMode && darkStyles.swipeHint]}
              >
                Swipe to view more (
                {Math.min(currentIndex + 1, recentAdvisories.length)}/
                {recentAdvisories.length})
              </Text>
              <View style={styles.dotsRow}>
                {recentAdvisories.map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      isDarkMode && darkStyles.dot,
                      i ===
                        Math.min(currentIndex, recentAdvisories.length - 1) &&
                        styles.activeDot,
                    ]}
                  />
                ))}
              </View>
            </View>
          )}

          <FlatList
            ref={flatListRef}
            data={recentAdvisories}
            keyExtractor={(item, index) =>
              item._id ? item._id.toString() : index.toString()
            }
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            bounces={false}
            onMomentumScrollEnd={handleScrollEnd}
            removeClippedSubviews={false}
            overScrollMode="never"
            scrollEventThrottle={16}
            renderItem={({ item }) => (
              <AdvisoryCard
                item={item}
                isDarkMode={isDarkMode}
                doNotShow={!!dontShowMap[item._id]}
                onToggleDoNotShow={handleToggleDoNotShow}
                onCloseAdvisory={onCloseAdvisory}
              />
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  cardContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
    maxHeight: "85%",
    overflow: "hidden",
  },
  paginationContainer: {
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  swipeHint: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 6,
    fontFamily: "Gabarito",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D1D5DB",
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: APP_COLOR,
  },
  slide: {
    paddingTop: 28,
    paddingBottom: 28,
    paddingHorizontal: 28,
    alignItems: "center",
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emergencyIconWrapper: {
    backgroundColor: "#DC2626",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
    fontFamily: "Gabarito",
    textAlign: "center",
    marginBottom: 12,
  },
  divider: {
    width: 48,
    height: 4,
    backgroundColor: APP_COLOR,
    borderRadius: 2,
    marginBottom: 16,
  },
  badge: {
    backgroundColor: "#FEF2F2",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginBottom: 12,
  },
  emergencyBadge: {
    backgroundColor: "#DC2626",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: APP_COLOR,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  subject: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1F2937",
    textAlign: "center",
    marginBottom: 12,
    fontFamily: "Gabarito",
  },
  bodyScroll: {
    width: "100%",
    marginBottom: 20,
  },
  emergencyContainer: {
    backgroundColor: "#FEF2F2",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
    width: "100%",
    alignItems: "flex-start",
  },
  emergencyHeader: {
    fontSize: 16,
    fontWeight: "800",
    color: "#B91C1C",
    fontFamily: "Gabarito",
    textAlign: "left",
    width: "100%",
    marginBottom: 8,
  },
  emergencyListItem: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
    fontFamily: "Gabarito",
    lineHeight: 22,
    textAlign: "left",
    marginBottom: 4,
  },
  emergencyFooter: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
    fontFamily: "Gabarito",
    textAlign: "left",
    lineHeight: 20,
    marginTop: 12,
    width: "100%",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: APP_COLOR,
    borderColor: APP_COLOR,
  },
  checkboxText: {
    fontSize: 14,
    color: "#4B5563",
    fontFamily: "Gabarito",
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Gabarito",
    letterSpacing: 0.5,
  },
});

const darkStyles = StyleSheet.create({
  cardContainer: { backgroundColor: "#1E293B" },
  paginationContainer: {
    backgroundColor: "#0F172A",
    borderBottomColor: "#334155",
  },
  swipeHint: { color: "#94A3B8" },
  dot: { backgroundColor: "#334155" },
  iconWrapper: { backgroundColor: "#3B1219" },
  title: { color: "#F8FAFC" },
  badge: { backgroundColor: "#3B1219" },
  subject: { color: "#F8FAFC" },
  checkbox: { borderColor: "#334155" },
  checkboxText: { color: "#94A3B8" },

  darkEmergencyContainer: {
    backgroundColor: "#2A0E12",
    borderColor: "#7F1D1D",
  },
  darkEmergencyHeader: { color: "#FCA5A5" },
  darkEmergencyListItem: { color: "#F3F4F6" },
  darkEmergencyFooter: { color: "#D1D5DB" },
});
