import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

interface NearestCenter {
  id: string;
  name: string;
  city?: string;
  distance: string;
  latitude: number;
  longitude: number;
  originLat: number;
  originLon: number;
  sourceType: "current" | "custom";
}

interface NearestCenterFoundProps {
  visible: boolean;
  nearestCenter: NearestCenter | null;
  savedLocationName: string;
  onRouteToCenter: () => void;
  onCancel: () => void;
}

export default function NearestCenterFound({
  visible,
  nearestCenter,
  savedLocationName,
  onRouteToCenter,
  onCancel,
}: NearestCenterFoundProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.nearestModalContainer,
            isDarkMode && darkStyles.cardDark,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode && darkStyles.iconWrapperDark,
              { backgroundColor: "#C44D56" },
            ]}
          >
            <Ionicons name="navigate" size={30} color="#FFF" />
          </View>
          <Text
            style={[styles.nearestTitle, isDarkMode && darkStyles.textLight]}
          >
            Nearest Center Found
          </Text>
          <Text
            style={[styles.nearestSubtitle, isDarkMode && darkStyles.textMuted]}
          >
            {nearestCenter?.sourceType === "custom"
              ? `Routing from your custom starting point "${savedLocationName || "Custom Location"}". The nearest evacuation center is:`
              : "Routing from your current GPS location. The nearest evacuation center is:"}
          </Text>

          {nearestCenter && (
            <View
              style={[
                styles.nearestCard,
                isDarkMode && darkStyles.nearestCardDark,
              ]}
            >
              <Text style={styles.nearestCardTitle}>
                {nearestCenter.name || "Unknown Center"}
              </Text>
              <Text
                style={[
                  styles.nearestCardCity,
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                {nearestCenter.city || "San Jose del Monte City"}
              </Text>
              <Text style={styles.nearestCardDistance}>
                {nearestCenter.distance} km away
              </Text>
            </View>
          )}

          <Text
            style={[styles.nearestHint, isDarkMode && darkStyles.textMuted]}
          >
            You can tap any marker on the map first to manually select a
            different destination instead.
          </Text>

          <TouchableOpacity
            style={styles.routeButton}
            onPress={onRouteToCenter}
          >
            <Ionicons
              name="navigate-outline"
              size={20}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.routeButtonText}>Route to This Center</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.cancelButton,
              isDarkMode && darkStyles.cancelButtonDark,
            ]}
            onPress={onCancel}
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  savedModalIconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: "#FFF",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -50,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 15,
  },
  nearestModalContainer: {
    width: "85%",
    backgroundColor: "#FFF",
    borderRadius: 25,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  nearestTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  nearestSubtitle: {
    textAlign: "center",
    color: "#666",
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  nearestCard: {
    width: "100%",
    backgroundColor: "#FFF0F2",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 20,
  },
  nearestCardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2E7D32",
    textAlign: "center",
    marginBottom: 5,
  },
  nearestCardCity: { fontSize: 13, color: "#666", marginBottom: 15 },
  nearestCardDistance: { fontSize: 18, fontWeight: "bold", color: "#C44D56" },
  nearestHint: {
    textAlign: "center",
    color: "#999",
    fontSize: 12,
    marginBottom: 20,
    lineHeight: 18,
  },
  routeButton: {
    flexDirection: "row",
    backgroundColor: "#C44D56",
    width: "100%",
    paddingVertical: 15,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  routeButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  cancelButton: {
    backgroundColor: "#F5F5F5",
    width: "100%",
    paddingVertical: 15,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButtonText: { color: "#666", fontSize: 16, fontWeight: "600" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { borderColor: "#1E293B", borderWidth: 4 },
  nearestCardDark: { backgroundColor: "#2A161A" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});
