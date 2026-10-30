import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";

interface FullAssessmentDetailSelectProps {
  visible: boolean;
  onClose: () => void;
  photos: any[];
  selectedPhotoIndex: number | null;
  onSelectPhoto: (index: number) => void;
  roomTypeLabels?: Record<string, string>;
}

export default function FullAssessmentDetailSelect({
  visible,
  onClose,
  photos,
  selectedPhotoIndex,
  onSelectPhoto,
  roomTypeLabels = {},
}: FullAssessmentDetailSelectProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
              Select Photo
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons
                name="close"
                size={24}
                color={isDarkMode ? "#94A3B8" : "#6B7280"}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {photos.map((photo, index) => {
              const isSelected = selectedPhotoIndex === index;
              const roomKey = `${photo.metadata?.floor}-${photo.metadata?.roomNumber}`;
              const roomLabel = roomTypeLabels[roomKey];
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.photoItem,
                    isDarkMode && darkStyles.photoItemDark,
                    isSelected && styles.photoItemActive,
                    isSelected && isDarkMode && darkStyles.photoItemActiveDark,
                  ]}
                  onPress={() => {
                    onSelectPhoto(index);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.textContainer}>
                    <Text
                      style={[
                        styles.photoTitle,
                        isDarkMode && darkStyles.textLight,
                        isSelected && { color: APP_COLOR },
                      ]}
                    >
                      Photo #{index + 1}
                    </Text>
                    <Text
                      style={[
                        styles.photoSub,
                        isDarkMode && darkStyles.textMuted,
                      ]}
                    >
                      Floor {photo.metadata?.floor || "?"}, Room{" "}
                      {photo.metadata?.roomNumber || "?"}
                      {roomLabel ? ` (${roomLabel})` : ""} •{" "}
                      {photo.metadata?.structurePart || "Unknown"}
                    </Text>
                  </View>
                  <Ionicons
                    name={isSelected ? "radio-button-on" : "radio-button-off"}
                    size={24}
                    color={
                      isSelected
                        ? APP_COLOR
                        : isDarkMode
                          ? "#475569"
                          : "#D1D5DB"
                    }
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    minHeight: "50%",
    paddingTop: 20,
    paddingBottom: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  photoItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  photoItemActive: {
    borderColor: "#FECDD3",
    backgroundColor: "#FFF1F2",
  },
  textContainer: {
    flex: 1,
  },
  photoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 4,
  },
  photoSub: {
    fontSize: 13,
    color: "#6B7280",
  },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  photoItemDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  photoItemActiveDark: { backgroundColor: "#3F1D24", borderColor: "#DF475A" },
});
