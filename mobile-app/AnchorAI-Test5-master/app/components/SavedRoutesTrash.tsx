import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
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
import { darkColors, lightColors } from "../../constants/colors";
import { useTheme } from "../../context/ThemeContext";
import SavedRoutesLimitModal from "./SavedRoutesLimitModal";

const APP_COLOR = "#DF475A";
const SLIDE_DISTANCE = 800;

export interface SavedRoutesTrashItem {
  id: string;
  _id?: string;
  centerName: string;
  sourceType: "current" | "custom";
  savedAt: string;
  trashedAt?: string;
}

interface SavedRoutesTrashProps {
  visible: boolean;
  onClose: () => void;
  routes: SavedRoutesTrashItem[];
  activeCount?: number;
  limit?: number;
  onRefresh?: () => void;
}

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getDaysLeft = (trashedAt?: string) => {
  if (!trashedAt) return 30;
  const trashedDate = new Date(trashedAt);
  const now = new Date();
  const diffDays = Math.floor(
    (now.getTime() - trashedDate.getTime()) / (1000 * 3600 * 24),
  );
  return Math.max(0, 30 - diffDays);
};

export default function SavedRoutesTrash({
  visible,
  onClose,
  routes,
  activeCount = 0,
  limit = 20,
  onRefresh,
}: SavedRoutesTrashProps) {
  const { isDarkMode } = useTheme();
  const { user } = useUser();
  const colors = isDarkMode ? darkColors : lightColors;

  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [limitExceededCount, setLimitExceededCount] = useState<number | null>(
    null,
  );

  const slideAnim = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setSelectedItems([]);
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
      slideAnim.setValue(SLIDE_DISTANCE);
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
        toValue: SLIDE_DISTANCE,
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
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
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

  const toggleSelection = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleRestore = async () => {
    if (selectedItems.length === 0) return;

    if (activeCount + selectedItems.length > limit) {
      setLimitExceededCount(selectedItems.length);
      return;
    }

    try {
      const netInfo = await NetInfo.fetch();
      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user?.id) accountId = user.id;

      let email = await AsyncStorage.getItem("userEmail");
      if (!email && user?.primaryEmailAddress?.emailAddress) {
        email = user.primaryEmailAddress.emailAddress;
      }

      const raw = await AsyncStorage.getItem("savedEvacRoutes");
      if (raw) {
        const parsed = JSON.parse(raw);
        const updated = parsed.map((r: any) =>
          selectedItems.includes(r.id)
            ? { ...r, isTrashed: false, trashedAt: null }
            : r,
        );
        await AsyncStorage.setItem("savedEvacRoutes", JSON.stringify(updated));
      }

      if ((accountId || email) && netInfo.isConnected) {
        const response = await fetch(
          `${process.env.EXPO_PUBLIC_MB}/api/evac-routes/restore-routes`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
            },
            body: JSON.stringify({ accountId, email, routeIds: selectedItems }),
          },
        );
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          Alert.alert("Error", errData.error || "Failed to restore routes.");
        }
      }

      const restoredCount = selectedItems.length;
      setSelectedItems([]);
      if (onRefresh) onRefresh();
      if (restoredCount === routes.length) handleClose();
    } catch (e) {
      Alert.alert("Error", "Failed to restore routes.");
    }
  };

  const handlePermanentDelete = () => {
    if (selectedItems.length === 0) return;
    Alert.alert(
      "Permanent Delete",
      "Are you sure you want to permanently delete the selected routes? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const netInfo = await NetInfo.fetch();
              let accountId = await AsyncStorage.getItem("accountId");
              if (!accountId && user?.id) accountId = user.id;

              let email = await AsyncStorage.getItem("userEmail");
              if (!email && user?.primaryEmailAddress?.emailAddress) {
                email = user.primaryEmailAddress.emailAddress;
              }

              const raw = await AsyncStorage.getItem("savedEvacRoutes");
              if (raw) {
                const parsed = JSON.parse(raw);
                const updated = parsed.filter(
                  (r: any) => !selectedItems.includes(r.id),
                );
                await AsyncStorage.setItem(
                  "savedEvacRoutes",
                  JSON.stringify(updated),
                );
              }

              if ((accountId || email) && netInfo.isConnected) {
                const response = await fetch(
                  `${process.env.EXPO_PUBLIC_MB}/api/evac-routes/permanent-delete`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${process.env.EXPO_PUBLIC_AK}`,
                    },
                    body: JSON.stringify({
                      accountId,
                      email,
                      routeIds: selectedItems,
                    }),
                  },
                );
                if (!response.ok) {
                  const errData = await response.json().catch(() => ({}));
                  Alert.alert(
                    "Error",
                    errData.error || "Failed to delete routes.",
                  );
                }
              }

              const deletedCount = selectedItems.length;
              setSelectedItems([]);
              if (onRefresh) onRefresh();
              if (deletedCount === routes.length) handleClose();
            } catch (e) {
              Alert.alert("Error", "Failed to delete routes.");
            }
          },
        },
      ],
    );
  };

  if (!visible) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  styles.modalContent,
                  { backgroundColor: colors.background },
                  { transform: [{ translateY: slideAnim }] },
                ]}
              >
                <View
                  style={[
                    styles.trashHeader,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={styles.dragHandleContainer}
                    {...panResponder.panHandlers}
                  >
                    <View
                      style={[
                        styles.dragHandle,
                        { backgroundColor: isDarkMode ? "#334155" : "#E2E8F0" },
                      ]}
                    />
                  </View>
                  <View style={styles.headerRow}>
                    <TouchableOpacity onPress={handleClose}>
                      <Ionicons name="close" size={24} color={APP_COLOR} />
                    </TouchableOpacity>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      Trash Bin
                    </Text>
                    <View style={{ width: 24 }} />
                  </View>
                </View>

                <ScrollView contentContainerStyle={{ padding: 20 }}>
                  <Text
                    style={[styles.noticeText, { color: colors.textSecondary }]}
                  >
                    Deleted items stay here for 30 days. You can restore them or
                    delete them permanently anytime.
                  </Text>

                  {routes.length === 0 ? (
                    <View style={styles.emptyTrashCard}>
                      <Ionicons
                        name="trash-outline"
                        size={48}
                        color={colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.emptyTrashTitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        No items in trash.
                      </Text>
                    </View>
                  ) : (
                    routes.map((route: SavedRoutesTrashItem) => {
                      const daysLeft = getDaysLeft(route.trashedAt);
                      const isSelected = selectedItems.includes(route.id);
                      return (
                        <TouchableOpacity
                          key={route.id}
                          activeOpacity={0.7}
                          onPress={() => toggleSelection(route.id)}
                          style={[
                            styles.trashItemCard,
                            {
                              backgroundColor: colors.card,
                              borderColor: isSelected
                                ? APP_COLOR
                                : colors.border,
                              borderWidth: isSelected ? 2 : 1,
                            },
                          ]}
                        >
                          <View style={{ marginRight: 12 }}>
                            {isSelected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={24}
                                color={APP_COLOR}
                              />
                            ) : (
                              <Ionicons
                                name="ellipse-outline"
                                size={24}
                                color={colors.textSecondary}
                              />
                            )}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.trashItemName,
                                { color: colors.text },
                              ]}
                            >
                              {route.centerName}
                            </Text>
                            <Text
                              style={[
                                styles.trashItemCat,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {route.sourceType === "custom"
                                ? "Custom Starting Point"
                                : "Current Location"}{" "}
                              • {route.savedAt}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.daysLeftBadge,
                              {
                                backgroundColor:
                                  daysLeft <= 3
                                    ? "#FEE2E2"
                                    : withAlpha(APP_COLOR, "1F"),
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.daysLeftText,
                                {
                                  color: daysLeft <= 3 ? "#DC2626" : APP_COLOR,
                                },
                              ]}
                            >
                              {daysLeft} days left
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  )}
                  <View style={{ height: 100 }} />
                </ScrollView>

                {selectedItems.length > 0 && (
                  <View
                    style={[
                      styles.deleteBarContainer,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                        shadowOpacity: isDarkMode ? 0.4 : 0.15,
                      },
                    ]}
                  >
                    <View style={styles.deleteBarCount}>
                      <Text
                        style={[
                          styles.deleteBarCountText,
                          { color: colors.text },
                        ]}
                      >
                        {selectedItems.length} selected
                      </Text>
                    </View>
                    <View style={styles.deleteBarActions}>
                      <TouchableOpacity
                        onPress={handleRestore}
                        style={[
                          styles.actionBtn,
                          { backgroundColor: "#3A7BD5" },
                        ]}
                      >
                        <Ionicons
                          name="refresh-outline"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text style={styles.actionBtnText}>Restore</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handlePermanentDelete}
                        style={[
                          styles.actionBtn,
                          { backgroundColor: APP_COLOR, marginLeft: 8 },
                        ]}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text style={styles.actionBtnText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </Animated.View>
            </TouchableWithoutFeedback>
          </Animated.View>
        </TouchableWithoutFeedback>
      </Modal>

      <SavedRoutesLimitModal
        visible={limitExceededCount !== null}
        onClose={() => setLimitExceededCount(null)}
        attemptedCount={limitExceededCount || 0}
        limit={limit}
      />
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    height: "85%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  trashHeader: {
    borderBottomWidth: 1,
    paddingBottom: 16,
  },
  dragHandleContainer: {
    paddingVertical: 12,
    alignItems: "center",
    width: "100%",
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold" },
  noticeText: {
    marginBottom: 15,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  emptyTrashCard: {
    alignItems: "center",
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "transparent",
  },
  emptyTrashTitle: { fontSize: 16, fontWeight: "700", marginTop: 10 },
  trashItemCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  trashItemName: { fontSize: 16, fontWeight: "bold" },
  trashItemCat: { fontSize: 13, marginTop: 4 },
  daysLeftBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  daysLeftText: { fontSize: 12, fontWeight: "bold" },
  deleteBarContainer: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    borderRadius: 50,
    paddingVertical: 12,
    paddingLeft: 22,
    paddingRight: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 10,
    zIndex: 100,
  },
  deleteBarCount: { flexDirection: "row", alignItems: "center" },
  deleteBarCountText: { fontWeight: "700", fontSize: 14 },
  deleteBarActions: { flexDirection: "row", alignItems: "center" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
    marginLeft: 6,
  },
});
