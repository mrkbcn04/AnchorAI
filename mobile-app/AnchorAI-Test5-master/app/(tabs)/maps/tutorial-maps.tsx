import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { darkColors, lightColors } from "../../../constants/colors";
import { useTheme } from "../../../context/ThemeContext";

const { height } = Dimensions.get("window");

const APP_COLOR = "#DF475A";
const APP_COLOR_DARK = "#9C2836";
const SUCCESS_COLOR = "#5CB85C";
const SUCCESS_COLOR_DARK = "#3F9A3F";
const INFO_COLOR = "#4A90E2";
const INFO_COLOR_DARK = "#2F63A8";
const GOLD_COLOR = "#F5C400";
const GOLD_COLOR_DARK = "#B8900A";
const DANGER_COLOR = "#DC2626";

const withAlpha = (hex: string, alpha: string) =>
  hex && hex.startsWith("#") && hex.length >= 7
    ? `${hex.slice(0, 7)}${alpha}`
    : hex;

const TUTORIAL_STEPS = [
  {
    title: "Maps Interface",
    description:
      "Welcome to the Maps page! This displays the interactive map of San Jose del Monte with marked evacuation centers.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "drawer",
    icon: "map-outline",
    tooltipPosition: "top",
  },
  {
    title: "Search Centers",
    description:
      "Use the search bar to manually find a specific evacuation center in SJDM Bulacan.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "search_bar",
    icon: "search-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Scan Road Works",
    description:
      "Tap this to scan the area for real-time road constructions that might block your route.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "scan_road_works",
    icon: "warning-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Location Options",
    description:
      "You can automatically track your GPS location, or manually pin a custom starting point on the map.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "location_buttons",
    icon: "location-outline",
    tooltipPosition: "top",
  },
  {
    title: "Name Location",
    description:
      "When setting a custom starting point, you can assign it a quick tag (like 'Home') or type a custom name.",
    view: "map_custom_start",
    scrollY: 0,
    highlight: "custom_name_ui",
    icon: "pencil-outline",
    tooltipPosition: "top",
  },
  {
    title: "Generate Route",
    description:
      "Tap this button to let AnchorAI calculate the safest and fastest evacuation route.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "generate_route_btn",
    icon: "navigate-outline",
    tooltipPosition: "top",
  },
  {
    title: "Route Generated",
    description:
      "A quick summary showing the estimated travel time and distance.",
    view: "map_route_generated",
    scrollY: 0,
    highlight: "route_modal",
    icon: "checkmark-circle-outline",
    tooltipPosition: "bottom",
  },
  {
    title: "Turn-by-Turn Directions",
    description:
      "Follow the detailed step-by-step navigation instructions to reach the evacuation center safely.",
    view: "map_directions",
    scrollY: 0,
    highlight: "directions_list",
    icon: "list-outline",
    tooltipPosition: "top",
  },
  {
    title: "Save Evacuation",
    description:
      "Save this specific route so you can access the directions later even if you close the map.",
    view: "map_directions",
    scrollY: 0,
    highlight: "save_route_btn",
    icon: "bookmark-outline",
    tooltipPosition: "top",
  },
  {
    title: "Navigate Now",
    description:
      "Tap 'Navigate Now' to start real-time tracking and guidance along the generated route.",
    view: "map_directions",
    scrollY: 0,
    highlight: "navigate_btn",
    icon: "navigate",
    tooltipPosition: "top",
  },
  {
    title: "Download PDF Guide",
    description:
      "Generate and download a PDF copy of the map and turn-by-turn directions for offline printing or sharing.",
    view: "view_map",
    scrollY: 0,
    highlight: "pdf_btn",
    icon: "download-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Saved Routes",
    description:
      "You can view all your previously saved evacuation routes by tapping this link.",
    view: "map_dashboard",
    scrollY: 0,
    highlight: "view_saved_link",
    icon: "folder-open-outline",
    tooltipPosition: "top",
  },
  {
    title: "Search Saved Routes",
    description: "Quickly look up a saved route using the search bar.",
    view: "saved_routes",
    scrollY: 0,
    highlight: "saved_search",
    icon: "search",
    tooltipPosition: "bottom",
  },
  {
    title: "Saved Evacuation Center",
    description:
      "Each saved route displays the destination center, estimated time, distance, and the date it was saved.",
    view: "saved_routes",
    scrollY: 100,
    highlight: "saved_card",
    icon: "business-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Map Button",
    description:
      "Tap 'View on Map' to load the route back into the map interface.",
    view: "saved_routes",
    scrollY: 100,
    highlight: "saved_view_btn",
    icon: "map-outline",
    tooltipPosition: "top",
  },
  {
    title: "View Map Interface",
    description:
      "This interface shows the full overview of your saved route, including the path drawn on the map and the directions.",
    view: "view_map",
    scrollY: 0,
    highlight: "view_map_interface",
    icon: "map",
    tooltipPosition: "top",
  },
];

export default function TutorialMaps() {
  const scrollViewRef = useRef<ScrollView>(null);
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const navigation = useNavigation();

  const colors = isDarkMode ? darkColors : lightColors;
  const styles = useMemo(
    () => createStyles(colors, isDarkMode),
    [colors, isDarkMode],
  );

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
          toValue: 1.04,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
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
        duration: 350,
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

  const getOpacity = (target: string | string[]) => {
    if (!isTutorialActive && !showSummaryModal) return 1;
    if (!currentHighlight || currentHighlight === "none") return 1;
    if (Array.isArray(target)) {
      return target.includes(currentHighlight) ? 1 : 0.22;
    }
    return currentHighlight === target ? 1 : 0.22;
  };

  const getDrawerElementOpacity = (target: string | string[]) => {
    if (currentHighlight === "map_page" || currentHighlight === "drawer")
      return 1;
    return getOpacity(target);
  };

  const getViewMapOpacity = (target: string | string[]) => {
    if (
      currentHighlight === "view_map_interface" ||
      currentHighlight === "pdf_btn"
    ) {
      return 1;
    }
    return getOpacity(target);
  };

  const MapBackground = () => (
    <Image
      source={require("../../../assets/images/mock-map.jpg")}
      style={[styles.mapBackground, { opacity: getOpacity("map_page") }]}
      resizeMode="cover"
    />
  );

  const SheetWrapper = ({
    children,
    opacity = 1,
  }: {
    children: React.ReactNode;
    opacity?: number;
  }) => (
    <View style={[styles.bottomSheetMock, { opacity }]}>
      <LinearGradient
        colors={[
          APP_COLOR_DARK,
          APP_COLOR,
          "#F3808D",
          APP_COLOR,
          APP_COLOR_DARK,
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.sheetRim}
      />
      <LinearGradient
        colors={
          isDarkMode
            ? ["#2E2226", "#211A1D", "#181415"]
            : ["#FFF1F3", "#FFFFFF", "#FFF8EC"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.sheetBody}
      />
      <View style={styles.dragArea}>
        <View style={styles.dragHandleTrack}>
          <View style={styles.dragHandle} />
        </View>
      </View>
      <View style={{ paddingTop: 6 }}>{children}</View>
    </View>
  );

  const renderMapDashboard = () => (
    <View style={{ height }}>
      <MapBackground />

      <SheetWrapper
        opacity={currentHighlight === "map_page" && isTutorialActive ? 0.22 : 1}
      >
        <Animated.View
          style={[
            styles.searchContainer,
            { opacity: getDrawerElementOpacity("search_bar") },
            currentHighlight === "search_bar" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "search_bar" && styles.popEffect,
          ]}
        >
          <Ionicons
            name="search"
            size={20}
            color={APP_COLOR}
            style={{ marginRight: 10 }}
          />
          <Text style={{ color: colors.textSecondary, fontSize: 16 }}>
            Search evacuation centers...
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.mock3DButtonContainer,
            { opacity: getDrawerElementOpacity("scan_road_works") },
            currentHighlight === "scan_road_works" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "scan_road_works" && styles.popEffect,
          ]}
        >
          <View
            style={[styles.mock3DBase, { backgroundColor: GOLD_COLOR_DARK }]}
          />
          <LinearGradient
            colors={["#FFE680", GOLD_COLOR, GOLD_COLOR_DARK]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mock3DCap}
          >
            <Ionicons
              name="warning-outline"
              size={22}
              color="#7A5200"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.scanButtonTextShiny}>
              Scan Area for Road Works
            </Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View
          style={[
            styles.locationButtonsRow,
            { opacity: getDrawerElementOpacity("location_buttons") },
            currentHighlight === "location_buttons" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "location_buttons" && styles.popEffect,
          ]}
        >
          <View style={styles.locationCardCol}>
            <View
              style={[
                styles.mock3DBaseSquare,
                { backgroundColor: INFO_COLOR_DARK },
              ]}
            />
            <LinearGradient
              colors={["#79C0FF", INFO_COLOR, INFO_COLOR_DARK]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.locationSquareCardCap}
            >
              <View style={styles.iconCircleGlass}>
                <Ionicons name="locate" size={24} color="#FFF" />
              </View>
              <Text style={styles.locationSquareTextShiny}>
                Retrack User{"\n"}Location
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.locationCardCol}>
            <View
              style={[
                styles.mock3DBaseSquare,
                { backgroundColor: APP_COLOR_DARK },
              ]}
            />
            <LinearGradient
              colors={["#F3808D", APP_COLOR, APP_COLOR_DARK]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.locationSquareCardCap}
            >
              <View style={styles.iconCircleGlass}>
                <Ionicons name="pin-outline" size={24} color="#FFF" />
              </View>
              <Text style={styles.locationSquareTextShiny}>
                Set Custom{"\n"}Starting Point Location
              </Text>
            </LinearGradient>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.ctaButtonWrapper,
            { opacity: getDrawerElementOpacity("generate_route_btn") },
            currentHighlight === "generate_route_btn" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "generate_route_btn" && styles.popEffect,
          ]}
        >
          <View
            style={[styles.ctaButtonBase, { backgroundColor: APP_COLOR_DARK }]}
          />
          <LinearGradient
            colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButtonCap}
          >
            <Text style={styles.ctaButtonText}>Generate Evacuation Route</Text>
            <Ionicons
              name="navigate-circle"
              size={22}
              color="#FFF"
              style={{ marginLeft: 8 }}
            />
          </LinearGradient>
        </Animated.View>

        <Animated.View
          style={[
            styles.savedRoutesLinkMock,
            { opacity: getDrawerElementOpacity("view_saved_link") },
            currentHighlight === "view_saved_link" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "view_saved_link" && styles.popEffect,
          ]}
        >
          <Ionicons
            name="bookmark-outline"
            size={18}
            color={APP_COLOR}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.savedRoutesLinkText}>
            View Saved Evacuation Routes
          </Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={APP_COLOR}
            style={{ marginLeft: 4 }}
          />
        </Animated.View>
      </SheetWrapper>
    </View>
  );

  const renderCustomStart = () => (
    <View style={{ height }}>
      <MapBackground />

      <SheetWrapper>
        <Animated.View
          style={[
            styles.startingPointCard,
            { opacity: getOpacity("custom_name_ui") },
            currentHighlight === "custom_name_ui" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "custom_name_ui" && styles.popEffect,
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={styles.startingPointBadge}>
              <Ionicons
                name="navigate"
                size={12}
                color="#FFF"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.startingPointBadgeText}>STARTING POINT</Text>
            </View>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={INFO_COLOR}
            />
          </View>

          <Text style={styles.nameThisLocationText}>Name This Location</Text>

          <View style={styles.quickTagsContainer}>
            {[
              { label: "Home", icon: "home-outline" },
              { label: "Office", icon: "business-outline" },
              { label: "School", icon: "school-outline" },
              { label: "Relative", icon: "people-outline" },
            ].map((tag) => (
              <View key={tag.label} style={styles.quickTagButton}>
                <Ionicons
                  name={tag.icon as any}
                  size={14}
                  color={INFO_COLOR}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.quickTagText}>{tag.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.customNameInput}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              Or type a custom name...
            </Text>
          </View>
          <Text style={styles.detectedAddressText}>
            Tungkong Mangga, San Jose del Monte City
          </Text>

          <View style={[styles.mock3DButtonContainer, { height: 49 }]}>
            <View
              style={[
                styles.mock3DBase,
                {
                  backgroundColor: SUCCESS_COLOR_DARK,
                  height: 45,
                  borderRadius: 12,
                },
              ]}
            />
            <LinearGradient
              colors={["#8FE08F", SUCCESS_COLOR, SUCCESS_COLOR_DARK]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.mock3DCap, { height: 45, borderRadius: 12 }]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color="#FFF"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.confirmLocationBtnText}>
                Confirm custom starting point
              </Text>
            </LinearGradient>
          </View>
        </Animated.View>
      </SheetWrapper>
    </View>
  );

  const renderRouteGenerated = () => (
    <View style={{ height }}>
      <MapBackground />
      <View style={styles.routeGenOverlay}>
        <Animated.View
          style={[
            styles.routeGenModal,
            { opacity: getOpacity("route_modal") },
            currentHighlight === "route_modal" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "route_modal" && styles.popEffect,
          ]}
        >
          <View style={styles.routeGenIconWrap}>
            <Ionicons name="navigate" size={32} color="#FFF" />
          </View>
          <Text style={styles.routeGenTitle}>Route Generated</Text>

          <View style={styles.routeGenCard}>
            <View style={{ flexDirection: "row", marginBottom: 15 }}>
              <View
                style={{ alignItems: "center", marginRight: 12, marginTop: 3 }}
              >
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={SUCCESS_COLOR}
                />
                <View style={styles.routeGenLine} />
                <Ionicons name="flag" size={16} color={APP_COLOR} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.routeGenSubLabel}>From</Text>
                <Text
                  style={[styles.routeGenPointText, { color: SUCCESS_COLOR }]}
                >
                  Current Location
                </Text>
                <Text style={[styles.routeGenSubLabel, { marginTop: 8 }]}>
                  To
                </Text>
                <Text style={[styles.routeGenPointText, { color: APP_COLOR }]}>
                  Tungkong Mangga Barangay Hall
                </Text>
              </View>
            </View>

            <View style={styles.routeGenStatsRow}>
              <View style={{ alignItems: "center" }}>
                <Text style={styles.routeGenStatVal}>3 min</Text>
                <Text style={styles.routeGenStatLbl}>estimated time</Text>
              </View>
              <View style={styles.routeGenStatDiv} />
              <View style={{ alignItems: "center" }}>
                <Text style={styles.routeGenStatVal}>1.1 km</Text>
                <Text style={styles.routeGenStatLbl}>total distance</Text>
              </View>
            </View>
          </View>

          <View style={styles.routeGenGotIt}>
            <Text style={{ color: "#FFF", fontWeight: "bold", fontSize: 16 }}>
              Got It
            </Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );

  const renderMapDirections = () => (
    <View style={{ height }}>
      <MapBackground />

      <SheetWrapper>
        <View style={{ opacity: getOpacity("directions_list") }}>
          <Text style={styles.directionsHeader}>Turn-by-Turn Directions</Text>

          <View style={styles.stepRowMock}>
            <View
              style={[
                styles.stepIconWrap,
                { backgroundColor: withAlpha(INFO_COLOR, "22") },
              ]}
            >
              <Ionicons
                name="arrow-forward-circle"
                size={22}
                color={INFO_COLOR}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepInstruction}>
                Head right on Laurels Street
              </Text>
              <Text style={styles.stepDist}>(283 m)</Text>
            </View>
          </View>

          <View style={styles.stepRowMock}>
            <View
              style={[
                styles.stepIconWrap,
                { backgroundColor: withAlpha(APP_COLOR, "22") },
              ]}
            >
              <Ionicons name="location-sharp" size={22} color={APP_COLOR} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepInstruction}>
                Arrive at Tungkong Mangga Barangay Hall
              </Text>
              <Text style={styles.stepDist}>(35 m)</Text>
            </View>
          </View>
        </View>

        <Animated.View
          style={[
            styles.ctaButtonWrapper,
            { marginTop: 14, opacity: getOpacity("save_route_btn") },
            currentHighlight === "save_route_btn" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "save_route_btn" && styles.popEffect,
          ]}
        >
          <View
            style={[
              styles.ctaButtonBase,
              { backgroundColor: SUCCESS_COLOR_DARK },
            ]}
          />
          <LinearGradient
            colors={["#6FCF6F", SUCCESS_COLOR, SUCCESS_COLOR_DARK]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButtonCap}
          >
            <Ionicons
              name="bookmark"
              size={20}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.ctaButtonText}>Save Evacuation Route</Text>
          </LinearGradient>
        </Animated.View>

        <Animated.View
          style={[
            styles.ctaButtonWrapper,
            { marginTop: 12, opacity: getOpacity("navigate_btn") },
            currentHighlight === "navigate_btn" && {
              transform: [{ scale: pulseAnim }],
            },
            currentHighlight === "navigate_btn" && styles.popEffect,
          ]}
        >
          <View
            style={[styles.ctaButtonBase, { backgroundColor: INFO_COLOR_DARK }]}
          />
          <LinearGradient
            colors={["#79C0FF", INFO_COLOR, INFO_COLOR_DARK]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButtonCap}
          >
            <Ionicons
              name="navigate-circle"
              size={22}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.ctaButtonText}>Navigate Now</Text>
          </LinearGradient>
        </Animated.View>
      </SheetWrapper>
    </View>
  );

  const renderViewMap = () => (
    <View style={{ height }}>
      <MapBackground />

      <SafeAreaView style={styles.viewMapTopBar} edges={["top"]}>
        <View style={styles.viewMapBackCircle}>
          <Ionicons name="chevron-back" size={22} color={APP_COLOR} />
        </View>
      </SafeAreaView>

      <SheetWrapper>
        <View
          style={[
            styles.summaryCardMock,
            { opacity: getViewMapOpacity("view_map_interface") },
          ]}
        >
          <View style={styles.summaryPillRow}>
            <View
              style={[
                styles.summaryPill,
                { backgroundColor: isDarkMode ? "#1F3322" : "#EAF5EA" },
              ]}
            >
              <Ionicons
                name="navigate-outline"
                size={16}
                color={isDarkMode ? "#8FD98F" : "#2E7D32"}
                style={{ marginRight: 5 }}
              />
              <Text
                style={[
                  styles.summaryPillText,
                  { color: isDarkMode ? "#8FD98F" : "#2E7D32" },
                ]}
              >
                1.1 km
              </Text>
            </View>

            <View
              style={[
                styles.summaryPill,
                { backgroundColor: isDarkMode ? "#1B2A3F" : "#EAF2FF" },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={16}
                color={INFO_COLOR}
                style={{ marginRight: 5 }}
              />
              <Text style={[styles.summaryPillText, { color: INFO_COLOR }]}>
                3 min
              </Text>
            </View>
          </View>

          <Text style={styles.destNameText}>Tungkong Mangga Barangay Hall</Text>
          <Text style={styles.destAddressText}>
            Tangerine St cor Canary St, SJDM Bulacan
          </Text>

          <View style={styles.fromBadgeRow}>
            <Ionicons
              name="navigate-circle"
              size={16}
              color={APP_COLOR}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.fromBadgeText}>From: Current Location</Text>
          </View>

          <Animated.View
            style={[
              styles.ctaButtonWrapper,
              { opacity: getViewMapOpacity("pdf_btn") },
              currentHighlight === "pdf_btn" && {
                transform: [{ scale: pulseAnim }],
              },
              currentHighlight === "pdf_btn" && styles.popEffect,
            ]}
          >
            <View
              style={[
                styles.ctaButtonBase,
                { backgroundColor: APP_COLOR_DARK },
              ]}
            />
            <LinearGradient
              colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaButtonCap}
            >
              <Ionicons
                name="download-outline"
                size={20}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.ctaButtonText}>Generate PDF Guide</Text>
            </LinearGradient>
          </Animated.View>
        </View>
      </SheetWrapper>
    </View>
  );

  const renderSavedRoutes = () => (
    <View style={styles.savedRoutesPage}>
      <View style={styles.savedRoutesHeader}>
        <View style={styles.savedHeaderLeft}>
          <View style={styles.savedBackBtn}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </View>
          <View style={{ marginLeft: 14 }}>
            <Text style={styles.savedHeaderTitle}>Saved Routes</Text>
            <View style={styles.savedTitleLine} />
          </View>
        </View>
        <View style={styles.savedActionBtns}>
          <View style={[styles.savedBackBtn, { marginRight: 8 }]}>
            <Ionicons name="trash-outline" size={20} color={colors.text} />
          </View>
          <View style={styles.savedBackBtn}>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={colors.text}
            />
          </View>
        </View>
      </View>

      <LinearGradient
        colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.savedHeroCard}
      >
        <View style={styles.heroCircleBig} />
        <View style={styles.heroCircleSmall} />
        <View style={styles.heroTextCol}>
          <Text style={styles.heroLabel}>Evacuation planning</Text>
          <Text style={styles.heroTitle}>1 saved route</Text>
          <Text style={styles.heroMessage}>
            Open a route to view it on the map. Press and hold a card to select
            and delete.
          </Text>
          <View style={styles.heroPillRow}>
            <View style={styles.heroStatusPill}>
              <Ionicons name="navigate-circle" size={13} color="#FFFFFF" />
              <Text style={styles.heroStatusText}>1 Current</Text>
            </View>
            <View style={styles.heroStatusPill}>
              <Ionicons name="pin" size={13} color="#FFFFFF" />
              <Text style={styles.heroStatusText}>0 Custom</Text>
            </View>
          </View>
        </View>
        <View style={styles.heroIconWrap}>
          <MaterialCommunityIcons
            name="map-marker-path"
            size={52}
            color="rgba(255,255,255,0.92)"
          />
        </View>
      </LinearGradient>

      <View style={styles.limitHeader}>
        <View style={styles.limitTextRow}>
          <Text style={styles.limitTextLabel}>Saved Routes Limit</Text>
          <Text style={styles.limitTextLabel}>
            <Text style={{ fontWeight: "bold", color: APP_COLOR }}>1</Text> / 20
          </Text>
        </View>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: "5%" }]} />
        </View>
      </View>

      <Animated.View
        style={[
          styles.savedSearchContainer,
          { opacity: getOpacity("saved_search") },
          currentHighlight === "saved_search" && {
            transform: [{ scale: pulseAnim }],
          },
          currentHighlight === "saved_search" && styles.popEffect,
        ]}
      >
        <Ionicons
          name="search"
          size={20}
          color={colors.textSecondary}
          style={{ marginRight: 10 }}
        />
        <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
          Search saved routes...
        </Text>
      </Animated.View>

      <View style={styles.savedSectionHeader}>
        <View style={[styles.sectionDot, { backgroundColor: APP_COLOR }]} />
        <Text style={styles.sectionTitle}>Current Location</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>1</Text>
        </View>
      </View>

      <Animated.View
        style={[
          styles.savedCardMock,
          { opacity: getOpacity(["saved_card", "saved_view_btn"]) },
          (currentHighlight === "saved_card" ||
            currentHighlight === "saved_view_btn") && {
            transform: [{ scale: pulseAnim }],
          },
          (currentHighlight === "saved_card" ||
            currentHighlight === "saved_view_btn") &&
            styles.popEffect,
        ]}
      >
        <View style={styles.savedImageContainer}>
          <Image
            source={require("../../../assets/images/mock-map.jpg")}
            style={styles.savedCardImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={["#F3808D", APP_COLOR, APP_COLOR_DARK]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sourceBadgeFloating}
          >
            <Ionicons name="navigate-circle" size={15} color="#FFF" />
          </LinearGradient>
        </View>

        <LinearGradient
          colors={[APP_COLOR_DARK, APP_COLOR, "#F3808D"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.sourceStrip}
        >
          <Ionicons name="navigate-circle" size={14} color="#FFF" />
          <Text style={styles.sourceStripText}>CURRENT LOCATION</Text>
        </LinearGradient>

        <View style={styles.savedCardDetails}>
          <Text style={styles.savedCardTitle} numberOfLines={1}>
            Tungkong Mangga Barangay Hall
          </Text>

          <View style={styles.savedInfoRow}>
            <View style={styles.savedInfoLeft}>
              <View style={styles.dottedLineBox}>
                <View
                  style={[
                    styles.dotSmall,
                    { backgroundColor: colors.textSecondary },
                  ]}
                />
                <View
                  style={[styles.lineSmall, { backgroundColor: colors.border }]}
                />
              </View>
              <Text>
                <Text
                  style={{ fontSize: 13, fontWeight: "700", color: APP_COLOR }}
                >
                  From Current Location{" "}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                  (Unknown Area)
                </Text>
              </Text>
            </View>
            <View style={styles.savedInfoRight}>
              <FontAwesome5
                name="walking"
                size={14}
                color={colors.textSecondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={{ fontSize: 12, color: colors.text, fontWeight: "600" }}
              >
                3 min
              </Text>
            </View>
          </View>

          <View style={styles.savedInfoRow}>
            <View style={styles.savedInfoLeft}>
              <View style={styles.dottedLineBox}>
                <Ionicons
                  name="location-sharp"
                  size={14}
                  color={colors.textSecondary}
                />
              </View>
              <Text
                style={{ fontSize: 12, color: colors.textSecondary }}
                numberOfLines={1}
              >
                Tangerine St cor Canary St, {"\n"}SJDM
              </Text>
            </View>
            <View style={styles.savedInfoRight}>
              <Ionicons
                name="navigate-outline"
                size={14}
                color={colors.textSecondary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={{ fontSize: 12, color: colors.text, fontWeight: "600" }}
              >
                1.1 km
              </Text>
            </View>
          </View>

          <View
            style={[styles.savedActionRow, { borderTopColor: colors.border }]}
          >
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              Saved Today, 4:32 PM
            </Text>

            <View style={styles.bouncyPillWrapper}>
              <View
                style={[
                  styles.bouncyPillBase,
                  { backgroundColor: APP_COLOR_DARK },
                ]}
              />
              <LinearGradient
                colors={["#F3808D", APP_COLOR, APP_COLOR_DARK]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bouncyPillCap}
              >
                <Text style={styles.bouncyPillText}>View on Map</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="#FFF"
                  style={{ marginLeft: 4 }}
                />
              </LinearGradient>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isTutorialActive}
      >
        {currentView === "map_dashboard" && renderMapDashboard()}
        {currentView === "map_custom_start" && renderCustomStart()}
        {currentView === "map_route_generated" && renderRouteGenerated()}
        {currentView === "map_directions" && renderMapDirections()}
        {currentView === "view_map" && renderViewMap()}
        {currentView === "saved_routes" && renderSavedRoutes()}

        <View style={{ height: 350 }} />
      </ScrollView>

      {isTutorialActive && (
        <Animated.View
          style={[
            styles.tutorialOverlay,
            currentTooltipPosition === "top" ? { top: 56 } : { bottom: 40 },
            { opacity: tooltipAnim },
          ]}
        >
          <View style={styles.stepBadgeRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>
                Step {currentStep + 1} of {TUTORIAL_STEPS.length}
              </Text>
            </View>
          </View>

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
                  style={styles.prevBtnCircle}
                  onPress={handlePrev}
                >
                  <Ionicons name="chevron-back" size={20} color={APP_COLOR} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.nextBtnPill}
                onPress={handleNext}
              >
                <Text style={styles.nextBtnText}>
                  {currentStep === TUTORIAL_STEPS.length - 1
                    ? "Finish"
                    : "Next"}
                </Text>
                <Ionicons
                  name={
                    currentStep === TUTORIAL_STEPS.length - 1
                      ? "checkmark-circle"
                      : "chevron-forward"
                  }
                  size={16}
                  color="#FFF"
                  style={{ marginLeft: 4 }}
                />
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
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="checkmark-sharp" size={38} color="#FFF" />
            </View>
            <Text style={styles.modalTitle}>You're All Set!</Text>
            <Text style={styles.modalSubtitle}>
              You're ready to explore and generate emergency routes in AnchorAI.
            </Text>

            <View style={styles.summaryList}>
              {[
                { title: "Search & View Centers", icon: "search-outline" },
                { title: "Scan Road Works \nin SJDM", icon: "warning-outline" },
                {
                  title: "Generate & Save \nSafe Routes",
                  icon: "navigate-outline",
                },
                {
                  title: "Download PDF \nMap Guides",
                  icon: "download-outline",
                },
              ].map((step, idx) => (
                <View key={idx} style={styles.summaryItemRow}>
                  <View style={styles.summaryIconSquare}>
                    <Ionicons
                      name={step.icon as any}
                      size={18}
                      color={APP_COLOR}
                    />
                  </View>
                  <Text style={styles.summaryItemText}>{step.title}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.finishModalButton}
              onPress={safeGoBack}
            >
              <Text style={styles.finishModalButtonText}>Go to Maps</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: any, isDarkMode: boolean) => {
  const surface = isDarkMode ? "#261D21" : "#FFFFFF";
  const surfaceBorder = isDarkMode ? "#3D3035" : withAlpha(APP_COLOR, "40");

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: 0 },

    mapBackground: {
      height: height,
      width: "100%",
      backgroundColor: isDarkMode ? "#121824" : "#E2E8F0",
      position: "absolute",
      top: 0,
      left: 0,
    },
    bottomSheetMock: {
      position: "absolute",
      bottom: 0,
      width: "100%",
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 90,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      elevation: 18,
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: isDarkMode ? 0.5 : 0.25,
      shadowRadius: 16,
    },
    sheetRim: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
    },
    sheetBody: {
      position: "absolute",
      top: 3,
      left: 1.5,
      right: 1.5,
      bottom: 0,
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
    },
    dragArea: { alignItems: "center", paddingTop: 4, paddingBottom: 10 },
    dragHandleTrack: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: isDarkMode
        ? "rgba(255,255,255,0.06)"
        : withAlpha(APP_COLOR, "14"),
    },
    dragHandle: {
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: APP_COLOR,
    },

    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDarkMode ? "#2B2226" : "#FFFFFF",
      borderRadius: 25,
      paddingHorizontal: 20,
      height: 56,
      marginBottom: 16,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: isDarkMode ? "#3D3035" : withAlpha(APP_COLOR, "40"),
      borderBottomColor: isDarkMode ? "#120E10" : withAlpha(APP_COLOR, "66"),
      shadowColor: isDarkMode ? "#000" : APP_COLOR,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDarkMode ? 0.4 : 0.12,
      shadowRadius: 6,
      elevation: 3,
    },
    mock3DButtonContainer: {
      width: "100%",
      height: 59,
      marginBottom: 16,
    },
    mock3DBase: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 54,
      borderRadius: 15,
    },
    mock3DCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: 54,
      borderRadius: 15,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      elevation: 4,
    },
    scanButtonTextShiny: {
      color: "#7A5200",
      fontSize: 16,
      fontWeight: "700",
    },
    locationButtonsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    locationCardCol: {
      flex: 1,
      height: 154,
      marginHorizontal: 4,
    },
    mock3DBaseSquare: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 148,
      borderRadius: 20,
    },
    locationSquareCardCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: 148,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      padding: 12,
      elevation: 5,
    },
    iconCircleGlass: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: "rgba(255,255,255,0.25)",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 10,
    },
    locationSquareTextShiny: {
      textAlign: "center",
      color: "#FFF",
      fontSize: 14,
      fontWeight: "700",
      lineHeight: 19,
    },
    ctaButtonWrapper: {
      width: "100%",
      height: 60,
    },
    ctaButtonBase: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 54,
      borderRadius: 9999,
    },
    ctaButtonCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: 54,
      borderRadius: 9999,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      elevation: 5,
    },
    ctaButtonText: {
      color: "#FFF",
      fontWeight: "800",
      fontSize: 16,
      letterSpacing: 0.3,
    },
    savedRoutesLinkMock: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      marginTop: 6,
    },
    savedRoutesLinkText: {
      color: APP_COLOR,
      fontSize: 15,
      fontWeight: "700",
    },
    startingPointCard: {
      backgroundColor: isDarkMode ? withAlpha(INFO_COLOR, "14") : "#F0F5FF",
      borderRadius: 18,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: isDarkMode ? withAlpha(INFO_COLOR, "33") : "#D6E4FF",
    },
    cardHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    startingPointBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: INFO_COLOR,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
    },
    startingPointBadgeText: {
      color: "#FFF",
      fontSize: 10,
      fontWeight: "bold",
    },
    nameThisLocationText: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 10,
    },
    quickTagsContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 12,
    },
    quickTagButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: INFO_COLOR,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginRight: 8,
      marginBottom: 8,
    },
    quickTagText: { color: INFO_COLOR, fontSize: 13, fontWeight: "600" },
    customNameInput: {
      backgroundColor: colors.card,
      borderRadius: 12,
      paddingHorizontal: 15,
      height: 46,
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 10,
    },
    detectedAddressText: {
      color: colors.textSecondary,
      fontSize: 13,
      marginBottom: 14,
    },
    confirmLocationBtnText: {
      color: "#FFF",
      fontSize: 14,
      fontWeight: "bold",
    },
    routeGenOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    routeGenModal: {
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 24,
      width: "88%",
      alignItems: "center",
      borderTopWidth: 4,
      borderTopColor: SUCCESS_COLOR,
      elevation: 12,
      bottom: 60,
    },
    routeGenIconWrap: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: SUCCESS_COLOR,
      justifyContent: "center",
      alignItems: "center",
      marginTop: -52,
      marginBottom: 12,
      borderWidth: 3,
      borderColor: colors.card,
      elevation: 6,
    },
    routeGenTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 14,
    },
    routeGenCard: {
      backgroundColor: isDarkMode ? "#1F181B" : "#F8FAFC",
      borderRadius: 16,
      padding: 16,
      width: "100%",
      marginBottom: 18,
      borderWidth: 1,
      borderColor: colors.border,
    },
    routeGenLine: {
      width: 1,
      height: 24,
      backgroundColor: colors.border,
      marginVertical: 2,
    },
    routeGenSubLabel: {
      fontSize: 11,
      color: colors.textSecondary,
      textTransform: "uppercase",
      fontWeight: "600",
    },
    routeGenPointText: {
      fontSize: 14,
      fontWeight: "800",
      marginBottom: 4,
    },
    routeGenStatsRow: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 12,
      flexDirection: "row",
      justifyContent: "space-around",
    },
    routeGenStatVal: {
      color: SUCCESS_COLOR,
      fontSize: 16,
      fontWeight: "800",
    },
    routeGenStatLbl: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 2,
    },
    routeGenStatDiv: { width: 1, backgroundColor: colors.border },
    routeGenGotIt: {
      backgroundColor: SUCCESS_COLOR,
      width: "100%",
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
    },
    directionsHeader: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 12,
    },
    stepRowMock: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: surface,
      borderRadius: 16,
      padding: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderBottomWidth: 3,
      borderColor: isDarkMode ? "#3D3035" : withAlpha(APP_COLOR, "26"),
      borderBottomColor: isDarkMode ? "#120E10" : withAlpha(APP_COLOR, "40"),
    },
    stepIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    stepInstruction: {
      fontSize: 14,
      color: colors.text,
      fontWeight: "700",
      lineHeight: 19,
    },
    stepDist: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    viewMapTopBar: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    viewMapBackCircle: {
      margin: 16,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.card,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: APP_COLOR,
      elevation: 6,
    },
    summaryCardMock: {
      backgroundColor: surface,
      borderRadius: 22,
      padding: 16,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: surfaceBorder,
      borderBottomColor: isDarkMode ? "#120E10" : withAlpha(APP_COLOR, "66"),
      marginBottom: 16,
    },
    summaryPillRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 14,
    },
    summaryPill: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
    },
    summaryPillText: { fontSize: 14, fontWeight: "700" },
    destNameText: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 4,
    },
    destAddressText: {
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 14,
    },
    fromBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      borderWidth: 1,
      borderColor: withAlpha(APP_COLOR, "55"),
      backgroundColor: isDarkMode ? "#2B2226" : withAlpha(APP_COLOR, "12"),
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginBottom: 18,
    },
    fromBadgeText: { fontSize: 13, fontWeight: "700", color: APP_COLOR },
    savedRoutesPage: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 20,
      paddingTop: 56,
    },
    savedRoutesHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    savedHeaderLeft: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
    },
    savedHeaderTitle: {
      fontSize: 26,
      fontWeight: "800",
      color: colors.text,
    },
    savedTitleLine: {
      width: 48,
      height: 4,
      backgroundColor: APP_COLOR,
      marginTop: 6,
      borderRadius: 2,
    },
    savedBackBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    savedActionBtns: { flexDirection: "row" },

    savedHeroCard: {
      borderRadius: 28,
      padding: 22,
      flexDirection: "row",
      alignItems: "center",
      overflow: "hidden",
      elevation: 6,
      marginBottom: 18,
    },
    heroCircleBig: {
      position: "absolute",
      width: 190,
      height: 190,
      borderRadius: 95,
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
      fontSize: 13,
      fontWeight: "600",
    },
    heroTitle: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "800",
      marginTop: 4,
      marginBottom: 6,
    },
    heroMessage: {
      color: "rgba(255,255,255,0.92)",
      fontSize: 12.5,
      lineHeight: 17,
    },
    heroPillRow: { flexDirection: "row", marginTop: 12 },
    heroStatusPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.16)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 14,
      marginRight: 8,
    },
    heroStatusText: {
      color: "#FFF",
      fontSize: 11.5,
      fontWeight: "700",
      marginLeft: 5,
    },
    heroIconWrap: {
      width: 80,
      height: 80,
      borderRadius: 24,
      backgroundColor: "rgba(255,255,255,0.14)",
      justifyContent: "center",
      alignItems: "center",
    },

    limitHeader: { marginBottom: 16 },
    limitTextRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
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

    savedSearchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 25,
      paddingHorizontal: 16,
      height: 50,
      marginBottom: 20,
    },
    savedSectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 14,
    },
    sectionDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
    sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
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

    savedCardMock: {
      borderRadius: 22,
      backgroundColor: isDarkMode ? "#2E2226" : "#FFFFFF",
      borderWidth: 1.5,
      borderBottomWidth: 6,
      borderColor: withAlpha(APP_COLOR, "80"),
      borderBottomColor: APP_COLOR_DARK,
      overflow: "hidden",
      elevation: 4,
      marginBottom: 16,
    },
    savedImageContainer: { height: 140, position: "relative" },
    savedCardImage: { width: "100%", height: "100%" },
    sourceBadgeFloating: {
      position: "absolute",
      top: 12,
      left: 12,
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2.5,
      borderColor: "#FFF",
      elevation: 4,
    },
    sourceStrip: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 15,
      paddingVertical: 7,
    },
    sourceStripText: {
      color: "#FFF",
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.8,
      marginLeft: 6,
    },
    savedCardDetails: { padding: 15 },
    savedCardTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 10,
    },
    savedInfoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    savedInfoLeft: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      paddingRight: 8,
    },
    dottedLineBox: {
      width: 18,
      alignItems: "center",
      marginRight: 6,
    },
    dotSmall: { width: 6, height: 6, borderRadius: 3, marginBottom: 2 },
    lineSmall: { width: 1, height: 10 },
    savedInfoRight: {
      flexDirection: "row",
      alignItems: "center",
      width: 70,
    },
    savedActionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
    },
    bouncyPillWrapper: { width: 142, height: 42 },
    bouncyPillBase: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 38,
      borderRadius: 9999,
    },
    bouncyPillCap: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: 38,
      borderRadius: 9999,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 14,
    },
    bouncyPillText: { color: "#FFF", fontSize: 13, fontWeight: "700" },

    popEffect: {
      shadowColor: APP_COLOR,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.55,
      shadowRadius: 18,
      elevation: 20,
      zIndex: 100,
    },

    tutorialOverlay: {
      position: "absolute",
      left: 20,
      right: 20,
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 22,
      elevation: 22,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDarkMode ? 0.6 : 0.22,
      shadowRadius: 18,
      zIndex: 9999,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: isDarkMode ? "#442C33" : withAlpha(APP_COLOR, "45"),
      borderBottomColor: APP_COLOR,
    },
    stepBadgeRow: { flexDirection: "row", marginBottom: 8 },
    stepBadge: {
      backgroundColor: withAlpha(APP_COLOR, "1A"),
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    stepBadgeText: {
      fontSize: 11,
      color: APP_COLOR,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    tutorialTitle: {
      fontSize: 19,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 6,
    },
    tutorialDescription: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 21,
      marginBottom: 20,
    },
    tutorialActions: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    skipButton: { paddingVertical: 8, paddingHorizontal: 4 },
    skipText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: "700",
    },
    navButtons: { flexDirection: "row", alignItems: "center", gap: 10 },
    prevBtnCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDarkMode ? "#2D1D22" : "#FFF0F1",
      justifyContent: "center",
      alignItems: "center",
    },
    nextBtnPill: {
      backgroundColor: APP_COLOR,
      paddingVertical: 10,
      paddingHorizontal: 22,
      borderRadius: 25,
      flexDirection: "row",
      alignItems: "center",
      elevation: 4,
    },
    nextBtnText: { color: "#FFF", fontWeight: "800", fontSize: 14 },

    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    modalCard: {
      backgroundColor: colors.card,
      borderRadius: 26,
      padding: 26,
      width: "100%",
      alignItems: "center",
      borderTopWidth: 4,
      borderTopColor: APP_COLOR,
      elevation: 14,
    },
    modalIconWrap: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: APP_COLOR,
      justifyContent: "center",
      alignItems: "center",
      marginTop: -52,
      marginBottom: 12,
      borderWidth: 4,
      borderColor: colors.card,
      elevation: 8,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 6,
    },
    modalSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: 22,
      textAlign: "center",
      lineHeight: 20,
    },
    summaryList: {
      width: "100%",
      backgroundColor: isDarkMode ? "#251B1F" : "#FFF5F6",
      padding: 16,
      borderRadius: 18,
      marginBottom: 22,
      borderWidth: 1,
      borderColor: isDarkMode ? "#3E2931" : withAlpha(APP_COLOR, "26"),
      gap: 12,
    },
    summaryItemRow: { flexDirection: "row", alignItems: "center" },
    summaryIconSquare: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: withAlpha(APP_COLOR, "1A"),
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    summaryItemText: {
      fontSize: 14,
      color: colors.text,
      fontWeight: "700",
    },
    finishModalButton: {
      backgroundColor: APP_COLOR,
      paddingVertical: 14,
      paddingHorizontal: 30,
      borderRadius: 25,
      width: "100%",
      alignItems: "center",
      elevation: 4,
    },
    finishModalButtonText: {
      color: "#FFF",
      fontWeight: "800",
      fontSize: 16,
    },
  });
};
