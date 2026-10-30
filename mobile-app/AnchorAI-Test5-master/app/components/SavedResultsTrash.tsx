import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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

import SavedResultsLimitModal from "./SavedResultsLimitModal";

const API_BASE_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const APP_COLOR = "#DF475A";
const RESTORE_GREEN = "#16A34A";
const DELETE_RED = "#EF4444";
const SLIDE_DISTANCE = 800;
const MAX_SAVED_LIMIT = 20;

type TrashAction = "restore" | "delete";

interface PendingConfirm {
  action: TrashAction;
  ids: string[];
}

export interface SavedResultsTrashItem {
  id: string;
  _id?: string;
  structureName?: string;
  classification?: string;
  category?: string;
  hazardType?: string;
  date: string;
  trashedAt?: string;
}

interface SavedResultsTrashProps {
  visible: boolean;
  onClose: () => void;
  items: SavedResultsTrashItem[];
  activeCount?: number;
  onActionComplete?: (
    action: TrashAction,
    ids: string[],
  ) => Promise<void> | void;
  onSuccess?: () => Promise<void> | void;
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

const getItemName = (item: SavedResultsTrashItem) =>
  item.structureName || item.classification || "Assessment";

export default function SavedResultsTrash({
  visible,
  onClose,
  items,
  activeCount = 0,
  onActionComplete,
  onSuccess,
}: SavedResultsTrashProps) {
  const { isDarkMode } = useTheme();
  const { user } = useUser();
  const colors = isDarkMode ? darkColors : lightColors;
  const neutralButton = isDarkMode ? "#334155" : "#F1F5F9";

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [limitExceededCount, setLimitExceededCount] = useState<number | null>(
    null,
  );

  const slideAnim = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const confirmAnim = useRef(new Animated.Value(0)).current;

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
      slideAnim.setValue(SLIDE_DISTANCE);
      fadeAnim.setValue(0);
      confirmAnim.setValue(0);
      setSelectionMode(false);
      setSelectedIds([]);
      setConfirm(null);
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

  const openConfirm = (action: TrashAction, ids: string[]) => {
    if (ids.length === 0) return;
    confirmAnim.setValue(0);
    setConfirm({ action, ids });
    Animated.timing(confirmAnim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  };

  const closeConfirm = () => {
    Animated.timing(confirmAnim, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => setConfirm(null));
  };

  const handleConfirmPress = async () => {
    if (!confirm) return;
    const { action, ids } = confirm;

    if (action === "restore") {
      if (activeCount + ids.length > MAX_SAVED_LIMIT) {
        setLimitExceededCount(ids.length);
        closeConfirm();
        return;
      }
    }

    const totalItemsBeforeAction = items.length;
    const targetItems = items.filter((i) => ids.includes(i.id));

    // Collect both custom `id` and MongoDB `_id` for complete backend compatibility
    const allTargetIds = Array.from(
      new Set(
        targetItems
          .flatMap((i) => [String(i.id), i._id ? String(i._id) : null])
          .filter((v): v is string => Boolean(v)),
      ),
    );

    setIsProcessing(true);
    try {
      const netInfo = await NetInfo.fetch();
      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user?.id) accountId = user.id;

      let userEmail = await AsyncStorage.getItem("userEmail");
      if (!userEmail && user?.primaryEmailAddress?.emailAddress) {
        userEmail = user.primaryEmailAddress.emailAddress;
      }

      const endpoint = action === "restore" ? "restore" : "permanent-delete";

      // 1. Update local AsyncStorage keys immediately
      for (const storageKey of ["SAVED_RESULTS", "savedAssessments"]) {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          let parsed = JSON.parse(raw);
          if (action === "restore") {
            parsed = parsed.map((item: any) =>
              allTargetIds.includes(String(item.id)) ||
              (item._id && allTargetIds.includes(String(item._id)))
                ? { ...item, isTrashed: false, trashedAt: undefined }
                : item,
            );
          } else if (action === "delete") {
            parsed = parsed.filter(
              (item: any) =>
                !allTargetIds.includes(String(item.id)) &&
                !(item._id && allTargetIds.includes(String(item._id))),
            );
          }
          await AsyncStorage.setItem(storageKey, JSON.stringify(parsed));
        }
      }

      // 2. Immediately update parent React state in saved-results.tsx
      if (onActionComplete) {
        await onActionComplete(action, allTargetIds);
      }

      // 3. Persist to server and await completion before refreshing from server
      if ((accountId || userEmail) && netInfo.isConnected) {
        const response = await fetch(
          `${API_BASE_URL}/api/savedAssessments/${endpoint}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              accountId,
              email: userEmail,
              ids: allTargetIds,
            }),
          },
        );

        if (!response.ok) {
          const resData = await response.json().catch(() => ({}));
          Alert.alert("Error", resData.error || `Failed to ${action} items.`);
        } else if (onSuccess) {
          await onSuccess();
        }
      }

      closeConfirm();
      exitSelectionMode();
      if (totalItemsBeforeAction === ids.length) {
        handleClose();
      }
    } catch (error) {
      Alert.alert(
        "Error",
        `An error occurred while trying to ${action} items.`,
      );
      closeConfirm();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRequestClose = () => {
    if (confirm) {
      closeConfirm();
    } else {
      handleClose();
    }
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : items.map((i) => i.id));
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

  const confirmContent = useMemo(() => {
    if (!confirm) return null;
    const count = confirm.ids.length;
    const single =
      count === 1 ? items.find((i) => i.id === confirm.ids[0]) : undefined;
    const subject = single
      ? `"${getItemName(single)}"`
      : `these ${count} items`;

    if (confirm.action === "restore") {
      return {
        icon: "arrow-undo-outline" as const,
        color: RESTORE_GREEN,
        title: count === 1 ? "Restore result?" : "Restore results?",
        message: `Are you sure you want to restore ${subject}? ${
          count === 1 ? "It" : "They"
        } will go back to your saved results.`,
        confirmLabel: count === 1 ? "Restore" : `Restore (${count})`,
      };
    }
    return {
      icon: "trash-outline" as const,
      color: DELETE_RED,
      title: count === 1 ? "Delete result?" : "Delete results?",
      message: `Are you sure you want to delete ${subject} permanently? This can't be undone.`,
      confirmLabel: count === 1 ? "Delete" : `Delete (${count})`,
    };
  }, [confirm, items]);

  if (!visible) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={handleRequestClose}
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
                    <View style={styles.headerSide}>
                      <TouchableOpacity onPress={handleClose}>
                        <Ionicons name="close" size={24} color={APP_COLOR} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      {selectionMode
                        ? `${selectedIds.length} selected`
                        : "Trash Bin"}
                    </Text>
                    <View style={[styles.headerSide, styles.headerSideRight]}>
                      {selectionMode ? (
                        <TouchableOpacity onPress={exitSelectionMode}>
                          <Text style={styles.headerActionText}>Cancel</Text>
                        </TouchableOpacity>
                      ) : items.length > 0 ? (
                        <TouchableOpacity
                          onPress={() => setSelectionMode(true)}
                          hitSlop={8}
                        >
                          <Ionicons
                            name="checkbox-outline"
                            size={24}
                            color={APP_COLOR}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>

                <ScrollView contentContainerStyle={{ padding: 20 }}>
                  <Text
                    style={[styles.noticeText, { color: colors.textSecondary }]}
                  >
                    Deleted items stay here for 30 days. You can restore them or
                    delete them permanently anytime.
                  </Text>

                  {selectionMode && items.length > 0 && (
                    <TouchableOpacity
                      style={styles.selectAllRow}
                      activeOpacity={0.7}
                      onPress={toggleSelectAll}
                    >
                      <Ionicons
                        name={allSelected ? "checkbox" : "square-outline"}
                        size={22}
                        color={allSelected ? APP_COLOR : colors.textSecondary}
                      />
                      <Text
                        style={[styles.selectAllText, { color: colors.text }]}
                      >
                        Select all ({items.length})
                      </Text>
                    </TouchableOpacity>
                  )}

                  {items.length === 0 ? (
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
                    items.map((item: SavedResultsTrashItem) => {
                      const daysLeft = getDaysLeft(item.trashedAt);
                      const isSelected = selectedIds.includes(item.id);
                      return (
                        <TouchableOpacity
                          key={item.id}
                          activeOpacity={selectionMode ? 0.7 : 1}
                          onPress={() => {
                            if (selectionMode) toggleSelected(item.id);
                          }}
                          onLongPress={() => {
                            if (!selectionMode) {
                              setSelectionMode(true);
                              setSelectedIds([item.id]);
                            }
                          }}
                          style={[
                            styles.trashItemCard,
                            {
                              backgroundColor: isSelected
                                ? withAlpha(APP_COLOR, isDarkMode ? "24" : "10")
                                : colors.card,
                              borderColor: isSelected
                                ? APP_COLOR
                                : colors.border,
                            },
                          ]}
                        >
                          <View style={styles.itemTopRow}>
                            {selectionMode && (
                              <Ionicons
                                name={
                                  isSelected ? "checkbox" : "square-outline"
                                }
                                size={24}
                                color={
                                  isSelected ? APP_COLOR : colors.textSecondary
                                }
                                style={{ marginRight: 12 }}
                              />
                            )}
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.trashItemName,
                                  { color: colors.text },
                                ]}
                              >
                                {getItemName(item)}
                              </Text>
                              <Text
                                style={[
                                  styles.trashItemCat,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                {item.category || item.hazardType} •{" "}
                                {new Date(item.date).toLocaleDateString()}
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
                                    color:
                                      daysLeft <= 3 ? "#DC2626" : APP_COLOR,
                                  },
                                ]}
                              >
                                {daysLeft} days left
                              </Text>
                            </View>
                          </View>

                          {!selectionMode && (
                            <View style={styles.itemActionsRow}>
                              <TouchableOpacity
                                activeOpacity={0.8}
                                style={[
                                  styles.itemActionButton,
                                  { backgroundColor: `${RESTORE_GREEN}1A` },
                                ]}
                                onPress={() =>
                                  openConfirm("restore", [item.id])
                                }
                              >
                                <Ionicons
                                  name="arrow-undo-outline"
                                  size={16}
                                  color={RESTORE_GREEN}
                                />
                                <Text
                                  style={[
                                    styles.itemActionText,
                                    { color: RESTORE_GREEN },
                                  ]}
                                >
                                  Restore
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                activeOpacity={0.8}
                                style={[
                                  styles.itemActionButton,
                                  { backgroundColor: `${DELETE_RED}1A` },
                                ]}
                                onPress={() => openConfirm("delete", [item.id])}
                              >
                                <Ionicons
                                  name="trash-outline"
                                  size={16}
                                  color={DELETE_RED}
                                />
                                <Text
                                  style={[
                                    styles.itemActionText,
                                    { color: DELETE_RED },
                                  ]}
                                >
                                  Delete now
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>

                {selectionMode && (
                  <View
                    style={[
                      styles.actionBar,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.8}
                      disabled={selectedIds.length === 0}
                      style={[
                        styles.barButton,
                        { backgroundColor: RESTORE_GREEN },
                        selectedIds.length === 0 && styles.barButtonDisabled,
                      ]}
                      onPress={() => openConfirm("restore", selectedIds)}
                    >
                      <Ionicons
                        name="arrow-undo-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.barButtonText}>
                        Restore
                        {selectedIds.length > 0
                          ? ` (${selectedIds.length})`
                          : ""}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      disabled={selectedIds.length === 0}
                      style={[
                        styles.barButton,
                        { backgroundColor: DELETE_RED },
                        selectedIds.length === 0 && styles.barButtonDisabled,
                      ]}
                      onPress={() => openConfirm("delete", selectedIds)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.barButtonText}>
                        Delete
                        {selectedIds.length > 0
                          ? ` (${selectedIds.length})`
                          : ""}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Animated.View>
            </TouchableWithoutFeedback>

            {confirm && confirmContent && (
              <TouchableWithoutFeedback
                onPress={!isProcessing ? closeConfirm : undefined}
              >
                <Animated.View
                  style={[styles.confirmBackdrop, { opacity: confirmAnim }]}
                >
                  <TouchableWithoutFeedback>
                    <Animated.View
                      style={[
                        styles.confirmCard,
                        { backgroundColor: colors.card },
                        {
                          transform: [
                            {
                              scale: confirmAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.92, 1],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.confirmIconCircle,
                          { backgroundColor: `${confirmContent.color}1A` },
                        ]}
                      >
                        <Ionicons
                          name={confirmContent.icon}
                          size={28}
                          color={confirmContent.color}
                        />
                      </View>
                      <Text
                        style={[styles.confirmTitle, { color: colors.text }]}
                      >
                        {confirmContent.title}
                      </Text>
                      <Text
                        style={[
                          styles.confirmMessage,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {confirmContent.message}
                      </Text>
                      <View style={styles.confirmButtonsRow}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isProcessing}
                          style={[
                            styles.confirmButton,
                            { backgroundColor: neutralButton },
                          ]}
                          onPress={closeConfirm}
                        >
                          <Text
                            style={[
                              styles.confirmButtonText,
                              { color: colors.text },
                            ]}
                          >
                            Cancel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isProcessing}
                          style={[
                            styles.confirmButton,
                            {
                              backgroundColor: confirmContent.color,
                              opacity: isProcessing ? 0.7 : 1,
                            },
                          ]}
                          onPress={handleConfirmPress}
                        >
                          {isProcessing ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                          ) : (
                            <Text
                              style={[
                                styles.confirmButtonText,
                                { color: "#FFFFFF" },
                              ]}
                            >
                              {confirmContent.confirmLabel}
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </Animated.View>
                  </TouchableWithoutFeedback>
                </Animated.View>
              </TouchableWithoutFeedback>
            )}
          </Animated.View>
        </TouchableWithoutFeedback>
      </Modal>

      <SavedResultsLimitModal
        visible={limitExceededCount !== null}
        onClose={() => setLimitExceededCount(null)}
        attemptedCount={limitExceededCount || 0}
        limit={MAX_SAVED_LIMIT}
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
  trashHeader: { borderBottomWidth: 1, paddingBottom: 16 },
  dragHandleContainer: {
    paddingVertical: 12,
    alignItems: "center",
    width: "100%",
  },
  dragHandle: { width: 40, height: 4, borderRadius: 2 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  headerSide: { width: 64, alignItems: "flex-start" },
  headerSideRight: { alignItems: "flex-end" },
  headerActionText: { color: APP_COLOR, fontSize: 15, fontWeight: "600" },
  modalTitle: { fontSize: 18, fontWeight: "bold" },
  noticeText: {
    marginBottom: 15,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  selectAllRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  selectAllText: { fontSize: 15, fontWeight: "600", marginLeft: 10 },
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
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  itemTopRow: { flexDirection: "row", alignItems: "center" },
  trashItemName: { fontSize: 16, fontWeight: "bold" },
  trashItemCat: { fontSize: 13, marginTop: 4 },
  daysLeftBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  daysLeftText: { fontSize: 12, fontWeight: "bold" },
  itemActionsRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  itemActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  itemActionText: { fontSize: 13, fontWeight: "700" },
  actionBar: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
    borderTopWidth: 1,
  },
  barButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  barButtonDisabled: { opacity: 0.4 },
  barButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  confirmBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
  },
  confirmIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  confirmTitle: { fontSize: 18, fontWeight: "800", marginBottom: 8 },
  confirmMessage: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 20,
  },
  confirmButtonsRow: { flexDirection: "row", gap: 10, width: "100%" },
  confirmButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: { fontSize: 15, fontWeight: "700" },
});
