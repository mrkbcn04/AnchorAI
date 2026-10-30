// app/(tabs)/bag/tutorial-bag.tsx
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";

const { width } = Dimensions.get("window");

const APP_COLOR = "#DF475A";
const EXPIRED_RED = "#EF4444";
const WARNING_YELLOW = "#F59E0B";

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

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
      return "bag-personal";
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
      return "#8B8B8B";
  }
};

const MOCK_TOTAL = 2;
const MOCK_MAX = 500;
const MOCK_STATS = { Food: 1, Medicine: 1 };
const MOCK_EXPIRED = [
  {
    id: "1",
    name: "Canned Goods",
    quantity: "1",
    status: "Expired",
    color: EXPIRED_RED,
    days: "59 days ago",
    category: "Food",
  },
];
const MOCK_NEAR = [
  {
    id: "2",
    name: "Biogesic",
    quantity: "1",
    status: "Near expiry",
    color: WARNING_YELLOW,
    days: "2 days left",
    category: "Medicine",
  },
];

const MOCK_CATEGORIES = [
  "Food",
  "Water",
  "Medicine",
  "Clothing",
  "Flashlight",
  "Documents",
  "First Aid Kit",
  "Electronics",
];

const TUTORIAL_STEPS = [
  {
    title: "Your To-Go Bag",
    description:
      "Welcome to your digital emergency kit! Track your items and monitor your bag's total capacity here.",
    view: "dashboard",
    scrollY: 0,
    icon: "briefcase",
  },
  {
    title: "Expiration Warnings",
    description:
      "Stay prepared. We'll automatically notify you if crucial items like food or medicine are expiring soon or have expired.",
    view: "dashboard",
    scrollY: 300,
    icon: "warning",
  },
  {
    title: "Manage Inventory",
    description:
      "Here in 'My Bag', you can view all your stored items, edit their details, delete them, or clear your entire bag.",
    view: "manage_list",
    scrollY: 0,
    icon: "list",
  },
  {
    title: "Add New Items",
    description:
      "Tap '+ Add Item' to see organized categories. Choose the correct category to keep your emergency kit sorted.",
    view: "add_category",
    scrollY: 0,
    icon: "grid",
  },
  {
    title: "Item Details",
    description:
      "Fill in the required details such as name, quantity, expiry dates, and helpful notes. We'll track the expiration for you!",
    view: "add_form",
    scrollY: 0,
    icon: "document-text",
  },
];

export default function TutorialBag() {
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const router = useRouter();

  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? darkColors : lightColors;
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

  const [isTutorialActive, setIsTutorialActive] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  const currentView = TUTORIAL_STEPS[currentStep].view;

  useEffect(() => {
    navigation.getParent()?.setOptions({ tabBarStyle: { display: "none" } });
    return () => {
      const tabBgColor = isDarkMode ? "#1E293B" : "#FFFFFF";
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
          borderColor: "#DF475A",
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          elevation: isDarkMode ? 0 : 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDarkMode ? 0.3 : 0.1,
          shadowRadius: 4,
        },
      });
    };
  }, [navigation, isDarkMode]);

  const tooltipAnim = useRef(new Animated.Value(0)).current;
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isTutorialActive) {
      tooltipAnim.setValue(0);
      Animated.timing(tooltipAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      if (scrollViewRef.current) {
        scrollViewRef.current.scrollTo({
          y: TUTORIAL_STEPS[currentStep].scrollY,
          animated: true,
        });
      }
    }
  }, [currentStep, isTutorialActive]);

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
  }, [circle1Anim, circle2Anim, circle3Anim]);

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

  const safeGoBack = () => {
    tooltipAnim.stopAnimation();
    circle1Anim.stopAnimation();
    circle2Anim.stopAnimation();
    circle3Anim.stopAnimation();

    setIsTutorialActive(false);
    setShowSummaryModal(false);

    setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/bag");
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

  const getDashboardSectionOpacity = (targetStep: number) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    if (currentView !== "dashboard") return 1;
    return currentStep === targetStep ? 1 : 0.3;
  };

  const ratio = Math.min(MOCK_TOTAL / MOCK_MAX, 1);

  const renderDashboard = () => (
    <>
      <Animated.View style={[styles.dashboardHeader, { opacity: 1 }]}>
        <Text style={styles.dashboardHeaderTitle}>My Go Bag</Text>
        <View style={styles.dashboardTitleLine} />
      </Animated.View>

      <Animated.View
        style={[styles.heroWrapper, { opacity: getDashboardSectionOpacity(0) }]}
      >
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
              <Text style={styles.heroCount}>{MOCK_TOTAL}</Text>
              <Text style={styles.heroCountMax}> / {MOCK_MAX}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${ratio * 100}%` }]}
              />
            </View>
            <Text style={styles.heroMessage}>
              Room for {MOCK_MAX - MOCK_TOTAL} more
            </Text>
          </View>

          <Image
            source={require("../../../assets/images/to-go-bag.png")}
            style={styles.heroImage}
          />
        </LinearGradient>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Items inside</Text>
        </View>
        <View style={styles.tileGrid}>
          {Object.entries(MOCK_STATS).map(([cat, count]) => {
            const catColor = getCategoryColor(cat);
            return (
              <View key={cat} style={styles.tile}>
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
                <View style={{ flex: 1 }}>
                  <Text style={styles.tileCount}>{count}</Text>
                  <Text style={styles.tileLabel} numberOfLines={1}>
                    {cat}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.manageButtonWrapper}>
          <View style={styles.manageButtonBase} />
          <LinearGradient
            colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.manageButton}
          >
            <Text style={styles.manageButtonText}>Manage Bag</Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color="#fff"
              style={{ marginLeft: 8 }}
            />
          </LinearGradient>
        </View>
      </Animated.View>

      <Animated.View
        style={[styles.section, { opacity: getDashboardSectionOpacity(1) }]}
      >
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Warnings</Text>
        </View>

        <View style={styles.subHeaderRow}>
          <View style={[styles.statusDot, { backgroundColor: EXPIRED_RED }]} />
          <Text style={styles.subHeader}>Expired</Text>
        </View>
        <View style={styles.categoryGroupWrapper}>
          <Text
            style={[styles.categoryHeader, { color: getCategoryColor("Food") }]}
          >
            Food
          </Text>
          {MOCK_EXPIRED.map((w) => {
            const catColor = getCategoryColor(w.category);
            return (
              <View key={w.id} style={styles.warningCard}>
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
                    name={getCategoryIcon(w.category)}
                    size={20}
                    color={catColor}
                  />
                </View>
                <View style={styles.warningInfo}>
                  <Text style={styles.warningItemName}>{w.name}</Text>
                  <Text style={styles.warningItemQty}>{w.quantity} item</Text>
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
              </View>
            );
          })}
        </View>

        <View style={[styles.subHeaderRow, { marginTop: 16 }]}>
          <View
            style={[styles.statusDot, { backgroundColor: WARNING_YELLOW }]}
          />
          <Text style={styles.subHeader}>Near expiry</Text>
        </View>
        <View style={styles.categoryGroupWrapper}>
          <Text
            style={[
              styles.categoryHeader,
              { color: getCategoryColor("Medicine") },
            ]}
          >
            Medicine
          </Text>
          {MOCK_NEAR.map((w) => {
            const catColor = getCategoryColor(w.category);
            return (
              <View key={w.id} style={styles.warningCard}>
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
                    name={getCategoryIcon(w.category)}
                    size={20}
                    color={catColor}
                  />
                </View>
                <View style={styles.warningInfo}>
                  <Text style={styles.warningItemName}>{w.name}</Text>
                  <Text style={styles.warningItemQty}>{w.quantity} item</Text>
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
              </View>
            );
          })}
        </View>
      </Animated.View>
    </>
  );

  const renderManageList = () => (
    <View style={styles.manageListContainer}>
      <View style={styles.manageHeaderRow}>
        <Text style={styles.manageItemsText}>Items: 2</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={styles.clearAllBtn}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </View>
          <LinearGradient
            colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.addItemBtn}
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.addItemText}>Add Item</Text>
          </LinearGradient>
        </View>
      </View>

      {[
        {
          name: "Biogesic",
          category: "Medicine",
          expiry: "06/22/2026",
        },
        {
          name: "Canned Goods",
          category: "Food",
          expiry: "04/22/2026",
        },
      ].map((mockItem) => {
        const catColor = getCategoryColor(mockItem.category);
        return (
          <View key={mockItem.name} style={styles.mockItemCard}>
            <View
              style={[styles.listItemEdge, { backgroundColor: catColor }]}
            />
            <View
              style={[
                styles.listItemIconTile,
                { backgroundColor: withAlpha(catColor, "1F") },
              ]}
            >
              <MaterialCommunityIcons
                name={getCategoryIcon(mockItem.category)}
                size={20}
                color={catColor}
              />
            </View>
            <View style={styles.mockItemLeft}>
              <Text style={styles.mockItemTitle}>{mockItem.name}</Text>
              <Text style={[styles.mockItemCatText, { color: catColor }]}>
                {mockItem.category}
              </Text>
              <View style={styles.mockItemExpRow}>
                <Ionicons
                  name="calendar-outline"
                  size={13}
                  color={colors.textSecondary}
                />
                <Text style={styles.mockItemExpText}>
                  Exp: {mockItem.expiry}
                </Text>
              </View>
            </View>
            <View style={styles.mockItemRight}>
              <View style={styles.mockQuantityBadge}>
                <Text style={styles.mockQuantityText}>1x</Text>
              </View>
              <View style={styles.mockItemActions}>
                <MaterialCommunityIcons
                  name="square-edit-outline"
                  size={20}
                  color={APP_COLOR}
                  style={{ marginRight: 15 }}
                />
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={20}
                  color="#EF4444"
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );

  const renderAddCategory = () => (
    <View style={styles.addCategoryContainer}>
      <Text style={styles.gridIntro}>
        What are you packing? Pick a category to get started.
      </Text>
      <View style={styles.gridContainer}>
        {MOCK_CATEGORIES.map((cat) => {
          const catColor = getCategoryColor(cat);
          return (
            <View key={cat} style={styles.catCard}>
              <View
                style={[
                  styles.catIconTile,
                  { backgroundColor: withAlpha(catColor, "1F") },
                ]}
              >
                <MaterialCommunityIcons
                  name={getCategoryIcon(cat)}
                  size={30}
                  color={catColor}
                />
              </View>
              <Text style={styles.catCardText}>{cat}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );

  const renderAddForm = () => {
    const catColor = getCategoryColor("Food");
    return (
      <View style={styles.addFormContainer}>
        <LinearGradient
          colors={[withAlpha(catColor, "33"), withAlpha(catColor, "0D")]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.formIconBox}
        >
          <MaterialCommunityIcons
            name="silverware-fork-knife"
            size={44}
            color={catColor}
          />
        </LinearGradient>

        <View style={styles.formGroup}>
          <Text style={styles.formLabel}>Name Of Food</Text>
          <View style={styles.formInput}>
            <Text style={styles.formInputTextMuted}>e.g. Cup noodles</Text>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.formLabel}>Quantity</Text>
          <View style={styles.formInput}>
            <Text style={styles.formInputText}>1</Text>
          </View>
        </View>

        <View style={styles.formGroup}>
          <View style={styles.formRowBetween}>
            <Text style={styles.formLabel}>Expiry Date</Text>
            <View style={styles.formRow}>
              <Text style={styles.formInputTextMuted}>Has Expiry? </Text>
              <View style={styles.mockCheckbox}>
                <MaterialCommunityIcons name="check" size={14} color="#FFF" />
              </View>
            </View>
          </View>
          <View
            style={[styles.formInput, styles.formRowBetween, { marginTop: 5 }]}
          >
            <Text style={styles.formInputTextMuted}>Select Expiry Date</Text>
            <Ionicons
              name="calendar-outline"
              size={20}
              color={colors.textSecondary}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.formLabel}>Serving Size (optional)</Text>
          <View style={styles.formRowBetween}>
            <View style={[styles.formInput, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.formInputTextMuted}>0.0</Text>
            </View>
            <View
              style={[
                styles.formInput,
                {
                  width: 80,
                  flexDirection: "row",
                  justifyContent: "space-between",
                },
              ]}
            >
              <Text style={styles.formInputTextMuted}>g</Text>
              <Ionicons
                name="chevron-down"
                size={18}
                color={colors.textSecondary}
              />
            </View>
          </View>
        </View>

        <View style={styles.formGroup}>
          <View style={styles.formRowBetween}>
            <Text style={styles.formLabel}>Notes (optional)</Text>
            <Text style={[styles.formInputTextMuted, { fontSize: 12 }]}>
              0/1500
            </Text>
          </View>
          <View style={[styles.formInput, { height: 80 }]}>
            <Text style={styles.formInputTextMuted}>
              Storage notes, instructions...
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const getHeaderTitle = () => {
    if (currentView === "manage_list") return "My Bag";
    if (currentView === "add_category") return "Add Item";
    if (currentView === "add_form") return "Add Food";
    return "";
  };

  return (
    <View style={styles.container}>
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

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {currentView !== "dashboard" && (
          <View style={styles.mockSubHeader}>
            <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
            <Text style={styles.mockSubHeaderTitle}>{getHeaderTitle()}</Text>
            <View style={{ width: 24 }} />
          </View>
        )}

        {currentView === "dashboard" && renderDashboard()}
        {currentView === "manage_list" && renderManageList()}
        {currentView === "add_category" && renderAddCategory()}
        {currentView === "add_form" && renderAddForm()}

        <View style={{ height: 350 }} />
      </ScrollView>

      {isTutorialActive && (
        <Animated.View
          style={[styles.tutorialOverlay, { opacity: tooltipAnim }]}
        >
          <Text style={styles.tutorialStepCount}>
            Step {currentStep + 1} of {TUTORIAL_STEPS.length}
          </Text>
          <Text style={styles.tutorialTitle}>
            {TUTORIAL_STEPS[currentStep].title}
          </Text>
          <Text style={styles.tutorialDescription}>
            {TUTORIAL_STEPS[currentStep].description}
          </Text>

          <View style={styles.tutorialActions}>
            <TouchableOpacity style={styles.skipButton} onPress={safeGoBack}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>

            <View style={styles.navButtons}>
              {currentStep > 0 && (
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={handlePrev}
                >
                  <Ionicons name="chevron-back" size={24} color={APP_COLOR} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.primaryButtonWrapper}
                activeOpacity={0.85}
                onPress={handleNext}
              >
                <LinearGradient
                  colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>
                    {currentStep === TUTORIAL_STEPS.length - 1
                      ? "Finish"
                      : "Next"}
                  </Text>
                </LinearGradient>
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
          <View style={styles.modalContent}>
            <Ionicons
              name="checkmark-circle"
              size={60}
              color={APP_COLOR}
              style={{ marginBottom: 10 }}
            />
            <Text style={styles.modalTitle}>You're All Set!</Text>
            <Text style={styles.modalSubtitle}>
              Here's what you can do with your To-Go Bag:
            </Text>

            <View style={styles.summaryList}>
              {TUTORIAL_STEPS.map((step, index) => (
                <View key={index} style={styles.summaryItemRow}>
                  <Ionicons
                    name={step.icon as any}
                    size={20}
                    color={APP_COLOR}
                  />
                  <Text style={styles.summaryItemText}>{step.title}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.finishModalButtonWrapper}
              activeOpacity={0.85}
              onPress={safeGoBack}
            >
              <LinearGradient
                colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.finishModalButton}
              >
                <Text style={styles.finishModalButtonText}>
                  Go to Bag Dashboard
                </Text>
              </LinearGradient>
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
    scrollContent: { paddingBottom: 30, paddingTop: 56 },
    pageCircle: { position: "absolute", borderRadius: 999 },
    pageCircle1: { width: 220, height: 220, top: -60, right: -80 },
    pageCircle2: { width: 180, height: 180, top: 420, left: -80 },
    pageCircle3: { width: 240, height: 240, bottom: -100, right: -70 },
    dashboardHeader: { paddingHorizontal: 20, marginBottom: 16 },
    dashboardHeaderTitle: {
      fontSize: 26,
      fontWeight: "bold",
      color: colors.text,
    },
    dashboardTitleLine: {
      width: 44,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },
    mockSubHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 15,
    },
    mockSubHeaderTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
    },
    heroWrapper: { paddingHorizontal: 20 },
    heroCard: {
      borderRadius: 26,
      padding: 20,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      elevation: 5,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDarkMode ? 0.35 : 0.28,
      shadowRadius: 12,
    },
    heroCircleBig: {
      position: "absolute",
      width: 170,
      height: 170,
      borderRadius: 85,
      backgroundColor: "rgba(255,255,255,0.10)",
      top: -60,
      right: -40,
    },
    heroCircleSmall: {
      position: "absolute",
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: "rgba(255,255,255,0.08)",
      bottom: -15,
      left: 80,
    },
    heroTextCol: { flex: 1, paddingRight: 8 },
    heroLabel: {
      color: "rgba(255,255,255,0.85)",
      fontSize: 13,
      fontWeight: "600",
    },
    heroCountRow: {
      flexDirection: "row",
      alignItems: "baseline",
      marginTop: 4,
      marginBottom: 12,
    },
    heroCount: {
      color: "#FFFFFF",
      fontSize: 38,
      fontWeight: "800",
      letterSpacing: -1,
    },
    heroCountMax: {
      color: "rgba(255,255,255,0.75)",
      fontSize: 18,
      fontWeight: "600",
    },
    progressTrack: {
      height: 7,
      borderRadius: 4,
      backgroundColor: "rgba(255,255,255,0.28)",
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      borderRadius: 4,
      backgroundColor: "#FFFFFF",
    },
    heroMessage: {
      color: "rgba(255,255,255,0.92)",
      fontSize: 12,
      fontWeight: "500",
      marginTop: 8,
    },
    heroImage: { width: 96, height: 96, resizeMode: "contain" },
    sectionHeaderRow: { marginTop: 22, marginBottom: 12 },
    sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    tile: {
      width: "48%",
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tileIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    tileCount: { fontSize: 18, fontWeight: "800", color: colors.text },
    tileLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
    manageButtonWrapper: {
      width: "100%",
      height: 60,
      marginTop: 6,
    },
    manageButtonBase: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 6,
      height: 54,
      borderRadius: 9999,
      backgroundColor: "#9C2836",
    },
    manageButton: {
      height: 54,
      flexDirection: "row",
      borderRadius: 9999,
      alignItems: "center",
      justifyContent: "center",
    },
    manageButtonText: {
      color: "white",
      fontWeight: "700",
      fontSize: 16,
      letterSpacing: 0.3,
    },
    section: { paddingHorizontal: 20, marginTop: 10 },
    subHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
    },
    statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
    subHeader: { fontSize: 15, fontWeight: "700", color: colors.text },
    categoryGroupWrapper: { marginBottom: 6 },
    categoryHeader: {
      fontSize: 13,
      fontWeight: "bold",
      marginBottom: 8,
      marginLeft: 2,
    },
    warningCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 16,
      paddingVertical: 12,
      paddingRight: 12,
      paddingLeft: 16,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    warningEdge: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
    },
    warningIconTile: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    warningInfo: { flex: 1, paddingRight: 8 },
    warningItemName: { fontSize: 14, fontWeight: "600", color: colors.text },
    warningItemQty: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    statusPill: {
      alignItems: "flex-end",
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 12,
    },
    statusPillTitle: { fontSize: 11, fontWeight: "bold" },
    statusPillDays: { fontSize: 10, fontWeight: "500", marginTop: 1 },
    manageListContainer: { paddingHorizontal: 20, paddingTop: 4 },
    manageHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 18,
    },
    manageItemsText: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    clearAllBtn: {
      borderWidth: 1,
      borderColor: EXPIRED_RED,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      justifyContent: "center",
    },
    clearAllText: { color: EXPIRED_RED, fontSize: 12, fontWeight: "bold" },
    addItemBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      gap: 4,
    },
    addItemText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },
    mockItemCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      paddingVertical: 12,
      paddingRight: 12,
      paddingLeft: 16,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    listItemEdge: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
    },
    listItemIconTile: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 10,
    },
    mockItemLeft: { flex: 1 },
    mockItemTitle: {
      fontSize: 15,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 3,
    },
    mockItemCatText: { fontSize: 12, fontWeight: "600" },
    mockItemExpRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 3,
    },
    mockItemExpText: {
      fontSize: 11,
      color: colors.textSecondary,
      fontWeight: "600",
    },
    mockItemRight: { alignItems: "flex-end", justifyContent: "space-between" },
    mockQuantityBadge: {
      backgroundColor: withAlpha(APP_COLOR, "1F"),
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 10,
      marginBottom: 10,
    },
    mockQuantityText: { color: APP_COLOR, fontWeight: "bold", fontSize: 12 },
    mockItemActions: { flexDirection: "row", alignItems: "center" },
    addCategoryContainer: { paddingHorizontal: 20, paddingTop: 4 },
    gridIntro: {
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 14,
    },
    gridContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
    },
    catCard: {
      width: "48%",
      backgroundColor: colors.card,
      paddingVertical: 18,
      borderRadius: 18,
      alignItems: "center",
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    catIconTile: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 8,
    },
    catCardText: {
      fontSize: 13,
      fontWeight: "bold",
      color: colors.text,
    },
    addFormContainer: { paddingHorizontal: 20, paddingTop: 4 },
    formIconBox: {
      alignSelf: "center",
      width: 92,
      height: 92,
      borderRadius: 24,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 22,
    },
    formGroup: { marginBottom: 18 },
    formLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
      marginBottom: 8,
    },
    formInput: {
      backgroundColor: colors.card,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    formInputTextMuted: { color: colors.textSecondary, fontSize: 14 },
    formInputText: { color: colors.text, fontSize: 14 },
    formRowBetween: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    formRow: { flexDirection: "row", alignItems: "center" },
    mockCheckbox: {
      width: 18,
      height: 18,
      backgroundColor: APP_COLOR,
      borderRadius: 4,
      justifyContent: "center",
      alignItems: "center",
    },
    tutorialOverlay: {
      position: "absolute",
      bottom: 40,
      left: 20,
      right: 20,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDarkMode ? 0.5 : 0.3,
      shadowRadius: 15,
      elevation: 10,
      zIndex: 999,
      borderLeftWidth: 5,
      borderLeftColor: APP_COLOR,
      borderWidth: isDarkMode ? 1 : 0,
      borderColor: colors.border,
    },
    tutorialStepCount: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: "bold",
      marginBottom: 5,
      textTransform: "uppercase",
    },
    tutorialTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 8,
    },
    tutorialDescription: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
      marginBottom: 20,
    },
    tutorialActions: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    skipButton: { paddingVertical: 8, paddingHorizontal: 5 },
    skipText: { color: colors.textSecondary, fontSize: 14, fontWeight: "bold" },
    navButtons: { flexDirection: "row", alignItems: "center" },
    iconButton: {
      padding: 8,
      marginRight: 10,
      borderRadius: 20,
      backgroundColor: withAlpha(APP_COLOR, "1A"),
    },
    primaryButtonWrapper: { borderRadius: 25, overflow: "hidden" },
    primaryButton: {
      paddingVertical: 10,
      paddingHorizontal: 22,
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
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 25,
      width: "100%",
      alignItems: "center",
      elevation: 10,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: 5,
    },
    modalSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: 20,
      textAlign: "center",
    },
    summaryList: {
      width: "100%",
      backgroundColor: withAlpha(APP_COLOR, "12"),
      borderColor: "transparent",
      borderWidth: 0,
      padding: 20,
      borderRadius: 16,
      marginBottom: 25,
      gap: 15,
    },
    summaryItemRow: { flexDirection: "row", alignItems: "center" },
    summaryItemText: {
      fontSize: 15,
      color: colors.text,
      fontWeight: "600",
      marginLeft: 15,
    },
    finishModalButtonWrapper: {
      width: "100%",
      borderRadius: 25,
      overflow: "hidden",
    },
    finishModalButton: {
      paddingVertical: 14,
      paddingHorizontal: 30,
      alignItems: "center",
    },
    finishModalButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  });
