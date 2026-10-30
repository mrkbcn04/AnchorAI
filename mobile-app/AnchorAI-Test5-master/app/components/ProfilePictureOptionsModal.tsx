import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER_COLOR = "#E5E7EB";

interface ProfilePictureOptionsModalProps {
  visible: boolean;
  onClose: () => void;
  onTakePhoto: () => void;
  onPickImage: () => void;
}

const ProfilePictureOptionsModal: React.FC<ProfilePictureOptionsModalProps> = ({
  visible,
  onClose,
  onTakePhoto,
  onPickImage,
}) => {
  const { isDarkMode } = useTheme(); // ✅ Added hook

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            isDarkMode && darkStyles.modalContentDark,
          ]}
        >
          <View style={styles.headerContainer}>
            <View
              style={[
                styles.iconCircle,
                isDarkMode && darkStyles.iconCircleDark,
              ]}
            >
              <Ionicons name="camera-outline" size={28} color={APP_COLOR} />
            </View>
            <Text
              style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}
            >
              Update Profile Picture
            </Text>
            <Text
              style={[styles.modalSubtitle, isDarkMode && darkStyles.textMuted]}
            >
              Choose an option to update your photo.
            </Text>
          </View>

          <View
            style={[
              styles.optionsContainer,
              isDarkMode && darkStyles.optionsContainerDark,
            ]}
          >
            <TouchableOpacity
              style={[
                styles.optionButton,
                isDarkMode && darkStyles.optionButtonDark,
              ]}
              onPress={onTakePhoto}
            >
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: isDarkMode ? "#3F1D24" : "#FFF0F1" },
                ]}
              >
                <Ionicons name="camera" size={22} color={APP_COLOR} />
              </View>
              <Text
                style={[styles.optionText, isDarkMode && darkStyles.textLight]}
              >
                Take Photo
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isDarkMode ? "#475569" : "#D1D5DB"}
              />
            </TouchableOpacity>

            <View
              style={[styles.divider, isDarkMode && darkStyles.dividerDark]}
            />

            <TouchableOpacity
              style={[
                styles.optionButton,
                isDarkMode && darkStyles.optionButtonDark,
              ]}
              onPress={onPickImage}
            >
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: isDarkMode ? "#1E293B" : "#F3F4F6" },
                ]}
              >
                <Ionicons
                  name="image"
                  size={22}
                  color={isDarkMode ? "#94A3B8" : "#4B5563"}
                />
              </View>
              <Text
                style={[styles.optionText, isDarkMode && darkStyles.textLight]}
              >
                Choose from Gallery
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isDarkMode ? "#475569" : "#D1D5DB"}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.cancelButton,
              isDarkMode && darkStyles.cancelButtonDark,
            ]}
            onPress={onClose}
          >
            <Text
              style={[
                styles.cancelButtonText,
                isDarkMode && darkStyles.textLight,
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFF0F1",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
    marginBottom: 6,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    textAlign: "center",
  },
  optionsContainer: {
    width: "100%",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 16,
    backgroundColor: "#FAFAFA",
    marginBottom: 20,
    overflow: "hidden",
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "white",
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },
  divider: {
    height: 1,
    backgroundColor: BORDER_COLOR,
    marginLeft: 72,
  },
  cancelButton: {
    width: "100%",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: TEXT_PRIMARY,
  },
});

const darkStyles = StyleSheet.create({
  modalContentDark: { backgroundColor: "#1E293B" },
  iconCircleDark: { backgroundColor: "#3F1D24" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  optionsContainerDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
  optionButtonDark: { backgroundColor: "transparent" },
  dividerDark: { backgroundColor: "#334155" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});

export default ProfilePictureOptionsModal;
