import { Ionicons } from "@expo/vector-icons";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface ReplaceCustomLocationProps {
  visible: boolean;
  onReplace: () => void;
  onCancel: () => void;
}

export default function ReplaceCustomLocation({
  visible,
  onReplace,
  onCancel,
}: ReplaceCustomLocationProps) {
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
              { backgroundColor: isDarkMode ? "#3D2E15" : "#FFF3E0" },
            ]}
          >
            <Ionicons name="warning" size={35} color="#D97A35" />
          </View>
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Replace Location?
          </Text>
          <Text
            style={[
              styles.confirmEditDescription,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Creating a new pin will clear your current route and remove all
            turn-by-turn directions. Do you want to continue?
          </Text>

          <View
            style={[
              styles.replaceWarningList,
              isDarkMode && darkStyles.warningBox,
            ]}
          >
            {[
              { text: "Current route will be deleted", bad: true },
              { text: "Directions will be cleared", bad: true },
            ].map((item, index) => (
              <View key={index} style={styles.replaceWarningRow}>
                <Ionicons
                  name="close-circle"
                  size={16}
                  color="#E14C5F"
                  style={{ marginRight: 8, marginTop: 1 }}
                />
                <Text
                  style={[
                    styles.replaceWarningText,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  {item.text}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#E14C5F" }]}
            onPress={onReplace}
          >
            <Ionicons
              name="pin"
              size={20}
              color="#FFF"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.gotItButtonText}>Yes, Replace</Text>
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
    textAlign: "center",
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  confirmEditDescription: {
    textAlign: "center",
    color: "#666",
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  replaceWarningList: {
    backgroundColor: "#FFF8F0",
    borderRadius: 10,
    padding: 14,
    width: "100%",
    marginBottom: 20,
    marginTop: 4,
  },
  replaceWarningRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  replaceWarningText: {
    fontSize: 13,
    color: "#444",
    flex: 1,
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

const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  warningBox: { backgroundColor: "#3D2E15" },
  cancelButton: { backgroundColor: "#334155" },
});
