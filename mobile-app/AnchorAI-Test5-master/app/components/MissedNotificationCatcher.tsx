import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BagItem } from "../(tabs)/bag/bag-content";
import { useTheme } from "../../context/ThemeContext"; // ✅ Added ThemeContext

const APP_COLOR = "#DF475A";

interface MissedItemDetail {
  name: string;
  category: string;
  quantity: string;
  expiryDateStr: string;
}

export default function MissedNotificationCatcher() {
  const { user } = useUser();
  const { isDarkMode } = useTheme(); // ✅ Added hook
  const [missedCount, setMissedCount] = useState(0);
  const [missedItems, setMissedItems] = useState<MissedItemDetail[]>([]);
  const [showMissedModal, setShowMissedModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (!user) return;
    const checkMissedNotifications = async () => {
      try {
        const bagKey = `bag-data-${user.id}`;
        const bagJson = await AsyncStorage.getItem(bagKey);
        if (!bagJson) return;
        const items: BagItem[] = JSON.parse(bagJson);

        const historyJson = await AsyncStorage.getItem("notification_history");
        let history = historyJson ? JSON.parse(historyJson) : [];
        let historyChanged = false;
        let newMissedCount = 0;
        let newMissedItems: MissedItemDetail[] = [];

        const now = new Date();
        now.setHours(0, 0, 0, 0);

        for (const item of items) {
          if (!item.expiryDate) continue;

          const { mm, dd, yyyy } = item.expiryDate;
          const expiryDate = new Date(
            parseInt(yyyy),
            parseInt(mm) - 1,
            parseInt(dd),
          );
          expiryDate.setHours(0, 0, 0, 0);

          if (expiryDate < now) {
            const alreadyLogged = history.some(
              (h: any) =>
                h.itemName === item.name &&
                (h.daysLeft === "Expired" || h.title.includes("Expired")),
            );
            if (!alreadyLogged) {
              const missedEntry = {
                id: `missed-${item.id}-${Date.now()}`,
                title: "🚨 Item Expired (Missed)",
                body: `The ${item.name} expired on ${mm}/${dd}/${yyyy}.`,
                date: new Date().toLocaleString(),
                itemName: item.name,
                itemCategory: item.category,
                quantity: item.quantity,
                daysLeft: "Expired",
              };

              history = [missedEntry, ...history];
              newMissedCount++;
              historyChanged = true;

              newMissedItems.push({
                name: item.name,
                category: item.category,
                quantity: item.quantity,
                expiryDateStr: `${mm}/${dd}/${yyyy}`,
              });
            }
          }
        }

        if (historyChanged) {
          await AsyncStorage.setItem(
            "notification_history",
            JSON.stringify(history),
          );
          setMissedCount(newMissedCount);
          setMissedItems(newMissedItems);
          if (newMissedCount > 0) setShowMissedModal(true);
        }
      } catch (e) {}
    };
    checkMissedNotifications();
  }, [user]);

  return (
    <>
      <Modal
        visible={showMissedModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMissedModal(false)}
      >
        <View style={styles.overlay}>
          <View
            style={[styles.modalContainer, isDarkMode && darkStyles.cardDark]}
          >
            <Text style={styles.alertIcon}>🚨</Text>

            <Text
              style={[styles.modalTitle, isDarkMode && darkStyles.textLight]}
            >
              Missed Notifications
            </Text>

            <Text
              style={[styles.modalMessage, isDarkMode && darkStyles.textMuted]}
            >
              You have missed {missedCount}{" "}
              {missedCount === 1 ? "notification" : "notifications"} on your
              To-Go Bag.
            </Text>

            <TouchableOpacity
              style={styles.dropdownToggle}
              onPress={() => setShowDetails(!showDetails)}
            >
              <Text style={styles.dropdownToggleText}>
                {showDetails ? "Hide Details" : "View Details"}
              </Text>
              <Ionicons
                name={showDetails ? "chevron-up" : "chevron-down"}
                size={20}
                color={APP_COLOR}
              />
            </TouchableOpacity>

            {showDetails && (
              <View
                style={[
                  styles.detailsContainer,
                  isDarkMode && darkStyles.detailsContainerDark,
                ]}
              >
                <ScrollView
                  showsVerticalScrollIndicator={true}
                  persistentScrollbar={true}
                  style={styles.scrollView}
                >
                  {missedItems.map((item, index) => (
                    <View
                      key={index}
                      style={[
                        styles.itemCard,
                        isDarkMode && darkStyles.itemCardDark,
                      ]}
                    >
                      <Text
                        style={[
                          styles.itemName,
                          isDarkMode && darkStyles.textLight,
                        ]}
                      >
                        {item.name}
                      </Text>
                      <View style={styles.itemDataRow}>
                        <Text
                          style={[
                            styles.itemDataText,
                            isDarkMode && darkStyles.textMuted,
                          ]}
                        >
                          • Category: {item.category}
                        </Text>
                        <Text
                          style={[
                            styles.itemDataText,
                            isDarkMode && darkStyles.textMuted,
                          ]}
                        >
                          • Qty: {item.quantity}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.itemDataText,
                          isDarkMode && darkStyles.textMuted,
                        ]}
                      >
                        • Expired On: {item.expiryDateStr}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            <TouchableOpacity
              style={styles.okayButton}
              onPress={() => {
                setShowMissedModal(false);
                setShowDetails(false);
              }}
            >
              <Text style={styles.okayButtonText}>Okay</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  alertIcon: { fontSize: 48, marginBottom: 10 },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 15,
  },
  dropdownToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    marginBottom: 15,
  },
  dropdownToggleText: {
    color: APP_COLOR,
    fontWeight: "600",
    fontSize: 15,
    marginRight: 5,
  },
  detailsContainer: {
    width: "100%",
    maxHeight: 180,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F3F4F6",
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
    fontSize: 15,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 4,
  },
  itemDataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  itemDataText: { fontSize: 13, color: "#6B7280" },
  okayButton: {
    backgroundColor: APP_COLOR,
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  okayButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});

const darkStyles = StyleSheet.create({
  cardDark: { backgroundColor: "#1E293B" },
  textLight: { color: "#F8FAFC" },
  textMuted: { color: "#94A3B8" },
  detailsContainerDark: { borderColor: "#334155" },
  itemCardDark: { backgroundColor: "#0F172A", borderColor: "#334155" },
});
