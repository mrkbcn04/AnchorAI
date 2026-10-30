// Shown when the OS will no longer surface its own "Allow location access?"
// dialog (e.g. the user has denied it enough times that the system stops
// asking). At that point tapping "Grant Permission" does nothing, so this
// modal explains why and routes the user to the app's own Location
// Settings screen instead.

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface LocationPermissionDeniedAccessProps {
  visible: boolean;
  onGoToSettings: () => void;
  onNotNow: () => void;
}

export default function LocationPermissionDeniedAccess({
  visible,
  onGoToSettings,
  onNotNow,
}: LocationPermissionDeniedAccessProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onNotNow}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          <View
            style={[styles.iconCircle, isDarkMode && darkStyles.iconCircle]}
          >
            <Ionicons name="location-outline" size={30} color={APP_COLOR} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Location Access Needed
          </Text>

          <Text
            style={[styles.subtitle, isDarkMode && darkStyles.textSecondary]}
          >
            You've turned off location access for AnchorAI, so the system can no
            longer ask for it directly. To view the map and get evacuation
            routes, please turn it back on in Location Settings.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onGoToSettings}
            activeOpacity={0.85}
          >
            <Ionicons
              name="settings-outline"
              size={18}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.primaryButtonText}>
              Go to Location Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onNotNow}
            activeOpacity={0.6}
          >
            <Text
              style={[
                styles.secondaryButtonText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Not Today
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
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FCECEC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 22,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: APP_COLOR,
    paddingVertical: 13,
    borderRadius: 9999,
    width: "100%",
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  primaryButtonText: { color: "#FFF", fontSize: 15, fontWeight: "600" },
  secondaryButton: { marginTop: 14, paddingVertical: 6, paddingHorizontal: 10 },
  secondaryButtonText: { color: "#9CA3AF", fontSize: 14, fontWeight: "500" },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconCircle: { backgroundColor: "#3F1D24" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
