import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

// --- Constants ---
const PRIMARY_COLOR = "#DF475A";
const ICON_BACKGROUND_COLOR = "#FFF1F2";

interface UserContributionDataAgreementProps {
  isVisible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function UserContributionDataAgreement({
  isVisible,
  onConfirm,
  onCancel,
}: UserContributionDataAgreementProps) {
  const { isDarkMode } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <Modal
      transparent={true}
      animationType="none"
      visible={isVisible}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            isDarkMode ? styles.darkCard : styles.lightCard,
            { opacity },
          ]}
        >
          <View style={styles.contentWrapper}>
            {/* ICON: Agreement/Shield Icon */}
            <View style={styles.iconWrapper}>
              <MaterialCommunityIcons
                name="shield-check"
                size={32}
                color={PRIMARY_COLOR}
              />
            </View>

            {/* TITLE */}
            <Text
              style={[
                styles.title,
                isDarkMode ? styles.darkText : styles.lightText,
              ]}
            >
              Data Contribution Agreement
            </Text>

            {/* INTRO TEXT */}
            <Text
              style={[
                styles.introText,
                isDarkMode ? styles.darkSubtext : styles.lightSubtext,
              ]}
            >
              Before using the User Contribution feature, you must accept the
              Data Contribution Agreement. By submitting photos, you agree that:
            </Text>

            {/* BULLET POINTS */}
            <View style={styles.bulletPointsContainer}>
              <Text
                style={[
                  styles.bulletPoint,
                  isDarkMode ? styles.darkSubtext : styles.lightSubtext,
                ]}
              >
                • All submitted photos will undergo administrator review before
                acceptance.
              </Text>
              <Text
                style={[
                  styles.bulletPoint,
                  isDarkMode ? styles.darkSubtext : styles.lightSubtext,
                ]}
              >
                • Only validated photos may be permanently stored in the
                application's dataset.
              </Text>
              <Text
                style={[
                  styles.bulletPoint,
                  isDarkMode ? styles.darkSubtext : styles.lightSubtext,
                ]}
              >
                • Photos containing personally identifiable information (PII),
                including faces, license plates, or other private information,
                will be rejected.
              </Text>
              <Text
                style={[
                  styles.bulletPoint,
                  isDarkMode ? styles.darkSubtext : styles.lightSubtext,
                ]}
              >
                • Accepted photos may be used solely to improve the accuracy and
                performance of AnchorAI's AI hazard detection model.
              </Text>
            </View>

            {/* BUTTON GROUP */}
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                onPress={onConfirm}
                style={[styles.button, styles.confirmButton]}
              >
                <Text style={styles.confirmButtonText}>I Agree</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onCancel}
                style={[styles.button, styles.cancelButton]}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    borderRadius: 24,
    padding: 32,
    width: "85%",
    maxWidth: 380,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  lightCard: { backgroundColor: "white" },
  darkCard: { backgroundColor: "#1E293B" },
  contentWrapper: {
    alignItems: "center",
    width: "100%",
  },
  iconWrapper: {
    width: 64,
    height: 64,
    backgroundColor: ICON_BACKGROUND_COLOR,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECDD3",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  lightText: { color: "#1F2937" },
  darkText: { color: "#F8FAFC" },
  introText: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
    textAlign: "center",
  },
  lightSubtext: { color: "#6B7280" },
  darkSubtext: { color: "#94A3B8" },
  bulletPointsContainer: {
    gap: 10,
    marginBottom: 24,
    width: "100%",
  },
  bulletPoint: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "left",
  },
  buttonGroup: {
    width: "100%",
    gap: 12,
  },
  button: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButton: {
    backgroundColor: PRIMARY_COLOR,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: "transparent",
  },
  cancelButtonText: {
    color: "#9CA3AF",
    fontWeight: "600",
    fontSize: 16,
  },
});
