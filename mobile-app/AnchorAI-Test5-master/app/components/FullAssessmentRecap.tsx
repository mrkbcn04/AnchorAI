import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const PRIMARY_COLOR = "#DF475A";

interface AssessmentForm {
  structureType: string;
  name: string;
  floorCount: string;
  roomsPerFloor: string[];
  hazardType: string;
  photoLimit: string;
}

interface FullAssessmentRecapProps {
  isVisible: boolean;
  data: AssessmentForm;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function FullAssessmentRecap({
  isVisible,
  data,
  onConfirm,
  onCancel,
}: FullAssessmentRecapProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      opacity.setValue(0);
      scale.setValue(0.95);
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
            isDarkMode && darkStyles.cardDark,
            { opacity, transform: [{ scale }] },
          ]}
        >
          <View style={styles.header}>
            <View
              style={[
                styles.iconWrapper,
                isDarkMode && darkStyles.iconWrapperDark,
              ]}
            >
              <MaterialCommunityIcons
                name="clipboard-check-outline"
                size={28}
                color={PRIMARY_COLOR}
              />
            </View>
            <View>
              <Text style={[styles.title, isDarkMode && darkStyles.textLight]}>
                Assessment Recap
              </Text>
              <Text
                style={[styles.subtitle, isDarkMode && darkStyles.textMuted]}
              >
                Please review your details
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.contentScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.detailRow}>
              <Text style={[styles.label, isDarkMode && darkStyles.textMuted]}>
                Structure Name
              </Text>
              <Text style={[styles.value, isDarkMode && darkStyles.textLight]}>
                {data.name}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.label, isDarkMode && darkStyles.textMuted]}>
                Structure Type
              </Text>
              <Text style={[styles.value, isDarkMode && darkStyles.textLight]}>
                {data.structureType}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.label, isDarkMode && darkStyles.textMuted]}>
                Assessment Focus
              </Text>
              <Text
                style={[
                  styles.value,
                  { color: PRIMARY_COLOR, fontWeight: "bold" },
                ]}
              >
                {data.hazardType}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={[styles.label, isDarkMode && darkStyles.textMuted]}>
                Photo Limit
              </Text>
              <Text style={[styles.value, isDarkMode && darkStyles.textLight]}>
                {data.photoLimit} photos
              </Text>
            </View>

            <View
              style={[
                styles.roomListContainer,
                isDarkMode && darkStyles.roomListContainerDark,
              ]}
            >
              <Text
                style={[
                  styles.roomListTitle,
                  isDarkMode && darkStyles.textLight,
                ]}
              >
                Floors & Rooms
              </Text>
              <View style={styles.detailRow}>
                <Text
                  style={[styles.label, isDarkMode && darkStyles.textMuted]}
                >
                  Total Floors
                </Text>
                <Text
                  style={[styles.value, isDarkMode && darkStyles.textLight]}
                >
                  {data.floorCount}
                </Text>
              </View>
              {data.roomsPerFloor.map((rooms, index) => (
                <View key={index} style={styles.roomItem}>
                  <Text
                    style={[
                      styles.roomText,
                      isDarkMode && darkStyles.textMuted,
                    ]}
                  >
                    Floor {index + 1}
                  </Text>
                  <View
                    style={[
                      styles.dottedLine,
                      isDarkMode && darkStyles.dottedLineDark,
                    ]}
                  />
                  <Text
                    style={[
                      styles.roomValue,
                      isDarkMode && darkStyles.textLight,
                    ]}
                  >
                    {rooms} rooms
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={[styles.footer, isDarkMode && darkStyles.footerDark]}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                isDarkMode && darkStyles.cancelButtonDark,
              ]}
              onPress={onCancel}
            >
              <Text
                style={[styles.cancelText, isDarkMode && darkStyles.textLight]}
              >
                Edit Details
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmButton} onPress={onConfirm}>
              <Text style={styles.confirmText}>Proceed</Text>
              <Ionicons
                name="arrow-forward"
                size={16}
                color="white"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: "white",
    width: "90%",
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    maxHeight: "85%",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 16,
  },
  iconWrapper: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FEF2F2",
    justifyContent: "center",
    alignItems: "center",
  },
  title: { fontSize: 20, fontWeight: "bold", color: "#1F2937" },
  subtitle: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  contentScroll: { paddingBottom: 10 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  label: { fontSize: 14, color: "#6B7280", fontWeight: "500" },
  value: {
    fontSize: 14,
    color: "#1F2937",
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
    marginLeft: 20,
  },
  roomListContainer: {
    marginTop: 15,
    backgroundColor: "#F9FAFB",
    padding: 12,
    borderRadius: 12,
  },
  roomListTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  roomItem: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  roomText: { fontSize: 13, color: "#6B7280" },
  dottedLine: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    borderStyle: "dashed",
    marginHorizontal: 8,
    position: "relative",
    top: 4,
  },
  roomValue: { fontSize: 13, color: "#111827", fontWeight: "600" },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  cancelText: { fontSize: 15, fontWeight: "600", color: "#4B5563" },
  confirmButton: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: PRIMARY_COLOR,
  },
  confirmText: { fontSize: 15, fontWeight: "bold", color: "white" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  iconWrapperDark: { backgroundColor: "#3F1D24" },
  roomListContainerDark: { backgroundColor: "#0F172A" },
  dottedLineDark: { borderBottomColor: "#334155" },
  footerDark: { borderTopColor: "#334155" },
  cancelButtonDark: { backgroundColor: "#0F172A" },
});
