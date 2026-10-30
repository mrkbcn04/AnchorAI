import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ClearAllItemsNotice from "../../components/ClearAllItemsNotice";
import ToGoBagSortModal, {
  SortOption,
} from "../../components/ToGoBagSortModal";
import ToGoBagTrash from "../../components/ToGoBagTrash";
import { BagItem, useBag } from "./bag-content";
import { useTheme } from "../../../context/ThemeContext";

let isNavigating = false;
const withPreventDoubleTap = (func: any) => {
  return (...args: any[]) => {
    if (isNavigating) return;
    isNavigating = true;
    setTimeout(() => {
      isNavigating = false;
    }, 500);
    func(...args);
  };
};

const APP_COLOR = "#DF475A";
const BAG_LIMIT = 500;
const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

const withAlpha = (hex: string, alpha: string) => `${hex.slice(0, 7)}${alpha}`;

const getThemeColors = (isDarkMode: boolean) => ({
  background: isDarkMode ? "#0B1120" : "#FAFAFA",
  card: isDarkMode ? "#1E293B" : "#FFFFFF",
  selectedBg: isDarkMode ? "#2A1B26" : "#FDECEF",
  border: isDarkMode ? "#334155" : "#EFEFEF",
  text: isDarkMode ? "#F8FAFC" : "#333333",
  textSecondary: isDarkMode ? "#94A3B8" : "#666666",
  c1: isDarkMode ? "rgba(240, 112, 127, 0.10)" : "rgba(222, 74, 91, 0.07)",
  c2: isDarkMode ? "rgba(148, 163, 184, 0.07)" : "rgba(222, 74, 91, 0.04)",
  c3: isDarkMode ? "rgba(240, 112, 127, 0.08)" : "rgba(222, 74, 91, 0.06)",
});

export default function ViewBagPage() {
  const router = useRouter();
  const {
    items,
    deleteItem,
    deleteMultipleItems,
    clearAllItems,
    isSyncing,
    syncOfflineData,
  } = useBag();
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);

  const safePush = withPreventDoubleTap((route: any) => router.push(route));

  const [selectedItem, setSelectedItem] = useState<BagItem | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [showClearAllModal, setShowClearAllModal] = useState(false);
  const [showTrashModal, setShowTrashModal] = useState(false);

  const [singleDeleteVisible, setSingleDeleteVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<BagItem | null>(null);
  const [multiDeleteVisible, setMultiDeleteVisible] = useState(false);
  const [showMultiDeleteDetails, setShowMultiDeleteDetails] = useState(false);

  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [sortType, setSortType] = useState<SortOption>("name_asc");

  const params = useLocalSearchParams();
  const categoryFilter = params.category as string | undefined;

  const activeItems = items.filter((item: BagItem) => !item.isTrashed);
  const trashedItems = items.filter((item: BagItem) => item.isTrashed);

  const currentActiveTotal = activeItems.reduce(
    (sum: number, item: BagItem) => sum + (parseInt(item.quantity, 10) || 0),
    0,
  );

  const filteredItems = categoryFilter
    ? activeItems.filter((item: BagItem) => item.category === categoryFilter)
    : activeItems;

  const displayItems = [...filteredItems].sort((a, b) => {
    switch (sortType) {
      case "name_asc":
        return a.name.localeCompare(b.name);
      case "name_desc":
        return b.name.localeCompare(a.name);
      case "qty_asc":
        return (parseInt(a.quantity) || 0) - (parseInt(b.quantity) || 0);
      case "qty_desc":
        return (parseInt(b.quantity) || 0) - (parseInt(a.quantity) || 0);
      case "cat_asc":
        return a.category.localeCompare(b.category);
      case "cat_desc":
        return b.category.localeCompare(a.category);
      case "expiry_asc":
      case "expiry_desc": {
        const getMs = (date: any) => {
          if (!date || !date.mm || !date.yyyy) return Infinity;
          return new Date(
            parseInt(date.yyyy),
            parseInt(date.mm) - 1,
            parseInt(date.dd || "1"),
          ).getTime();
        };
        const valA = getMs(a.expiryDate);
        const valB = getMs(b.expiryDate);
        if (sortType === "expiry_asc") return valA - valB;
        return valB - valA;
      }
      default:
        return 0;
    }
  });

  const opacity = useRef(new Animated.Value(0)).current;
  const circle1Anim = useRef(new Animated.Value(0)).current;
  const circle2Anim = useRef(new Animated.Value(0)).current;
  const circle3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateFloat = (
      val: Animated.Value,
      duration: number,
      translateY: number,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: translateY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration, useNativeDriver: true }),
        ]),
      ).start();
    };
    animateFloat(circle1Anim, 4000, -10);
    animateFloat(circle2Anim, 5000, 15);
    animateFloat(circle3Anim, 4500, -12);
  }, []);

  useEffect(() => {
    const isVisible = singleDeleteVisible || multiDeleteVisible;
    Animated.timing(opacity, {
      toValue: isVisible ? 1 : 0,
      duration: isVisible ? 200 : 150,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  }, [singleDeleteVisible, multiDeleteVisible]);

  const handleLongPress = (item: BagItem) => {
    if (!selectionMode) {
      setSelectionMode(true);
      setSelectedItemIds([item.id]);
    }
  };

  const toggleSelection = (id: string) => {
    if (selectedItemIds.includes(id)) {
      const newSelection = selectedItemIds.filter(
        (itemId: string) => itemId !== id,
      );
      setSelectedItemIds(newSelection);
      if (newSelection.length === 0) setSelectionMode(false);
    } else {
      setSelectedItemIds([...selectedItemIds, id]);
    }
  };

  const clearSelection = () => {
    setSelectionMode(false);
    setSelectedItemIds([]);
  };

  const promptDeleteOne = (item: BagItem) => {
    setItemToDelete(item);
    setSingleDeleteVisible(true);
  };

  const confirmDeleteOne = async () => {
    if (!itemToDelete) return;

    let isSuccess = false;
    try {
      const netInfo = await NetInfo.fetch();
      if (netInfo.isConnected && itemToDelete._id) {
        const response = await fetch(`${API_URL}/api/bag/delete-item`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({ id: itemToDelete._id }),
        });
        if (response.ok) isSuccess = true;
      }
    } catch (error) {}

    if (!isSuccess) {
      if (itemToDelete._id) {
        const existingDeletions =
          await AsyncStorage.getItem("pending-deletions");
        let queue = existingDeletions ? JSON.parse(existingDeletions) : [];
        if (!queue.includes(itemToDelete._id)) queue.push(itemToDelete._id);
        await AsyncStorage.setItem("pending-deletions", JSON.stringify(queue));
      } else {
        const existingAdds = await AsyncStorage.getItem("pending-adds");
        if (existingAdds) {
          let addsQueue = JSON.parse(existingAdds);
          addsQueue = addsQueue.filter((i: any) => i.id !== itemToDelete.id);
          await AsyncStorage.setItem("pending-adds", JSON.stringify(addsQueue));
        }
      }
    }

    deleteItem(itemToDelete.id);
    setSingleDeleteVisible(false);
    setItemToDelete(null);
  };

  const confirmMultiDelete = async () => {
    const itemsToDelete = items.filter((i: BagItem) =>
      selectedItemIds.includes(i.id),
    );
    try {
      const netInfo = await NetInfo.fetch();
      for (const item of itemsToDelete) {
        let isSuccess = false;
        if (netInfo.isConnected && item._id) {
          try {
            const res = await fetch(`${API_URL}/api/bag/delete-item`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({ id: item._id }),
            });
            if (res.ok) isSuccess = true;
          } catch (e) {}
        }
        if (!isSuccess) {
          if (item._id) {
            const existingDeletions =
              await AsyncStorage.getItem("pending-deletions");
            let queue = existingDeletions ? JSON.parse(existingDeletions) : [];
            if (!queue.includes(item._id)) queue.push(item._id);
            await AsyncStorage.setItem(
              "pending-deletions",
              JSON.stringify(queue),
            );
          } else {
            const existingAdds = await AsyncStorage.getItem("pending-adds");
            if (existingAdds) {
              let addsQueue = JSON.parse(existingAdds).filter(
                (i: any) => i.id !== item.id,
              );
              await AsyncStorage.setItem(
                "pending-adds",
                JSON.stringify(addsQueue),
              );
            }
          }
        }
      }
    } catch (error) {}

    deleteMultipleItems(selectedItemIds);
    setMultiDeleteVisible(false);
    clearSelection();
    setShowMultiDeleteDetails(false);
  };

  const confirmClearAll = async () => {
    if (categoryFilter) {
      const itemsToDelete = items.filter(
        (i: BagItem) => i.category === categoryFilter && !i.isTrashed,
      );
      const idsToDelete = itemsToDelete.map((i: BagItem) => i.id);

      try {
        const netInfo = await NetInfo.fetch();
        for (const item of itemsToDelete) {
          let isSuccess = false;
          if (netInfo.isConnected && item._id) {
            try {
              const res = await fetch(`${API_URL}/api/bag/delete-item`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${HF_API_TOKEN}`,
                },
                body: JSON.stringify({ id: item._id }),
              });
              if (res.ok) isSuccess = true;
            } catch (e) {}
          }
          if (!isSuccess) {
            if (item._id) {
              const existingDeletions =
                await AsyncStorage.getItem("pending-deletions");
              let queue = existingDeletions
                ? JSON.parse(existingDeletions)
                : [];
              if (!queue.includes(item._id)) queue.push(item._id);
              await AsyncStorage.setItem(
                "pending-deletions",
                JSON.stringify(queue),
              );
            } else {
              const existingAdds = await AsyncStorage.getItem("pending-adds");
              if (existingAdds) {
                let addsQueue = JSON.parse(existingAdds).filter(
                  (i: any) => i.id !== item.id,
                );
                await AsyncStorage.setItem(
                  "pending-adds",
                  JSON.stringify(addsQueue),
                );
              }
            }
          }
        }
      } catch (error) {}
      deleteMultipleItems(idsToDelete);
      setShowClearAllModal(false);
    } else {
      let isSuccess = false;
      try {
        const netInfo = await NetInfo.fetch();
        if (netInfo.isConnected) {
          let accountId = await AsyncStorage.getItem("accountId");
          let userEmail = await AsyncStorage.getItem("userEmail");
          const res = await fetch(`${API_URL}/api/bag/delete-all`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify(
              accountId ? { accountId } : { email: userEmail },
            ),
          });
          if (res.ok) isSuccess = true;
        }
      } catch (error) {}

      if (!isSuccess) await AsyncStorage.setItem("pending-clear-all", "true");
      clearAllItems();
      setShowClearAllModal(false);
    }
  };

  const formatDate = (
    dateObj: { mm: string; dd: string; yyyy: string } | null,
  ) => {
    if (!dateObj) return "No Expiry";
    const { mm, dd, yyyy } = dateObj;
    if (!mm && !dd && !yyyy) return "No Expiry";
    return `${mm}/${dd}/${yyyy}`;
  };

  const getCategoryIcon = (
    category: string,
  ): keyof typeof MaterialCommunityIcons.glyphMap => {
    switch (category) {
      case "Food":
        return "silverware-fork-knife";
      case "Water":
        return "water";
      case "Medicine":
        return "pill";
      case "Clothing":
        return "tshirt-crew";
      case "Flashlight":
        return "flashlight";
      case "Documents":
        return "file-document";
      case "First Aid Kit":
        return "medical-bag";
      case "Electronics":
        return "battery-charging";
      default:
        return "bag-personal";
    }
  };

  const getCategoryColor = (category: string): string => {
    switch (category) {
      case "Food":
        return "#3ca81eff";
      case "Water":
        return "#3B82F6";
      case "Medicine":
        return "#cb13bbff";
      case "First Aid Kit":
        return "#EF4444";
      case "Clothing":
        return "#777437ff";
      case "Flashlight":
        return "#FBBF24";
      case "Documents":
        return "#6B7280";
      case "Electronics":
        return "#0cb8d6ff";
      default:
        return "#666666";
    }
  };

  const getServingLabel = (category: string): string => {
    if (category === "Food" || category === "Medicine") return "Serving Size";
    if (category === "Water") return "Net Volume";
    if (
      [
        "Clothing",
        "Flashlight",
        "Documents",
        "First Aid Kit",
        "Electronics",
      ].includes(category)
    )
      return "Weight";
    return "Serving Size / Weight";
  };

  const BackgroundCircles = () => (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.pageCircle,
          styles.pageCircle1,
          {
            backgroundColor: colors.c1,
            transform: [{ translateY: circle1Anim }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.pageCircle,
          styles.pageCircle2,
          {
            backgroundColor: colors.c2,
            transform: [{ translateY: circle2Anim }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.pageCircle,
          styles.pageCircle3,
          {
            backgroundColor: colors.c3,
            transform: [{ translateY: circle3Anim }],
          },
        ]}
      />
    </View>
  );

  if (selectedItem) {
    const catColor = getCategoryColor(selectedItem.category);
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <BackgroundCircles />
        <View
          style={[
            styles.modalHeader,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          <TouchableOpacity onPress={() => setSelectedItem(null)}>
            <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: colors.text }]}>
            Item Details
          </Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.detailContent}>
          <LinearGradient
            colors={[withAlpha(catColor, "33"), withAlpha(catColor, "0D")]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.imageWrapper}
          >
            <MaterialCommunityIcons
              name={getCategoryIcon(selectedItem.category)}
              size={54}
              color={catColor}
            />
          </LinearGradient>
          <View style={styles.centerInfo}>
            <Text style={[styles.detailName, { color: colors.text }]}>
              {selectedItem.name}
            </Text>
            <View style={styles.detailCategoryPill}>
              <View
                style={[
                  styles.detailCategoryDot,
                  { backgroundColor: catColor },
                ]}
              />
              <Text style={[styles.detailCategory, { color: catColor }]}>
                {selectedItem.category}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.infoCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.infoRow}>
              <View style={styles.infoCol}>
                <Text
                  style={[styles.infoLabel, { color: colors.textSecondary }]}
                >
                  Quantity
                </Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {selectedItem.quantity}
                </Text>
              </View>
              <View
                style={[
                  styles.verticalDivider,
                  { backgroundColor: colors.border },
                ]}
              />
              <View style={styles.infoCol}>
                <Text
                  style={[styles.infoLabel, { color: colors.textSecondary }]}
                >
                  Expiry Date
                </Text>
                <Text style={[styles.infoValue, { color: APP_COLOR }]}>
                  {formatDate(selectedItem.expiryDate)}
                </Text>
              </View>
            </View>
          </View>
          <View
            style={[
              styles.noteCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.noteLabel, { color: colors.text }]}>
              {getServingLabel(selectedItem.category)}
            </Text>
            <Text style={[styles.noteText, { color: colors.textSecondary }]}>
              {selectedItem.servingSize || "No details provided."}
            </Text>
          </View>
          <View
            style={[
              styles.noteCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.noteLabel, { color: colors.text }]}>
              Notes
            </Text>
            <Text style={[styles.noteText, { color: colors.textSecondary }]}>
              {selectedItem.notes || "No details provided."}
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundCircles />
      <ClearAllItemsNotice
        visible={showClearAllModal}
        onClose={() => setShowClearAllModal(false)}
        onConfirm={confirmClearAll}
      />

      <View
        style={[
          styles.modalHeader,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => (selectionMode ? clearSelection() : router.back())}
        >
          <Ionicons name="arrow-back" size={24} color={APP_COLOR} />
        </TouchableOpacity>
        <Text style={[styles.modalTitle, { color: colors.text }]}>
          {categoryFilter ? `${categoryFilter} Items` : "My Bag"}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <TouchableOpacity onPress={() => setIsSortModalOpen(true)}>
            <Ionicons name="filter" size={24} color={APP_COLOR} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={syncOfflineData}
            colors={[APP_COLOR]}
            tintColor={APP_COLOR}
          />
        }
      >
        <View style={styles.listActionHeader}>
          {selectionMode ? (
            <>
              <Text
                style={[
                  styles.listCountText,
                  { color: APP_COLOR, fontWeight: "bold" },
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {selectedItemIds.length} Selected
              </Text>
              <View style={styles.headerButtonsRow}>
                <TouchableOpacity
                  style={styles.clearAllButton}
                  onPress={clearSelection}
                >
                  <Text
                    style={styles.clearAllButtonText}
                    maxFontSizeMultiplier={1.2}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: "#EF4444" }]}
                  onPress={() => setMultiDeleteVisible(true)}
                >
                  <Ionicons name="trash" size={18} color="white" />
                  <Text
                    style={styles.addButtonText}
                    maxFontSizeMultiplier={1.2}
                  >
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text
                style={[styles.listCountText, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={1.2}
              >
                Items: {displayItems.length}
              </Text>
              <View style={styles.headerButtonsRow}>
                {displayItems.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearAllButton}
                    onPress={() => setShowClearAllModal(true)}
                  >
                    <Text
                      style={styles.clearAllButtonText}
                      maxFontSizeMultiplier={1.2}
                    >
                      Clear All
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.addButtonWrapper}
                  activeOpacity={0.85}
                  onPress={() =>
                    safePush(
                      categoryFilter
                        ? {
                            pathname: "/bag/add-item",
                            params: { category: categoryFilter },
                          }
                        : "/bag/add-item",
                    )
                  }
                >
                  <LinearGradient
                    colors={["#EB5C6D", APP_COLOR, "#C23A4B"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.addButton}
                  >
                    <Ionicons name="add" size={20} color="white" />
                    <Text
                      style={styles.addButtonText}
                      maxFontSizeMultiplier={1.2}
                    >
                      Add Item
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {displayItems.map((item: BagItem) => {
          const isSelected = selectedItemIds.includes(item.id);
          const formattedExpiry = formatDate(item.expiryDate);
          const catColor = getCategoryColor(item.category);

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.listItem,
                { backgroundColor: colors.card, borderColor: colors.border },
                isSelected && {
                  borderColor: APP_COLOR,
                  backgroundColor: colors.selectedBg,
                  elevation: 0,
                  shadowOpacity: 0,
                },
              ]}
              onLongPress={() => handleLongPress(item)}
              delayLongPress={500}
              onPress={() => {
                if (selectionMode) toggleSelection(item.id);
                else setSelectedItem(item);
              }}
              activeOpacity={0.7}
            >
              <View
                style={[styles.listItemEdge, { backgroundColor: catColor }]}
              />
              <View
                style={[
                  styles.listItemIconTile,
                  { backgroundColor: withAlpha(catColor, "1F") },
                ]}
              >
                <MaterialCommunityIcons
                  name={getCategoryIcon(item.category)}
                  size={22}
                  color={catColor}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {item.name}
                </Text>
                <View style={styles.itemSubRow}>
                  <Text style={[styles.itemSub, { color: catColor }]}>
                    {item.category}
                  </Text>
                </View>
                <View style={styles.itemExpiryRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={13}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.itemExpiryText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Exp: {formattedExpiry}
                  </Text>
                </View>
                {item.notes ? (
                  <Text
                    style={[styles.itemNotes, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.notes}
                  </Text>
                ) : null}
              </View>
              <View style={styles.rightSide}>
                <Text
                  style={[
                    styles.qtyBadge,
                    isSelected && {
                      backgroundColor: colors.card,
                      color: APP_COLOR,
                    },
                  ]}
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {item.quantity}x
                </Text>
                {selectionMode ? (
                  <View style={styles.actionIconsRow}>
                    <Ionicons
                      name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                      size={28}
                      color={isSelected ? APP_COLOR : colors.border}
                    />
                  </View>
                ) : (
                  <View style={styles.actionIconsRow}>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() =>
                        safePush({
                          pathname: "/bag/modify-item",
                          params: { id: item.id },
                        })
                      }
                    >
                      <Ionicons
                        name="create-outline"
                        size={22}
                        color={APP_COLOR}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconButton}
                      onPress={() => promptDeleteOne(item)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={22}
                        color="#EF4444"
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {displayItems.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="bag-outline"
              size={48}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {categoryFilter
                ? `No ${categoryFilter} items found.`
                : "Your bag is empty."}
            </Text>
          </View>
        )}
      </ScrollView>

      <ToGoBagSortModal
        visible={isSortModalOpen}
        onClose={() => setIsSortModalOpen(false)}
        currentSort={sortType}
        onSelectSort={setSortType}
        hideCategorySort={!!categoryFilter}
      />

      <ToGoBagTrash
        visible={showTrashModal}
        onClose={() => setShowTrashModal(false)}
        items={trashedItems}
        currentActiveTotal={currentActiveTotal}
        limit={BAG_LIMIT}
        onRefresh={syncOfflineData}
      />

      {/* --- SINGLE DELETE MODAL --- */}
      <Modal transparent visible={singleDeleteVisible} animationType="none">
        <View style={styles.overlay}>
          <Animated.View
            style={[styles.card, { backgroundColor: colors.card, opacity }]}
          >
            <View style={styles.contentWrapper}>
              <View style={styles.iconWrapper}>
                <Feather name="trash-2" size={24} color="#EF4444" />
              </View>
              <Text style={[styles.message, { color: colors.textSecondary }]}>
                Move{" "}
                <Text style={{ fontWeight: "bold", color: colors.text }}>
                  {itemToDelete?.name}
                </Text>{" "}
                to trash? It will be deleted after 30 days.
              </Text>
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  onPress={confirmDeleteOne}
                  style={[styles.button, { backgroundColor: APP_COLOR }]}
                >
                  <Text style={styles.primaryButtonText}>Move to Trash</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setSingleDeleteVisible(false);
                    setTimeout(() => setItemToDelete(null), 200);
                  }}
                  style={[
                    styles.button,
                    {
                      backgroundColor: isDarkMode
                        ? "rgba(239,68,68,0.15)"
                        : "#FEE2E2",
                    },
                  ]}
                >
                  <Text style={styles.secondaryButtonText}>No, Keep it</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* --- MULTI DELETE MODAL --- */}
      <Modal transparent visible={multiDeleteVisible} animationType="none">
        <View style={styles.overlay}>
          <Animated.View
            style={[
              styles.card,
              { backgroundColor: colors.card, opacity, paddingVertical: 25 },
            ]}
          >
            <View style={styles.contentWrapper}>
              <View style={styles.iconWrapper}>
                <Feather name="trash-2" size={24} color="#EF4444" />
              </View>
              <Text style={[styles.modalTitleAlert, { color: colors.text }]}>
                Move to Trash
              </Text>
              <Text style={[styles.message, { color: colors.textSecondary }]}>
                Move {selectedItemIds.length}{" "}
                {selectedItemIds.length === 1 ? "item" : "items"} to trash? They
                will be deleted after 30 days.
              </Text>
              <TouchableOpacity
                style={styles.dropdownToggle}
                onPress={() =>
                  setShowMultiDeleteDetails(!showMultiDeleteDetails)
                }
              >
                <Text style={styles.dropdownToggleText}>
                  {showMultiDeleteDetails
                    ? "Hide Items"
                    : "View Selected Items"}
                </Text>
                <Ionicons
                  name={showMultiDeleteDetails ? "chevron-up" : "chevron-down"}
                  size={20}
                  color={APP_COLOR}
                />
              </TouchableOpacity>
              {showMultiDeleteDetails && (
                <View
                  style={[
                    styles.detailsContainer,
                    { borderColor: colors.border },
                  ]}
                >
                  <ScrollView
                    showsVerticalScrollIndicator={true}
                    persistentScrollbar={true}
                    style={styles.scrollView}
                  >
                    {items
                      .filter((i: BagItem) => selectedItemIds.includes(i.id))
                      .map((item: BagItem) => (
                        <View
                          key={item.id}
                          style={[
                            styles.modalItemCard,
                            {
                              backgroundColor: isDarkMode
                                ? "rgba(255,255,255,0.04)"
                                : "#F9FAFB",
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalItemName,
                              { color: colors.text },
                            ]}
                          >
                            {item.name}
                          </Text>
                          <View style={styles.modalItemDataRow}>
                            <Text
                              style={[
                                styles.modalItemDataText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              • {item.category}
                            </Text>
                            <Text
                              style={[
                                styles.modalItemDataText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              Qty: {item.quantity}
                            </Text>
                          </View>
                        </View>
                      ))}
                  </ScrollView>
                </View>
              )}
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  onPress={confirmMultiDelete}
                  style={[styles.button, { backgroundColor: APP_COLOR }]}
                >
                  <Text style={styles.primaryButtonText}>Move to Trash</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setMultiDeleteVisible(false);
                    setShowMultiDeleteDetails(false);
                  }}
                  style={[
                    styles.button,
                    {
                      backgroundColor: isDarkMode
                        ? "rgba(239,68,68,0.15)"
                        : "#FEE2E2",
                    },
                  ]}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageCircle: { position: "absolute", borderRadius: 999 },
  pageCircle1: { width: 220, height: 220, top: -60, right: -80 },
  pageCircle2: { width: 180, height: 180, top: 420, left: -80 },
  pageCircle3: { width: 240, height: 240, bottom: -100, right: -70 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold" },
  listContainer: { padding: 20, paddingBottom: 120 },
  listActionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  listCountText: { fontSize: 16, fontWeight: "600" },
  headerButtonsRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  clearAllButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: APP_COLOR,
    justifyContent: "center",
  },
  clearAllButtonText: { color: APP_COLOR, fontWeight: "bold", fontSize: 14 },
  addButtonWrapper: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 3,
    shadowColor: APP_COLOR,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 5,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 4,
  },
  addButtonText: { color: "white", fontWeight: "bold", fontSize: 14 },
  listItem: {
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 18,
    borderRadius: 18,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    borderWidth: 1,
    overflow: "hidden",
  },
  listItemEdge: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  listItemIconTile: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  itemName: { fontSize: 16, fontWeight: "bold" },
  itemSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  itemSub: { fontSize: 13, fontWeight: "600" },
  itemExpiryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  itemExpiryText: { fontSize: 12, fontWeight: "600" },
  itemNotes: { fontSize: 12, marginTop: 4, fontStyle: "italic" },
  rightSide: { alignItems: "flex-end", gap: 8 },
  qtyBadge: {
    fontSize: 14,
    fontWeight: "700",
    color: APP_COLOR,
    backgroundColor: withAlpha(APP_COLOR, "1F"),
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
    alignSelf: "flex-end",
  },
  actionIconsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: { padding: 4 },
  emptyContainer: {
    alignItems: "center",
    marginTop: 60,
    opacity: 0.7,
    paddingHorizontal: 24,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: "500",
    paddingRight: 6,
    textAlign: "center",
  },
  detailContent: { padding: 24, alignItems: "center", paddingBottom: 180 },
  imageWrapper: {
    width: 120,
    height: 120,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  centerInfo: { alignItems: "center", marginBottom: 30 },
  detailName: { fontSize: 26, fontWeight: "bold", textAlign: "center" },
  detailCategoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  detailCategoryDot: { width: 8, height: 8, borderRadius: 4 },
  detailCategory: { fontSize: 15, fontWeight: "700" },
  infoCard: {
    width: "100%",
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    borderWidth: 1,
  },
  infoRow: { flexDirection: "row", justifyContent: "space-between" },
  infoCol: { flex: 1, alignItems: "center" },
  verticalDivider: { width: 1, height: "100%" },
  infoLabel: {
    fontSize: 13,
    marginBottom: 6,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  infoValue: { fontSize: 18, fontWeight: "bold" },
  noteCard: {
    width: "100%",
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    marginBottom: 15,
    borderWidth: 1,
  },
  noteLabel: { fontSize: 14, fontWeight: "bold", marginBottom: 10 },
  noteText: { fontSize: 15, lineHeight: 22 },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  card: { borderRadius: 20, padding: 32, width: "90%" },
  contentWrapper: { alignItems: "center", gap: 15 },
  iconWrapper: {
    width: 48,
    height: 48,
    backgroundColor: withAlpha("#EF4444", "1F"),
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 5,
  },
  modalTitleAlert: { fontSize: 20, fontWeight: "bold" },
  message: { fontSize: 15, textAlign: "center" },
  dropdownToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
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
    marginBottom: 10,
    paddingTop: 10,
  },
  scrollView: { width: "100%" },
  modalItemCard: {
    padding: 12,
    borderRadius: 10,
    marginVertical: 4,
    borderWidth: 1,
  },
  modalItemName: { fontSize: 14, fontWeight: "bold", marginBottom: 2 },
  modalItemDataRow: { flexDirection: "row", justifyContent: "space-between" },
  modalItemDataText: { fontSize: 12 },
  buttonGroup: { width: "100%", gap: 12, marginTop: 10 },
  button: { paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  primaryButtonText: { color: "white", fontWeight: "600" },
  secondaryButtonText: { color: APP_COLOR, fontWeight: "600" },
});
