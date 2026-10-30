import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";

const { height } = Dimensions.get("window");
const APP_COLOR = "#DE4A5B";
const TEXT_COLOR = "#333333";
const GRAY_TEXT = "#9CA3AF";

const TUTORIAL_STEPS = [
  {
    title: "Account Overview",
    description:
      "Welcome to your Account settings! Here you can manage your personal information and app preferences.",
    view: "account",
    scrollY: 0,
    highlight: "user_info",
    icon: "person-circle-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Basic Settings",
    description:
      "Update your profile details and configure your notification preferences.",
    view: "account",
    scrollY: 0,
    highlight: "basic_settings",
    icon: "settings-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Permissions",
    description:
      "Manage AnchorAI's access to your device's camera and location services.",
    view: "account",
    scrollY: 100,
    highlight: "permissions",
    icon: "lock-closed-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Security",
    description:
      "Enhance your account security by enabling Two-Factor Authentication or changing your password.",
    view: "account",
    scrollY: 150,
    highlight: "security",
    icon: "shield-checkmark-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Active Session",
    description:
      "Lets you identify the device currently logged into your account, as only one active session is allowed.",
    view: "account",
    scrollY: 200,
    highlight: "active_session",
    icon: "active-session-outline",
    tooltipPosition: "top",
  },
  {
    title: "Dark Mode",
    description:
      "Toggle this switch to manually switch between Light and Dark themes to suit your viewing preference.",
    view: "account",
    scrollY: 250,
    highlight: "dark_mode",
    icon: "moon-outline",
    tooltipPosition: "top",
  },
  {
    title: "More Information",
    description:
      "Access frequently asked questions, legal policies, app information, and send us feedback.",
    view: "account",
    scrollY: 350,
    highlight: "more_info",
    icon: "information-circle-outline",
    tooltipPosition: "top",
  },
  {
    title: "Log Out",
    description: "Tap this button to securely sign out of your account.",
    view: "account",
    scrollY: 450,
    highlight: "logout_btn",
    icon: "log-out-outline",
    tooltipPosition: "top",
  },
];

export default function TutorialAccount() {
  const scrollViewRef = useRef<ScrollView>(null);
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const navigation = useNavigation();

  // Modern UI theme variables mirroring index.tsx
  const sheetBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
  const mainTextColor = isDarkMode ? "#F8FAFC" : "#000000";
  const menuItemTextColor = isDarkMode ? "#E2E8F0" : "#1F2937";
  const dividerColor = isDarkMode ? "#334155" : "#E5E7EB";
  const chevronColor = isDarkMode ? "#64748B" : "#9CA3AF";
  const cardBgColor = isDarkMode ? "#0F172A" : "#F7F7F9";
  const bgCircleColor = isDarkMode
    ? "rgba(240, 112, 127, 0.10)"
    : "rgba(197, 54, 70, 0.07)";
  const bgCircleAltColor = isDarkMode
    ? "rgba(148, 163, 184, 0.07)"
    : "rgba(197, 54, 70, 0.04)";

  const [isTutorialActive, setIsTutorialActive] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  useEffect(() => {
    const parent = navigation.getParent();
    parent?.setOptions({ tabBarStyle: { display: "none" } });
    return () => {
      parent?.setOptions({ tabBarStyle: undefined });
    };
  }, [navigation]);

  const currentHighlight = TUTORIAL_STEPS[currentStep].highlight;
  const currentTooltipPosition = TUTORIAL_STEPS[currentStep].tooltipPosition;

  // Background floating animations
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  const tooltipAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const loops: Animated.CompositeAnimation[] = [];
    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      );
      loop.start();
      loops.push(loop);
    };
    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);

    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [circle1Anim, circle2Anim, circle3Anim]);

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
    setIsTutorialActive(false);
    setShowSummaryModal(false);

    setTimeout(() => {
      if (router.canGoBack()) router.back();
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

  // Modern MenuItemMock matching index.tsx design
  const MenuItemMock = ({ label, icon, rightElement, hideDivider }: any) => (
    <>
      <View style={styles.menuItem}>
        <View style={styles.menuItemLeft}>
          <Ionicons
            name={icon}
            size={20}
            color={menuItemTextColor}
            style={styles.menuIcon}
          />
          <Text style={[styles.menuItemText, { color: menuItemTextColor }]}>
            {label}
          </Text>
        </View>
        {rightElement ?? (
          <Ionicons name="chevron-forward" size={18} color={chevronColor} />
        )}
      </View>
      {!hideDivider && (
        <View style={[styles.divider, { backgroundColor: dividerColor }]} />
      )}
    </>
  );

  return (
    <View style={[styles.mainContainer, { backgroundColor: sheetBgColor }]}>
      {/* Background Animated Circles Mock */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle1,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle1Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle2,
            {
              backgroundColor: bgCircleAltColor,
              transform: [{ translateY: circle2Anim }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pageCircle,
            styles.pageCircle3,
            {
              backgroundColor: bgCircleColor,
              transform: [{ translateY: circle3Anim }],
            },
          ]}
        />
      </View>

      {/* Floating Help Button Mock */}
      <View
        style={[
          styles.floatingHelpButton,
          {
            backgroundColor: cardBgColor,
            shadowColor: isDarkMode ? "#000" : "#9CA3AF",
          },
        ]}
      >
        <Ionicons name="help-circle-outline" size={24} color={APP_COLOR} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {/* Profile Header Mock */}
        <View
          style={[styles.profileHeader, { opacity: getOpacity("user_info") }]}
        >
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Ionicons name="person" size={32} color="#FFF" />
          </View>
          <Text style={[styles.profileName, { color: mainTextColor }]}>
            Juan Dela Cruz
          </Text>
          <Text style={styles.profileEmail}>juan@example.com</Text>
        </View>

        {/* Card 1: Profile & Security */}
        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <View style={{ opacity: getOpacity("basic_settings") }}>
            <MenuItemMock label="Profile" icon="person-outline" />
          </View>
          <View style={{ opacity: getOpacity("security") }}>
            <MenuItemMock
              label="Two-Factor Authentication"
              icon="shield-checkmark-outline"
            />
            <MenuItemMock
              label="Change Password"
              icon="lock-closed-outline"
              hideDivider={true}
            />
          </View>
        </View>

        {/* Card 2: Notifications & Permissions */}
        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <View style={{ opacity: getOpacity("basic_settings") }}>
            <MenuItemMock label="Notifications" icon="notifications-outline" />
          </View>
          <View style={{ opacity: getOpacity("permissions") }}>
            <MenuItemMock
              label="Camera Permission Settings"
              icon="camera-outline"
            />
            <MenuItemMock
              label="Location Permission Settings"
              icon="location-outline"
              hideDivider={true}
            />
          </View>
        </View>

        {/* Card 3: Active Session & Dark Mode */}
        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <View style={{ opacity: getOpacity("active_session") }}>
            <MenuItemMock label="Active Session" icon="laptop-outline" />
          </View>
          <View style={{ opacity: getOpacity("dark_mode") }}>
            <MenuItemMock
              label="Dark Mode"
              icon={isDarkMode ? "moon" : "sunny-outline"}
              hideDivider={true}
              rightElement={
                <Switch
                  trackColor={{ false: "#767577", true: APP_COLOR }}
                  thumbColor={isDarkMode ? "#FFFFFF" : "#f4f3f4"}
                  value={isDarkMode}
                  disabled={true}
                />
              }
            />
          </View>
        </View>

        {/* Card 4: More Options */}
        <View style={[styles.groupCard, { backgroundColor: cardBgColor }]}>
          <View style={{ opacity: getOpacity("more_info") }}>
            <MenuItemMock label="FAQs" icon="help-circle-outline" />
            <MenuItemMock label="Privacy Policy" icon="document-lock-outline" />
            <MenuItemMock
              label="Terms of Service"
              icon="document-text-outline"
            />
            <MenuItemMock label="Feedback" icon="chatbubble-ellipses-outline" />
            <MenuItemMock
              label="About Us"
              icon="information-circle-outline"
              hideDivider={true}
            />
          </View>
        </View>

        {/* Bouncy Button Logout Mock */}
        <Animated.View
          style={[
            { opacity: getOpacity("logout_btn"), marginTop: 8 },
            currentHighlight === "logout_btn" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "logout_btn" && styles.popEffect,
          ]}
        >
          <View style={{ paddingBottom: 6 }}>
            <View
              style={[
                StyleSheet.absoluteFill,
                { top: 6, backgroundColor: "#9A1F2E", borderRadius: 30 },
              ]}
            />
            <View
              style={[styles.logoutButtonFace, { backgroundColor: APP_COLOR }]}
            >
              <Ionicons
                name="log-out-outline"
                size={18}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.logoutButtonText}>Log out</Text>
            </View>
          </View>
        </Animated.View>

        {/* App Version Mock */}
        <View style={{ alignItems: "center", marginTop: 20 }}>
          <Text
            style={{
              color: isDarkMode ? "#94A3B8" : "#9CA3AF",
              fontFamily: "Gabarito",
              fontSize: 13,
              fontWeight: "500",
            }}
          >
            App Version v1.1.4
          </Text>
        </View>

        <View style={{ height: 250 }} />
      </ScrollView>

      {/* Tutorial Overlay */}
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

      {/* Completion Modal */}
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
              Ready to manage your account and app preferences!
            </Text>
            <View
              style={[styles.summaryList, isDarkMode && darkStyles.summaryList]}
            >
              {TUTORIAL_STEPS.filter(
                (s) =>
                  s.title.includes("Settings") ||
                  s.title.includes("Security") ||
                  s.title.includes("Tutorials") ||
                  s.title.includes("Log Out"),
              ).map((step, index) => (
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
              <Text style={styles.finishModalButtonText}>Go to Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  profileHeader: { alignItems: "center", marginBottom: 24 },
  avatar: { width: 88, height: 88, borderRadius: 44, marginBottom: 12 },
  avatarFallback: {
    backgroundColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 2,
  },
  profileEmail: {
    fontFamily: "Gabarito",
    fontSize: 12,
    fontWeight: "400",
    color: "#9CA3AF",
  },
  groupCard: { borderRadius: 16, paddingHorizontal: 16, marginBottom: 16 },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
  },
  menuItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  menuIcon: { marginRight: 14, width: 20 },
  menuItemText: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "500",
    flexShrink: 1,
  },
  divider: { height: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 260, height: 260, top: 120, right: -110 },
  pageCircle2: { width: 200, height: 200, top: 480, left: -90 },
  pageCircle3: { width: 300, height: 300, bottom: -120, right: -80 },
  logoutButtonFace: {
    flexDirection: "row",
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 30,
  },
  logoutButtonText: {
    fontFamily: "Gabarito",
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  floatingHelpButton: {
    position: "absolute",
    top: 50,
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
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
