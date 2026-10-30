import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface LoadingDotsProps {
  visible: boolean;
  label: string;
  /** Called when the user taps "Abort Process" (only ever fires once per load). */
  onCancel?: () => void;
  /**
   * Called when the modal aborts by itself because the connection is too slow
   * or offline. Falls back to `onCancel` if not provided, so the parent can
   * abort the request and hide this modal the same way. Use this one if you
   * also want to show an error message.
   */
  onAutoAbort?: () => void;
  /** Total ms before a slow load is aborted automatically. 0 disables it. */
  autoAbortMs?: number;
}

const SLOW_WARNING_MS = 15000; // show the "Slow Connection" warning
const DEFAULT_AUTO_ABORT_MS = 30000; // then give up automatically
const OFFLINE_GRACE_MS = 3000; // ignore brief network flickers

export default function LoadingDots({
  visible,
  label,
  onCancel,
  onAutoAbort,
  autoAbortMs = DEFAULT_AUTO_ABORT_MS,
}: LoadingDotsProps) {
  const { isDarkMode } = useTheme();
  const [isTimeoutReached, setIsTimeoutReached] = useState(false);
  const [isAborting, setIsAborting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Refs so timers/listeners always call the latest callbacks, and so a fast
  // double-tap can't fire twice before React re-renders the disabled state.
  const hasAbortedRef = useRef(false);
  const onCancelRef = useRef(onCancel);
  const onAutoAbortRef = useRef(onAutoAbort);
  onCancelRef.current = onCancel;
  onAutoAbortRef.current = onAutoAbort;

  const triggerAbort = (auto: boolean) => {
    if (hasAbortedRef.current) return;
    hasAbortedRef.current = true;
    setIsAborting(true);
    const callback = auto
      ? (onAutoAbortRef.current ?? onCancelRef.current)
      : onCancelRef.current;
    callback?.();
  };

  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  useEffect(() => {
    hasAbortedRef.current = false;
    setIsAborting(false);
    setIsTimeoutReached(false);
    setSecondsLeft(null);

    if (!visible) return;

    const warnId = setTimeout(() => setIsTimeoutReached(true), SLOW_WARNING_MS);

    // 1) Hard limit: if the load is still running after `autoAbortMs`, give up.
    let autoId: ReturnType<typeof setTimeout> | undefined;
    let tickId: ReturnType<typeof setInterval> | undefined;
    if (autoAbortMs > 0) {
      const deadline = Date.now() + autoAbortMs;
      autoId = setTimeout(() => triggerAbort(true), autoAbortMs);
      tickId = setInterval(() => {
        setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
      }, 1000);
    }

    // 2) Early exit: if the device actually loses its connection, there is
    //    nothing to wait for, so abort after a short grace period.
    let offlineId: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = NetInfo.addEventListener((state) => {
      const isOffline =
        state.isConnected === false || state.isInternetReachable === false;
      if (isOffline) {
        if (!offlineId) {
          offlineId = setTimeout(() => triggerAbort(true), OFFLINE_GRACE_MS);
        }
      } else if (offlineId) {
        clearTimeout(offlineId);
        offlineId = undefined;
      }
    });

    return () => {
      clearTimeout(warnId);
      if (autoId) clearTimeout(autoId);
      if (tickId) clearInterval(tickId);
      if (offlineId) clearTimeout(offlineId);
      unsubscribe();
    };
  }, [visible, autoAbortMs]);

  useEffect(() => {
    if (!visible) return;
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, {
            toValue: -12,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.delay(300),
        ]),
      ),
    );
    animations.forEach((a) => a.start());
    return () => {
      animations.forEach((a) => a.stop());
      dots.forEach((d) => d.setValue(0));
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.cardDark]}>
          <View style={styles.dotsRow}>
            {dots.map((dot, i) => (
              <Animated.View
                key={i}
                style={[styles.dot, { transform: [{ translateY: dot }] }]}
              />
            ))}
          </View>
          <Text
            style={[styles.label, isDarkMode && darkStyles.textLight]}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.5}
          >
            {isAborting ? "Cancelling..." : label}
          </Text>

          {isTimeoutReached && (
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
                  >
                    Slow Connection
                  </Text>
                </View>
                <Text
                  style={[
                    styles.timeoutMessage,
                    isDarkMode && darkStyles.timeoutMessageDark,
                  ]}
                >
                  Connection is taking longer than expected. Please verify your
                  network stability and try again, or continue waiting.
                </Text>
                {!isAborting && secondsLeft !== null && (
                  <Text
                    style={[
                      styles.countdownText,
                      isDarkMode && darkStyles.timeoutMessageDark,
                    ]}
                  >
                    Cancelling automatically in {secondsLeft}s
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={[
                  styles.cancelButton,
                  isAborting && styles.cancelButtonDisabled,
                ]}
                onPress={() => triggerAbort(false)}
                disabled={isAborting}
                activeOpacity={0.8}
              >
                {isAborting ? (
                  <View style={styles.abortingRow}>
                    <ActivityIndicator
                      color="#FFF"
                      size="small"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.cancelButtonText}>Aborting...</Text>
                  </View>
                ) : (
                  <Text style={styles.cancelButtonText}>Abort Process</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    width: 280,
    minHeight: 150,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 20,
    height: 28,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#C44D56",
    marginHorizontal: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#444",
    textAlign: "center",
    width: "100%",
  },
  warningContainer: {
    marginTop: 20,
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
  cancelButtonDisabled: {
    opacity: 0.6,
  },
  abortingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  countdownText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400E",
    textAlign: "center",
    marginTop: 8,
  },
  cancelButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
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
