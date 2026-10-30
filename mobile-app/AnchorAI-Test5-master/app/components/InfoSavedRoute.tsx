import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface InfoSavedRouteProps {
  visible: boolean;
  onClose: () => void;
}

export default function InfoSavedRoute({
  visible,
  onClose,
}: InfoSavedRouteProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable
          style={[styles.infoModalCard, isDarkMode && darkStyles.cardDark]}
          onPress={() => {}}
        >
          <View style={styles.infoModalHeader}>
            <View style={styles.infoModalIconWrap}>
              <Ionicons name="bookmark" size={22} color="#FFF" />
            </View>
            <Text
              style={[
                styles.infoModalTitle,
                isDarkMode && darkStyles.textLight,
              ]}
            >
              About This Page
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons
                name="close"
                size={22}
                color={isDarkMode ? "#94A3B8" : "#888"}
              />
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.infoModalDivider,
              isDarkMode && darkStyles.dividerDark,
            ]}
          />

          <Text
            style={[styles.infoModalBody, isDarkMode && darkStyles.textMuted]}
          >
            This page shows all your{" "}
            <Text
              style={[styles.infoModalBold, isDarkMode && darkStyles.textLight]}
            >
              saved evacuation routes
            </Text>
            .{"\n\n"}
            <Text
              style={[styles.infoModalBold, isDarkMode && darkStyles.textLight]}
            >
              View on Map
            </Text>{" "}
            lets you see the detailed turn-by-turn directions online.
            {"\n\n"}
            <Text
              style={[styles.infoModalBold, isDarkMode && darkStyles.textLight]}
            >
              Locate PDF
            </Text>{" "}
            provides instructions on how to find your generated offline PDF maps
            securely stored in your device's File Manager.
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  infoModalCard: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  infoModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  infoModalIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E14C5F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  infoModalTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  infoModalDivider: { height: 1, backgroundColor: "#F0F0F0", marginBottom: 16 },
  infoModalBody: {
    fontSize: 14,
    color: "#555",
    lineHeight: 21,
    marginBottom: 16,
  },
  infoModalBold: { fontWeight: "700", color: "#333" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  dividerDark: { backgroundColor: "#334155" },
});
