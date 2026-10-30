import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const { height } = Dimensions.get("window");

interface MapInfoProps {
  visible: boolean;
  onClose: () => void;
}

export default function MapInfo({ visible, onClose }: MapInfoProps) {
  const { isDarkMode } = useTheme(); // ✅ Added hook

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
            isDarkMode && darkStyles.cardDark,
            { maxHeight: height * 0.75 },
          ]}
        >
          <View
            style={[
              styles.savedModalIconWrapper,
              isDarkMode
                ? { backgroundColor: "#1E3A8A" }
                : { backgroundColor: "#EAF2FF" },
            ]}
          >
            <Ionicons
              name="map"
              size={28}
              color={isDarkMode ? "#60A5FA" : "#4A90E2"}
            />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textLight,
              { marginBottom: 10 },
            ]}
          >
            About This Map
          </Text>

          <ScrollView
            style={{ width: "100%" }}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View
              style={[styles.infoBox, isDarkMode && darkStyles.infoBoxDark]}
            >
              {[
                {
                  icon: "navigate" as const,
                  color: "#4A90E2",
                  title: "Nearest Evacuation Route",
                  desc: "Finds the nearest evacuation center from your GPS and draws the fastest route.",
                },
                {
                  icon: "pin" as const,
                  color: "#C44D56",
                  title: "Custom Starting Point",
                  desc: "Pin a custom spot on the map and generate an evacuation route from there instead.",
                },
                {
                  icon: "resize" as const,
                  color: "#5CB85C",
                  title: "Distance vs. Displacement",
                  desc: "The summary shows road distance. The route view shows straight-line displacement to the center.",
                },
              ].map((item, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    marginBottom: i < 2 ? 12 : 0,
                  }}
                >
                  <View
                    style={[
                      styles.iconCircle,
                      isDarkMode && darkStyles.iconCircleDark,
                      { backgroundColor: item.color + "20" },
                    ]}
                  >
                    <Ionicons name={item.icon} size={16} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.itemTitle,
                        isDarkMode && darkStyles.textLight,
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.itemDesc,
                        isDarkMode && darkStyles.textMuted,
                      ]}
                    >
                      {item.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[
                styles.gotItButton,
                { backgroundColor: "#4A90E2", marginBottom: 4 },
              ]}
              onPress={onClose}
            >
              <Text style={styles.gotItButtonText}>Got It</Text>
            </TouchableOpacity>
          </ScrollView>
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
    padding: 25,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  savedModalIconWrapper: {
    width: 60,
    height: 60,
    backgroundColor: "#FFF",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -50,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 15,
  },
  savedModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  infoBox: {
    width: "100%",
    backgroundColor: "#F4F9FF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    flexShrink: 0,
  },
  itemTitle: {
    fontWeight: "700",
    fontSize: 13,
    color: "#222",
    marginBottom: 2,
  },
  itemDesc: { fontSize: 12, color: "#555", lineHeight: 17 },
  gotItButton: {
    flexDirection: "row",
    backgroundColor: "#5CB85C",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  gotItButtonText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  infoBoxDark: { backgroundColor: "#0F172A" },
  iconCircleDark: { backgroundColor: "#1E293B" },
});
