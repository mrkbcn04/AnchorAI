import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface AddItemUnitPickerProps {
  visible: boolean;
  onClose: () => void;
  units: string[];
  selectedUnit: string;
  onSelect: (unit: string) => void;
}

const AddItemUnitPicker: React.FC<AddItemUnitPickerProps> = ({
  visible,
  onClose,
  units,
  selectedUnit,
  onSelect,
}) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal transparent visible={visible} animationType="fade">
      <TouchableOpacity
        style={styles.modalOverlay}
        onPress={onClose}
        activeOpacity={1}
      >
        <View
          style={[
            styles.pickerContainer,
            isDarkMode && darkStyles.pickerContainer,
          ]}
        >
          <Text
            style={[styles.pickerTitle, isDarkMode && darkStyles.pickerTitle]}
          >
            Select Unit
          </Text>

          <FlatList
            data={units}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  isDarkMode && darkStyles.pickerItem,
                  item === selectedUnit && styles.pickerItemSelected,
                  item === selectedUnit &&
                    isDarkMode &&
                    darkStyles.pickerItemSelected,
                ]}
                onPress={() => onSelect(item)}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    isDarkMode && darkStyles.pickerItemText,
                    item === selectedUnit && {
                      color: APP_COLOR,
                      fontWeight: "bold",
                    },
                  ]}
                >
                  {item}
                </Text>
                {item === selectedUnit && (
                  <Ionicons name="checkmark" size={18} color={APP_COLOR} />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default AddItemUnitPicker;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerContainer: {
    width: "80%",
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
    maxHeight: "60%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
    textAlign: "center",
  },
  pickerItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerItemSelected: {
    backgroundColor: "#FFF5F5",
  },
  pickerItemText: {
    fontSize: 16,
    color: "#555",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  pickerContainer: { backgroundColor: "#1E293B" },
  pickerTitle: { color: "#F8FAFC" },
  pickerItem: { borderBottomColor: "#334155" },
  pickerItemSelected: { backgroundColor: "#3B1219" },
  pickerItemText: { color: "#94A3B8" },
});
