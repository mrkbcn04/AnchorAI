import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // Ensure this path matches your structure

interface Props {
  visible: boolean;
  count: number;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function ConfirmDeleteResults({
  visible,
  count,
  onCancel,
  onConfirm,
}: Props) {
  const { isDarkMode } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <Ionicons name="warning" size={40} color="#EF4444" />

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Move to Trash
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            Are you sure you want to move {count} selected result to trash
            {count !== 1 ? "s" : ""}? It will be deleted after 30 days.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.cancelBtn, isDarkMode && darkStyles.cancelBtnDark]}
              onPress={onCancel}
            >
              <Text
                style={[
                  styles.cancelText,
                  isDarkMode && darkStyles.cancelTextDark,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm}>
              <Text style={styles.confirmText}>Delete</Text>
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
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "80%",
    backgroundColor: "white",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 10,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    padding: 10,
    alignItems: "center",
    backgroundColor: "#E5E7EB",
    borderRadius: 8,
    marginRight: 10,
  },
  cancelText: {
    color: "#374151",
    fontWeight: "bold",
  },
  confirmBtn: {
    flex: 1,
    padding: 10,
    alignItems: "center",
    backgroundColor: "#EF4444",
    borderRadius: 8,
  },
  confirmText: {
    color: "white",
    fontWeight: "bold",
  },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: {
    backgroundColor: "#1E293B",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
  cancelBtnDark: {
    backgroundColor: "#334155",
  },
  cancelTextDark: {
    color: "#F8FAFC",
  },
});
