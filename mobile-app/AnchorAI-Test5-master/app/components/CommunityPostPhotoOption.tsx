import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
// Ensure this path matches where your ThemeContext actually is located
import { useTheme } from "../../context/ThemeContext";

interface CommunityPostPhotoOptionProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectGallery: () => void;
}

export default function CommunityPostPhotoOption({
  visible,
  onClose,
  onSelectCamera,
  onSelectGallery,
}: CommunityPostPhotoOptionProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
              Add Photo
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons
                name="close"
                size={24}
                color={isDarkMode ? "#94A3B8" : "#64748B"}
              />
            </TouchableOpacity>
          </View>

          {/* Camera Option */}
          <TouchableOpacity
            style={[styles.optionRow, isDarkMode && darkStyles.optionRowBorder]}
            onPress={onSelectCamera}
            activeOpacity={0.7}
          >
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <Ionicons name="camera-outline" size={24} color="#C53646" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.optionText, isDarkMode && darkStyles.textLight]}
              >
                Take a Photo
              </Text>
              <Text
                style={[
                  styles.optionSubtext,
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                Use your camera to take a new picture
              </Text>
            </View>
          </TouchableOpacity>

          {/* Gallery Option */}
          <TouchableOpacity
            style={styles.optionRow}
            onPress={onSelectGallery}
            activeOpacity={0.7}
          >
            <View
              style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
            >
              <Ionicons name="images-outline" size={24} color="#C53646" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.optionText, isDarkMode && darkStyles.textLight]}
              >
                Choose from Gallery
              </Text>
              <Text
                style={[
                  styles.optionSubtext,
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                Select up to 5 photos from your device
              </Text>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0F172A",
  },
  closeBtn: {
    padding: 4,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFF0F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  optionText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1E293B",
  },
  optionSubtext: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
});

const darkStyles = StyleSheet.create({
  modalContainer: {
    backgroundColor: "#1E293B", // Matches your dark mode cards
    borderWidth: 1,
    borderColor: "#334155",
  },
  textLight: {
    color: "#F8FAFC",
  },
  textMuted: {
    color: "#94A3B8",
  },
  optionRowBorder: {
    borderBottomColor: "#334155",
  },
  iconWrapper: {
    backgroundColor: "#2A161A", // Dark mode accent wrap
  },
});
