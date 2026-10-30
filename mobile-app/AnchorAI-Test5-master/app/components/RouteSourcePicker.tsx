import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface RouteSourcePickerProps {
  visible: boolean;
  savedLocationName: string;
  startingAddress: string;
  onCurrentLocation: () => void;
  onCustomLocation: () => void;
  onCancel: () => void;
}

export default function RouteSourcePicker({
  visible,
  savedLocationName,
  startingAddress,
  onCurrentLocation,
  onCustomLocation,
  onCancel,
}: RouteSourcePickerProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade" // Changed from "slide" to "fade"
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
              { backgroundColor: isDarkMode ? "#1E3A8A" : "#4A90E2" },
            ]}
          >
            <Ionicons name="navigate" size={30} color="#FFF" />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Choose Starting Point
          </Text>

          <Text
            style={[
              {
                textAlign: "center",
                color: "#666",
                fontSize: 14,
                marginBottom: 24,
                lineHeight: 20,
              },
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Where do you want to start your route?
          </Text>

          <TouchableOpacity
            style={[styles.optionCard, isDarkMode && darkStyles.optionCard]}
            onPress={onCurrentLocation}
          >
            <View style={styles.optionIconContainer}>
              <Ionicons name="location" size={24} color="#4A90E2" />
            </View>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text
                style={[
                  styles.optionTitle,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Use Current Location
              </Text>
              {/* <Text
                style={[
                  styles.optionDesc,
                  isDarkMode && darkStyles.textSecondary,
                ]}
                numberOfLines={1}
              >
                {startingAddress}
              </Text> */}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#4A90E2" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionCard, isDarkMode && darkStyles.optionCard]}
            onPress={onCustomLocation}
          >
            <View
              style={[
                styles.optionIconContainer,
                { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
              ]}
            >
              <Ionicons name="pin" size={24} color="#C44D56" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.optionTitle,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                From Custom Location
              </Text>
              {/* <Text
                style={[
                  styles.optionDesc,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              ></Text> */}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#C44D56" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cancelButton, isDarkMode && darkStyles.cancelButton]}
            onPress={onCancel}
          >
            <Text
              style={[
                styles.cancelButtonText,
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
    marginBottom: 10,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    padding: 15,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    borderRadius: 14,
    marginBottom: 12,
    backgroundColor: "#FAFAFA",
  },
  optionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EAF2FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 12,
    color: "#888",
  },
  cancelButton: {
    width: "100%",
    paddingVertical: 14,
    backgroundColor: "#F0F0F0",
    borderRadius: 10,
    alignItems: "center",
    marginTop: 5,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#555",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  optionCard: { backgroundColor: "#0F172A", borderColor: "#334155" },
  cancelButton: { backgroundColor: "#334155" },
});
