import { useUser } from "@clerk/clerk-expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

// --- Constants ---
export const MAX_BAG_ITEMS = 500;

// --- Types ---
export type Category =
  | "Food"
  | "Water"
  | "Medicine"
  | "Clothing"
  | "Flashlight"
  | "Documents"
  | "First Aid Kit"
  | "Electronics"
  | "Others";

export interface BagItem {
  id: string;
  _id?: string;
  category: Category;
  name: string;
  quantity: string;
  expiryDate: { mm: string; dd: string; yyyy: string };
  notes: string;
  servingSize?: string;
  isTrashed?: boolean;
  trashedAt?: string;
}

const INITIAL_ITEMS: BagItem[] = [];

interface BagContextType {
  items: BagItem[];
  isLoading: boolean;
  isSyncing: boolean;
  addItem: (item: BagItem) => void;
  updateItem: (item: BagItem) => void;
  deleteItem: (id: string) => void;
  deleteMultipleItems: (ids: string[]) => void;
  restoreItems: (ids: string[]) => void;
  permanentlyDeleteItems: (ids: string[]) => void;
  clearAllItems: () => void;
  setItems: (items: BagItem[]) => void;
  syncOfflineData: () => Promise<void>;
}

const BagContext = createContext<BagContextType | undefined>(undefined);

export function BagProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [items, setItemsState] = useState<BagItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncLock = useRef(false);

  const getStorageKey = async () => {
    let userId = user?.id;
    if (!userId)
      userId = (await AsyncStorage.getItem("cached_clerk_uid")) || undefined;
    if (!userId)
      userId = (await AsyncStorage.getItem("userEmail")) || undefined;
    if (!userId)
      userId = (await AsyncStorage.getItem("accountId")) || undefined;
    return userId ? `bag-data-${userId}` : null;
  };

  useEffect(() => {
    const loadItems = async () => {
      setIsLoading(true);
      try {
        if (user?.id) await AsyncStorage.setItem("cached_clerk_uid", user.id);
        const key = await getStorageKey();
        if (key) {
          const storedItems = await AsyncStorage.getItem(key);
          if (storedItems) {
            const parsed = JSON.parse(storedItems);
            const sanitizedItems = Array.isArray(parsed)
              ? parsed.map((item: any) => ({
                  ...item,
                  id:
                    item.id ||
                    item._id ||
                    Math.random().toString(36).substr(2, 9),
                }))
              : [];
            setItemsState(sanitizedItems);
          } else {
            setItemsState(INITIAL_ITEMS);
          }
        }
      } catch (error) {
        console.error("Failed to load bag items", error);
        setItemsState([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadItems();
  }, [user]);

  const saveToStorage = async (newItems: BagItem[]) => {
    const sanitizedItems = newItems.map((item: BagItem) => ({
      ...item,
      id: item.id || item._id || Math.random().toString(36).substr(2, 9),
    }));
    setItemsState(sanitizedItems);
    try {
      const key = await getStorageKey();
      if (key) await AsyncStorage.setItem(key, JSON.stringify(sanitizedItems));
    } catch (error) {}
  };

  const syncOfflineData = useCallback(async () => {
    if (syncLock.current) return;
    syncLock.current = true;
    setIsSyncing(true);

    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) return;

      let accountId = await AsyncStorage.getItem("accountId");
      if (!accountId && user && user.id) accountId = user.id;
      let userEmail = await AsyncStorage.getItem("userEmail");
      if (!userEmail && user?.primaryEmailAddress)
        userEmail = user.primaryEmailAddress.emailAddress;

      if (!accountId && !userEmail) return;

      const pendingClearAll = await AsyncStorage.getItem("pending-clear-all");
      if (pendingClearAll) {
        try {
          await fetch(`${API_URL}/api/bag/delete-all`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ accountId, email: userEmail }),
          });
          await AsyncStorage.removeItem("pending-clear-all");
          await AsyncStorage.multiRemove([
            "pending-adds",
            "pending-deletions",
            "pending-updates",
          ]);
        } catch (e) {
          throw new Error(
            "Failed to clear all, stopping sync to maintain integrity.",
          );
        }
      }

      const pendingDeletionsStr =
        await AsyncStorage.getItem("pending-deletions");
      if (pendingDeletionsStr) {
        const pendingDeletions = JSON.parse(pendingDeletionsStr);
        const remainingDeletions = [];
        for (const id of pendingDeletions) {
          try {
            await fetch(`${API_URL}/api/bag/delete-item`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({ id }),
            });
          } catch (e) {
            remainingDeletions.push(id);
          }
        }
        if (remainingDeletions.length > 0)
          await AsyncStorage.setItem(
            "pending-deletions",
            JSON.stringify(remainingDeletions),
          );
        else await AsyncStorage.removeItem("pending-deletions");
      }

      const pendingUpdatesStr = await AsyncStorage.getItem("pending-updates");
      if (pendingUpdatesStr) {
        const pendingUpdates = JSON.parse(pendingUpdatesStr);
        const remainingUpdates = [];
        for (const updateObj of pendingUpdates) {
          try {
            await fetch(`${API_URL}/api/bag/update-item`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({
                id: updateObj.id,
                updates: updateObj.updates,
              }),
            });
          } catch (e) {
            remainingUpdates.push(updateObj);
          }
        }
        if (remainingUpdates.length > 0)
          await AsyncStorage.setItem(
            "pending-updates",
            JSON.stringify(remainingUpdates),
          );
        else await AsyncStorage.removeItem("pending-updates");
      }

      const pendingAddsStr = await AsyncStorage.getItem("pending-adds");
      if (pendingAddsStr) {
        const pendingAdds = JSON.parse(pendingAddsStr);
        const remainingAdds = [];
        for (const addObj of pendingAdds) {
          try {
            const { id, ...payload } = addObj;
            await fetch(`${API_URL}/api/bag/add-item`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${HF_API_TOKEN}`,
              },
              body: JSON.stringify({
                ...payload,
                accountId: payload.accountId || accountId,
                email: payload.email || userEmail,
              }),
            });
          } catch (e) {
            remainingAdds.push(addObj);
          }
        }
        if (remainingAdds.length > 0)
          await AsyncStorage.setItem(
            "pending-adds",
            JSON.stringify(remainingAdds),
          );
        else await AsyncStorage.removeItem("pending-adds");
      }

      // Send BOTH accountId and email so the server always resolves Clerk IDs properly
      const queryParams = new URLSearchParams();
      if (accountId) queryParams.append("accountId", accountId);
      if (userEmail) queryParams.append("email", userEmail);

      const response = await fetch(
        `${API_URL}/api/bag/get-items?${queryParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${HF_API_TOKEN}` },
        },
      );

      if (response.ok) {
        const serverItems = await response.json();
        if (Array.isArray(serverItems)) {
          const sanitized = serverItems.map((item: any) => ({
            ...item,
            id: item._id || item.id || Math.random().toString(36).substr(2, 9),
          }));
          setItemsState(sanitized);
          const key = await getStorageKey();
          if (key) await AsyncStorage.setItem(key, JSON.stringify(sanitized));
        }
      }
    } catch (error) {
    } finally {
      syncLock.current = false;
      setIsSyncing(false);
    }
  }, [user]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable) syncOfflineData();
    });
    return () => unsubscribe();
  }, [syncOfflineData]);

  const addItem = (item: BagItem) => {
    const activeTotal = items.filter((i: BagItem) => !i.isTrashed).length;
    if (activeTotal >= MAX_BAG_ITEMS) return;
    saveToStorage([...items, item]);
  };

  const updateItem = (updatedItem: BagItem) => {
    saveToStorage(
      items.map((item: BagItem) =>
        item.id === updatedItem.id ? updatedItem : item,
      ),
    );
  };

  const deleteItem = (id: string) => {
    const remainingItems = items.map((item: BagItem) =>
      item.id === id || item._id === id
        ? { ...item, isTrashed: true, trashedAt: new Date().toISOString() }
        : item,
    );
    saveToStorage(remainingItems);
  };

  const deleteMultipleItems = (ids: string[]) => {
    const remainingItems = items.map((item: BagItem) =>
      ids.includes(item.id) || (item._id && ids.includes(item._id))
        ? { ...item, isTrashed: true, trashedAt: new Date().toISOString() }
        : item,
    );
    saveToStorage(remainingItems);
  };

  const restoreItems = (ids: string[]) => {
    const updatedItems = items.map((item: BagItem) =>
      ids.includes(item.id) || (item._id && ids.includes(item._id))
        ? { ...item, isTrashed: false, trashedAt: undefined }
        : item,
    );
    saveToStorage(updatedItems);
  };

  const permanentlyDeleteItems = (ids: string[]) => {
    const updatedItems = items.filter(
      (item: BagItem) =>
        !ids.includes(item.id) && !(item._id && ids.includes(item._id)),
    );
    saveToStorage(updatedItems);
  };

  const clearAllItems = () => {
    const remainingItems = items.map((item: BagItem) =>
      !item.isTrashed
        ? { ...item, isTrashed: true, trashedAt: new Date().toISOString() }
        : item,
    );
    saveToStorage(remainingItems);
  };

  return (
    <BagContext.Provider
      value={{
        items,
        isLoading,
        isSyncing,
        addItem,
        updateItem,
        deleteItem,
        deleteMultipleItems,
        restoreItems,
        permanentlyDeleteItems,
        clearAllItems,
        setItems: saveToStorage,
        syncOfflineData,
      }}
    >
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  const context = useContext(BagContext);
  if (!context) throw new Error("useBag must be used within a BagProvider");
  return context;
}
