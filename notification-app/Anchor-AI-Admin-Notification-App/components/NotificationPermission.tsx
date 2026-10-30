import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext"; // Adjust path if necessary

interface NotificationPermissionProps {
  visible: boolean;
  // Called with true only if the OS permission was actually granted.
  onResult: (granted: boolean) => void;
  onClose: () => void;
}

export default function NotificationPermission({
  visible,
  onResult,
  onClose,
}: NotificationPermissionProps) {
  const { isDarkMode } = useTheme();
  const [requesting, setRequesting] = useState(false);

  // Tapping "Allow" here is what triggers the device's native
  // notification permission dialog.
  const handleAllow = async () => {
    setRequesting(true);
    try {
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      onResult(finalStatus === "granted");
    } catch (error) {
      onResult(false);
    } finally {
      setRequesting(false);
      onClose();
    }
  };

  // "Not Now" never touches the native permission API, so no
  // system dialog appears, and the switch stays off.
  const handleDeny = () => {
    onResult(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleDeny}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <View style={styles.iconWrapper}>
            <Ionicons name="notifications" size={32} color="#FFFFFF" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.title]}>
            Stay in the loop
          </Text>
          <Text style={[styles.message, isDarkMode && darkStyles.message]}>
            Allow AnchorAI to send you notifications about community reports,
            feedback, and system alerts.
          </Text>

          <TouchableOpacity
            style={styles.allowButton}
            activeOpacity={0.85}
            onPress={handleAllow}
            disabled={requesting}
          >
            <Text style={styles.allowButtonText}>
              {requesting ? "Requesting..." : "Allow Notifications"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.denyButton}
            activeOpacity={0.7}
            onPress={handleDeny}
            disabled={requesting}
          >
            <Text
              style={[
                styles.denyButtonText,
                isDarkMode && darkStyles.denyButtonText,
              ]}
            >
              Not Now
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  card: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#C1374A",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  allowButton: {
    width: "100%",
    backgroundColor: "#C1374A",
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#C1374A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  allowButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  denyButton: {
    paddingVertical: 8,
  },
  denyButtonText: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
  },
  title: {
    color: "#F8FAFC",
  },
  message: {
    color: "#94A3B8",
  },
  denyButtonText: {
    color: "#64748B",
  },
});
