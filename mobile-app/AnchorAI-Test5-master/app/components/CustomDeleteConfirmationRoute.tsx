import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

export interface SavedRoute {
  id: string;
  centerId: string;
  centerName: string;
  centerAddress: string;
  distanceKm: string;
  durationMin: string;
  fromLabel: string;
  toLabel: string;
  sourceType: "current" | "custom";
  customLocationName: string | null;
  savedAt: string;
}

interface CustomDeleteConfirmationRouteProps {
  visible: boolean;
  deleteMode: "selected" | "all";
  itemsToDelete: SavedRoute[];
  onCancel: () => void;
  onConfirm: () => void;
}

export default function CustomDeleteConfirmationRoute({
  visible,
  deleteMode,
  itemsToDelete,
  onCancel,
  onConfirm,
}: CustomDeleteConfirmationRouteProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();
  const [showDeleteDetails, setShowDeleteDetails] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShowDeleteDetails(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.iconContainer,
              isDarkMode && darkStyles.iconContainer,
            ]}
          >
            <Ionicons name="trash-outline" size={35} color="#E14C5F" />
          </View>

          <Text
            style={[styles.modalTitle, isDarkMode && darkStyles.textPrimary]}
          >
            {deleteMode === "all" ? "Delete All Routes?" : "Delete Selected?"}
          </Text>

          <Text
            style={[
              styles.modalMessage,
              isDarkMode && darkStyles.textSecondary,
            ]}
          >
            Are you sure you want to delete{" "}
            <Text
              style={[
                { fontWeight: "bold" },
                isDarkMode && darkStyles.textPrimary,
              ]}
            >
              {deleteMode === "all" ? "ALL" : itemsToDelete.length}
            </Text>{" "}
            saved routes? This action cannot be undone.
          </Text>

          {itemsToDelete.length > 0 && (
            <>
              <TouchableOpacity
                style={styles.dropdownToggle}
                onPress={() => setShowDeleteDetails(!showDeleteDetails)}
              >
                <Text style={styles.dropdownToggleText}>
                  {showDeleteDetails ? "Hide Items" : "View Selected Items"}
                </Text>
                <Ionicons
                  name={showDeleteDetails ? "chevron-up" : "chevron-down"}
                  size={20}
                  color="#E14C5F"
                />
              </TouchableOpacity>

              {showDeleteDetails && (
                <View
                  style={[
                    styles.detailsContainer,
                    isDarkMode && darkStyles.detailsContainer,
                  ]}
                >
                  <ScrollView
                    showsVerticalScrollIndicator={true}
                    persistentScrollbar={true}
                    style={styles.scrollView}
                  >
                    {itemsToDelete.map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.itemCard,
                          isDarkMode && darkStyles.itemCard,
                        ]}
                      >
                        <Text
                          style={[
                            styles.itemName,
                            isDarkMode && darkStyles.textPrimary,
                          ]}
                        >
                          {item.centerName}
                        </Text>
                        <View style={styles.itemDataRow}>
                          <Text
                            style={[
                              styles.itemDataText,
                              isDarkMode && darkStyles.textSecondary,
                            ]}
                          >
                            • From:{" "}
                            {item.sourceType === "custom"
                              ? item.customLocationName || item.fromLabel
                              : "Current Location"}
                          </Text>
                          <Text
                            style={[
                              styles.itemDataText,
                              isDarkMode && darkStyles.textSecondary,
                            ]}
                          >
                            • To: {item.toLabel}
                          </Text>
                          <Text
                            style={[
                              styles.itemDataText,
                              isDarkMode && darkStyles.textSecondary,
                            ]}
                          >
                            • {item.distanceKm} km | {item.durationMin} mins
                          </Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}
            </>
          )}

          <TouchableOpacity style={styles.deleteButton} onPress={onConfirm}>
            <Text style={styles.deleteButtonText}>Yes, Delete</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cancelButton, isDarkMode && darkStyles.cancelButton]}
            onPress={onCancel}
          >
            <Text
              style={[
                styles.cancelButtonText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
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
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    width: "85%",
    maxWidth: 360,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  iconContainer: {
    backgroundColor: "#FEE2E2",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 10,
    lineHeight: 20,
  },
  dropdownToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    marginBottom: 10,
  },
  dropdownToggleText: {
    color: "#E14C5F",
    fontWeight: "600",
    fontSize: 14,
    marginRight: 5,
  },
  detailsContainer: {
    width: "100%",
    maxHeight: 180,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F0F0F0",
    marginBottom: 20,
  },
  scrollView: { width: "100%" },
  itemCard: {
    backgroundColor: "#F9FAFB",
    padding: 12,
    borderRadius: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  itemName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333",
    marginBottom: 4,
  },
  itemDataRow: {
    marginTop: 4,
  },
  itemDataText: { fontSize: 12, color: "#666", flexDirection: "row" },
  deleteButton: {
    backgroundColor: "#E14C5F",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  deleteButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "bold",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  iconContainer: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  detailsContainer: { borderColor: "#334155" },
  itemCard: { backgroundColor: "#0F172A", borderColor: "#334155" },
  cancelButton: { backgroundColor: "#334155" },
});
