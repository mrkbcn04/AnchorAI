import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const SCANNER_SIZE = SCREEN_WIDTH * 0.75;
const APP_COLOR = "#DF475A";

// --- MODERN PALETTE (Matched to index.tsx) ---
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

const TUTORIAL_STEPS = [
  {
    title: "User Contribution",
    description:
      "Welcome to User Contribution! Help improve AnchorAI by voluntarily submitting photos of structural and electrical hazards.",
    view: "menu",
    scrollY: 0,
    highlight: "menu_card",
    icon: "image-move",
    tooltipPosition: "top",
  },
  {
    title: "Photo Limit",
    description:
      "You can capture and submit up to 20 photos per session. Keep track of your weekly photo count here.",
    view: "camera",
    scrollY: 0,
    highlight: "limit",
    icon: "images-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Flash Option",
    description:
      "If you are capturing in a dark environment, tap the flash icon to ensure the defect is clearly visible.",
    view: "camera",
    scrollY: 0,
    highlight: "flash",
    icon: "flash-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Camera Interface",
    description:
      "Point your camera directly at the hazard. Keep your device steady and capture the defect inside the bracket frame.",
    view: "camera",
    scrollY: 0,
    highlight: "viewfinder",
    icon: "camera-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Hazard Category",
    description:
      "Select whether the defect you are capturing is a Structural or Fire/Electrical hazard.",
    view: "camera",
    scrollY: 0,
    highlight: "toggle",
    icon: "swap-horizontal-outline",
    tooltipPosition: "top",
  },
  {
    title: "Camera Controls",
    description:
      "Use these controls to view your captured photos in the gallery, take a new picture, or flip the camera.",
    view: "camera",
    scrollY: 0,
    highlight: "bottom_controls",
    icon: "camera-outline",
    tooltipPosition: "top",
  },
  {
    title: "Submit Contribution",
    description:
      "Once you are satisfied with the photos, tap 'Submit' to securely upload them to our database.",
    view: "camera_submit",
    scrollY: 0,
    highlight: "submit_btn",
    icon: "cloud-upload-outline",
    tooltipPosition: "top",
  },
];

export default function TutorialUserScan() {
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? palette.dark : palette.light;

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
          toValue: 1.15,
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

  const getOpacity = (target: string) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    if (!currentHighlight || currentHighlight === "none") return 1;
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
        <View
          style={[
            styles.dashboardTile,
            { backgroundColor: colors.card, borderColor: colors.border },
            { opacity: getOpacity("none") },
          ]}
        >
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

        <View
          style={[
            styles.dashboardTile,
            { backgroundColor: colors.card, borderColor: colors.border },
            { opacity: getOpacity("none") },
          ]}
        >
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

        {/* HIGHLIGHTED TARGET: User Contribution */}
        <View
          style={[
            styles.dashboardTile,
            { backgroundColor: colors.card, borderColor: colors.border },
            { opacity: getOpacity("menu_card") },
          ]}
        >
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

        <View
          style={[
            styles.dashboardTile,
            { backgroundColor: colors.card, borderColor: colors.border },
            { opacity: getOpacity("none") },
          ]}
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

  const renderCameraUI = (isSubmitView: boolean) => (
    <View style={styles.cameraContainer}>
      <SafeAreaView style={styles.cameraSafeArea}>
        {/* TOP BAR */}
        <View style={styles.cameraHeader}>
          <View style={{ opacity: getOpacity("none") }}>
            <Ionicons name="close" size={28} color="white" />
          </View>
          <View style={{ alignItems: "center", opacity: getOpacity("limit") }}>
            <Text style={styles.cameraHeaderTitle}>Contribute Data</Text>
            <Text style={styles.cameraHeaderSubtitle}>
              {currentHighlight === "limit"
                ? "0/20 Weekly Limit"
                : "0/20 Weekly Limit"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ opacity: getOpacity("flash"), padding: 5 }}>
              <MaterialCommunityIcons
                name="flash-off"
                size={24}
                color="white"
              />
            </View>
            <View
              style={{
                opacity: getOpacity("none"),
                padding: 5,
                paddingLeft: 15,
              }}
            >
              <Ionicons
                name="information-circle-outline"
                size={26}
                color="white"
              />
            </View>
          </View>
        </View>

        {/* MIDDLE SCANNER AREA */}
        <View style={styles.cameraMiddle}>
          <View
            style={[
              styles.viewfinderBox,
              { opacity: getOpacity("viewfinder") },
            ]}
          >
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            <View style={styles.crosshair} />
          </View>

          {/* SUB-OPTIONS (HAZARD PICKER) */}
          <View
            style={[
              styles.bottomControlsWrapper,
              { opacity: getOpacity("toggle") },
            ]}
          >
            <View style={styles.floatingDropdownContainer}>
              <View style={styles.floatingDropdownHeader}>
                <Ionicons
                  name="layers-outline"
                  size={15}
                  color="#CCCCCC"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.floatingDropdownHeaderText}>
                  Structure: Default
                </Text>
                <Ionicons
                  name="chevron-down"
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

          {/* FLOATING SUBMIT BUTTON */}
          {isSubmitView && (
            <View
              style={[
                styles.animatedResultWrapper,
                { opacity: getOpacity("submit_btn") },
              ]}
            >
              <View style={styles.textBubble}>
                <Text style={styles.textBubbleLabel}>Click here to submit</Text>
                <View style={styles.textBubbleArrow} />
              </View>
              <Animated.View
                style={[
                  styles.floatingDetailsButton,
                  currentHighlight === "submit_btn" && {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                <Ionicons name="cloud-upload-outline" size={26} color="white" />
                <View style={styles.submitBadge}>
                  <Ionicons name="checkmark" size={12} color="white" />
                </View>
              </Animated.View>
            </View>
          )}
        </View>

        {/* BOTTOM FOOTER */}
        <View
          style={[
            styles.cameraFooter,
            { opacity: getOpacity("bottom_controls") },
          ]}
        >
          <View style={{ padding: 10, marginBottom: 5 }}>
            <Ionicons name="chevron-down" size={24} color="#AAA" />
          </View>
          <View style={styles.footerRow}>
            <View style={styles.footerSideItem}>
              <View style={styles.albumButtonMock}>
                <Ionicons name="images-outline" size={20} color="#888" />
                {isSubmitView && (
                  <View style={styles.albumBadgeSmall}>
                    <Text style={styles.albumBadgeSmallText}>2</Text>
                  </View>
                )}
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
      </SafeAreaView>
    </View>
  );

  const mainBgColor = currentView.startsWith("camera")
    ? "#1A1A1A"
    : colors.background;

  return (
    <View style={[{ flex: 1, backgroundColor: mainBgColor }]}>
      <StatusBar
        barStyle={
          currentView.startsWith("camera")
            ? "light-content"
            : isDarkMode
              ? "light-content"
              : "dark-content"
        }
        backgroundColor={
          currentView.startsWith("camera") ? "black" : "transparent"
        }
        translucent={!currentView.startsWith("camera")}
      />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {currentView === "menu" && renderDashboard()}
        {currentView === "camera" && renderCameraUI(false)}
        {currentView === "camera_submit" && renderCameraUI(true)}
        {!currentView.startsWith("camera") && <View style={{ height: 450 }} />}
      </ScrollView>

      {/* OVERLAY */}
      {isTutorialActive && (
        <Animated.View
          style={[
            styles.tutorialOverlay,
            currentTooltipPosition === "top" ? { top: 60 } : { bottom: 40 },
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
            <TouchableOpacity style={styles.skipButton} onPress={safeGoBack}>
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

      {/* SUCCESS MODAL */}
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
              Ready to contribute your photos to AnchorAI!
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
                Start Contributing
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 0 },

  dashboardTile: {
    width: "48%",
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
    marginBottom: 10,
  },
  tileLabel: { fontSize: 14.5, fontWeight: "700", marginBottom: 2 },
  tileDesc: { fontSize: 11.5, lineHeight: 15 },

  cameraContainer: {
    height: SCREEN_HEIGHT,
    backgroundColor: "#1A1A1A",
    overflow: "hidden",
  },
  cameraSafeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  cameraHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: Platform.OS === "android" ? 40 : 10,
    backgroundColor: "#1A1A1A",
    zIndex: 10,
  },
  cameraHeaderTitle: { color: "white", fontSize: 16, fontWeight: "700" },
  cameraHeaderSubtitle: { color: "#AAA", fontSize: 12, marginTop: 2 },

  cameraMiddle: {
    flex: 1,
    position: "relative",
    backgroundColor: "black",
    zIndex: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  viewfinderBox: {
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
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 15,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 15,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 15,
  },
  bottomRight: {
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
  floatingDropdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20,20,20,0.85)",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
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
  hazardPillActive: { backgroundColor: APP_COLOR },
  hazardText: {
    color: "#CCCCCC",
    fontWeight: "600",
    fontSize: 13,
    marginLeft: 6,
  },
  hazardTextActive: { color: "white", fontWeight: "700" },

  animatedResultWrapper: {
    position: "absolute",
    bottom: 110,
    right: 15,
    zIndex: 50,
    alignItems: "center",
  },
  textBubble: {
    backgroundColor: "white",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    top: 20,
    paddingBottom: 4,
  },
  textBubbleLabel: { color: APP_COLOR, fontWeight: "bold", fontSize: 12 },
  textBubbleArrow: {
    position: "absolute",
    bottom: -6,
    left: "50%",
    marginLeft: 48,
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderTopColor: "white",
  },
  floatingDetailsButton: {
    backgroundColor: APP_COLOR,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
    marginLeft: 100,
    top: 30,
  },
  submitBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#10B981",
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "white",
  },

  cameraFooter: {
    backgroundColor: "#1A1A1A",
    paddingBottom: 50,
    paddingTop: 5,
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 30,
  },
  footerRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 40,
  },
  footerSideItem: { width: 50, alignItems: "center", justifyContent: "center" },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "white",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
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
  },
  albumButtonMock: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "white",
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  albumBadgeSmall: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: APP_COLOR,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "white",
  },
  albumBadgeSmallText: { color: "white", fontSize: 10, fontWeight: "bold" },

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
