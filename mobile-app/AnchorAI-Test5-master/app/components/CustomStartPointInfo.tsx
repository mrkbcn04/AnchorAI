import { Ionicons } from "@expo/vector-icons";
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

interface CustomStartPointInfoProps {
  visible: boolean;
  onClose: () => void;
}

// Cap the scrollable list at a fraction of screen height so the modal
// never overflows on smaller phones, no matter how many items are added.
const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const LIST_MAX_HEIGHT = SCREEN_HEIGHT * 0.42;

export default function CustomStartPointInfo({
  visible,
  onClose,
}: CustomStartPointInfoProps) {
  // 2. EXTRACT DARK MODE STATE
  const { isDarkMode } = useTheme();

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
            <Ionicons name="pin" size={26} color="#C44D56" />
          </View>

          <Text
            style={[
              styles.savedModalTitle,
              isDarkMode && darkStyles.textPrimary,
            ]}
          >
            Custom Starting Point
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
                icon: "locate" as const,
                color: "#C44D56",
                title: "Set Your Own Origin",
                desc: "Place a custom pin anywhere on the map as your starting point — great for planning a route from home, school, or any fixed location.",
              },
              {
                icon: "navigate-circle" as const,
                color: "#4A90E2",
                title: "Generate Route From Here",
                desc: "Once confirmed, tap Generate Evacuation Route and choose your custom location to find the nearest evacuation center from that spot.",
              },
              {
                icon: "move" as const,
                color: "#5CB85C",
                title: "Move the Map to Place the Pin",
                desc: "The pin stays in the center of your screen. Drag the map underneath it, then let go to set your starting point.",
              },
              {
                icon: "arrow-up-circle" as const,
                color: "#C44D56",
                title: "Drag the Container Up",
                desc: "The container is lowered so you can see the whole map. When you're done placing the pin, drag it back up to name and confirm your location.",
              },
              {
                icon: "pencil" as const,
                color: "#4A90E2",
                title: "Edit Name",
                desc: "Tap 'Edit Location Name' to rename a saved location. The pin stays where it is.",
              },
              {
                icon: "pin" as const,
                color: "#5CB85C",
                title: "Change Pin Location",
                desc: "Tap 'Change Pin Location' to move a saved location. The pin returns to the center of the map, wherever you are now.",
              },
              {
                icon: "checkmark-circle" as const,
                color: "#5CB85C",
                title: "Confirm",
                desc: "Tap 'Confirm custom starting point' to save the location.",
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

          <TouchableOpacity
            style={[styles.gotItButton, { backgroundColor: "#C44D56" }]}
            onPress={onClose}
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
  gotItButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginTop: 14,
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
