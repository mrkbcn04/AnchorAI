import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as BackgroundFetch from "expo-background-fetch";
import * as TaskManager from "expo-task-manager";

const API_URL = `${process.env.EXPO_PUBLIC_MB}/api`;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;
const BACKGROUND_SYNC_TASK = "BACKGROUND_COMMUNITY_SYNC";

// 🔒 GLOBAL LOCK: Prevents multiple rapid NetInfo triggers from duplicating posts
let isSyncing = false;

export const syncCommunityOfflineQueue = async () => {
  if (isSyncing) return false;

  const netInfo = await NetInfo.fetch();
  if (!netInfo.isConnected) return false;

  isSyncing = true;
  let hasSyncedSomething = false;

  try {
    // 1. Sync Pending Adds
    const pendingAddsStr = await AsyncStorage.getItem("pending-community-adds");
    if (pendingAddsStr) {
      let queue = JSON.parse(pendingAddsStr);
      let remainingQueue = [];
      for (const item of queue) {
        try {
          const res = await fetch(`${API_URL}/community/add`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify(item),
          });
          if (res.ok) hasSyncedSomething = true;
          else remainingQueue.push(item);
        } catch (e) {
          remainingQueue.push(item);
        }
      }
      await AsyncStorage.setItem(
        "pending-community-adds",
        JSON.stringify(remainingQueue),
      );
    }

    // 2. Sync Pending Updates
    const pendingEditsStr = await AsyncStorage.getItem(
      "pending-community-updates",
    );
    if (pendingEditsStr) {
      let queue = JSON.parse(pendingEditsStr);
      let remainingQueue = [];
      for (const item of queue) {
        try {
          const res = await fetch(`${API_URL}/community/edit/${item.postId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify(item),
          });
          if (res.ok) hasSyncedSomething = true;
          else remainingQueue.push(item);
        } catch (e) {
          remainingQueue.push(item);
        }
      }
      await AsyncStorage.setItem(
        "pending-community-updates",
        JSON.stringify(remainingQueue),
      );
    }

    // 3. Sync Pending Deletes
    const pendingDeletesStr = await AsyncStorage.getItem(
      "pending-community-deletes",
    );
    if (pendingDeletesStr) {
      let queue = JSON.parse(pendingDeletesStr);
      let remainingQueue = [];
      for (const item of queue) {
        try {
          const res = await fetch(`${API_URL}/community/${item.postId}`, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({ accountId: item.accountId }),
          });
          if (res.ok) hasSyncedSomething = true;
          else remainingQueue.push(item);
        } catch (e) {
          remainingQueue.push(item);
        }
      }
      await AsyncStorage.setItem(
        "pending-community-deletes",
        JSON.stringify(remainingQueue),
      );
    }

    // 4. Sync Pending Comments
    const pendingCommentsStr = await AsyncStorage.getItem(
      "pending-community-comments",
    );
    if (pendingCommentsStr) {
      let queue = JSON.parse(pendingCommentsStr);
      let remainingQueue = [];
      for (const item of queue) {
        try {
          const endpoint =
            item.endpoint || `${API_URL}/community/${item.postId}/comment`;
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${HF_API_TOKEN}`,
            },
            body: JSON.stringify({
              accountId: item.accountId,
              text: item.text,
              imageBase64: item.imageBase64,
              replyToAccountId: item.replyToAccountId,
              parentCommentId: item.parentCommentId,
              isReply: item.isReply,
            }),
          });
          if (res.ok) hasSyncedSomething = true;
          else remainingQueue.push(item);
        } catch (e) {
          remainingQueue.push(item);
        }
      }
      await AsyncStorage.setItem(
        "pending-community-comments",
        JSON.stringify(remainingQueue),
      );
    }
  } catch (error) {
    console.error("Offline sync error:", error);
  } finally {
    // 🔓 RELEASE LOCK
    isSyncing = false;
  }

  return hasSyncedSomething;
};

// Define Background Task
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    const synced = await syncCommunityOfflineQueue();
    return synced
      ? BackgroundFetch.BackgroundFetchResult.NewData
      : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (error) {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Run this in your _layout.tsx or App.tsx
export const registerGlobalOfflineSync = async () => {
  try {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
      minimumInterval: 15 * 60, // 15 mins
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch (err) {
    console.log("Task Register failed:", err);
  }

  // Global Foreground Listener
  NetInfo.addEventListener((state) => {
    if (state.isConnected && state.isInternetReachable !== false) {
      syncCommunityOfflineQueue();
    }
  });
};
