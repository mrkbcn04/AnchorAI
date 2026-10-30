import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { darkColors, lightColors } from "../../constants/colors";
import { useTheme } from "../../context/ThemeContext";

const DELETE_RED = "#EF4444";

interface ConfrimSoftDeleteRouteProps {
  visible: boolean;
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfrimSoftDeleteRoute({
  visible,
  count,
  onCancel,
  onConfirm,
}: ConfrimSoftDeleteRouteProps) {
  const { isDarkMode } = useTheme();
  const colors = isDarkMode ? darkColors : lightColors;

  // Keep the Modal mounted until the exit animation has finished.
  const [mounted, setMounted] = useState(visible);
  // The parent clears its selection as soon as it confirms, so remember the
  // last real count to keep the text stable while the dialog fades out.
  const [shownCount, setShownCount] = useState(count);

  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && count > 0) setShownCount(count);
  }, [visible, count]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
  }, [visible]);

  if (!mounted) return null;

  const plural = shownCount !== 1;
  const subject = plural ? `these ${shownCount} routes` : "this route";

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.root}>
        {/* Backdrop only fades */}
        <TouchableWithoutFeedback onPress={onCancel}>
          <Animated.View style={[styles.backdrop, { opacity: anim }]} />
        </TouchableWithoutFeedback>

        {/* Card fades + scales in */}
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: colors.card },
            {
              opacity: anim,
              transform: [
                {
                  scale: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.92, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: isDarkMode ? "#7F1D1D" : "#FEE2E2" },
            ]}
          >
            <Ionicons name="trash" size={28} color={DELETE_RED} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Move to Trash?
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            Are you sure you want to move {subject} to trash?{" "}
            {plural ? "They" : "It"} will stay there for 30 days, and you can
            restore {plural ? "them" : "it"} anytime before then.
          </Text>

          <View style={styles.buttonsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.button,
                {
                  backgroundColor: isDarkMode ? "#334155" : "#F1F5F9",
                },
              ]}
              onPress={onCancel}
            >
              <Text
                style={[styles.buttonText, { color: colors.text }]}
                numberOfLines={1}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.button, { backgroundColor: DELETE_RED }]}
              onPress={onConfirm}
            >
              <Text
                style={[styles.buttonText, { color: "#FFFFFF" }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Move to Trash
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: "800", marginBottom: 8 },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 20,
  },
  buttonsRow: { flexDirection: "row", gap: 10, width: "100%" },
  button: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 15, fontWeight: "700" },
});
