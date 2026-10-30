import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

type PaymentStatus = "loading" | "success" | "failed" | null;

interface PaymentStatusModalProps {
  visible: boolean;
  status: PaymentStatus;
  onClose: () => void;
}

const APP_COLOR = "#DE4A5B";
const SUCCESS_COLOR = "#10B981";

export default function PaymentStatusModal({
  visible,
  status,
  onClose,
}: PaymentStatusModalProps) {
  const { isDarkMode } = useTheme();

  // Local state to manage the delayed status display
  const [displayStatus, setDisplayStatus] = useState<PaymentStatus>(status);

  // Animated values for the loading dots
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  // 1. Debounce the 'failed' state to prevent the inaccurate flash
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (status === "failed") {
      // Delay showing "failed" to allow a potential "success" payload to override it
      timeoutId = setTimeout(() => {
        setDisplayStatus("failed");
      }, 2500);
    } else {
      setDisplayStatus(status);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [status]);

  // 2. Handle the dot animations mimicking LoadingDots.tsx
  useEffect(() => {
    if (displayStatus !== "loading" || !visible) return;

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
  }, [displayStatus, visible]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          {displayStatus === "loading" && (
            <>
              <View style={styles.dotsRow}>
                {dots.map((dot, i) => (
                  <Animated.View
                    key={i}
                    style={[styles.dot, { transform: [{ translateY: dot }] }]}
                  />
                ))}
              </View>
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                Verifying Payment...
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Please wait while we confirm with PayMongo.
              </Text>
            </>
          )}

          {displayStatus === "success" && (
            <>
              <Ionicons
                name="checkmark-circle"
                size={64}
                color={SUCCESS_COLOR}
                style={styles.iconMargin}
              />
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                Thank You!
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Your donation has been successfully verified. We deeply
                appreciate your support for AnchorAI.
              </Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: SUCCESS_COLOR }]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Done</Text>
              </TouchableOpacity>
            </>
          )}

          {displayStatus === "failed" && (
            <>
              <Ionicons
                name="close-circle"
                size={64}
                color={APP_COLOR}
                style={styles.iconMargin}
              />
              <Text
                style={[styles.title, isDarkMode && darkStyles.textPrimary]}
              >
                Verification Pending
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                We couldn't verify your payment yet. If you completed the
                transaction, it might take a moment to reflect.
              </Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: APP_COLOR }]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Close</Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContainer: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  iconMargin: { marginBottom: 16 },
  dotsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    marginBottom: 20,
    height: 28,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: APP_COLOR,
    marginHorizontal: 6,
  },
  title: {
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Gabarito",
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
  },
  buttonText: {
    fontFamily: "Gabarito",
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
