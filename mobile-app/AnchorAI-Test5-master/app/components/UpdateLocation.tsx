import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface UpdateLocationProps {
  visible: boolean;
  customNameInput: string;
  startingAddress: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function UpdateLocation({
  visible,
  customNameInput,
  startingAddress,
  onConfirm,
  onCancel,
}: UpdateLocationProps) {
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
            Update Location Name?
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
                New Name:
              </Text>
              <Text style={styles.savedModalValue}>{customNameInput}</Text>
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
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              LOCATION ADDRESS:
            </Text>
            <Text
              style={[
                styles.savedModalAddressText,
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              {startingAddress}
            </Text>
          </View>

          <TouchableOpacity style={styles.gotItButton} onPress={onConfirm}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#FFF"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.gotItButtonText}>Yes, Update Name</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.editNameButton,
              isDarkMode && darkStyles.cancelButton,
            ]}
            onPress={onCancel}
          >
            <Text
              style={[
                styles.editNameText,
                isDarkMode && darkStyles.textSecondary,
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
    marginBottom: 5,
  },
  savedModalAddressText: { fontSize: 14, color: "#444" },
  gotItButton: {
    flexDirection: "row",
    backgroundColor: "#5CB85C",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  editNameButton: { width: "100%", paddingVertical: 10, alignItems: "center" },
  editNameText: { color: "#555", fontSize: 15, fontWeight: "600" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  nameBox: { backgroundColor: "#3B1219" },
  addressBox: { backgroundColor: "#0F172A" },
  cancelButton: { backgroundColor: "#334155" },
});
