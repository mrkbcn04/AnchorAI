import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";

const { height } = Dimensions.get("window");
const APP_COLOR = "#DF475A";

// --- MODERN PALETTE (Matched to index_2.tsx & saved-results.tsx) ---
const palette = {
  light: {
    background: "#F7F5F7",
    card: "#FFFFFF",
    border: "#EDE8EC",
    text: "#1C1B20",
    textSecondary: "#6E6A74",
    accentSoft: "rgba(222, 74, 91, 0.07)",
  },
  dark: {
    background: "#0B1120",
    card: "#1E293B",
    border: "#334155",
    text: "#F8FAFC",
    textSecondary: "#94A3B8",
    accentSoft: "rgba(240, 112, 127, 0.10)",
  },
};

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const TUTORIAL_STEPS = [
  {
    title: "Saved Assessments",
    description:
      "Welcome to Saved Assessment Results! This is your archive for all completed single scans and full building reports.",
    view: "menu",
    scrollY: 0,
    highlight: "menu_card",
    icon: "folder-outline",
    tooltipPosition: "top",
  },
  {
    title: "Hazard Category",
    description:
      "Use this toggle to switch between your saved Structural assessments and Fire/Electrical assessments.",
    view: "saved_list",
    scrollY: 0,
    highlight: "toggle",
    icon: "swap-horizontal-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Quick Scans",
    description:
      "Your Single Hazard Scans are listed here under Quick Scans. It displays the hazard classification and the date it was scanned.",
    view: "saved_list",
    scrollY: 0,
    highlight: "quick_card",
    icon: "scan-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Details",
    description:
      "Tap 'View Details' to reopen the complete report, including definitions, causes, and recommendations for this specific hazard.",
    view: "saved_list",
    scrollY: 0,
    highlight: "quick_view_btn",
    icon: "document-text-outline",
    tooltipPosition: "top",
  },
  {
    title: "Full Assessments",
    description:
      "Your comprehensive building scans are saved under Full Assessments, displaying the overall condition and structural details.",
    view: "saved_list",
    scrollY: 350,
    highlight: "full_card",
    icon: "business-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Report",
    description:
      "Tap 'View Assessment Report' to review the overall building summary and browse through the gallery of captured defects.",
    view: "saved_list",
    scrollY: 350,
    highlight: "full_view_btn",
    icon: "analytics-outline",
    tooltipPosition: "top",
  },
];

export default function TutorialSavedScan() {
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? palette.dark : palette.light;
  const styles = createStyles(colors, isDarkMode);

  const [isTutorialActive, setIsTutorialActive] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  const currentView = TUTORIAL_STEPS[currentStep].view;
  const currentHighlight = TUTORIAL_STEPS[currentStep].highlight;
  const currentTooltipPosition = TUTORIAL_STEPS[currentStep].tooltipPosition;

  const tooltipAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoopRef.current = loop;
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulseAnim]);

  useEffect(() => {
    if (isTutorialActive) {
      tooltipAnim.setValue(0);
      Animated.timing(tooltipAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
      if (scrollViewRef.current)
        scrollViewRef.current.scrollTo({
          y: TUTORIAL_STEPS[currentStep].scrollY,
          animated: true,
        });
    }
  }, [currentStep, isTutorialActive]);

  const safeGoBack = () => {
    pulseLoopRef.current?.stop();
    pulseAnim.stopAnimation();
    tooltipAnim.stopAnimation();

    setIsTutorialActive(false);
    setShowSummaryModal(false);

    setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/home");
      }
    }, 50);
  };

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1)
      setCurrentStep(currentStep + 1);
    else {
      setIsTutorialActive(false);
      setShowSummaryModal(true);
    }
  };
  const handlePrev = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };
  const handleSkip = () => safeGoBack();

  const getOpacity = (target: string | string[]) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    if (!currentHighlight || currentHighlight === "none") return 1;
    if (Array.isArray(target))
      return target.includes(currentHighlight) ? 1 : 0.2;
    return currentHighlight === target ? 1 : 0.2;
  };

  const renderDashboard = () => (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: 56,
        paddingHorizontal: 20,
      }}
    >
      <View style={{ marginBottom: 20, opacity: getOpacity("none") }}>
        <Text style={{ fontSize: 30, fontWeight: "bold", color: colors.text }}>
          Hazard Scanner
        </Text>
        <View
          style={{
            width: 48,
            height: 4,
            backgroundColor: "#DF475A",
            marginTop: 8,
            borderRadius: 2,
          }}
        />
      </View>

      <View
        style={{
          backgroundColor: "#DF475A",
          borderRadius: 28,
          padding: 22,
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 28,
          opacity: getOpacity("none"),
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            AnchorAI Scanner
          </Text>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 21,
              fontWeight: "800",
              marginTop: 4,
              marginBottom: 6,
            }}
          >
            Spot hazards in seconds
          </Text>
          <Text
            style={{
              color: "rgba(255,255,255,0.92)",
              fontSize: 12.5,
              lineHeight: 17,
            }}
          >
            Point your camera at a wall, wire, or fixture for an instant hazard
            reading.
          </Text>
        </View>
      </View>

      <View style={{ marginBottom: 14, opacity: getOpacity("none") }}>
        <Text style={{ fontSize: 20, fontWeight: "800", color: colors.text }}>
          Scan Tools
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        <View style={[styles.dashboardTile, { opacity: getOpacity("none") }]}>
          <View
            style={[
              styles.tileIcon,
              { backgroundColor: "rgba(47, 111, 237, 0.12)" },
            ]}
          >
            <MaterialCommunityIcons
              name="line-scan"
              size={22}
              color="#2F6FED"
            />
          </View>
          <Text style={[styles.tileLabel, { color: colors.text }]}>
            Single Scan
          </Text>
          <Text style={[styles.tileDesc, { color: colors.textSecondary }]}>
            One hazard at a time
          </Text>
        </View>

        <View style={[styles.dashboardTile, { opacity: getOpacity("none") }]}>
          <View
            style={[
              styles.tileIcon,
              { backgroundColor: "rgba(242, 107, 33, 0.12)" },
            ]}
          >
            <MaterialCommunityIcons
              name="image-filter-center-focus-weak"
              size={22}
              color="#F26B21"
            />
          </View>
          <Text style={[styles.tileLabel, { color: colors.text }]}>
            Full Scan
          </Text>
          <Text style={[styles.tileDesc, { color: colors.textSecondary }]}>
            Up to 50 assessment photos
          </Text>
        </View>

        <View style={[styles.dashboardTile, { opacity: getOpacity("none") }]}>
          <View
            style={[
              styles.tileIcon,
              { backgroundColor: "rgba(31, 169, 113, 0.12)" },
            ]}
          >
            <MaterialCommunityIcons
              name="image-move"
              size={22}
              color="#1FA971"
            />
          </View>
          <Text style={[styles.tileLabel, { color: colors.text }]}>
            User Contribution
          </Text>
          <Text style={[styles.tileDesc, { color: colors.textSecondary }]}>
            Help improve AnchorAI
          </Text>
        </View>

        {/* HIGHLIGHTED TARGET: Saved Results */}
        <View
          style={[styles.dashboardTile, { opacity: getOpacity("menu_card") }]}
        >
          <View
            style={[
              styles.tileIcon,
              { backgroundColor: "rgba(139, 92, 246, 0.12)" },
            ]}
          >
            <Ionicons name="folder-outline" size={22} color="#8B5CF6" />
          </View>
          <Text style={[styles.tileLabel, { color: colors.text }]}>
            Saved Results
          </Text>
          <Text style={[styles.tileDesc, { color: colors.textSecondary }]}>
            Your past scans
          </Text>
        </View>
      </View>
    </View>
  );

  const renderSavedList = () => (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Modern Header */}
      <View style={styles.savedHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.iconButton}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </View>
          <View style={{ marginLeft: 14 }}>
            <Text style={styles.savedHeaderTitle}>Saved Results</Text>
            <View style={styles.titleLine} />
          </View>
        </View>
        <View style={styles.iconButton}>
          <Ionicons
            name="information-circle-outline"
            size={22}
            color={colors.text}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
        {/* Hero Card */}
        <LinearGradient
          colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroCircleBig} />
          <View style={styles.heroCircleSmall} />
          <View style={styles.heroTextCol}>
            <Text style={styles.heroLabel}>Structural results</Text>
            <Text style={styles.heroTitle}>2 saved results</Text>
            <Text style={styles.heroMessage}>
              Open any scan to review its hazard reading. Press and hold a card
              to select and delete.
            </Text>
            <View style={styles.heroPillRow}>
              <View style={styles.heroStatusPill}>
                <MaterialCommunityIcons
                  name="line-scan"
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={styles.heroStatusText}>1 Quick</Text>
              </View>
              <View style={styles.heroStatusPill}>
                <MaterialCommunityIcons
                  name="clipboard-text-outline"
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={styles.heroStatusText}>1 Full</Text>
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

        {/* Limit Bar */}
        <View style={styles.limitHeader}>
          <View style={styles.limitTextRow}>
            <Text style={styles.limitTextLabel}>Saved Assessments Limit</Text>
            <Text style={styles.limitTextLabel}>
              <Text style={{ fontWeight: "bold", color: APP_COLOR }}>2</Text> /
              20
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: "10%" }]} />
          </View>
        </View>

        {/* Tab Container */}
        <View style={[styles.tabContainer, { opacity: getOpacity("toggle") }]}>
          <View style={[styles.tab, { backgroundColor: "#2F6FED" }]}>
            <MaterialCommunityIcons
              name="home-city-outline"
              size={16}
              color="#FFFFFF"
            />
            <Text
              style={[styles.tabText, { color: "#FFFFFF", fontWeight: "700" }]}
            >
              Structural
            </Text>
          </View>
          <View style={styles.tab}>
            <MaterialCommunityIcons
              name="fire"
              size={16}
              color={colors.textSecondary}
            />
            <Text style={styles.tabText}>Fire/Electrical</Text>
          </View>
        </View>

        <View style={{ marginTop: 30 }}>
          {/* Quick Scans Section */}
          <View
            style={{ opacity: getOpacity(["quick_card", "quick_view_btn"]) }}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Quick Scans</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>1</Text>
              </View>
            </View>
            <View style={styles.card}>
              <View style={styles.cardImageMock} />
              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.categoryChip,
                      { backgroundColor: withAlpha("#2F6FED", "1F") },
                    ]}
                  >
                    <Text
                      style={[styles.categoryChipText, { color: "#2F6FED" }]}
                    >
                      Structural
                    </Text>
                  </View>
                </View>
                <Text style={styles.classification} numberOfLines={2}>
                  Hairline Cracks
                </Text>
                <View style={styles.metaRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={13}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.date}>Scanned on 6/20/2026</Text>
                </View>

                <Animated.View
                  style={[
                    styles.viewButton,
                    currentHighlight === "quick_view_btn" && {
                      transform: [{ scale: pulseAnim }],
                    },
                    currentHighlight === "quick_view_btn" && styles.popEffect,
                  ]}
                >
                  <Text style={styles.viewButtonText}>View Details</Text>
                  <Ionicons name="arrow-forward" size={14} color={APP_COLOR} />
                </Animated.View>
              </View>
            </View>
          </View>

          {/* Full Assessments Section */}
          <View
            style={{
              opacity: getOpacity(["full_card", "full_view_btn"]),
              marginTop: 15,
            }}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Full Assessments</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>1</Text>
              </View>
            </View>
            <View style={styles.fullCard}>
              <View style={styles.fullCardHeader}>
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: withAlpha("#2F6FED", "1F") },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="home"
                    size={22}
                    color="#2F6FED"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fullCardTitle} numberOfLines={1}>
                    My Residential
                  </Text>
                  <Text style={styles.fullCardDate}>
                    Residential • 6/20/2026
                  </Text>
                </View>
              </View>
              <View style={styles.fullCardBody}>
                <View
                  style={[
                    styles.conditionPill,
                    { backgroundColor: withAlpha("#10B981", "1F") },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="shield-check"
                    size={15}
                    color="#10B981"
                  />
                  <Text style={[styles.conditionText, { color: "#10B981" }]}>
                    Excellent Condition
                  </Text>
                </View>
                <View style={styles.statRow}>
                  <View style={styles.statChip}>
                    <MaterialCommunityIcons
                      name="stairs"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.statText}>1 Floors</Text>
                  </View>
                  <View style={styles.statChip}>
                    <MaterialCommunityIcons
                      name="door"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.statText}>1 Rooms</Text>
                  </View>
                  <View style={styles.statChip}>
                    <Ionicons
                      name="images-outline"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.statText}>1 Photos</Text>
                  </View>
                </View>
              </View>

              <Animated.View
                style={[
                  styles.fullViewButton,
                  currentHighlight === "full_view_btn" && {
                    transform: [{ scale: pulseAnim }],
                  },
                  currentHighlight === "full_view_btn" && styles.popEffect,
                ]}
              >
                <Text style={styles.fullViewButtonText}>
                  View Assessment Report
                </Text>
                <Ionicons name="arrow-forward" size={16} color={APP_COLOR} />
              </Animated.View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent={true}
      />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ paddingBottom: 0 }}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {currentView === "menu" && renderDashboard()}
        {currentView === "saved_list" && renderSavedList()}
        <View style={{ height: 450 }} />
      </ScrollView>

      {/* OVERLAY */}
      {isTutorialActive && (
        <Animated.View
          style={[
            styles.tutorialOverlay,
            currentTooltipPosition === "top" ? { top: 70 } : { bottom: 40 },
            { opacity: tooltipAnim },
            isDarkMode && darkStyles.cardBg,
          ]}
        >
          <Text
            style={[
              styles.tutorialStepCount,
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            Step {currentStep + 1} of {TUTORIAL_STEPS.length}
          </Text>
          <Text
            style={[styles.tutorialTitle, isDarkMode && darkStyles.textLight]}
          >
            {TUTORIAL_STEPS[currentStep].title}
          </Text>
          <Text
            style={[
              styles.tutorialDescription,
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            {TUTORIAL_STEPS[currentStep].description}
          </Text>
          <View style={styles.tutorialActions}>
            <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
              <Text
                style={[styles.skipText, isDarkMode && darkStyles.textMuted]}
              >
                Skip
              </Text>
            </TouchableOpacity>
            <View style={styles.navButtons}>
              {currentStep > 0 && (
                <TouchableOpacity
                  style={[
                    styles.iconButtonWrapper,
                    isDarkMode && darkStyles.darkAccentWrapper,
                  ]}
                  onPress={handlePrev}
                >
                  <Ionicons name="chevron-back" size={24} color="#DF475A" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleNext}
              >
                <Text style={styles.primaryButtonText}>
                  {currentStep === TUTORIAL_STEPS.length - 1
                    ? "Finish"
                    : "Next"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      )}

      {/* SUMMARY MODAL */}
      <Modal
        visible={showSummaryModal}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, isDarkMode && darkStyles.modalContent]}
          >
            <Ionicons
              name="checkmark-circle"
              size={60}
              color="#DF475A"
              style={{ marginBottom: 10 }}
            />
            <Text
              style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}
            >
              You're All Set!
            </Text>
            <Text
              style={[styles.modalSubtitle, isDarkMode && darkStyles.textMuted]}
            >
              Ready to review your saved records with AnchorAI!
            </Text>
            <View
              style={[styles.summaryList, isDarkMode && darkStyles.summaryList]}
            >
              {TUTORIAL_STEPS.map((step, index) => (
                <View key={index} style={styles.summaryItemRow}>
                  <Ionicons name={step.icon as any} size={20} color="#DF475A" />
                  <Text
                    style={[
                      styles.summaryItemText,
                      isDarkMode && darkStyles.textLight,
                    ]}
                  >
                    {step.title}
                  </Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={styles.finishModalButton}
              onPress={safeGoBack}
            >
              <Text style={styles.finishModalButtonText}>
                Go to Saved Results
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
    dashboardTile: {
      width: "48%",
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tileIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    tileLabel: { fontSize: 14.5, fontWeight: "700", marginBottom: 2 },
    tileDesc: { fontSize: 11.5, lineHeight: 15 },

    savedHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 56,
      marginBottom: 20,
    },
    headerLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
    savedHeaderTitle: { fontSize: 28, fontWeight: "bold", color: colors.text },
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
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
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
    cardImageMock: {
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
    popEffect: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.6,
      shadowRadius: 15,
      elevation: 20,
      zIndex: 100,
    },

    tutorialOverlay: {
      position: "absolute",
      left: 20,
      right: 20,
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      padding: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.3,
      shadowRadius: 15,
      elevation: 10,
      zIndex: 999,
      borderWidth: 1,
      borderColor: "#DF475A",
    },
    tutorialStepCount: {
      fontSize: 12,
      color: "#888",
      fontWeight: "bold",
      marginBottom: 5,
      textTransform: "uppercase",
    },
    tutorialTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: "#333",
      marginBottom: 8,
    },
    tutorialDescription: {
      fontSize: 14,
      color: "#555",
      lineHeight: 20,
      marginBottom: 20,
    },
    tutorialActions: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    skipButton: { paddingVertical: 8, paddingHorizontal: 5 },
    skipText: { color: "#888", fontSize: 14, fontWeight: "bold" },
    navButtons: { flexDirection: "row", alignItems: "center" },
    iconButtonWrapper: {
      padding: 8,
      marginRight: 10,
      borderRadius: 20,
      backgroundColor: "#FFF0F1",
    },
    primaryButton: {
      backgroundColor: "#DF475A",
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 25,
    },
    primaryButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.7)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalContent: {
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      padding: 25,
      width: "100%",
      alignItems: "center",
      elevation: 10,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: "bold",
      color: "#333",
      marginBottom: 5,
    },
    modalSubtitle: {
      fontSize: 14,
      color: "#666",
      marginBottom: 20,
      textAlign: "center",
    },
    summaryList: {
      width: "100%",
      backgroundColor: "#FFF0F1",
      padding: 20,
      borderRadius: 15,
      marginBottom: 25,
      gap: 15,
    },
    summaryItemRow: { flexDirection: "row", alignItems: "center" },
    summaryItemText: {
      fontSize: 15,
      color: "#333",
      fontWeight: "600",
      marginLeft: 15,
    },
    finishModalButton: {
      backgroundColor: "#DF475A",
      paddingVertical: 14,
      paddingHorizontal: 30,
      borderRadius: 25,
      width: "100%",
      alignItems: "center",
    },
    finishModalButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  });

const darkStyles = StyleSheet.create({
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  cardBg: {
    backgroundColor: "#1E293B",
    borderColor: "#334155",
    borderWidth: 1,
  },
  darkAccentWrapper: { backgroundColor: "#2A161A" },
  modalContent: {
    backgroundColor: "#1E293B",
    borderColor: "#334155",
    borderWidth: 1,
  },
  summaryList: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderWidth: 1,
  },
});
