import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface RouteSummary {
  distanceKm: string;
  durationMin?: string; // Made optional since we are calculating times dynamically
  fromLabel: string;
  toLabel: string;
}

interface RouteGeneratedProps {
  visible: boolean;
  routeSummary: RouteSummary | null;
  onClose: () => void;
}

export default function RouteGenerated({
  visible,
  routeSummary,
  onClose,
}: RouteGeneratedProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  // 3. CALCULATE TRAVEL TIMES BASED ON KILOMETERS
  let walkingTime = 0;
  let drivingTime = 0;

  if (routeSummary?.distanceKm) {
    // Extract numerical value from the distance string
    const distanceNum =
      parseFloat(routeSummary.distanceKm.replace(/[^\d.-]/g, "")) || 0;

    // Formula: Time = (Distance / Speed) * 60
    walkingTime = Math.ceil((distanceNum / 5) * 60); // 5 km/h walking speed
    drivingTime = Math.ceil((distanceNum / 40) * 60); // 40 km/h driving speed
  }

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
            styles.savedModalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              { backgroundColor: isDarkMode ? "#064E3B" : "#5CB85C" },
            ]}
          >
            <Ionicons name="navigate" size={30} color="#FFF" />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
              { marginBottom: 16 },
            ]}
          >
            Route Generated
          </Text>

          {routeSummary && (
            <View
              style={[
                {
                  width: "100%",
                  backgroundColor: "#F4F9F4",
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 20,
                },
                isDarkMode && darkStyles.successBox,
              ]}
            >
              <View style={{ flexDirection: "row", marginBottom: 10 }}>
                <Ionicons name="location" size={20} color="#5CB85C" />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text
                    style={[
                      { fontSize: 12, color: "#888" },
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    From
                  </Text>
                  <Text
                    style={[
                      { fontSize: 14, fontWeight: "600", color: "#333" },
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {routeSummary.fromLabel}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: "row", marginBottom: 16 }}>
                <Ionicons name="flag" size={20} color="#E14C5F" />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text
                    style={[
                      { fontSize: 12, color: "#888" },
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    To
                  </Text>
                  <Text
                    style={[
                      { fontSize: 14, fontWeight: "600", color: "#333" },
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {routeSummary.toLabel}
                  </Text>
                </View>
              </View>

              {/* THREE-COLUMN STATS LAYOUT */}
              <View
                style={{
                  flexDirection: "row",
                  borderTopWidth: 1,
                  borderColor: isDarkMode ? "#065F46" : "#E2EFE2",
                  paddingTop: 12,
                  justifyContent: "space-between",
                }}
              >
                {/* WALKING MODE */}
                <View style={{ alignItems: "center", flex: 1 }}>
                  <Ionicons
                    name="walk"
                    size={22}
                    color={isDarkMode ? "#94A3B8" : "#666"}
                    style={{ marginBottom: 4 }}
                  />
                  <Text
                    style={[
                      { fontSize: 16, fontWeight: "bold", color: "#333" },
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {walkingTime}
                  </Text>
                  <Text
                    style={[
                      { fontSize: 12, color: "#666", paddingBottom: 2 }, // <-- Add paddingBottom
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    min
                  </Text>
                </View>

                <View
                  style={{
                    width: 1,
                    backgroundColor: isDarkMode ? "#065F46" : "#E2EFE2",
                    height: "100%",
                  }}
                />

                {/* DRIVING MODE */}
                <View style={{ alignItems: "center", flex: 1 }}>
                  <Ionicons
                    name="car"
                    size={22}
                    color={isDarkMode ? "#94A3B8" : "#666"}
                    style={{ marginBottom: 4 }}
                  />
                  <Text
                    style={[
                      { fontSize: 16, fontWeight: "bold", color: "#333" },
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {drivingTime}
                  </Text>
                  <Text
                    style={[
                      { fontSize: 12, color: "#666", paddingBottom: 2 }, // <-- Add paddingBottom
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    min
                  </Text>
                </View>
                <View
                  style={{
                    width: 1,
                    backgroundColor: isDarkMode ? "#065F46" : "#E2EFE2",
                    height: "100%",
                  }}
                />

                {/* DISTANCE */}
                <View style={{ alignItems: "center", flex: 1 }}>
                  <Ionicons
                    name="location-outline"
                    size={22}
                    color={isDarkMode ? "#94A3B8" : "#666"}
                    style={{ marginBottom: 4 }}
                  />
                  <Text
                    style={[
                      { fontSize: 16, fontWeight: "bold", color: "#333" },
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {routeSummary.distanceKm}
                  </Text>
                  <Text
                    style={[
                      { fontSize: 12, color: "#666" },
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    (distance)
                  </Text>
                </View>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#5CB85C" }]}
            onPress={onClose}
          >
            <Text style={styles.gotItButtonText}>Got It</Text>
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
  savedModalContainer: {
    width: "85%",
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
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
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  gotItButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  successBox: { backgroundColor: "#022C22" },
});
