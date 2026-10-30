import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

const REPORT_REASONS = [
  "Spam or misleading",
  "Harassment or hate speech",
  "Inappropriate content",
  "False information",
  "Other",
];

export default function CommunityReportCommentModal({
  visible,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const { isDarkMode } = useTheme();
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState("");

  // --- ANIMATION VALUES ---
  const slideAnim = useRef(new Animated.Value(500)).current; // Start off-screen (bottom)
  const fadeAnim = useRef(new Animated.Value(0)).current; // Start transparent

  // --- LIFECYCLE ---
  useEffect(() => {
    if (visible) {
      // Show Modal: Fade in background, slide up content
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          bounciness: 0,
          speed: 14,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Hide Modal (Fail-safe, though we usually close via `handleClose`)
      slideAnim.setValue(500);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  // --- HANDLERS ---
  const resetState = () => {
    setSelectedReason(null);
    setCustomReason("");
  };

  const handleClose = () => {
    // Custom exit animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 500, // Slide back down
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      resetState();
      onClose(); // Tell parent to hide modal completely
    });
  };

  const handleSubmit = () => {
    if (selectedReason === "Other") {
      if (customReason.trim()) {
        onSubmit(`Other: ${customReason.trim()}`);
        handleClose();
      }
    } else if (selectedReason) {
      onSubmit(selectedReason);
      handleClose();
    }
  };

  // --- DRAG GESTURE (PAN RESPONDER) ---
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only start dragging if moving mostly vertically
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderMove: (_, gestureState) => {
        // Only allow dragging downwards (positive dy)
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        // If dragged down by more than 100 pixels, or flicked fast, close it
        if (gestureState.dy > 100 || gestureState.vy > 1.5) {
          handleClose();
        } else {
          // Otherwise, spring back to the open position
          Animated.spring(slideAnim, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const isSubmitDisabled =
    !selectedReason || (selectedReason === "Other" && !customReason.trim());

  if (!visible) return null; // Don't render anything if not visible (saves resources)

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <KeyboardAvoidingView
            behavior="padding"
            keyboardVerticalOffset={Platform.OS === "android" ? 25 : 0}
            style={styles.keyboardView}
          >
            {/* The actual draggable content */}
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  styles.modalContent,
                  isDarkMode && darkStyles.modalContent,
                  { transform: [{ translateY: slideAnim }] },
                ]}
              >
                {/* Drag Handle Area */}
                <View
                  style={styles.dragHandleContainer}
                  {...panResponder.panHandlers}
                >
                  <View
                    style={[
                      styles.dragHandle,
                      isDarkMode && darkStyles.dragHandle,
                    ]}
                  />
                </View>

                <Text
                  style={[styles.title, isDarkMode && darkStyles.textLight]}
                >
                  Report Comment
                </Text>
                <Text
                  style={[styles.subtitle, isDarkMode && darkStyles.textMuted]}
                >
                  Why are you reporting this comment? This will be reviewed by
                  admins.
                </Text>

                {REPORT_REASONS.map((reason) => (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.reasonButton,
                      isDarkMode && darkStyles.reasonButton,
                      selectedReason === reason && styles.reasonButtonSelected,
                      selectedReason === reason &&
                        isDarkMode &&
                        darkStyles.reasonButtonSelectedDark,
                    ]}
                    onPress={() => setSelectedReason(reason)}
                  >
                    <Text
                      style={[
                        styles.reasonText,
                        isDarkMode && darkStyles.textLight,
                        selectedReason === reason && styles.reasonTextSelected,
                      ]}
                    >
                      {reason}
                    </Text>
                    {selectedReason === reason && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#DE4A5B"
                      />
                    )}
                  </TouchableOpacity>
                ))}

                {/* Custom Text Input for "Other" */}
                {selectedReason === "Other" && (
                  <TextInput
                    style={[
                      styles.customInput,
                      isDarkMode && darkStyles.customInput,
                    ]}
                    placeholder="Please specify the reason..."
                    placeholderTextColor={isDarkMode ? "#64748B" : "#94A3B8"}
                    value={customReason}
                    onChangeText={setCustomReason}
                    multiline
                    autoFocus
                  />
                )}

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[
                      styles.cancelButton,
                      isDarkMode && darkStyles.cancelButton,
                    ]}
                    onPress={handleClose}
                  >
                    <Text
                      style={[
                        styles.cancelText,
                        isDarkMode && darkStyles.textLight,
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      isSubmitDisabled && styles.submitButtonDisabled,
                      isSubmitDisabled &&
                        isDarkMode &&
                        darkStyles.submitButtonDisabledDark,
                    ]}
                    onPress={handleSubmit}
                    disabled={isSubmitDisabled}
                  >
                    <Text style={styles.submitText}>Submit Report</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  keyboardView: {
    width: "100%",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  dragHandleContainer: {
    paddingVertical: 16, // Increase hit area for dragging
    alignItems: "center",
    width: "100%",
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 20,
    lineHeight: 20,
  },
  reasonButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  reasonButtonSelected: {
    borderColor: "#DE4A5B",
    backgroundColor: "#FFF0F1",
  },
  reasonText: {
    fontSize: 15,
    color: "#334155",
  },
  reasonTextSelected: {
    color: "#DE4A5B",
    fontWeight: "600",
  },
  customInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 16,
    color: "#0F172A",
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 10,
    fontSize: 15,
  },
  buttonRow: {
    flexDirection: "row",
    marginTop: 10,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  cancelText: {
    fontWeight: "bold",
    color: "#475569",
    fontSize: 15,
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: "#DE4A5B",
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#FDA4AF",
  },
  submitText: {
    fontWeight: "bold",
    color: "white",
    fontSize: 15,
  },
});

const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  dragHandle: { backgroundColor: "#334155" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  reasonButton: { borderColor: "#334155", backgroundColor: "#0F172A" },
  reasonButtonSelectedDark: { backgroundColor: "rgba(222, 74, 91, 0.15)" },
  customInput: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    color: "#F8FAFC",
  },
  cancelButton: { backgroundColor: "#334155" },
  submitButtonDisabledDark: { backgroundColor: "#881337", opacity: 0.5 },
});
