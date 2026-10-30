import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface SavedResultsMenuProps {
  visible: boolean;
  onClose: () => void;
  onSelectItems: () => void;
}

const SavedResultsMenu: React.FC<SavedResultsMenuProps> = ({
  visible,
  onClose,
  onSelectItems,
}) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View
          style={[styles.menuDropdown, isDarkMode && darkStyles.menuDropdown]}
        >
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              onSelectItems();
              onClose();
            }}
          >
            <Text
              style={[styles.menuText, isDarkMode && darkStyles.textPrimary]}
            >
              Select Items{" "}
            </Text>
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color={APP_COLOR}
            />
          </TouchableOpacity>

          <View
            style={[styles.menuDivider, isDarkMode && darkStyles.menuDivider]}
          />

          <TouchableOpacity style={styles.menuItem}>
            <Text
              style={[styles.menuText, isDarkMode && darkStyles.textPrimary]}
            >
              Page Info{" "}
            </Text>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={isDarkMode ? "#94A3B8" : "#555"}
            />
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
};

export default SavedResultsMenu;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
  },
  menuDropdown: {
    position: "absolute",
    top: 60,
    right: 20,
    backgroundColor: "white",
    borderRadius: 8,
    paddingVertical: 5,
    width: 150,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  menuText: {
    fontSize: 15,
    color: "#333",
    fontWeight: "500",
  },
  menuDivider: {
    height: 1,
    backgroundColor: "#EEE",
    marginHorizontal: 10,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  menuDropdown: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  menuDivider: { backgroundColor: "#334155" },
});
