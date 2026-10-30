import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { ComponentProps, ReactNode, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";

const { width } = Dimensions.get("window");

const SCREEN_PADDING = 20;
const GAP = 12;
const HALF_WIDTH = (width - SCREEN_PADDING * 2 - GAP) / 2;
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
    blueSoft: "#EAF3FF",
    blue: "#1F6FEB",
    hazardFace: "#FFFFFF",
    hazardBorder: "#F6D0D5",
    hazardEdge: "#E9A3AC",
    hazardChip: "#ffffff",
    hazardIcon: "#C53646",
    headerShadow: "#9CA3AF",
    bgCircle: "rgba(197, 54, 70, 0.07)",
    bgCircleAlt: "rgba(197, 54, 70, 0.04)",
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
    blueSoft: "#13243D",
    blue: "#6AAEFF",
    hazardFace: "#1E293B",
    hazardBorder: "#4A2A33",
    hazardEdge: "#7A2A36",
    hazardChip: "#ac344005",
    hazardIcon: "#ffffff",
    headerShadow: "#000000",
    bgCircle: "rgba(240, 112, 127, 0.10)",
    bgCircleAlt: "rgba(148, 163, 184, 0.07)",
  },
};

type MCIName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const MOCK_USER_NAME = "Robert";
const MOCK_LOCATION = "San Jose del Monte, Bulacan";

const MOCK_ADVISORY = {
  title: "User Contribution Availability",
  category: "Update",
  date: "06/10/2026 - 11:37AM",
  subtitle: "Update - tap to view details",
};

const MOCK_HAZARDS: { key: string; label: string; icon: MCIName }[] = [
  { key: "structural", label: "Structural", icon: "home-variant" },
  {
    key: "fire-electrical",
    label: "Fire/Electrical",
    icon: "lightbulb-on-outline",
  },
];

const MOCK_GUIDES: { key: string; label: string; icon: MCIName }[] = [
  { key: "evacuation", label: "Evacuation\nTips", icon: "run" },
  {
    key: "preparation",
    label: "Safety\nPreparation",
    icon: "shield-home-outline",
  },
  {
    key: "before-during-after",
    label: "Before, During,\n& After",
    icon: "clock-time-four-outline",
  },
];

const MOCK_COMMUNITY = {
  author: "Maria S.",
  barangay: "Brgy. Muzon",
  title:
    "Covered court is reaching max capacity. Volunteers handing out water.",
  likes: 124,
  comments: 45,
  timeLabel: "10m ago",
};

const MOCK_HOTLINES: {
  key: string;
  label: string;
  number: string;
  icon: MCIName;
  accent: string;
  tintLight: string;
  tintDark: string;
}[] = [
  {
    key: "police",
    label: "SJDM Police Station",
    number: "0916-432-0401",
    icon: "police-badge",
    accent: "#2F6FED",
    tintLight: "#EAF1FF",
    tintDark: "#16233F",
  },
  {
    key: "fire",
    label: "Bureau of Fire Protection",
    number: "0932-373-2444",
    icon: "fire",
    accent: "#F26B21",
    tintLight: "#FFF0E6",
    tintDark: "#33200F",
  },
];

const TUTORIAL_STEPS = [
  {
    title: "Welcome to AnchorAI!",
    description:
      "This is your main dashboard. Here you will see the latest critical advisories to keep you informed.",
    icon: "home",
  },
  {
    title: "Hazards",
    description:
      "Tap these buttons to know more about electrical or structural hazards.",
    icon: "alert-circle",
  },
  {
    title: "Safety Guides",
    description:
      "Read essential tips and safety protocols to prepare for any emergency situation.",
    icon: "shield-checkmark",
  },
  {
    title: "Community Updates",
    description:
      "Check localized updates from your neighbors or share real-time situations from your barangay.",
    icon: "people",
  },
  {
    title: "Emergency Hotlines",
    description:
      "Quickly access important emergency contact numbers when you need immediate assistance.",
    icon: "call",
  },
];

type BouncyButtonProps = {
  onPress?: () => void;
  faceColor: string;
  edgeColor: string;
  borderColor?: string;
  depth?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children: ReactNode;
};

const BouncyButton = ({
  onPress,
  faceColor,
  edgeColor,
  borderColor,
  depth = 6,
  radius = 20,
  style,
  faceStyle,
  accessibilityLabel,
  children,
}: BouncyButtonProps) => {
  const press = useRef(new Animated.Value(0)).current;

  const animateTo = (toValue: 0 | 1) => {
    Animated.spring(press, {
      toValue,
      useNativeDriver: true,
      speed: toValue === 1 ? 70 : 24,
      bounciness: toValue === 1 ? 0 : 18,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, depth],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.97],
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[{ paddingBottom: depth }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: depth,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: edgeColor,
          borderRadius: radius,
        }}
      />
      <Animated.View
        style={[
          {
            backgroundColor: faceColor,
            borderRadius: radius,
            borderWidth: borderColor ? 2 : 0,
            borderColor: borderColor,
            transform: [{ translateY }, { scale }],
          },
          faceStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

const SectionHeader = ({
  title,
  textColor,
  actionLabel,
  actionColor,
}: {
  title: string;
  textColor: string;
  actionLabel?: string;
  actionColor?: string;
}) => (
  <View style={styles.sectionHeaderRow}>
    <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
    {actionLabel ? (
      <View style={styles.seeAllButton}>
        <Text style={[styles.seeAllText, { color: actionColor }]}>
          {actionLabel}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={actionColor} />
      </View>
    ) : null}
  </View>
);

export default function TutorialHome() {
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const router = useRouter();

  const { isDarkMode } = useTheme();
  const c = isDarkMode ? palette.dark : palette.light;

  const [isTutorialActive, setIsTutorialActive] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    navigation.getParent()?.setOptions({ tabBarStyle: { display: "none" } });

    return () => {
      const tabBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
      const shadowOpacity = isDarkMode ? 0.3 : 0.1;

      navigation.getParent()?.setOptions({
        tabBarStyle: {
          display: "flex",
          backgroundColor: tabBgColor,
          height: 100,
          paddingBottom: 30,
          paddingTop: 10,
          borderTopLeftRadius: 30,
          borderTopRightRadius: 30,
          borderTopWidth: 1,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: "#C53646",
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          elevation: isDarkMode ? 0 : 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: shadowOpacity,
          shadowRadius: 4,
        },
      });
    };
  }, [navigation, isDarkMode]);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;
  const tooltipAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoopRef.current = loop;
    loop.start();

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

    return () => {
      loop.stop();
      pulseAnim.stopAnimation();
    };
  }, [pulseAnim]);

  const ringScale = pulseAnim.interpolate({
    inputRange: [1, 1.15],
    outputRange: [1, 1.55],
  });
  const ringOpacity = pulseAnim.interpolate({
    inputRange: [1, 1.15],
    outputRange: [0.5, 0],
  });

  useEffect(() => {
    if (isTutorialActive) {
      tooltipAnim.setValue(0);
      Animated.timing(tooltipAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      const sectionScrollTargets = [0, 260, 460, 700, 1050];
      if (scrollViewRef.current) {
        scrollViewRef.current.scrollTo({
          y: sectionScrollTargets[currentStep] ?? 0,
          animated: true,
        });
      }
    }
  }, [currentStep, isTutorialActive]);

  const safeGoBack = () => {
    pulseLoopRef.current?.stop();
    pulseAnim.stopAnimation();
    circle1Anim.stopAnimation();
    circle2Anim.stopAnimation();
    circle3Anim.stopAnimation();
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
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsTutorialActive(false);
      setShowSummaryModal(true);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const getSectionOpacity = (stepIndex: number) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    return currentStep === stepIndex ? 1 : 0.3;
  };

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        <Animated.View
          style={[
            styles.headerShadowWrap,
            { shadowColor: c.headerShadow, opacity: getSectionOpacity(0) },
          ]}
        >
          <View style={styles.headerContainer}>
            <View style={styles.headerBackground}>
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle1,
                  { transform: [{ translateY: circle1Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle2,
                  { transform: [{ translateY: circle2Anim }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bgCircle,
                  styles.circle3,
                  { transform: [{ translateY: circle3Anim }] },
                ]}
              />
            </View>

            <View style={styles.headerTopRow}>
              <View style={styles.headerTextBlock}>
                <Text style={styles.greetingText}>Good afternoon!</Text>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  Welcome, {MOCK_USER_NAME}
                </Text>
                <View style={styles.headerLocationPill}>
                  <Ionicons name="location" size={13} color="#FFFFFF" />
                  <Text style={styles.headerLocationText} numberOfLines={1}>
                    {MOCK_LOCATION}
                  </Text>
                </View>
              </View>

              <View style={styles.helpButton}>
                <Ionicons
                  name="help-circle-outline"
                  size={24}
                  color="#FFFFFF"
                />
              </View>
            </View>

            <View style={styles.advisoryBanner}>
              <View style={styles.advisoryBadge}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.advisoryRing,
                    { opacity: ringOpacity, transform: [{ scale: ringScale }] },
                  ]}
                />
                <Ionicons name="megaphone-outline" size={20} color="#C53646" />
              </View>

              <View style={styles.advisoryTextContainer}>
                <View style={styles.advisoryMetaRow}>
                  <Text style={styles.advisoryLabel}>Latest advisory</Text>
                  <Text style={styles.advisoryDate} numberOfLines={1}>
                    {MOCK_ADVISORY.date}
                  </Text>
                </View>
                <Text style={styles.advisoryTitle} numberOfLines={1}>
                  {MOCK_ADVISORY.title}
                </Text>
                <Text style={styles.advisorySubtitle}>
                  {MOCK_ADVISORY.subtitle}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="white" />
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.sectionContainer, { opacity: getSectionOpacity(1) }]}
        >
          <SectionHeader title="Hazards" textColor={c.text} />
          <View style={styles.buttonRow}>
            {MOCK_HAZARDS.map((h) => (
              <BouncyButton
                key={h.key}
                faceColor={c.hazardFace}
                edgeColor={c.hazardEdge}
                borderColor={c.hazardBorder}
                depth={7}
                radius={22}
                style={styles.flexOne}
                faceStyle={styles.hazardFace}
                accessibilityLabel={h.label}
              >
                <View
                  style={[styles.hazardChip, { backgroundColor: c.hazardChip }]}
                >
                  <MaterialCommunityIcons
                    name={h.icon}
                    size={42}
                    color={c.hazardIcon}
                  />
                </View>
                <Text style={[styles.hazardTitle, { color: c.text }]}>
                  {h.label}
                </Text>
              </BouncyButton>
            ))}
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.sectionContainer, { opacity: getSectionOpacity(2) }]}
        >
          <SectionHeader title="Safety Guide" textColor={c.text} />
          <View style={styles.buttonRow}>
            {MOCK_GUIDES.map((g) => (
              <BouncyButton
                key={g.key}
                faceColor="#D8404F"
                edgeColor="#9A1F2E"
                depth={6}
                radius={20}
                style={styles.flexOne}
                faceStyle={styles.guideFace}
                accessibilityLabel={g.label.replace("\n", " ")}
              >
                <View style={styles.guideChip}>
                  <MaterialCommunityIcons
                    name={g.icon}
                    size={26}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={styles.guideText}>{g.label}</Text>
              </BouncyButton>
            ))}
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.sectionContainer, { opacity: getSectionOpacity(3) }]}
        >
          <SectionHeader
            title="Community Updates"
            textColor={c.text}
            actionLabel="More posts"
            actionColor={c.accentText}
          />

          <View
            style={[
              styles.communityCard,
              {
                backgroundColor: c.surface,
                borderColor: c.border,
                shadowOpacity: isDarkMode ? 0 : 0.07,
              },
            ]}
          >
            <View style={styles.communityHeader}>
              <View style={styles.authorRow}>
                <View
                  style={[styles.avatar, { backgroundColor: c.accentSoft }]}
                >
                  <Ionicons name="person" size={17} color={c.accentText} />
                </View>
                <View>
                  <Text style={[styles.authorName, { color: c.text }]}>
                    {MOCK_COMMUNITY.author}
                  </Text>
                  <Text style={[styles.timeText, { color: c.textMuted }]}>
                    {MOCK_COMMUNITY.timeLabel}
                  </Text>
                </View>
              </View>
              <View
                style={[styles.barangayPill, { backgroundColor: c.accentSoft }]}
              >
                <Ionicons name="location" size={12} color={c.accentText} />
                <Text style={[styles.barangayText, { color: c.accentText }]}>
                  {MOCK_COMMUNITY.barangay}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.communityTitle, { color: c.text }]}
              numberOfLines={2}
            >
              {MOCK_COMMUNITY.title}
            </Text>

            <View
              style={[
                styles.communityImage,
                {
                  backgroundColor: isDarkMode ? "#152036" : "#F4F1F4",
                  borderColor: c.border,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="image-multiple-outline"
                size={32}
                color={c.textMuted}
              />
            </View>

            <View style={styles.interactionRow}>
              <TouchableOpacity
                style={[
                  styles.actionPill,
                  { backgroundColor: isLiked ? c.accent : c.accentSoft },
                ]}
                onPress={() => setIsLiked((v) => !v)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isLiked ? "heart" : "heart-outline"}
                  size={18}
                  color={isLiked ? "#FFFFFF" : c.accentText}
                />
                <Text
                  style={[
                    styles.actionPillText,
                    { color: isLiked ? "#FFFFFF" : c.accentText },
                  ]}
                >
                  {MOCK_COMMUNITY.likes + (isLiked ? 1 : 0)}
                </Text>
              </TouchableOpacity>

              <View
                style={[styles.actionPill, { backgroundColor: c.blueSoft }]}
              >
                <Ionicons name="chatbubble" size={17} color={c.blue} />
                <Text style={[styles.actionPillText, { color: c.blue }]}>
                  {MOCK_COMMUNITY.comments}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[styles.sectionContainer, { opacity: getSectionOpacity(4) }]}
        >
          <SectionHeader title="Emergency Hotlines" textColor={c.text} />
          <View style={styles.hotlineGrid}>
            {MOCK_HOTLINES.map((h) => (
              <BouncyButton
                key={h.key}
                faceColor={isDarkMode ? h.tintDark : h.tintLight}
                edgeColor={h.accent}
                borderColor={`${h.accent}40`}
                depth={6}
                radius={20}
                style={{ width: HALF_WIDTH }}
                faceStyle={styles.hotlineFace}
                accessibilityLabel={`${h.label}, ${h.number}`}
              >
                <View style={styles.hotlineTopRow}>
                  <View
                    style={[styles.hotlineChip, { backgroundColor: h.accent }]}
                  >
                    <MaterialCommunityIcons
                      name={h.icon}
                      size={20}
                      color="#FFFFFF"
                    />
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={c.textMuted}
                  />
                </View>
                <Text
                  style={[styles.hotlineLabel, { color: c.textMuted }]}
                  numberOfLines={2}
                >
                  {h.label}
                </Text>
                <Text style={[styles.hotlineNumber, { color: c.text }]}>
                  {h.number}
                </Text>
              </BouncyButton>
            ))}
          </View>
        </Animated.View>

        <View style={{ height: 250 }} />
      </ScrollView>

      {isTutorialActive && (
        <Animated.View
          style={[
            styles.tutorialOverlay,
            {
              opacity: tooltipAnim,
              backgroundColor: c.surface,
              borderColor: c.accent,
            },
          ]}
        >
          <Text style={[styles.tutorialStepCount, { color: c.textMuted }]}>
            Step {currentStep + 1} of {TUTORIAL_STEPS.length}
          </Text>
          <Text style={[styles.tutorialTitle, { color: c.text }]}>
            {TUTORIAL_STEPS[currentStep].title}
          </Text>
          <Text style={[styles.tutorialDescription, { color: c.textMuted }]}>
            {TUTORIAL_STEPS[currentStep].description}
          </Text>

          <View style={styles.tutorialActions}>
            <TouchableOpacity style={styles.skipButton} onPress={safeGoBack}>
              <Text style={[styles.skipText, { color: c.textMuted }]}>
                Skip
              </Text>
            </TouchableOpacity>

            <View style={styles.navButtons}>
              {currentStep > 0 && (
                <TouchableOpacity
                  style={[styles.iconButton, { backgroundColor: c.accentSoft }]}
                  onPress={handlePrev}
                >
                  <Ionicons name="chevron-back" size={24} color={c.accent} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: c.accent }]}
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
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: c.surface, borderColor: c.border },
            ]}
          >
            <Ionicons
              name="checkmark-circle"
              size={60}
              color={c.accent}
              style={{ marginBottom: 10 }}
            />
            <Text style={[styles.modalTitle, { color: c.text }]}>
              You're All Set!
            </Text>
            <Text style={[styles.modalSubtitle, { color: c.textMuted }]}>
              {`Here's what you can do in \nAnchorAI Dashboard`}
            </Text>

            <View
              style={[
                styles.summaryList,
                { backgroundColor: c.accentSoft, borderColor: c.border },
              ]}
            >
              {TUTORIAL_STEPS.map((step, index) => (
                <View key={index} style={styles.summaryItemRow}>
                  <Ionicons
                    name={step.icon as any}
                    size={20}
                    color={c.accent}
                  />
                  <Text style={[styles.summaryItemText, { color: c.text }]}>
                    {step.title}
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.finishModalButton, { backgroundColor: c.accent }]}
              onPress={safeGoBack}
            >
              <Text style={styles.finishModalButtonText}>Go to Dashboard</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 20 },
  flexOne: { flex: 1 },

  bgCircle: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 999,
  },
  circle1: { width: 140, height: 140, top: -40, left: -40 },
  circle2: { width: 90, height: 90, top: 50, right: "30%" },
  circle3: { width: 180, height: 180, top: -60, right: -50 },

  headerShadowWrap: {
    backgroundColor: HEADER_EDGE,
    paddingBottom: HEADER_EDGE_DEPTH,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 14,
  },
  headerContainer: {
    backgroundColor: "#C53646",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingTop: 50,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 24,
    overflow: "hidden",
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
    zIndex: 1,
  },
  headerTextBlock: { flex: 1, paddingRight: 15, zIndex: 1 },
  greetingText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: "Gabarito",
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  headerLocationPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  headerLocationText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    marginLeft: 5,
    flexShrink: 1,
  },
  helpButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },

  advisoryBanner: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 20,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    zIndex: 1,
  },
  advisoryBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  advisoryRing: {
    position: "absolute",
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
  },
  advisoryTextContainer: { flex: 1, marginRight: 8 },
  advisoryMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  advisoryLabel: {
    fontFamily: "Gabarito",
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
  },
  advisoryDate: {
    fontFamily: "Gabarito",
    fontSize: 10,
    color: "rgba(255,255,255,0.75)",
    marginLeft: 8,
    flexShrink: 1,
  },
  advisoryTitle: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  advisorySubtitle: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
  },

  sectionContainer: { marginTop: 28, paddingHorizontal: SCREEN_PADDING },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: -0.3,
  },
  seeAllButton: { flexDirection: "row", alignItems: "center" },
  seeAllText: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginRight: 2,
  },
  buttonRow: { flexDirection: "row", gap: GAP },

  hazardFace: {
    flex: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  hazardChip: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  hazardTitle: {
    fontFamily: "Gabarito",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 2,
    textAlign: "center",
  },

  guideFace: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  guideChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  guideText: {
    fontFamily: "Gabarito",
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 16,
  },

  communityCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#3A1F26",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  communityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  authorRow: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  authorName: { fontFamily: "Gabarito", fontSize: 14, fontWeight: "bold" },
  timeText: { fontFamily: "Gabarito", fontSize: 11 },
  barangayPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  barangayText: {
    fontFamily: "Gabarito",
    fontSize: 11,
    fontWeight: "bold",
    marginLeft: 4,
  },
  communityTitle: {
    fontFamily: "Gabarito",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  communityImage: {
    height: 160,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
  },
  interactionRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  actionPillText: {
    fontFamily: "Gabarito",
    fontSize: 13,
    fontWeight: "bold",
    marginLeft: 6,
  },

  hotlineGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP,
    rowGap: 8,
  },
  hotlineFace: { padding: 12 },
  hotlineTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  hotlineChip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  hotlineLabel: {
    fontFamily: "Gabarito",
    fontSize: 11,
    lineHeight: 15,
    height: 34,
    marginBottom: 6,
    includeFontPadding: false,
  },
  hotlineNumber: {
    fontFamily: "Gabarito",
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "bold",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },

  tutorialOverlay: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
    zIndex: 999,
    borderWidth: 1,
  },
  tutorialStepCount: {
    fontFamily: "Gabarito",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 5,
    textTransform: "uppercase",
  },
  tutorialTitle: {
    fontFamily: "Gabarito",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  tutorialDescription: {
    fontFamily: "Gabarito",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  tutorialActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  skipButton: { paddingVertical: 8, paddingHorizontal: 5 },
  skipText: { fontFamily: "Gabarito", fontSize: 14, fontWeight: "bold" },
  navButtons: { flexDirection: "row", alignItems: "center" },
  iconButton: { padding: 8, marginRight: 10, borderRadius: 20 },
  primaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  primaryButtonText: {
    fontFamily: "Gabarito",
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 20,
    padding: 25,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
  },
  modalTitle: {
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 5,
  },
  modalSubtitle: {
    fontFamily: "Gabarito",
    fontSize: 14,
    marginBottom: 20,
    textAlign: "center",
  },
  summaryList: {
    width: "100%",
    padding: 20,
    borderRadius: 15,
    marginBottom: 25,
    gap: 15,
    borderWidth: 1,
  },
  summaryItemRow: { flexDirection: "row", alignItems: "center" },
  summaryItemText: {
    fontFamily: "Gabarito",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 15,
  },
  finishModalButton: {
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 25,
    width: "100%",
    alignItems: "center",
  },
  finishModalButtonText: {
    fontFamily: "Gabarito",
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});
