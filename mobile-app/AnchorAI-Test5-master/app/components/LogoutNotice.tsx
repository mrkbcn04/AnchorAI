import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FEF2F2";
const ICON_COLOR = "#EF4444";
const CANCEL_BUTTON_BG = "#F3F4F6";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

interface LogoutNoticeProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutNotice({
  visible,
  onClose,
  onConfirm,
}: LogoutNoticeProps) {
  const { isDarkMode } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;

  // ✅ Added loading state so the user can't spam the logout button
  const [isClearingToken, setIsClearingToken] = useState(false);

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  // ✅ New function to clear the token from the backend before logging out
  const handleConfirmLogout = async () => {
    setIsClearingToken(true);
    try {
      // 1. Grab the token and email from AsyncStorage
      const token = await AsyncStorage.getItem("@expo_push_token");
      const email = await AsyncStorage.getItem("userEmail");

      // 2. Tell the backend to drop the token so FCM stops targeting this device
      if (token && email) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            email: email.toLowerCase().trim(),
            expoPushToken: token,
          }),
        });
      }

      // 3. Clear local storage keys immediately
      await AsyncStorage.removeItem("@expo_push_token");
    } catch (err) {
      console.error("Failed to disassociate push token on logout:", err);
    } finally {
      setIsClearingToken(false);
      // 4. Trigger the parent component's onConfirm to finish the logout process
      onConfirm();
    }
  };

  if (!visible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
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
              <Feather name="log-out" size={28} color={ICON_COLOR} />
            </View>

            <View style={styles.textContainer}>
              <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
                Log Out
              </Text>
              <Text
                style={[styles.message, isDarkMode && darkStyles.textMuted]}
              >
                Are you sure you want to log out?
              </Text>
            </View>

            <View style={styles.buttonGroup}>
              {/* ✅ Replaced raw onConfirm with our handleConfirmLogout wrapper */}
              <TouchableOpacity
                onPress={handleConfirmLogout}
                style={styles.confirmButton}
                disabled={isClearingToken}
              >
                {isClearingToken ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.confirmButtonText}>Yes, Log Out</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onClose}
                style={[
                  styles.cancelButton,
                  isDarkMode && darkStyles.cancelButtonDark,
                ]}
                disabled={isClearingToken}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    isDarkMode && darkStyles.textLight,
                  ]}
                >
                  Cancel
                </Text>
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
    borderRadius: 20,
    padding: 24,
    width: "85%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
  },
  contentWrapper: { alignItems: "center", gap: 20 },
  iconWrapper: {
    width: 56,
    height: 56,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: { alignItems: "center", gap: 8 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1F2937" },
  message: { fontSize: 15, color: "#6B7280", textAlign: "center" },
  buttonGroup: { width: "100%", gap: 12, marginTop: 10 },
  confirmButton: {
    width: "100%",
    backgroundColor: APP_COLOR,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: { color: "white", fontWeight: "600", fontSize: 16 },
  cancelButton: {
    width: "100%",
    backgroundColor: CANCEL_BUTTON_BG,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButtonText: { color: "#374151", fontWeight: "600", fontSize: 16 },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});
