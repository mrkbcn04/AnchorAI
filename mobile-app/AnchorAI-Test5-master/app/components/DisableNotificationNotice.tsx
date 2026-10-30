import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const { width } = Dimensions.get("window");
const APP_COLOR = "#DF475A";

interface DisableNoticeProps {
  visible: boolean;
  onClose: () => void;
}

export default function DisableNotificationNotice({
  visible,
  onClose,
}: DisableNoticeProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const scaleValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        damping: 15,
      }).start();
    } else {
      scaleValue.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            isDarkMode && darkStyles.card,
            { transform: [{ scale: scaleValue }] },
          ]}
        >
          {/* Icon Header */}
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons name="notifications-off" size={32} color={APP_COLOR} />
          </View>

          {/* Text Content */}
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            To-Go Bag Notifications Muted
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            You will no longer receive alerts for expired or near-expiry items.
            You can turn this back on anytime in the Account Settings.
          </Text>

          {/* Action Button */}
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Understood</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: width * 0.85,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  iconContainer: {
    width: 60,
    height: 60,
    backgroundColor: "#FFF0F1",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    fontFamily: "Gabarito",
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    marginBottom: 25,
    lineHeight: 22,
    fontFamily: "Gabarito",
  },
  button: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: "Gabarito",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
