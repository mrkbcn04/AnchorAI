import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

// Types
type HazardType = "Structural" | "Fire/Electrical";
type StructureType = "Post" | "Beam" | "Ceiling" | "Floor" | "Wall" | "Default";

export interface ContributionPhoto {
  uri: string;
  hazardType: HazardType;
  structureType?: StructureType;
}

interface UserContributionRecapProps {
  visible: boolean;
  photos: ContributionPhoto[];
  onClose: () => void;
  onSubmit: () => void;
}

export default function UserContributionRecap({
  visible,
  photos,
  onClose,
  onSubmit,
}: UserContributionRecapProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  if (!visible) return null;

  const totalPhotos = photos.length;
  const fireElecPhotos = photos.filter(
    (p) => p.hazardType === "Fire/Electrical",
  ).length;
  const structuralPhotos = photos.filter((p) => p.hazardType === "Structural");

  const structureCounts: Record<string, number> = {};
  structuralPhotos.forEach((p) => {
    const st = p.structureType || "None";
    structureCounts[st] = (structureCounts[st] || 0) + 1;
  });

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Contribution Recap
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            Review your captured photos before submitting.
          </Text>

          <View
            style={[
              styles.summaryContainer,
              isDarkMode && darkStyles.summaryContainer,
            ]}
          >
            <View style={styles.summaryRow}>
              <Text
                style={[
                  styles.summaryLabelBold,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Total Captured:
              </Text>
              <Text style={styles.summaryValueBold}>{totalPhotos} / 50</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text
                style={[
                  styles.summaryLabel,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Fire/Electrical:
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {fireElecPhotos}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text
                style={[
                  styles.summaryLabel,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Structural:
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                {structuralPhotos.length}
              </Text>
            </View>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButton,
              ]}
              onPress={onClose}
            >
              <Text
                style={[
                  styles.cancelButtonText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Back
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitButton} onPress={onSubmit}>
              <Ionicons
                name="cloud-upload-outline"
                size={18}
                color="white"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.submitButtonText}>Submit</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    zIndex: 1000,
  },
  modalContainer: {
    width: "85%",
    maxWidth: 360,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
    marginBottom: 50,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 20,
  },
  summaryContainer: {
    width: "100%",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  summaryLabelBold: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#374151",
  },
  summaryValueBold: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#DF475A",
  },
  summaryLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4B5563",
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4B5563",
  },
  structuralContainer: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  subList: {
    paddingLeft: 12,
    marginTop: 4,
  },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  subLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  subValue: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "bold",
  },
  buttonGroup: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButtonText: { color: "#4B5563", fontWeight: "bold" },
  submitButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#DF475A",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonText: { color: "white", fontWeight: "bold" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  summaryContainer: { backgroundColor: "#0F172A", borderColor: "#334155" },
  structuralContainer: { borderTopColor: "#334155" },
  cancelButton: { backgroundColor: "#334155" },
});
