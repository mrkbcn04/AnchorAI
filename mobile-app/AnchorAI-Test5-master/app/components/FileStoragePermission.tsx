import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface FileStoragePermissionProps {
  visible: boolean;
  onAllow: () => void;
  onDeny: () => void;
}

export default function FileStoragePermission({
  visible,
  onAllow,
  onDeny,
}: FileStoragePermissionProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onDeny}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={[styles.box, isDarkMode && darkStyles.box]}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
            ]}
          >
            <Ionicons name="images" size={26} color={APP_COLOR} />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Allow Photo Access
          </Text>

          <Text style={[styles.text, isDarkMode && darkStyles.textSecondary]}>
            AnchorAI needs access to your photo storage so you can upload images
            from your gallery.
          </Text>

          <TouchableOpacity
            style={[styles.allowBtn, { backgroundColor: APP_COLOR }]}
            onPress={onAllow}
          >
            <Text style={styles.allowBtnText}>Allow Access</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.denyBtn} onPress={onDeny}>
            <Text
              style={[
                styles.denyBtnText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Not Now
            </Text>
          </TouchableOpacity>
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
    padding: 20,
  },
  box: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  iconWrapper: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
  },
  text: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 20,
  },
  allowBtn: {
    width: "100%",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  allowBtnText: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  denyBtn: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  denyBtnText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 14,
  },
});

const darkStyles = StyleSheet.create({
  box: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
});
