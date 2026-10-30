import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

export type AssessmentSortOption =
  | "DateDesc"
  | "DateAsc"
  | "NameAsc"
  | "NameDesc"
  | "CondAsc"
  | "CondDesc";

interface AssessmentSortingModalProps {
  visible: boolean;
  onClose: () => void;
  sortOrder: AssessmentSortOption;
  setSortOrder: (option: AssessmentSortOption) => void;
}

const SORT_OPTIONS: { label: string; value: AssessmentSortOption }[] = [
  { label: "Date modified (Latest to Oldest)", value: "DateDesc" },
  { label: "Date modified (Oldest to Latest)", value: "DateAsc" },
  { label: "Name (A-Z)", value: "NameAsc" },
  { label: "Name (Z-A)", value: "NameDesc" },
  { label: "Condition (Excellent - Intervention)", value: "CondAsc" },
  { label: "Condition (Intervention - Excellent)", value: "CondDesc" },
];

export default function AssessmentSortingModal({
  visible,
  onClose,
  sortOrder,
  setSortOrder,
}: AssessmentSortingModalProps) {
  const { isDarkMode } = useTheme();

  const slideAnim = useRef(new Animated.Value(500)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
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
      slideAnim.setValue(500);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 500,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 100 || gestureState.vy > 1.5) {
          handleClose();
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            bounciness: 4,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent={true}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.modalContent,
                isDarkMode && darkStyles.modalContent,
                { transform: [{ translateY: slideAnim }] },
              ]}
            >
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
                style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}
              >
                Sort Results By
              </Text>

              {SORT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.sortOptionButton,
                    isDarkMode && darkStyles.sortOptionButton,
                    sortOrder === option.value && styles.sortOptionSelected,
                    sortOrder === option.value &&
                      isDarkMode &&
                      darkStyles.sortOptionSelectedDark,
                  ]}
                  onPress={() => {
                    setSortOrder(option.value);
                    handleClose();
                  }}
                >
                  <Text
                    style={[
                      styles.sortOptionText,
                      isDarkMode && darkStyles.textLight,
                      sortOrder === option.value &&
                        styles.sortOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {sortOrder === option.value && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#DF475A"
                    />
                  )}
                </TouchableOpacity>
              ))}
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  dragHandleContainer: {
    paddingVertical: 16,
    alignItems: "center",
    width: "100%",
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 16,
  },
  sortOptionButton: {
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
  sortOptionSelected: {
    borderColor: "#DF475A",
    backgroundColor: "rgba(223, 71, 90, 0.08)",
  },
  sortOptionText: {
    fontSize: 15,
    color: "#334155",
    flex: 1,
  },
  sortOptionTextSelected: {
    color: "#DF475A",
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  dragHandle: { backgroundColor: "#334155" },
  textLight: { color: "#F8FAFC" },
  sortOptionButton: { borderColor: "#334155", backgroundColor: "#0F172A" },
  sortOptionSelectedDark: {
    backgroundColor: "rgba(223, 71, 90, 0.15)",
    borderColor: "#DF475A",
  },
});
