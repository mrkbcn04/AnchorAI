import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface RouteSavedProps {
  visible: boolean;
  lastSavedRouteName: string;
  onDownloadPdf: () => void;
  onViewSaved: () => void;
  onClose: () => void;
}

export default function RouteSaved({
  visible,
  lastSavedRouteName,
  onDownloadPdf,
  onViewSaved,
  onClose,
}: RouteSavedProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.savedModalContainer,
            { paddingTop: 20 },
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              {
                backgroundColor: isDarkMode ? "#064E3B" : "#5CB85C",
                marginTop: 0,
                marginBottom: 18,
              },
            ]}
          >
            <Ionicons name="bookmark" size={30} color="#FFF" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
              { marginBottom: 8 },
            ]}
          >
            Route Saved!
          </Text>
          <Text
            style={[
              {
                textAlign: "center",
                color: "#666",
                fontSize: 14,
                lineHeight: 20,
                marginBottom: 24,
              },
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            "
            <Text
              style={[
                { fontWeight: "bold", color: "#333" },
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              {lastSavedRouteName}
            </Text>
            " has been added to your saved routes.
          </Text>

          <TouchableOpacity
            style={[
              styles.gotItButton,
              { backgroundColor: "#5CB85C", marginBottom: 10 },
            ]}
            onPress={onDownloadPdf}
          >
            <Ionicons
              name="download-outline"
              size={20}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.gotItButtonText}>Download as PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.gotItButton,
              {
                backgroundColor: "transparent",
                borderWidth: 1,
                borderColor: isDarkMode ? "#334155" : "#ddd",
                marginBottom: 10,
              },
            ]}
            onPress={onViewSaved}
          >
            <Text
              style={{
                color: isDarkMode ? "#F8FAFC" : "#333",
                fontSize: 16,
                fontWeight: "bold",
              }}
            >
              View Saved Routes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ paddingVertical: 10, alignItems: "center", width: "100%" }}
            onPress={onClose}
          >
            <Text
              style={{
                fontSize: 15,
                color: isDarkMode ? "#94A3B8" : "#999",
                fontWeight: "500",
              }}
            >
              Close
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
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  gotItButton: {
    flexDirection: "row",
    backgroundColor: "#5CB85C",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
