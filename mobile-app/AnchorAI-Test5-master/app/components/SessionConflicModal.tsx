import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  DeviceEventEmitter,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "@clerk/clerk-expo";
import { useTheme } from "../../context/ThemeContext";

interface SessionConflictModalProps {
  visible: boolean;
  otherDevice: string;
  onContinueHere: () => void;
  onEndSession: () => void;
  onSelfHeal?: () => void;
}

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function SessionConflictModal({
  visible,
  otherDevice,
  onContinueHere,
  onEndSession,
  onSelfHeal,
}: SessionConflictModalProps) {
  const APP_COLOR = "#DE4A5B";

  const { isDarkMode, toggleDarkMode } = useTheme();
  const { user } = useUser();

  const [firstName, setFirstName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (user?.firstName) {
      setFirstName(user.firstName);
      return;
    }
    AsyncStorage.getItem("cached_full_name")
      .then((stored) => {
        if (stored) setFirstName(stored.split(" ")[0]);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!visible) return;
    let isActive = true;

    const refreshFromServer = async () => {
      try {
        let email = user?.primaryEmailAddress?.emailAddress;
        if (!email) {
          email = (await AsyncStorage.getItem("userEmail")) || undefined;
        }

        const token = await AsyncStorage.getItem("userToken");
        const accountId = await AsyncStorage.getItem("accountId");
        const localSessionId = await AsyncStorage.getItem("activeSessionId");

        if (accountId && localSessionId) {
          const sessionRes = await fetch(`${API_URL}/api/session/check`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ accountId }),
          });

          if (sessionRes.ok) {
            const sessionData = await sessionRes.json();
            if (sessionData.activeSessionId === localSessionId) {
              if (isActive && onSelfHeal) {
                onSelfHeal();
                return;
              }
            }
          }
        }

        if (!email || (!user && !token)) return;

        const response = await fetch(`${API_URL}/api/get-user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ email }),
        });

        if (!isActive || !response.ok) return;

        const data = await response.json();
        if (data.firstName) {
          setFirstName(data.firstName);
          const fullForCache = data.lastName
            ? `${data.firstName} ${data.lastName}`
            : data.firstName;
          await AsyncStorage.setItem("cached_full_name", fullForCache);
        }
      } catch (error) {
        // Best-effort refresh only
      }
    };

    refreshFromServer();
    return () => {
      isActive = false;
    };
  }, [visible, user, onSelfHeal]);

  const handleEndSessionPress = () => {
    if (isDarkMode) {
      toggleDarkMode();
    }
    onEndSession();
  };

  // ✅ VITAL FIX: Fixed Expo token key, added blocking state, and forced Global state refresh
  const handleContinueHerePress = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      const accountId = await AsyncStorage.getItem("accountId");
      const localSessionId = await AsyncStorage.getItem("activeSessionId");

      // ✅ Corrected key lookup. It was "expoPushToken" in your previous version.
      const expoPushToken = await AsyncStorage.getItem("@expo_push_token");

      if (!accountId || !localSessionId) {
        onContinueHere();
        setIsProcessing(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/session/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId,
          newSessionId: localSessionId,
          deviceModel: "Current Device",
          expoPushToken,
        }),
      });

      if (res.ok) {
        // Force the app's global listeners to re-check the session, guaranteeing the modal unmounts
        DeviceEventEmitter.emit("verify_session");

        if (onSelfHeal) {
          onSelfHeal();
        }
        onContinueHere(); // Fire parent callback strictly
      } else {
        onContinueHere();
      }
    } catch (error) {
      console.error("Failed to claim session:", error);
      onContinueHere();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <Ionicons
            name="warning-outline"
            size={50}
            color={APP_COLOR}
            style={styles.icon}
          />

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            {firstName
              ? `Hello ${firstName}, New Login Detected!`
              : "New Login Detected!"}
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            Your account was just logged into from another device ({otherDevice}
            ). Do you want to continue your session here or end it?
          </Text>

          <Text
            style={[styles.warningText, isDarkMode && darkStyles.textMuted]}
          >
            If you did not initiate this login and suspect your account is
            compromised, please reset your password immediately via the Accounts
            tab or the "Forgot Password" option on the login screen.
          </Text>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: APP_COLOR }]}
            onPress={handleContinueHerePress}
            activeOpacity={0.7}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.buttonTextPrimary}>Continue Here</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={handleEndSessionPress}
            activeOpacity={0.7}
            disabled={isProcessing}
          >
            <Text style={styles.buttonTextSecondary}>End Session</Text>
          </TouchableOpacity>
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
    paddingHorizontal: 24,
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontFamily: "Gabarito",
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontFamily: "Gabarito",
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 22,
  },
  warningText: {
    fontFamily: "Gabarito",
    fontSize: 13,
    color: "#DE4A5B",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 18,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
    marginBottom: 10,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#DE4A5B",
  },
  buttonTextPrimary: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFF",
  },
  buttonTextSecondary: {
    fontFamily: "Gabarito",
    fontSize: 16,
    fontWeight: "bold",
    color: "#DE4A5B",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: {
    backgroundColor: "#1E293B",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
});
