<></>;
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface CommunityRemoveSavedPostProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function CommunityRemoveSavedPost({
  visible,
  onClose,
  onConfirm,
}: CommunityRemoveSavedPostProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
          >
            <Ionicons name="trash-outline" size={32} color="#EF4444" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            Remove Saved Post?
          </Text>

          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            Are you sure you want to remove this post from your saved list? You
            can always save it again later.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.cancelBtn, isDarkMode && darkStyles.cancelBtn]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  isDarkMode && darkStyles.textLight,
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.removeBtn}
              onPress={onConfirm}
              activeOpacity={0.7}
            >
              <Text style={styles.removeBtnText}>Remove</Text>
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
    paddingHorizontal: 24,
  },
  modalContainer: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  iconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#334155",
  },
  removeBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
  },
  removeBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: {
    backgroundColor: "#1E293B",
  },
  iconWrapper: {
    backgroundColor: "#3F1D24", // Dark mode subtle red tint
  },
  cancelBtn: {
    backgroundColor: "#334155",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
});
