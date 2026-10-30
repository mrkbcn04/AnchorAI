import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 1. IMPORT THEME CONTEXT
import { useTheme } from "../../context/ThemeContext";

interface MapsQuickGuideProps {
  visible: boolean;
  // Updated to pass the checkbox state back to the parent component
  onClose: (dontShowAgain: boolean) => void;
}

// Cap the scrollable list at a fraction of screen height so the modal
// never overflows on smaller phones, no matter how many items are added.
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const LIST_MAX_HEIGHT = SCREEN_HEIGHT * 0.4;

export default function MapsQuickGuide({
  visible,
  onClose,
}: MapsQuickGuideProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

  // 3. CHECKBOX STATE
  const [dontShowAgain, setDontShowAgain] = useState(false);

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
            isDarkMode && darkStyles.modalContainer,
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              { backgroundColor: isDarkMode ? "#3B1219" : "#FCECEC" },
            ]}
          >
            <Ionicons name="map" size={26} color="#C44D56" />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Map Quick Guide
          </Text>

          <ScrollView
            style={[styles.listScroll, { maxHeight: LIST_MAX_HEIGHT }]}
            contentContainerStyle={[
              styles.listCard,
              isDarkMode && darkStyles.listCardBg,
            ]}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled
          >
            {[
              {
                icon: "move" as const,
                color: "#5CB85C",
                title: "Navigate the Map",
                desc: "Press and drag the map to explore your surroundings and view different areas.",
              },
              {
                icon: "location" as const,
                color: "#C44D56",
                title: "Pinned Evacuation Centers",
                desc: "Tap any pinned evacuation center icon to get a directed route straight to that facility.",
              },
              {
                icon: "search" as const,
                color: "#4A90E2",
                title: "Search Routes",
                desc: "Use the search bar at the top to quickly find evacuation routes or nearby safe zones.",
              },
              {
                icon: "navigate-circle" as const,
                color: "#E67E22",
                title: "Generate Evacuation Route",
                desc: "Tap 'Generate Evacuation Route' to automatically calculate the safest and fastest path.",
              },
              {
                icon: "pin" as const,
                color: "#9B59B6",
                title: "Custom Starting Point",
                desc: "Set a custom starting point on the map to generate an evacuation route from that area.",
              },
            ].map((item, index, arr) => (
              <View
                key={index}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  marginBottom: index !== arr.length - 1 ? 10 : 0,
                }}
              >
                <View
                  style={{
                    backgroundColor: "white",
                    padding: 6,
                    borderRadius: 10,
                    marginRight: 10,
                    shadowColor: "#000",
                    shadowOpacity: 0.05,
                    shadowRadius: 3,
                    elevation: 2,
                  }}
                >
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.itemTitle,
                      isDarkMode && darkStyles.textPrimary,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      styles.itemDesc,
                      isDarkMode && darkStyles.textSecondary,
                    ]}
                  >
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* 4. DON'T SHOW AGAIN CHECKBOX */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setDontShowAgain(!dontShowAgain)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={dontShowAgain ? "checkbox" : "square-outline"}
              size={20}
              color={
                dontShowAgain ? "#C44D56" : isDarkMode ? "#94A3B8" : "#888"
              }
            />
            <Text
              style={[
                styles.checkboxText,
                isDarkMode && darkStyles.textSecondary,
              ]}
            >
              Don't show this again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
            // Pass the boolean state up to the parent when closing
            onPress={() => onClose(dontShowAgain)}
          >
            <Text style={styles.gotItButtonText}>Got It</Text>
          </TouchableOpacity>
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
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  savedModalIconWrapper: {
    width: 50,
    height: 50,
    backgroundColor: "#FFF",
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -40,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 10,
  },
  savedModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  listScroll: {
    width: "100%",
  },
  listCard: {
    width: "100%",
    backgroundColor: "#FFF4F4",
    borderRadius: 14,
    padding: 12,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 1,
  },
  itemDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: "#666",
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 12,
    marginBottom: 14,
    marginLeft: 2,
  },
  checkboxText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#555",
  },
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  gotItButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});

// 3. DARK STYLES
const darkStyles = StyleSheet.create({
  modalContainer: { backgroundColor: "#1E293B" },
  textPrimary: { color: "#F8FAFC" },
  textSecondary: { color: "#94A3B8" },
  listCardBg: { backgroundColor: "#0F172A" },
});
