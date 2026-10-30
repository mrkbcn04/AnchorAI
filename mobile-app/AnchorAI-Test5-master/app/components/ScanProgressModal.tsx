import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  Easing,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface ScanProgressModalProps {
  visible: boolean;
  progressText: string;
  onCancel?: () => void;
  mode?: "single" | "full" | "contribution";
}

const APP_COLOR = "#DF475A";

// Animated dots
function LoadingDots() {
  const { isDarkMode } = useTheme();

  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (dot: Animated.Value, delay: number) => {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(800 - delay),
        ]),
      );

      animation.start();
      return animation;
    };

    const a1 = animateDot(dot1, 0);
    const a2 = animateDot(dot2, 200);
    const a3 = animateDot(dot3, 400);

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, []);

  const dotColor = isDarkMode ? "#F8FAFC" : "#333";

  return (
    <View style={styles.dotsContainer}>
      <Animated.View
        style={[styles.dot, { opacity: dot1, backgroundColor: dotColor }]}
      />
      <Animated.View
        style={[styles.dot, { opacity: dot2, backgroundColor: dotColor }]}
      />
      <Animated.View
        style={[styles.dot, { opacity: dot3, backgroundColor: dotColor }]}
      />
    </View>
  );
}

export default function ScanProgressModal({
  visible,
  progressText,
  onCancel,
  mode = "single",
}: ScanProgressModalProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const [isTimeoutReached, setIsTimeoutReached] = useState(false);

  // ✅ Handle Dynamic Timeout
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const timeoutDuration =
      mode === "full" || mode === "contribution" ? 150000 : 15000;

    if (visible) {
      setIsTimeoutReached(false);
      timeoutId = setTimeout(() => {
        setIsTimeoutReached(true);
      }, timeoutDuration);
    } else {
      setIsTimeoutReached(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible, mode]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.container, isDarkMode && darkStyles.container]}>
          <Text style={styles.brandLabel} maxFontSizeMultiplier={1.2}>
            AnchorAI
          </Text>
          <LoadingDots />
          <Text
            style={[styles.progressText, isDarkMode && darkStyles.textPrimary]}
            maxFontSizeMultiplier={1.2}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {progressText}
          </Text>
          <View style={[styles.divider, isDarkMode && darkStyles.divider]} />

          {/* ✅ Formal Warning Box Layout */}
          {isTimeoutReached ? (
            <>
              <View
                style={[
                  styles.warningContainer,
                  isDarkMode && darkStyles.warningContainerDark,
                ]}
              >
                <View style={styles.warningHeader}>
                  <Ionicons
                    name="warning"
                    size={16}
                    color={isDarkMode ? "#FCD34D" : "#B45309"}
                  />
                  <Text
                    style={[
                      styles.warningTitle,
                      isDarkMode && darkStyles.warningTitleDark,
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    Slow Connection
                  </Text>
                </View>
                <Text
                  style={[
                    styles.timeoutMessage,
                    isDarkMode && darkStyles.timeoutMessageDark,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  The analysis is taking longer than expected. Please verify
                  your network stability and try again, or continue waiting.
                </Text>
              </View>

              <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                <Text
                  style={styles.cancelButtonText}
                  maxFontSizeMultiplier={1.2}
                >
                  Abort Process
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text
              style={[styles.hintText, isDarkMode && darkStyles.textSecondary]}
              maxFontSizeMultiplier={1.2}
            >
              AI hazard analysis in progress...
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 36,
    paddingHorizontal: 28,
    borderRadius: 24,
    alignItems: "center",
    width: "82%",
    borderWidth: 1,
    borderColor: "#EFEFEF",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  brandLabel: {
    color: APP_COLOR,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 20,
    fontFamily: "Gabarito",
  },
  dotsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 30,
    marginBottom: 24,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  progressText: {
    color: "#333",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 24,
    fontFamily: "Gabarito",
    lineHeight: 26,
    minHeight: 52, // Adds a stable minimum height to prevent jitter when lines change
  },
  divider: {
    width: 40,
    height: 3,
    backgroundColor: "#EFEFEF",
    borderRadius: 2,
    marginBottom: 16,
  },
  hintText: {
    color: "#888",
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.5,
    fontFamily: "Gabarito",
  },
  warningContainer: {
    marginTop: 4,
    backgroundColor: "#FEF3C7",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FDE68A",
    width: "100%",
    alignItems: "center",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#B45309",
    marginLeft: 6,
  },
  timeoutMessage: {
    fontSize: 13,
    color: "#92400E",
    textAlign: "center",
    lineHeight: 18,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
    marginTop: 16,
  },
  cancelButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
    fontFamily: "Gabarito",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  container: { backgroundColor: "#1E293B", borderColor: "#334155" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  divider: { backgroundColor: "#334155" },
  warningContainerDark: {
    backgroundColor: "rgba(217, 119, 6, 0.15)",
    borderColor: "rgba(217, 119, 6, 0.3)",
  },
  warningTitleDark: {
    color: "#FCD34D",
  },
  timeoutMessageDark: {
    color: "#FDE68A",
  },
});
