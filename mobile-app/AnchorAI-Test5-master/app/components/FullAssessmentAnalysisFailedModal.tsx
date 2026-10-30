import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const APP_COLOR = "#DF475A";

interface FullAssessmentAnalysisFailedModalProps {
  visible: boolean;
  reason?: string | null;
  onClose: () => void;
}

export default function FullAssessmentAnalysisFailedModal({
  visible,
  reason,
  onClose,
}: FullAssessmentAnalysisFailedModalProps) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Ionicons name="alert-circle-outline" size={44} color="#FF6B6B" />
          </View>

          <Text style={styles.title}>Analysis Rejected</Text>

          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
          >
            <Text style={styles.message}>
              {reason
                ? `The AI rejected this batch because it detected the following issues:\n\n${reason}\n\nPlease review your Album, remove the invalid photo(s), and try submitting again.`
                : `Some photos do not appear to contain clear structural or electrical hazards based on the selected details. Please review your Album and try again.`}
            </Text>
          </ScrollView>

          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    zIndex: 1000,
  },
  card: {
    backgroundColor: "#1A1A1A",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    width: "100%",
    maxWidth: 340,
    maxHeight: "80%",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.2)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 107, 107, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  scrollArea: {
    width: "100%",
    marginBottom: 28,
  },
  message: {
    color: "#AAA",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
  button: {
    backgroundColor: APP_COLOR,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
