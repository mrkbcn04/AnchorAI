import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface RoadWorksResultProps {
  visible: boolean;
  roadWorksCount: number;
  onViewOnMap: () => void;
}

export default function RoadWorksResult({
  visible,
  roadWorksCount,
  onViewOnMap,
}: RoadWorksResultProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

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
            styles.roadWorksModalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <Ionicons
            name="warning"
            size={50}
            color="#F2994A"
            style={{ marginBottom: 15 }}
          />

          <Text
            style={[
              styles.roadWorksTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Road Disruptions Detected
          </Text>

          <View
            style={[styles.roadWorksInfoBox, isDarkMode && darkStyles.infoBox]}
          >
            <Text style={styles.roadWorksNumber}>{roadWorksCount}</Text>
            <Text
              style={[
                styles.roadWorksSubtext,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Road Obstruction Found
            </Text>
          </View>

          <Text
            style={[
              styles.roadWorksDescription,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Found {roadWorksCount} road obstructions in San Jose del Monte. The
            map has been updated with their locations.
          </Text>

          <TouchableOpacity
            style={styles.viewOnMapButton}
            onPress={onViewOnMap}
          >
            <Text style={styles.viewOnMapButtonText}>View on Map</Text>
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
  roadWorksModalContainer: {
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
  roadWorksTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  roadWorksInfoBox: {
    width: "100%",
    backgroundColor: "#FFF8F0",
    paddingVertical: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 15,
  },
  roadWorksNumber: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#F2994A",
  },
  roadWorksSubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  roadWorksDescription: {
    textAlign: "center",
    color: "#555",
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  viewOnMapButton: {
    backgroundColor: "#4A90E2",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  viewOnMapButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  infoBox: { backgroundColor: "#3D2E15" },
});
