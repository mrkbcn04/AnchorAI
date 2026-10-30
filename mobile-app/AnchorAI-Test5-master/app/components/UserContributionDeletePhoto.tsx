import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface UserContributionDeletePhotoProps {
  visible: boolean;
  selectedPhotos: any[];
  onConfirm: () => void;
  onCancel: () => void;
}

export default function UserContributionDeletePhoto({
  visible,
  selectedPhotos,
  onConfirm,
  onCancel,
}: UserContributionDeletePhotoProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons name="trash-outline" size={40} color="#EF4444" />
          </View>
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Delete Photos?
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            Are you sure you want to delete the following{" "}
            <Text style={{ fontWeight: "bold" }}>{selectedPhotos.length}</Text>{" "}
            photo(s)?
          </Text>

          <View
            style={[
              styles.listContainer,
              isDarkMode && darkStyles.listContainer,
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedPhotos.map((photo, index) => (
                <View
                  key={index}
                  style={[styles.listItem, isDarkMode && darkStyles.listItem]}
                >
                  <Text
                    style={[
                      styles.listText,
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    Photo {index + 1}
                  </Text>
                  <Text
                    style={[
                      styles.listSubText,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    {photo.hazardType}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButton,
              ]}
              onPress={onCancel}
            >
              <Text
                style={[
                  styles.cancelButtonText,
                  isDarkMode && darkStyles.textPrimary,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteButton} onPress={onConfirm}>
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContainer: {
    width: "80%",
    maxWidth: 320,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 16,
  },
  listContainer: {
    width: "100%",
    maxHeight: 150,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  listText: { fontSize: 14, fontWeight: "bold", color: "#374151" },
  listSubText: { fontSize: 14, color: "#6B7280" },
  buttonGroup: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButtonText: { color: "#4B5563", fontWeight: "bold" },
  deleteButton: {
    flex: 1,
    backgroundColor: "#EF4444",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  deleteButtonText: { color: "white", fontWeight: "bold" },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  listContainer: { backgroundColor: "#0F172A", borderColor: "#334155" },
  listItem: { borderBottomColor: "#334155" },
  cancelButton: { backgroundColor: "#334155" },
});
