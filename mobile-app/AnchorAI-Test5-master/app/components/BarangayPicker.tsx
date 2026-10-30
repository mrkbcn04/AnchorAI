import React, { useState, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface BarangayPickerProps {
  visible: boolean;
  onClose: () => void;
  barangays: string[];
  selectedBarangay: string | null;
  onSelect: (barangay: string) => void;
}

const BarangayPicker: React.FC<BarangayPickerProps> = ({
  visible,
  onClose,
  barangays,
  selectedBarangay,
  onSelect,
}) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  // 3. SEARCH STATE
  const [searchQuery, setSearchQuery] = useState("");

  // 4. FILTER BARANGAYS BASED ON SEARCH QUERY
  const filteredBarangays = useMemo(() => {
    if (!searchQuery.trim()) {
      return barangays;
    }
    const lowerCaseQuery = searchQuery.toLowerCase();
    return barangays.filter((barangay) =>
      barangay.toLowerCase().includes(lowerCaseQuery),
    );
  }, [barangays, searchQuery]);

  // Handle closing the modal and resetting the search query
  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  return (
    <Modal transparent visible={visible} animationType="fade">
      <TouchableOpacity
        style={styles.modalOverlay}
        onPress={handleClose}
        activeOpacity={1}
      >
        <View
          style={[
            styles.pickerContainer,
            isDarkMode && darkStyles.pickerContainer,
          ]}
        >
          <View style={styles.headerContainer}>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={isDarkMode ? "#F8FAFC" : "#333"}
              />
            </TouchableOpacity>
            <Text
              style={[styles.pickerTitle, isDarkMode && darkStyles.textPrimary]}
            >
              Select Barangay
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {/* 5. SEARCH INPUT */}
          <View
            style={[
              styles.searchInputContainer,
              isDarkMode && darkStyles.searchInputContainer,
            ]}
          >
            <Ionicons
              name="search"
              size={20}
              color={isDarkMode ? "#9CA3AF" : "#6B7280"}
              style={styles.searchIcon}
            />
            <TextInput
              style={[
                styles.searchInput,
                isDarkMode && darkStyles.searchInputText,
              ]}
              placeholder="Search barangay..."
              placeholderTextColor={isDarkMode ? "#9CA3AF" : "#6B7280"}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={isDarkMode ? "#9CA3AF" : "#6B7280"}
                />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filteredBarangays}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled" // Allow taps while keyboard is open
            ListEmptyComponent={
              <Text
                style={[
                  styles.emptyText,
                  isDarkMode && darkStyles.textSecondary,
                ]}
              >
                No barangays found.
              </Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  isDarkMode && darkStyles.pickerItem,
                  item === selectedBarangay && styles.pickerItemSelected,
                  item === selectedBarangay &&
                    isDarkMode &&
                    darkStyles.pickerItemSelected,
                ]}
                onPress={() => {
                  onSelect(item);
                  setSearchQuery(""); // Reset search after selection
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    isDarkMode && darkStyles.textSecondary,
                    item === selectedBarangay && {
                      color: APP_COLOR,
                      fontWeight: "bold",
                    },
                  ]}
                >
                  {item}
                </Text>
                {item === selectedBarangay && (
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

export default BarangayPicker;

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
    maxHeight: "70%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  pickerTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    height: "100%",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 16,
    color: "#6B7280",
  },
  pickerItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerItemSelected: { backgroundColor: "#FFF5F5" },
  pickerItemText: { fontSize: 16, color: "#555", flex: 1 },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  pickerContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  searchInputContainer: { backgroundColor: "#334155" },
  searchInputText: { color: "#F8FAFC" },
  pickerItem: { borderBottomColor: "#334155" },
  pickerItemSelected: { backgroundColor: "#3B1219" },
});
