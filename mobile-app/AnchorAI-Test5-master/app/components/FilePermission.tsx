import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface FilePermissionProps {
  /** Controls modal visibility */
  visible: boolean;
  /** Called when the user taps "Allow" */
  onAllow: () => void;
  /** Called when the user taps "Don't Allow" */
  onDeny: () => void;
}

export default function FilePermission({
  visible,
  onAllow,
  onDeny,
}: FilePermissionProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.card, isDarkMode && darkStyles.card]}>
          {/* ── Icon badge ── */}
          <View
            style={[styles.iconWrapper, isDarkMode && darkStyles.iconWrapper]}
          >
            <Ionicons name="folder-open" size={36} color="#C44D56" />
          </View>

          {/* ── Title ── */}
          <Text style={[styles.title, isDarkMode && darkStyles.textPrimary]}>
            Allow File Access?
          </Text>

          {/* ── Description ── */}
          <Text
            style={[styles.description, isDarkMode && darkStyles.textSecondary]}
          >
            To generate and save your evacuation PDF guide, the app needs
            permission to read and write files on your device.
          </Text>

          {/* ── Permission detail rows ── */}
          <View style={[styles.detailBox, isDarkMode && darkStyles.detailBox]}>
            {PERMISSION_ITEMS.map((item) => (
              <View key={item.label} style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIconCircle,
                    { backgroundColor: isDarkMode ? item.darkBg : item.bg },
                  ]}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={16}
                    color={item.color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.detailLabel,
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.detailSub,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    {item.sub}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* ── Allow button ── */}
          <TouchableOpacity
            style={styles.allowButton}
            activeOpacity={0.85}
            onPress={onAllow}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.allowButtonText}>Allow Access</Text>
          </TouchableOpacity>

          {/* ── Deny button ── */}
          <TouchableOpacity
            style={[styles.denyButton, isDarkMode && darkStyles.denyButton]}
            activeOpacity={0.75}
            onPress={onDeny}
          >
            <Text
              style={[
                styles.denyButtonText,
                isDarkMode && darkStyles.denyButtonText,
              ]}
            >
              Don't Allow
            </Text>
          </TouchableOpacity>

          {/* ── Fine-print notice ── */}
          <Text style={[styles.notice, isDarkMode && darkStyles.noticeText]}>
            You can change this permission at any time in your device Settings.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

// ─── Permission detail items ────────────────────────────────────────────────

const PERMISSION_ITEMS = [
  {
    icon: "document-text-outline",
    label: "Generate PDF file",
    sub: "Creates your route guide as a PDF document",
    color: "#C44D56",
    bg: "#FCECEC",
    darkBg: "#3B1219", // Dark mode background variant
  },
  {
    icon: "save-outline",
    label: "Save to device storage",
    sub: "Stores the PDF so you can share or open it later",
    color: "#4A90E2",
    bg: "#EAF2FF",
    darkBg: "#1E3A8A", // Dark mode background variant
  },
  {
    icon: "share-social-outline",
    label: "Share via other apps",
    sub: "Opens the native share sheet to export the file",
    color: "#5CB85C",
    bg: "#EAFBEA",
    darkBg: "#064E3B", // Dark mode background variant
  },
];

// ─── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    backgroundColor: "#FFF",
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 14,
  },

  // ── Icon badge
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FCECEC",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },

  // ── Text
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 10,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: "#555",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 18,
  },

  // ── Permission detail box
  detailBox: {
    width: "100%",
    backgroundColor: "#FAFAFA",
    borderRadius: 14,
    padding: 14,
    marginBottom: 22,
    gap: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  detailIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#222",
    marginBottom: 2,
  },
  detailSub: {
    fontSize: 12,
    color: "#888",
    lineHeight: 17,
  },

  // ── Buttons
  allowButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#C44D56",
    width: "100%",
    paddingVertical: 15,
    borderRadius: 14,
    marginBottom: 10,
    shadowColor: "#C44D56",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  allowButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
  denyButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
    marginBottom: 14,
  },
  denyButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#666",
  },

  // ── Fine-print
  notice: {
    fontSize: 11,
    color: "#AAAAAA",
    textAlign: "center",
    lineHeight: 16,
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  card: { backgroundColor: "#1E293B" },
  iconWrapper: { backgroundColor: "#3B1219" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  detailBox: { backgroundColor: "#0F172A" },
  denyButton: { backgroundColor: "#334155" },
  denyButtonText: { color: "#F8FAFC" },
  noticeText: { color: "#64748B" },
});
