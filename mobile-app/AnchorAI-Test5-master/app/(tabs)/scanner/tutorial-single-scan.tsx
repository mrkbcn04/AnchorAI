import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SCANNER_SIZE = SCREEN_WIDTH * 0.75;

const TUTORIAL_STEPS = [
  {
    title: "Single Hazard Scanner",
    description:
      "Welcome to the Single Hazard Scanner! This feature allows you to quickly assess a specific structural or electrical hazard.",
    view: "menu",
    scrollY: 0,
    highlight: "menu_card",
    icon: "scan-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Hazard Category",
    description:
      "Before scanning, make sure to select whether you are assessing a Structural hazard or a Fire/Electrical hazard.",
    view: "camera_base",
    scrollY: 0,
    highlight: "toggle",
    icon: "swap-horizontal-outline",
    tooltipPosition: "top",
  },
  {
    title: "Flash Option",
    description:
      "If the area is dark, you can turn on the flash by tapping this icon before capturing.",
    view: "camera_base",
    scrollY: 0,
    highlight: "flash",
    icon: "flash-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Camera Interface",
    description:
      "Point your camera at the hazard. Make sure the defect is well-lit and clearly visible inside the bracket frame.",
    view: "camera_base",
    scrollY: 0,
    highlight: "viewfinder",
    icon: "camera-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "AI Cooldown",
    description:
      "After capturing, a short cooldown prevents server overload by limiting back-to-back photo uploads.",
    view: "camera_cooldown",
    scrollY: 0,
    highlight: "cooldown",
    icon: "hourglass-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Results",
    description:
      "Once the AI finishes analyzing, a red popup will appear. Tap the icon to view the complete hazard assessment.",
    view: "camera_result_icon",
    scrollY: 0,
    highlight: "result_btn",
    icon: "notifications-outline",
    tooltipPosition: "top",
  },
  {
    title: "Detailed Report",
    description:
      "Read the full assessment, including the hazard classification, definition, and possible causes.",
    view: "result_details",
    scrollY: 0,
    highlight: "none",
    icon: "document-text-outline",
    tooltipPosition: "bottom",
  },
];

export default function TutorialSingleScan() {
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const [isTutorialActive, setIsTutorialActive] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  const currentView = TUTORIAL_STEPS[currentStep].view;
  const currentHighlight = TUTORIAL_STEPS[currentStep].highlight;
  const currentTooltipPosition = TUTORIAL_STEPS[currentStep].tooltipPosition;

  const tooltipAnim = useRef(new Animated.Value(0)).current;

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

  const getOpacity = (target: string) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    if (!currentHighlight || currentHighlight === "none") return 1;
    return currentHighlight === target ? 1 : 0.2;
  };

  const renderDashboard = () => {
    const c = isDarkMode
      ? {
          background: "#0B1120",
          card: "#1E293B",
          border: "#334155",
          text: "#F8FAFC",
          textSecondary: "#94A3B8",
        }
      : {
          background: "#F7F5F7",
          card: "#FFFFFF",
          border: "#EDE8EC",
          text: "#1C1B20",
          textSecondary: "#6E6A74",
        };

    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.background,
          paddingTop: 56,
          paddingHorizontal: 20,
        }}
      >
        <View style={{ marginBottom: 20, opacity: getOpacity("none") }}>
          <Text style={{ fontSize: 30, fontWeight: "bold", color: c.text }}>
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
              Point your camera at a wall, wire, or fixture for an instant
              hazard reading.
            </Text>
          </View>
        </View>

        <View style={{ marginBottom: 14, opacity: getOpacity("none") }}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: c.text }}>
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
          {/* HIGHLIGHTED TARGET: Single Scan */}
          <View
            style={{
              width: "48%",
              backgroundColor: c.card,
              borderRadius: 20,
              padding: 14,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: c.border,
              opacity: getOpacity("menu_card"),
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: "rgba(47, 111, 237, 0.12)",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <MaterialCommunityIcons
                name="line-scan"
                size={22}
                color="#2F6FED"
              />
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: "700",
                marginBottom: 2,
                color: c.text,
              }}
            >
              Single Scan
            </Text>
            <Text
              style={{ fontSize: 11.5, lineHeight: 15, color: c.textSecondary }}
            >
              One hazard at a time
            </Text>
          </View>

          <View
            style={{
              width: "48%",
              backgroundColor: c.card,
              borderRadius: 20,
              padding: 14,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: c.border,
              opacity: getOpacity("none"),
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: "rgba(242, 107, 33, 0.12)",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <MaterialCommunityIcons
                name="image-filter-center-focus-weak"
                size={22}
                color="#F26B21"
              />
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: "700",
                marginBottom: 2,
                color: c.text,
              }}
            >
              Full Scan
            </Text>
            <Text
              style={{ fontSize: 11.5, lineHeight: 15, color: c.textSecondary }}
            >
              Up to 50 assessment photos
            </Text>
          </View>

          <View
            style={{
              width: "48%",
              backgroundColor: c.card,
              borderRadius: 20,
              padding: 14,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: c.border,
              opacity: getOpacity("none"),
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: "rgba(31, 169, 113, 0.12)",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <MaterialCommunityIcons
                name="image-move"
                size={22}
                color="#1FA971"
              />
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: "700",
                marginBottom: 2,
                color: c.text,
              }}
            >
              User Contribution
            </Text>
            <Text
              style={{ fontSize: 11.5, lineHeight: 15, color: c.textSecondary }}
            >
              Help improve AnchorAI
            </Text>
          </View>

          <View
            style={{
              width: "48%",
              backgroundColor: c.card,
              borderRadius: 20,
              padding: 14,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: c.border,
              opacity: getOpacity("none"),
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: "rgba(139, 92, 246, 0.12)",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Ionicons name="folder-outline" size={22} color="#8B5CF6" />
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: "700",
                marginBottom: 2,
                color: c.text,
              }}
            >
              Saved Results
            </Text>
            <Text
              style={{ fontSize: 11.5, lineHeight: 15, color: c.textSecondary }}
            >
              Your past scans
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderCameraUI = (stepView: string) => (
    <View style={styles.cameraContainer}>
      <View style={styles.cameraTopBar}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            opacity: getOpacity("none"),
          }}
        >
          <Ionicons name="chevron-back" size={28} color="#FFF" />
          <Text style={styles.cameraTitle}>Single Hazard Scan</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ opacity: getOpacity("flash") }}>
            <MaterialCommunityIcons
              name="flash-off"
              size={24}
              color="#FFF"
              style={{ padding: 5 }}
            />
          </View>
          <View style={{ opacity: getOpacity("none") }}>
            <Ionicons
              name="information-circle-outline"
              size={26}
              color="#FFF"
              style={{ padding: 5 }}
            />
          </View>
        </View>
      </View>

      <View style={styles.middleContainer}>
        {stepView === "camera_result_icon" && (
          <View style={styles.topBannerContainer}>
            <View style={styles.topBanner}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color="#10B981"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.topBannerText}>Result Identified</Text>
            </View>
          </View>
        )}

        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            opacity: getOpacity("viewfinder"),
          }}
        >
          <View style={styles.scannerContainer}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <View style={styles.crosshair} />
          </View>
        </View>

        <View
          style={[
            styles.bottomControlsWrapper,
            { opacity: getOpacity("toggle") },
          ]}
        >
          <View
            style={[
              styles.floatingDropdownContainer,
              { opacity: getOpacity("dropdown") },
            ]}
          >
            {stepView === "camera_dropdown" && (
              <View style={styles.floatingDropdownList}>
                {["General", "Post", "Beam", "Ceiling", "Floor", "Wall"].map(
                  (item) => (
                    <View
                      key={item}
                      style={[
                        styles.floatingDropdownItem,
                        item === "General" && styles.floatingDropdownItemActive,
                      ]}
                    >
                      {item === "General" && (
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#DF475A"
                          style={{ marginRight: 6 }}
                        />
                      )}
                      <Text
                        style={[
                          styles.floatingDropdownItemText,
                          item === "General" &&
                            styles.floatingDropdownItemTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </View>
                  ),
                )}
              </View>
            )}
            <View style={styles.floatingDropdownHeader}>
              <Ionicons
                name="layers-outline"
                size={15}
                color="#CCCCCC"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.floatingDropdownHeaderText}>
                Structure: General
              </Text>
              <Ionicons
                name="chevron-up"
                size={16}
                color="#9A9A9A"
                style={{ marginLeft: 6 }}
              />
            </View>
          </View>

          <View style={styles.hazardBarInner}>
            <View style={[styles.hazardPill, styles.hazardPillActive]}>
              <Ionicons name="construct-outline" size={15} color="white" />
              <Text style={[styles.hazardText, styles.hazardTextActive]}>
                Structural
              </Text>
            </View>
            <View style={styles.hazardPill}>
              <Ionicons name="flash-outline" size={15} color="#9A9A9A" />
              <Text style={styles.hazardText}>Fire/Electrical</Text>
            </View>
          </View>
        </View>

        {(stepView === "camera_result_icon" ||
          stepView === "camera_cooldown") && (
          <View
            style={[
              styles.resultIconFloating,
              { opacity: getOpacity("result_btn") },
            ]}
          >
            <View style={{ alignItems: "center" }}>
              <View style={styles.textBubble}>
                <Text style={styles.textBubbleLabel}>See Results here</Text>
                <View style={styles.textBubbleArrow} />
              </View>
              <View style={styles.floatingDetailsButton}>
                <MaterialCommunityIcons
                  name="text-box-search-outline"
                  size={24}
                  color="white"
                />
              </View>
            </View>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <View
          style={{
            height: 30,
            justifyContent: "center",
            alignItems: "center",
            opacity: getOpacity("cooldown"),
          }}
        >
          {(stepView === "camera_result_icon" ||
            stepView === "camera_cooldown") && (
            <View style={styles.cooldownLabel}>
              <MaterialCommunityIcons
                name="timer-sand"
                size={13}
                color="#DF475A"
              />
              <Text style={styles.cooldownLabelTitle}>
                AI Scanner Cooldown — 14s
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.footerRow, { opacity: getOpacity("none") }]}>
          <View style={styles.footerSideItem}>
            <View style={styles.galleryButton}>
              <Ionicons name="images-outline" size={24} color="#CCCCCC" />
            </View>
          </View>
          <View style={styles.shutterOuter}>
            <View style={styles.shutterInner} />
          </View>
          <View style={styles.footerSideItem}>
            <View style={styles.flipButton}>
              <Ionicons
                name="camera-reverse-outline"
                size={26}
                color="#CCCCCC"
              />
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderResultDetails = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.resultHeaderShadowWrap}>
        <View style={styles.resultHeaderContainer}>
          <View style={styles.resultHeaderRow}>
            <View style={styles.backButton}>
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.resultHeaderTitle}>Hazard Scan Result</Text>
            <View style={styles.headerSpacer} />
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
        <View style={[styles.imageCard, isDarkMode && darkStyles.cardBg]}>
          <View style={styles.imagePlaceholder}>
            <MaterialCommunityIcons
              name="image-outline"
              size={34}
              color={isDarkMode ? "#475569" : "#9CA3AF"}
            />
          </View>
        </View>

        <View style={[styles.card, isDarkMode && darkStyles.cardBg]}>
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconChip,
                isDarkMode && darkStyles.darkAccentWrapper,
              ]}
            >
              <MaterialCommunityIcons
                name="line-scan"
                size={22}
                color={isDarkMode ? "#F0707F" : "#C53646"}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.eyebrow, isDarkMode && darkStyles.textMuted]}
              >
                Single assessment scan
              </Text>
              <Text
                style={[styles.hazardName, isDarkMode && darkStyles.textLight]}
              >
                Hairline Cracks
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.classificationRow,
              isDarkMode && darkStyles.goodConditionRow,
            ]}
          >
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text
                style={[
                  styles.classificationLabel,
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                Hazard classification
              </Text>
              <Text style={[styles.classificationValue, { color: "#10B981" }]}>
                Good Condition
              </Text>
            </View>
          </View>

          <View style={{ marginTop: 16 }}>
            <View style={styles.mockSaveButton}>
              <Ionicons
                name="save-outline"
                size={18}
                color="#FFFFFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.saveButtonText}>Save Result</Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, isDarkMode && darkStyles.cardBg]}>
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconChip,
                isDarkMode && darkStyles.darkAccentWrapper,
              ]}
            >
              <MaterialCommunityIcons
                name="information-outline"
                size={22}
                color={isDarkMode ? "#F0707F" : "#C53646"}
              />
            </View>
            <Text
              style={[styles.cardTitle, isDarkMode && darkStyles.textLight]}
            >
              Definition
            </Text>
          </View>
          <Text
            style={[styles.description, isDarkMode && darkStyles.textMuted]}
          >
            Tiny, shallow lines that are barely visible and do not go deep into
            the material. Very thin marks on the outside layer caused by natural
            changes in the air or temperature.
          </Text>
        </View>
      </View>
    </View>
  );

  const mainBgColor = currentView.startsWith("camera")
    ? "#1A1A1A"
    : isDarkMode
      ? "#0B1120"
      : "#FAFAFA";

  return (
    <View
      style={[
        { flex: 1, backgroundColor: mainBgColor },
        isDarkMode && darkStyles.container,
      ]}
    >
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {currentView === "menu" && renderDashboard()}
        {currentView.startsWith("camera") && renderCameraUI(currentView)}
        {currentView === "result_details" && renderResultDetails()}
        <View style={{ height: 350 }} />
      </ScrollView>

      {isTutorialActive && (
        <Animated.View
          style={[
            styles.tutorialOverlay,
            currentTooltipPosition === "top" ? { top: 90 } : { bottom: 40 },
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
                    styles.iconButton,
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
              Ready to scan hazards with AnchorAI!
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
              <Text style={styles.finishModalButtonText}>Start Scanning</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  scrollContent: { paddingBottom: 30 },
  contentContainer: {
    flex: 1,
    backgroundColor: "#FAFAFA",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -20,
    paddingTop: 40,
    paddingHorizontal: 20,
  },
  mockCard: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  cameraContainer: {
    height: 815,
    backgroundColor: "#1A1A1A",
    overflow: "hidden",
  },
  cameraTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 15,
    backgroundColor: "#1A1A1A",
    zIndex: 10,
  },
  cameraTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 5,
  },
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
  topBannerText: {
    color: "#333",
    fontWeight: "600",
    fontSize: 14,
  },
  scannerContainer: {
    width: SCANNER_SIZE,
    height: SCANNER_SIZE,
    position: "absolute",
    zIndex: 10,
    transform: [{ translateY: -20 }],
  },
  corner: {
    position: "absolute",
    width: 40,
    height: 40,
    borderColor: "white",
    borderWidth: 0,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 15,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 15,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 15,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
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
  bottomControlsWrapper: {
    position: "absolute",
    bottom: 20,
    left: 15,
    right: 15,
    zIndex: 20,
    alignItems: "center",
  },
  floatingDropdownContainer: { marginBottom: 10, alignItems: "center" },
  floatingDropdownList: {
    backgroundColor: "rgba(20,20,20,0.92)",
    borderRadius: 16,
    marginBottom: 8,
    width: 160,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    overflow: "hidden",
  },
  floatingDropdownItem: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  floatingDropdownItemActive: { backgroundColor: "rgba(222, 74, 91, 0.18)" },
  floatingDropdownItemText: {
    fontSize: 14,
    color: "#CCCCCC",
    fontWeight: "500",
  },
  floatingDropdownItemTextActive: { color: "#DF475A", fontWeight: "bold" },
  floatingDropdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20,20,20,0.85)",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    elevation: 5,
  },
  floatingDropdownHeaderText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#EEEEEE",
  },
  hazardBarInner: {
    backgroundColor: "rgba(20,20,20,0.75)",
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  hazardPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
  hazardPillActive: { backgroundColor: "#DF475A" },
  hazardText: {
    color: "#CCCCCC",
    fontWeight: "600",
    fontSize: 13,
    marginLeft: 6,
  },
  hazardTextActive: { color: "white", fontWeight: "700" },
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
    bottom: 10,
    paddingBottom: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    marginLeft: 10,
  },
  textBubbleLabel: { color: "#DF475A", fontWeight: "bold", fontSize: 12 },
  textBubbleArrow: {
    position: "absolute",
    bottom: -6,
    left: "50%",
    marginLeft: 36,
    width: 0,
    height: 0,
    borderStyle: "solid",
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "white",
  },
  floatingDetailsButton: {
    backgroundColor: "#DF475A",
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
    marginLeft: 75,
  },
  footer: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 30,
    paddingTop: 5,
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 30,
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
  cooldownLabelTitle: { color: "#DF475A", fontSize: 12, fontWeight: "700" },
  footerRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 30,
    marginTop: 10,
  },
  footerSideItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 30,
  },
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
  resultHeaderShadowWrap: {
    backgroundColor: "#9A1F2E",
    paddingBottom: 6,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
    zIndex: 10,
  },
  resultHeaderContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingTop: 50,
    paddingBottom: 22,
    paddingHorizontal: 20,
    overflow: "hidden",
  },
  resultHeaderRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerSpacer: { width: 42 },
  resultHeaderTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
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
    backgroundColor: "#FFFFFF",
    borderColor: "#EDE8EC",
  },
  imagePlaceholder: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
    backgroundColor: "#FFFFFF",
    borderColor: "#EDE8EC",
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
    backgroundColor: "#FDECEE",
  },
  cardTitle: { fontSize: 17, fontWeight: "bold", color: "#1C1B20" },
  eyebrow: { fontSize: 12, marginBottom: 2, color: "#6E6A74" },
  hazardName: { fontSize: 18, fontWeight: "bold", color: "#1C1B20" },
  classificationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "rgba(16, 185, 129, 0.14)",
  },
  classificationLabel: { fontSize: 11, color: "#6E6A74" },
  classificationValue: { fontSize: 15, fontWeight: "bold", marginTop: 1 },
  mockSaveButton: {
    backgroundColor: "#D8404F",
    paddingVertical: 15,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 15 },
  description: { fontSize: 14, lineHeight: 22, color: "#6E6A74" },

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
  iconButton: {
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
  container: { backgroundColor: "#0B1120" },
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
  goodConditionRow: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
  },
});
