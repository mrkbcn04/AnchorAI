import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface UserContributionInfoProps {
  visible: boolean;
  onClose: () => void;
}

const SLIDES = [
  {
    title: "Welcome to Contributions",
    content:
      "By contributing photos of structural and electrical hazards, you help train our AI to become more robust and accurate.",
    icon: "information-circle-outline",
  },
  {
    title: "How It Works",
    content:
      "Select the hazard type (Structural or Fire/Electrical) and structure type. Then, capture the image clearly.",
    icon: "camera-outline",
  },
  {
    title: "Photo Guidelines",
    content:
      "Ensure your image is clear. The scanner will reject photos if they are blurry, have poor lighting, or do not show a valid hazard.",
    icon: "alert-circle-outline",
  },
  {
    title: "Capture Distance",
    content:
      "Stay about 0.5 to 1 meter away from the hazard for better results. Not sure how far that is? Taking 2 to 3 steps back is a handy rough guide, but it is only an estimate. Step lengths vary, so it is not a definitive measurement.",
    icon: "walk-outline",
  },
  {
    title: "Flash Capabilities",
    content:
      "Please note that the availability of the flashlight feature depends entirely on your device's hardware. Some devices may not support this capability.",
    icon: "flashlight-outline",
  },
  {
    title: "Upload Limits",
    content:
      "When selecting photos from your gallery to upload, please ensure each file is under the 5MB size limit for a smooth submission process.",
    icon: "document-attach-outline",
  },
  {
    title: "Submission",
    content:
      "You can capture up to 50 photos per session. Review your photos in the gallery and click Submit when ready! Contribution limit resets every monday.",
    icon: "cloud-upload-outline",
  },
];

export default function UserContributionInfo({
  visible,
  onClose,
}: UserContributionInfoProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleClose = () => {
    setCurrentIndex(0);
    onClose();
  };

  if (!visible) return null;

  const currentSlide = SLIDES[currentIndex];

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Ionicons
              name="close"
              size={24}
              color={isDarkMode ? "#94A3B8" : "#999"}
            />
          </TouchableOpacity>

          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons
              name={currentSlide.icon as any}
              size={48}
              color={APP_COLOR}
            />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            {currentSlide.title}
          </Text>
          <Text
            style={[styles.message, isDarkMode && darkStyles.textSecondary]}
          >
            {currentSlide.content}
          </Text>

          <View style={styles.paginationContainer}>
            {SLIDES.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  isDarkMode && darkStyles.dot,
                  currentIndex === index && styles.activeDot,
                ]}
              />
            ))}
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.navButton,
                currentIndex === 0 && styles.disabledButton,
                currentIndex === 0 && isDarkMode && darkStyles.disabledButton,
              ]}
              onPress={handlePrev}
              disabled={currentIndex === 0}
            >
              <Ionicons
                name="chevron-back"
                size={24}
                color={
                  currentIndex === 0
                    ? isDarkMode
                      ? "#475569"
                      : "#CCC"
                    : "white"
                }
              />
            </TouchableOpacity>

            {currentIndex === SLIDES.length - 1 ? (
              <TouchableOpacity style={styles.doneButton} onPress={handleClose}>
                <Text style={styles.doneButtonText}>Got it!</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.navButton} onPress={handleNext}>
                <Ionicons name="chevron-forward" size={24} color="white" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
    marginBottom: 100,
  },
  closeButton: { position: "absolute", top: 16, right: 16, padding: 4 },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFF1F2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  paginationContainer: { flexDirection: "row", marginBottom: 24 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 4,
  },
  activeDot: { backgroundColor: APP_COLOR, width: 24 },
  buttonContainer: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: APP_COLOR,
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: { backgroundColor: "#F3F4F6" },
  doneButton: {
    flex: 1,
    marginLeft: 16,
    backgroundColor: APP_COLOR,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  doneButtonText: { color: "white", fontWeight: "bold", fontSize: 16 },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  dot: { backgroundColor: "#334155" },
  disabledButton: { backgroundColor: "#0F172A" },
});
