import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

// --- Constants ---
const PRIMARY_COLOR = "#34D399";
const ICON_BACKGROUND_COLOR = "#F0FFF4";
const TEXT_COLOR = "#374151";

interface SuccessModalProps {
  isVisible: boolean;
  onConfirm: () => void; // Function to close the modal and redirect
}

export default function SuccessRegistration({
  isVisible,
  onConfirm,
}: SuccessModalProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={isVisible}
      onRequestClose={onConfirm}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.card, isDarkMode && darkStyles.card, { opacity }]}
        >
          <View style={styles.contentWrapper}>
            {/* ICON: Checkmark */}
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <Feather name="check" size={28} color={PRIMARY_COLOR} />
            </View>

            {/* MESSAGE */}
            <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
              Registration Complete!
            </Text>
            <Text
              style={[styles.message, isDarkMode && darkStyles.textSecondary]}
            >
              Your account has been successfully created. You can now log in to
              the application.
            </Text>

            {/* BUTTON GROUP */}
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={onConfirm}
                style={[styles.button, { backgroundColor: PRIMARY_COLOR }]}
              >
                <Text style={styles.buttonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 32,
    width: "90%",
    maxWidth: 384,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: {
    alignItems: "center",
    textAlign: "center",
    gap: 20,
  },
  iconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: PRIMARY_COLOR,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: TEXT_COLOR,
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
  },
  buttonGroup: {
    flexDirection: "column",
    width: "100%",
    marginTop: 10,
  },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#022C22", borderColor: "#34D399" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
