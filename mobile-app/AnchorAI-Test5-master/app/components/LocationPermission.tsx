import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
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

type Props = {
  onPermissionGranted: () => void;
  onPermissionDenied: () => void;
};

export default function LocationPermission({
  onPermissionGranted,
  onPermissionDenied,
}: Props) {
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
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      await AsyncStorage.setItem("locationPermissionAsked", "true");
      if (status === "granted") {
        setVisible(false);
        onPermissionGranted();
      } else {
        handleDeny();
      }
    } catch (error) {
      handleDeny();
    }
  };

  const handleDeny = async () => {
    await AsyncStorage.setItem("locationPermissionAsked", "true");
    setVisible(false);
    onPermissionDenied();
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
                name="map-pin"
                size={24}
                color={isDarkMode ? "#94A3B8" : ICON_COLOR}
              />
            </View>

            <Text style={[styles.message, isDarkMode && darkStyles.textLight]}>
              Allow AnchorAI to access your location?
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
  contentWrapper: { alignItems: "center", textAlign: "center", gap: 24 },
  iconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  message: { fontSize: 16, color: "#374151" },
  buttonGroup: { flexDirection: "column", gap: 12, width: "100%" },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  allowButtonText: { color: "white", fontWeight: "600", fontSize: 16 },
  denyButton: { borderWidth: 0 },
  denyButtonText: { color: APP_COLOR, fontWeight: "600", fontSize: 16 },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  iconWrapperDark: { backgroundColor: "#0F172A" },
  textLight: { color: "#F8FAFC" },
  denyButtonDark: { backgroundColor: "#3F1D24" },
});
