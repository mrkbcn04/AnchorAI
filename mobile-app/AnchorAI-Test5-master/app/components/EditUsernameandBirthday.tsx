import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

// --- CONSTANTS ---
const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER_COLOR = "#E5E7EB";
const CARD_BG = "#FFFFFF";

interface EditUsernameandBirthdayProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
  isLoading: boolean;
  editField: "username" | "birthday" | null;
  tempUsername: string;
  setTempUsername: (text: string) => void;
  tempBirthday: Date;
  setTempBirthday: (date: Date) => void;
}

const EditUsernameandBirthday: React.FC<EditUsernameandBirthdayProps> = ({
  visible,
  onClose,
  onSave,
  isLoading,
  editField,
  tempUsername,
  setTempUsername,
  tempBirthday,
  setTempBirthday,
}) => {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const [showDatePicker, setShowDatePicker] = useState(false);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setTempBirthday(selectedDate);
    }
  };

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[styles.modalContent, isDarkMode && darkStyles.modalContent]}
        >
          <View style={styles.modalHeader}>
            <Text
              style={[styles.modalTitle, isDarkMode && darkStyles.textPrimary]}
            >
              {editField?.toUpperCase()}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Feather
                name="x"
                size={24}
                color={isDarkMode ? "#94A3B8" : TEXT_SECONDARY}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            {editField === "username" ? (
              <View>
                <TextInput
                  style={[styles.modalInput, isDarkMode && darkStyles.input]}
                  value={tempUsername}
                  autoCapitalize="none"
                  onChangeText={(text) => setTempUsername(text.slice(0, 10))}
                  placeholder="Enter username"
                  placeholderTextColor={isDarkMode ? "#64748B" : TEXT_SECONDARY}
                  maxLength={10}
                />
                <Text
                  style={{
                    textAlign: "right",
                    marginTop: 5,
                    fontSize: 12,
                    color:
                      tempUsername.length === 10
                        ? "#EF4444"
                        : isDarkMode
                          ? "#94A3B8"
                          : TEXT_SECONDARY,
                  }}
                >
                  {tempUsername.length}/10
                </Text>
              </View>
            ) : editField === "birthday" ? (
              <TouchableOpacity
                style={[
                  styles.datePickerTrigger,
                  isDarkMode && darkStyles.input,
                ]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text
                  style={[
                    styles.dateText,
                    isDarkMode && darkStyles.textPrimary,
                  ]}
                >
                  {formatDate(tempBirthday)}
                </Text>
                <Feather
                  name="calendar"
                  size={20}
                  color={isDarkMode ? "#94A3B8" : TEXT_SECONDARY}
                />
              </TouchableOpacity>
            ) : null}

            {showDatePicker && (
              <DateTimePicker
                value={tempBirthday}
                mode="date"
                display="default"
                onChange={handleDateChange}
                themeVariant={isDarkMode ? "dark" : "light"}
              />
            )}
          </View>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButton,
              ]}
              onPress={onClose}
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
            <TouchableOpacity
              style={styles.saveButton}
              onPress={onSave}
              disabled={isLoading}
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default EditUsernameandBirthday;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    width: "100%",
    maxWidth: 400,
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: TEXT_PRIMARY },
  modalBody: { marginBottom: 24 },
  modalInput: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    padding: 12,
    color: TEXT_PRIMARY,
  },
  datePickerTrigger: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    padding: 12,
  },
  dateText: { fontSize: 16 },
  modalFooter: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
  cancelButton: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  cancelButtonText: { color: TEXT_SECONDARY },
  saveButton: {
    backgroundColor: APP_COLOR,
    padding: 12,
    borderRadius: 10,
    minWidth: 80,
    alignItems: "center",
  },
  saveButtonText: { color: "white", fontWeight: "600" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    color: "#F8FAFC",
  },
  cancelButton: { borderColor: "#334155", backgroundColor: "#334155" },
});
