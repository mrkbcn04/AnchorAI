import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

const APP_COLOR = "#DF475A";

interface FullAssessmentInfoProps {
  visible: boolean;
  onClose: () => void;
}

const SLIDES = [
  {
    title: "Welcome to Full Assessment",
    content:
      "Perform a comprehensive scan of the building structure to assess potential hazards.",
    icon: "home-outline",
  },
  {
    title: "Set Context",
    content:
      "Select the floor, room, and structure part before taking a photo to properly organize your assessment data.",
    icon: "map-outline",
  },
  {
    title: "Capture Distance",
    content:
      "Stay about 0.5 to 1 meter away from the hazard for better results. Not sure how far that is? Taking 2 to 3 steps back is a handy rough guide. Step lengths vary, so it is not a definitive measurement.",
    icon: "walk-outline",
  },
  {
    title: "Upload & Limits",
    content:
      "Uploaded photos must not exceed 5MB each. Analysis cooldowns scale with the total number of assessed photos:\n\n• 1 photo: 15 seconds\n• 2 - 20 photos: 3 minutes\n• 21 - 35 photos: 5 minutes\n• 36 - 50 photos: 10 minutes",
    icon: "time-outline",
  },
  {
    title: "Flash Capabilities",
    content:
      "Please note that the availability of the flashlight feature depends entirely on your device's hardware. Some devices may not support this capability.",
    icon: "flashlight-outline",
  },
  {
    title: "Capture & Finish",
    content:
      "Take up to your specified limit of photos. Tap 'Finish' when you are done to complete the assessment and view results. Weekly limit of 500 photos resets every monday.",
    icon: "checkmark-circle-outline",
  },
];

export default function FullAssessmentInfo({
  visible,
  onClose,
}: FullAssessmentInfoProps) {
  const { isDarkMode } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainerDark,
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons
              name="close"
              size={24}
              color={isDarkMode ? "#94A3B8" : "#9CA3AF"}
            />
          </TouchableOpacity>

          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainerDark,
            ]}
          >
            <Ionicons
              name={SLIDES[currentIndex].icon as any}
              size={40}
              color={APP_COLOR}
            />
          </View>

          <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
            {SLIDES[currentIndex].title}
          </Text>
          <Text style={[styles.message, isDarkMode && darkStyles.textMuted]}>
            {SLIDES[currentIndex].content}
          </Text>

          <View style={styles.paginationContainer}>
            {SLIDES.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  isDarkMode && darkStyles.dotDark,
                  currentIndex === index && styles.activeDot,
                ]}
              />
            ))}
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.navButton,
                styles.prevButton,
                isDarkMode && darkStyles.prevButtonDark,
                currentIndex === 0 && { opacity: 0 },
              ]}
              onPress={handlePrev}
              disabled={currentIndex === 0}
            >
              <Text
                style={[
                  styles.prevButtonText,
                  isDarkMode && darkStyles.textLight,
                ]}
              >
                Back
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navButton, styles.nextButton]}
              onPress={
                currentIndex === SLIDES.length - 1 ? onClose : handleNext
              }
            >
              <Text style={styles.nextButtonText}>
                {currentIndex === SLIDES.length - 1 ? "Get Started" : "Next"}
              </Text>
            </TouchableOpacity>
          </View>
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
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    elevation: 10,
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
    gap: 12,
  },
  navButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  prevButton: { backgroundColor: "#F3F4F6" },
  prevButtonText: { color: "#4B5563", fontWeight: "600", fontSize: 15 },
  nextButton: { backgroundColor: APP_COLOR },
  nextButtonText: { color: "white", fontWeight: "600", fontSize: 15 },
});

const darkStyles = StyleSheet.create({
  modalContainerDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconContainerDark: { backgroundColor: "#3F1D24" },
  dotDark: { backgroundColor: "#334155" },
  prevButtonDark: { backgroundColor: "#0F172A" },
});
