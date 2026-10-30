import React, { useEffect, useState, useRef } from "react";
import {
  Alert,
  AppState,
  AppStateStatus,
  DeviceEventEmitter,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useClerk } from "@clerk/clerk-expo";
import { router, usePathname } from "expo-router";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { getSocket } from "../utils/socket";
import SessionConflictModal from "./SessionConflicModal";
import SessionEndedModal from "./SessionEndedModal";

const API_URL = process.env.EXPO_PUBLIC_MB;
const HF_API_TOKEN = process.env.EXPO_PUBLIC_AK;

export default function SessionMonitor() {
  const [showModal, setShowModal] = useState(false);
  const [showEndedModal, setShowEndedModal] = useState(false);
  const [conflictDevice, setConflictDevice] = useState("Unknown Device");

  const { signOut } = useClerk();
  const appState = useRef(AppState.currentState);
  const pathname = usePathname();
  const isConflictScreen = pathname.includes("active-session");

  const clearDevicePushToken = async () => {
    try {
      const email = await AsyncStorage.getItem("userEmail");
      const pushToken = await AsyncStorage.getItem("@expo_push_token");

      if (email && pushToken) {
        await fetch(`${API_URL}/api/accounts/push-token`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${HF_API_TOKEN}`,
          },
          body: JSON.stringify({
            email: email.toLowerCase().trim(),
            expoPushToken: pushToken,
          }),
        });
      }
    } catch (e) {
      console.warn("Failed to clear push token", e);
    }
  };

  const verifySessionWithServer = async () => {
    const isClaiming = await AsyncStorage.getItem("isClaimingSession");
    // ✅ FIX: Check if the user is currently changing their password
    const isChanging = await AsyncStorage.getItem("isChangingPassword");

    if (isClaiming === "true" || isChanging === "true") return;

    try {
      const localAccountId = await AsyncStorage.getItem("accountId");
      const localSessionId = await AsyncStorage.getItem("activeSessionId");

      if (!localAccountId || !localSessionId) return;

      const response = await fetch(`${API_URL}/api/session/check`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({ accountId: localAccountId }),
      });

      if (response.ok) {
        const data = await response.json();

        if (data.activeSessionId && data.activeSessionId !== localSessionId) {
          if (data.lastSessionAction === "claim") {
            setShowModal(false);
            if (signOut) {
              try {
                await signOut();
              } catch (e) {}
            }
            await clearDevicePushToken();
            await AsyncStorage.multiRemove([
              "userToken",
              "activeSessionId",
              "cached_clerk_uid",
              "accountId",
              "userEmail",
              "userData",
            ]);
            setShowEndedModal(true);
          } else {
            setConflictDevice(data.lastLoginDevice || "Unknown Device");
            setShowModal(true);
          }
        } else if (data.activeSessionId === localSessionId) {
          setShowModal(false);
        }
      }
    } catch (error) {
      console.warn("Background Session Check Error:", error);
    }
  };

  const checkNotificationTap = async () => {
    try {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (
        response &&
        response.notification.request.content.data?.type === "session_conflict"
      ) {
        const data = response.notification.request.content.data;
        setTimeout(() => {
          setShowModal(false);
          router.push({
            pathname: "/(tabs)/account/active-session",
            params: {
              conflict: "true",
              otherDevice: String(data.otherDevice || "Unknown Device"),
            },
          } as any);
        }, 800);
      }
    } catch (err) {
      console.log("Notification route failed:", err);
    }
  };

  useEffect(() => {
    verifySessionWithServer();
    checkNotificationTap();

    const sub = DeviceEventEmitter.addListener(
      "verify_session",
      verifySessionWithServer,
    );

    const subscription = AppState.addEventListener(
      "change",
      (nextAppState: AppStateStatus) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === "active"
        ) {
          verifySessionWithServer();
          checkNotificationTap();
        }
        appState.current = nextAppState;
      },
    );

    const socket = getSocket();
    if (!socket.connected) socket.connect();

    socket.on("session_conflict", () => verifySessionWithServer());
    socket.on("force_logout", () => verifySessionWithServer());

    return () => {
      sub.remove();
      subscription.remove();
      socket.off("session_conflict");
      socket.off("force_logout");
    };
  }, []);

  const handleContinueHere = async () => {
    try {
      await AsyncStorage.setItem("isClaimingSession", "true");
      const accountId = await AsyncStorage.getItem("accountId");
      if (!accountId) return;

      const newSessionId =
        Math.random().toString(36).substring(2) + Date.now().toString(36);
      const deviceModel =
        Device.modelName || Device.deviceName || "Unknown Device";

      let pushToken = await AsyncStorage.getItem("@expo_push_token");
      if (!pushToken) {
        try {
          const projectId =
            Constants.expoConfig?.extra?.eas?.projectId ||
            Constants.easConfig?.projectId ||
            "71939766-e3f5-48da-b2ae-e9bf75e57d58";
          const { data } = await Notifications.getExpoPushTokenAsync({
            projectId,
          });
          pushToken = data;
          if (pushToken)
            await AsyncStorage.setItem("@expo_push_token", pushToken);
        } catch (e) {
          console.warn("Failed to generate fallback token");
        }
      }

      const response = await fetch(`${API_URL}/api/session/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${HF_API_TOKEN}`,
        },
        body: JSON.stringify({
          accountId,
          newSessionId,
          deviceModel,
          expoPushToken: pushToken,
        }),
      });

      if (response.ok) {
        await AsyncStorage.setItem("activeSessionId", newSessionId);
        setShowModal(false);
      } else {
        Alert.alert("Error", "Could not claim the session back.");
      }
    } catch (error) {
      Alert.alert("Network Error", "Could not reach the server.");
    } finally {
      await AsyncStorage.removeItem("isClaimingSession");
      DeviceEventEmitter.emit("verify_session");
    }
  };

  const handleEndSession = async () => {
    setShowModal(false);
    if (signOut) {
      try {
        await signOut();
      } catch (clerkErr) {}
    }
    await clearDevicePushToken();
    await AsyncStorage.multiRemove([
      "userToken",
      "activeSessionId",
      "cached_clerk_uid",
      "accountId",
      "userEmail",
      "userData",
    ]);

    setTimeout(() => {
      router.replace("/login");
    }, 350);
  };

  const handleSelfHeal = () => {
    setShowModal(false);
  };

  return (
    <>
      {!isConflictScreen && (
        <SessionConflictModal
          visible={showModal}
          otherDevice={conflictDevice}
          onContinueHere={handleContinueHere}
          onEndSession={handleEndSession}
          onSelfHeal={handleSelfHeal}
        />
      )}
      <SessionEndedModal
        visible={showEndedModal}
        onClose={() => {
          setShowEndedModal(false);
          router.replace("/login");
        }}
      />
    </>
  );
}
