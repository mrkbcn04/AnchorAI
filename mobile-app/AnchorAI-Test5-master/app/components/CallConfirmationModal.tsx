import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useTheme } from "../../context/ThemeContext";

interface CallConfirmationModalProps {
  visible: boolean;
  displayPhone: string;
  tileName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function CallConfirmationModal({
  visible,
  displayPhone,
  tileName,
  onConfirm,
  onCancel,
}: CallConfirmationModalProps) {
  const { isDarkMode } = useTheme();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={[styles.box, isDarkMode && darkStyles.box]}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: isDarkMode ? "#2A161A" : "#FFF0F1" },
            ]}
          >
            <Ionicons name="call" size={26} color="#C53646" />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Call {tileName}?
          </Text>

          <Text style={[styles.text, isDarkMode && darkStyles.textSecondary]}>
            This will open your Phone app and dial
          </Text>
          <Text
            style={[
              styles.phoneNumber,
              isDarkMode && darkStyles.phoneNumberDark,
            ]}
          >
            {displayPhone}
          </Text>

          <TouchableOpacity style={styles.callBtn} onPress={onConfirm}>
            <Ionicons
              name="call"
              size={18}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.callBtnText}>Call Now</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Text
              style={[
                styles.cancelBtnText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Cancel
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
    fontFamily: "Gabarito",
    fontSize: 18,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 6,
    textAlign: "center",
  },
  text: {
    fontFamily: "Gabarito",
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  phoneNumber: {
    fontFamily: "Gabarito",
    fontSize: 22,
    fontWeight: "bold",
    color: "#DE4A5B",
    letterSpacing: 1,
    marginTop: 4,
    marginBottom: 20,
  },
  callBtn: {
    width: "100%",
    flexDirection: "row",
    backgroundColor: "#28A745",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#28A745",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  callBtnText: {
    fontFamily: "Gabarito",
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  cancelBtn: {
    marginTop: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily: "Gabarito",
    color: "#888",
    fontWeight: "600",
    fontSize: 14,
  },
});

const darkStyles = StyleSheet.create({
  box: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  phoneNumberDark: { color: "#DE4A5B" },
});
