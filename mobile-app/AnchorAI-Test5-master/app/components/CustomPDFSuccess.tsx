import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface CustomPDFSuccessProps {
  visible: boolean;
  onOpenPdf: () => void;
  onDone: () => void;
}

export default function CustomPDFSuccess({
  visible,
  onOpenPdf,
  onDone,
}: CustomPDFSuccessProps) {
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
            <Ionicons name="checkmark" size={35} color="#FFF" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            PDF Saved!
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
            Your evacuation guide has been saved successfully to your folder.
          </Text>

          <TouchableOpacity
            style={[
              styles.gotItButton,
              { backgroundColor: "#5CB85C", marginBottom: 10 },
            ]}
            onPress={onOpenPdf}
          >
            <Ionicons
              name="document-text"
              size={20}
              color="#FFF"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.gotItButtonText}>Open PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.editNameButton,
              isDarkMode && darkStyles.cancelButton,
            ]}
            onPress={onDone}
          >
            <Text
              style={[
                styles.editNameText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Done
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
    backgroundColor: "#5CB85C",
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
  iconWrapper: { backgroundColor: "#065F46" }, // Deep green for dark mode
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  cancelButton: { backgroundColor: "#334155" },
});
