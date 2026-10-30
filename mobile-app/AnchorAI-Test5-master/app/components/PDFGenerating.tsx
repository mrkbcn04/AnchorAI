import React, { useState, useEffect } from "react";
import { Modal, StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

interface PDFGeneratingProps {
  visible: boolean;
  pdfProgress: number;
  pdfProgressLabel: string;
  onCancel?: () => void;
}

export default function PDFGenerating({
  visible,
  pdfProgress,
  pdfProgressLabel,
  onCancel,
}: PDFGeneratingProps) {
  const { isDarkMode } = useTheme();

  const [isTimeoutReached, setIsTimeoutReached] = useState(false);

  // ✅ Handle 15-second Timeout
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (visible) {
      setIsTimeoutReached(false);
      timeoutId = setTimeout(() => {
        setIsTimeoutReached(true);
      }, 15000);
    } else {
      setIsTimeoutReached(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.savedModalContainer,
            isDarkMode && darkStyles.cardDark,
            { paddingVertical: 32 },
          ]}
        >
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: "#C44D56",
              marginBottom: 20,
            }}
          />
          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textLight,
              { marginBottom: 6 },
            ]}
          >
            Generating PDF Guide
          </Text>
          <Text
            style={[
              { fontSize: 13, color: "#888", marginBottom: 20 },
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            {pdfProgressLabel}
          </Text>

          <View
            style={[
              {
                width: "100%",
                height: 8,
                backgroundColor: "#EEE",
                borderRadius: 4,
                marginBottom: 8,
                overflow: "hidden",
              },
              isDarkMode && darkStyles.pdfProgressTrackDark,
            ]}
          >
            <View
              style={{
                width: `${pdfProgress}%`,
                height: "100%",
                backgroundColor: "#C44D56",
                borderRadius: 4,
              }}
            />
          </View>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: "#C44D56",
              marginBottom: 20,
            }}
          >
            {pdfProgress}%
          </Text>

          <Text
            style={[
              {
                fontSize: 12,
                color: "#AAA",
                textAlign: "center",
                lineHeight: 18,
              },
              isDarkMode && darkStyles.textMuted,
            ]}
          >
            Please wait while we create your{"\n"}evacuation route document
          </Text>

          {/* ✅ Timeout UI elements rendered after 15 seconds */}
          {isTimeoutReached && (
            <>
              <View
                style={[
                  styles.warningContainer,
                  isDarkMode && darkStyles.warningContainerDark,
                ]}
              >
                <View style={styles.warningHeader}>
                  <Ionicons
                    name="warning"
                    size={16}
                    color={isDarkMode ? "#FCD34D" : "#B45309"}
                  />
                  <Text
                    style={[
                      styles.warningTitle,
                      isDarkMode && darkStyles.warningTitleDark,
                    ]}
                  >
                    Slow Connection
                  </Text>
                </View>
                <Text
                  style={[
                    styles.timeoutMessage,
                    isDarkMode && darkStyles.timeoutMessageDark,
                  ]}
                >
                  Connection is taking longer than expected. Please verify your
                  network stability and try again, or continue waiting.
                </Text>
              </View>

              <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                <Text style={styles.cancelButtonText}>Abort Process</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  savedModalContainer: {
    width: "85%",
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  warningContainer: {
    marginTop: 20,
    backgroundColor: "#FEF3C7",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FDE68A",
    width: "100%",
    alignItems: "center",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#B45309",
    marginLeft: 6,
  },
  timeoutMessage: {
    fontSize: 13,
    color: "#92400E",
    textAlign: "center",
    lineHeight: 18,
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    width: "100%",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  pdfProgressTrackDark: { backgroundColor: "#334155" },
  warningContainerDark: {
    backgroundColor: "rgba(217, 119, 6, 0.15)",
    borderColor: "rgba(217, 119, 6, 0.3)",
  },
  warningTitleDark: { color: "#FCD34D" },
  timeoutMessageDark: { color: "#FDE68A" },
});
