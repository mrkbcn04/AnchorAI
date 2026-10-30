import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface SavedLocationProps {
  visible: boolean;
  savedLocationName: string;
  startingAddress: string;
  onGotIt: () => void;
  onEditName: () => void;
}

export default function SavedLocation({
  visible,
  savedLocationName,
  startingAddress,
  onGotIt,
  onEditName,
}: SavedLocationProps) {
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
            styles.savedModalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode && darkStyles.iconWrapper,
            ]}
          >
            <Ionicons name="location" size={40} color="#C44D56" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Location Name Saved!
          </Text>

          <View
            style={[styles.savedModalNameBox, isDarkMode && darkStyles.nameBox]}
          >
            <Ionicons
              name="pin-outline"
              size={20}
              color="#C44D56"
              style={{ marginRight: 8 }}
            />
            <View>
              <Text
                style={[
                  styles.savedModalLabel,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                Custom Name:
              </Text>
              <Text style={styles.savedModalValue}>{savedLocationName}</Text>
            </View>
          </View>

          <View
            style={[styles.savedModalInfoBox, isDarkMode && darkStyles.infoBox]}
          >
            <View style={styles.savedModalBulletRow}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color="#5CB85C"
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.savedModalBulletText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                You can now use this custom point when generating routes.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.savedModalAddressBox,
              isDarkMode && darkStyles.addressBox,
            ]}
          >
            <Text
              style={[
                styles.savedModalAddressLabel,
                isDarkMode && darkStyles.textMuted,
              ]}
            >
              PIN ADDRESS
            </Text>
            <Text
              style={[
                styles.savedModalAddressValue,
                isDarkMode && darkStyles.textPrimary,
              ]}
              numberOfLines={2}
            >
              {startingAddress}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
            onPress={onGotIt}
          >
            <Text style={styles.gotItButtonText}>Got It</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.editNameButton,
              isDarkMode && darkStyles.cancelButton,
            ]}
            onPress={onEditName}
          >
            <Text
              style={[
                styles.editNameText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Edit Name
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
    marginBottom: 15,
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  savedModalNameBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FCECEC",
    width: "100%",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  savedModalLabel: { fontSize: 12, color: "#666", marginBottom: 2 },
  savedModalValue: { fontSize: 18, fontWeight: "bold", color: "#C44D56" },
  savedModalInfoBox: {
    width: "100%",
    backgroundColor: "#F9F9F9",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  savedModalBulletRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  savedModalBulletText: { fontSize: 13, color: "#555", flex: 1 },
  savedModalAddressBox: {
    width: "100%",
    backgroundColor: "#F4F4F4",
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  savedModalAddressLabel: {
    fontSize: 11,
    color: "#999",
    fontWeight: "bold",
    marginBottom: 4,
  },
  savedModalAddressValue: {
    fontSize: 13,
    color: "#333",
    lineHeight: 18,
  },
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 10,
  },
  gotItButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  editNameButton: {
    width: "100%",
    backgroundColor: "#F0F0F0",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  editNameText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "bold",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  textMuted: { color: "#64748B" },
  nameBox: { backgroundColor: "#3B1219" },
  infoBox: { backgroundColor: "#0F172A" },
  addressBox: { backgroundColor: "#0B1120" },
  cancelButton: { backgroundColor: "#334155" },
});
