import { Feather } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#F3F4F6";
const ICON_COLOR = "#4B5563";
const DENY_BUTTON_BG = "#FEE2E2";

interface NotificationPermissionProps {
  onResponse: (allowed: boolean) => void;
}

function NotificationPermission({ onResponse }: NotificationPermissionProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const opacity = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, []);

  const handleAllow = async () => {
    setVisible(false);
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === "granted") {
        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "Default",
            importance: Notifications.AndroidImportance.HIGH,
          });
        }
        onResponse(true);
      } else {
        onResponse(false);
      }
    } catch (error) {
      onResponse(false);
    }
  };

  const handleDeny = () => {
    setVisible(false);
    onResponse(false);
  };

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={visible}
      onRequestClose={handleDeny}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.card, isDarkMode && darkStyles.cardDark, { opacity }]}
        >
          <View style={styles.contentWrapper}>
            <View
              style={[
                styles.iconWrapper,
                isDarkMode && darkStyles.iconWrapperDark,
              ]}
            >
              <Feather
                name="bell"
                size={24}
                color={isDarkMode ? "#94A3B8" : ICON_COLOR}
              />
            </View>

            <Text style={[styles.message, isDarkMode && darkStyles.textLight]}>
              Allow AnchorAI to send you notifications?
            </Text>

            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={handleAllow}
                style={[styles.button, { backgroundColor: APP_COLOR }]}
              >
                <Text style={styles.allowButtonText}>Allow</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDeny}
                style={[
                  styles.button,
                  styles.denyButton,
                  isDarkMode
                    ? darkStyles.denyButtonDark
                    : { backgroundColor: DENY_BUTTON_BG },
                ]}
              >
                <Text style={styles.denyButtonText}>Don't allow</Text>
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
    gap: 24,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  message: {
    fontSize: 16,
    color: "#374151",
    textAlign: "center",
  },
  buttonGroup: {
    flexDirection: "column",
    gap: 12,
    width: "100%",
  },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  allowButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  denyButton: {
    borderWidth: 0,
  },
  denyButtonText: {
    color: APP_COLOR,
    fontWeight: "600",
    fontSize: 16,
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  iconWrapperDark: { backgroundColor: "#0F172A" },
  denyButtonDark: { backgroundColor: "#3F1D24" },
});

export default NotificationPermission;
