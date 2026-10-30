import { Ionicons } from "@expo/vector-icons";
import React, { useState, useEffect } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface RouteSummary {
  distanceKm: string;
  durationMin: string;
  fromLabel: string;
  toLabel: string;
}

interface PDFPreviewProps {
  visible: boolean;
  isGenerating: boolean; // ✅ Added to track if the process is actually running
  pdfCenterRef: { name: string } | null;
  routeSummary: RouteSummary | null;
  hasFilePermission: boolean;
  onGenerate: () => void;
  onRequestPermission: () => void;
  onCancel: () => void;
}

export default function PDFPreview({
  visible,
  isGenerating, // ✅ Destructured here
  pdfCenterRef,
  routeSummary,
  hasFilePermission,
  onGenerate,
  onRequestPermission,
  onCancel,
}: PDFPreviewProps) {
  const { isDarkMode } = useTheme();

  const [isTimeoutReached, setIsTimeoutReached] = useState(false);

  // ✅ Handle 15-second Timeout ONLY when a process is running
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (visible && isGenerating) {
      setIsTimeoutReached(false);
      timeoutId = setTimeout(() => {
        setIsTimeoutReached(true);
      }, 15000);
    } else {
      // Instantly clear the timeout screen if process finishes or modal closes
      setIsTimeoutReached(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible, isGenerating]);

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
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode
                ? { backgroundColor: "#3F1D24" }
                : { backgroundColor: "#FCECEC" },
            ]}
          >
            <Ionicons name="document-text" size={35} color="#C44D56" />
          </View>
          <Text
            style={[styles.savedModalTitle, isDarkMode && darkStyles.textLight]}
          >
            Download PDF Guide
          </Text>
          <Text
            style={[
              {
                fontSize: 15,
                fontWeight: "700",
                color: "#333",
                marginBottom: 14,
              },
              isDarkMode && darkStyles.textLight,
            ]}
          >
            {pdfCenterRef?.name ?? ""}
          </Text>

          {[
            {
              icon: "checkmark-circle",
              color: "#5CB85C",
              text: "Route map snapshot",
            },
            {
              icon: "checkmark-circle",
              color: "#5CB85C",
              text: "Turn-by-turn directions",
            },
          ].map((item, i) => (
            <View
              key={i}
              style={{
                flexDirection: "row",
                alignItems: "center",
                width: "100%",
                marginBottom: 8,
              }}
            >
              <Ionicons
                name={item.icon as any}
                size={18}
                color={item.color}
                style={{ marginRight: 10 }}
              />
              <Text
                style={[
                  { fontSize: 13, color: "#444" },
                  isDarkMode && darkStyles.textMuted,
                ]}
              >
                {item.text}
              </Text>
            </View>
          ))}

          {/* ✅ Timeout UI elements rendered after 15 seconds of processing */}
          {isTimeoutReached ? (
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
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.gotItButton,
                  { backgroundColor: "#C44D56", marginTop: 20 },
                  isGenerating && { opacity: 0.7 }, // Dim button when loading
                ]}
                onPress={hasFilePermission ? onGenerate : onRequestPermission}
                disabled={isGenerating} // Prevent double clicking
              >
                {isGenerating ? (
                  <ActivityIndicator
                    color="#FFF"
                    size="small"
                    style={{ marginRight: 8 }}
                  />
                ) : (
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color="#FFF"
                    style={{ marginRight: 8 }}
                  />
                )}
                <Text style={styles.gotItButtonText}>
                  {isGenerating ? "Generating..." : "Generate PDF"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editNameButton, { marginTop: 8 }]}
                onPress={onCancel}
              >
                <Text
                  style={[
                    styles.editNameText,
                    isDarkMode && darkStyles.textLight,
                  ]}
                >
                  Cancel
                </Text>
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
  savedModalIconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: "#FFF",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -50,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 15,
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  gotItButton: {
    flexDirection: "row",
    backgroundColor: "#5CB85C",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  editNameButton: { width: "100%", paddingVertical: 10, alignItems: "center" },
  editNameText: { color: "#555", fontSize: 15, fontWeight: "600" },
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
  warningContainerDark: {
    backgroundColor: "rgba(217, 119, 6, 0.15)",
    borderColor: "rgba(217, 119, 6, 0.3)",
  },
  warningTitleDark: { color: "#FCD34D" },
  timeoutMessageDark: { color: "#FDE68A" },
});
