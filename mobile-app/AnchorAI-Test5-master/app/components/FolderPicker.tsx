import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface FolderPickerProps {
  visible: boolean;
  onChooseFolder: () => void;
  onSkip: () => void;
}

export default function FolderPicker({
  visible,
  onChooseFolder,
  onSkip,
}: FolderPickerProps) {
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
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
            ]}
          >
            <Ionicons name="folder" size={35} color="#C44D56" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Set Your Default Save Folder
          </Text>
          <Text
            style={[
              {
                fontSize: 13,
                color: "#666",
                textAlign: "center",
                lineHeight: 20,
                marginBottom: 16,
              },
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            To keep all your evacuation guides in one place, please select or
            create a folder named{" "}
            <Text style={{ color: "#C44D56", fontWeight: "700" }}>
              "AnchorAI"
            </Text>{" "}
            inside your{" "}
            <Text
              style={{
                fontWeight: "700",
                color: isDarkMode ? "#F8FAFC" : "#000",
              }}
            >
              Downloads
            </Text>{" "}
            folder on the next screen.
          </Text>

          <View
            style={[
              {
                backgroundColor: "#FFF0F0",
                borderRadius: 10,
                padding: 14,
                width: "100%",
                marginBottom: 14,
              },
              isDarkMode && darkStyles.warningBox,
            ]}
          >
            {[
              "This folder will be your default save location",
              "All future PDFs will save here automatically",
              "You won't be asked again after this",
            ].map((t, i) => (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  marginBottom: i < 2 ? 8 : 0,
                }}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color="#5CB85C"
                  style={{ marginRight: 8, marginTop: 1 }}
                />
                <Text
                  style={[
                    { fontSize: 12, color: "#444", flex: 1 },
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  {t}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={[
              {
                flexDirection: "row",
                alignItems: "flex-start",
                backgroundColor: "#EAF2FF",
                borderRadius: 8,
                padding: 10,
                width: "100%",
                marginBottom: 20,
              },
              isDarkMode && darkStyles.infoBox,
            ]}
          >
            <Ionicons
              name="information-circle"
              size={16}
              color="#4A90E2"
              style={{ marginRight: 8, marginTop: 1 }}
            />
            <Text
              style={[
                { fontSize: 12, color: "#3a6ea8", flex: 1 },
                isDarkMode && darkStyles.infoText,
              ]}
            >
              Tap <Text style={{ fontWeight: "700" }}>New Folder</Text> in the
              picker, name it{" "}
              <Text style={{ fontWeight: "700" }}>AnchorAI</Text>, then select
              it
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
            onPress={onChooseFolder}
          >
            <Ionicons
              name="folder-open-outline"
              size={20}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.gotItButtonText}>Choose Folder</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.editNameButton, { marginTop: 8 }]}
            onPress={onSkip}
          >
            <Text
              style={[
                styles.editNameText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Skip for Now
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
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  warningBox: { backgroundColor: "#3B1219" }, // Dark red variant
  infoBox: { backgroundColor: "#1E3A8A" }, // Dark blue variant
  infoText: { color: "#BFDBFE" }, // Lighter blue for readability against dark blue
});
