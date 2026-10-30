import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface PDFCancellationMessageProps {
  visible: boolean;
  onClose: () => void;
}

export default function PDFCancellationMessage({
  visible,
  onClose,
}: PDFCancellationMessageProps) {
  const { isDarkMode } = useTheme();
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            isDarkMode && darkStyles.card,
            { transform: [{ scale: scaleAnim }], opacity: opacityAnim },
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons name="folder-open-outline" size={36} color={APP_COLOR} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Permission Required
          </Text>

          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            Storage permission is required to save the evacuation route file to
            your device.
          </Text>

          <View style={styles.buttonWrapper}>
            <View style={styles.buttonBase} />
            <TouchableOpacity
              style={styles.buttonCap}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(223, 71, 90, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#4B5563",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonWrapper: {
    width: "100%",
    height: 54,
  },
  buttonBase: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 4,
    bottom: -4,
    backgroundColor: "#9C2836",
    borderRadius: 14,
  },
  buttonCap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: APP_COLOR,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
  },
  iconContainer: {
    backgroundColor: "rgba(223, 71, 90, 0.15)",
  },
  textPrimary: {
    color: "#F8FAFC",
  },
  textSecondary: {
    color: "#94A3B8",
  },
});
