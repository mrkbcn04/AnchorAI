import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

export type SortOption =
  | "name_asc"
  | "name_desc"
  | "expiry_asc"
  | "expiry_desc"
  | "qty_asc"
  | "qty_desc"
  | "cat_asc"
  | "cat_desc";

interface Props {
  visible: boolean;
  onClose: () => void;
  currentSort: SortOption;
  onSelectSort: (sort: SortOption) => void;
  hideCategorySort?: boolean;
}

export default function ToGoBagSortModal({
  visible,
  onClose,
  currentSort,
  onSelectSort,
  hideCategorySort,
}: Props) {
  const { isDarkMode } = useTheme();

  // --- ANIMATION VALUES ---
  const slideAnim = useRef(new Animated.Value(600)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // --- LIFECYCLE ---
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
      slideAnim.setValue(600);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  // --- HANDLERS ---
  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 600,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  // --- DRAG GESTURE ---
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

  const options: { label: string; value: SortOption }[] = [
    { label: "Name (A to Z)", value: "name_asc" },
    { label: "Name (Z to A)", value: "name_desc" },
    { label: "Expiry Date (Earliest to Latest)", value: "expiry_asc" },
    { label: "Expiry Date (Latest to Earliest)", value: "expiry_desc" },
    { label: "Quantity (Low to High)", value: "qty_asc" },
    { label: "Quantity (High to Low)", value: "qty_desc" },
    ...(!hideCategorySort
      ? [
          { label: "Category (A to Z)", value: "cat_asc" as SortOption },
          { label: "Category (Z to A)", value: "cat_desc" as SortOption },
        ]
      : []),
  ];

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
                Sort Items By
              </Text>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
              >
                {options.map((opt) => {
                  const isActive = currentSort === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.sortOptionButton,
                        isDarkMode && darkStyles.sortOptionButton,
                        isActive && styles.sortOptionSelected,
                        isActive &&
                          isDarkMode &&
                          darkStyles.sortOptionSelectedDark,
                      ]}
                      onPress={() => {
                        onSelectSort(opt.value);
                        handleClose();
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.sortOptionText,
                          isDarkMode && darkStyles.textLight,
                          isActive && styles.sortOptionTextSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                      {isActive && (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color="#007BFF"
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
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
    maxHeight: "85%",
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
  scrollContent: {
    paddingBottom: 40,
  },
  sortOptionButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  sortOptionSelected: {
    borderColor: "#007BFF",
    backgroundColor: "#F0F7FF",
  },
  sortOptionText: {
    fontSize: 15,
    color: "#334155",
  },
  sortOptionTextSelected: {
    color: "#007BFF",
    fontWeight: "600",
  },
});

const darkStyles = StyleSheet.create({
  modalContent: { backgroundColor: "#1E293B" },
  dragHandle: { backgroundColor: "#334155" },
  textLight: { color: "#F8FAFC" },
  sortOptionButton: { borderColor: "#334155", backgroundColor: "#0F172A" },
  sortOptionSelectedDark: {
    backgroundColor: "rgba(0, 123, 255, 0.15)",
    borderColor: "#007BFF",
  },
});
