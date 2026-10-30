// app/_layout.tsx
//
// Root layout — handles:
//   • Font loading & splash screen
//   • Session check (redirect to tabs if token exists)
//   • Global maintenance modal (pre-login AND post-login)
//   • Global version check for forced/optional updates
//   • Global active session monitor (for multiple device logins)
//
// The maintenance, update, and session modals are rendered HERE (above the Stack) so they overlay
// EVERY screen — including the login page — without needing to be duplicated
// in each child layout.
//
// Real-time updates are powered by the shared singleton socket from
// app/utils/socket.ts, which uses polling-first transport for Hugging Face
// compatibility.
// ─────────────────────────────────────────────────────────────────────────────

import { ClerkProvider } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import * as NavigationBar from "expo-navigation-bar";
import * as Notifications from "expo-notifications";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useRef, useState } from "react";
import { AppState, Platform, StatusBar } from "react-native";
import MaintenanceModal from "./components/MaintenanceModal";
import NewUpdateModal from "./components/NewUpdate";
import SessionMonitor from "./components/SessionMonitor"; // ✅ ADDED: Session Monitor Import
import { getSocket } from "./utils/socket";

import { ThemeProvider } from "../context/ThemeContext";

// ─── API Constants ────────────────────────────────────────────────────────────
const API_URL = process.env.EXPO_PUBLIC_MB;

// ─── Global Notification Handler ─────────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => {
    const toGoEnabled = await AsyncStorage.getItem("togo_notification_enabled");

    // Default to TRUE on first install — only suppress if explicitly 'false'
    if (toGoEnabled === "false") {
      return {
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false,
      };
    }

    return {
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    };
  },
});

SplashScreen.preventAutoHideAsync();

// ─── Tap-to-open notification response listener (called before render) ───────
const setupResponseListener = () => {
  Notifications.addNotificationResponseReceivedListener(async (response) => {
    try {
      const {
        request: {
          identifier,
          content: { title, body, data },
        },
      } = response.notification;

      console.log("🔔 Tapped Notification ID:", identifier);

      // ✅ ROUTE TO ACTIVE SESSION SCREEN IF PUSH IS FOR SESSION CONFLICT
      if (data?.type === "session_conflict") {
        setTimeout(() => {
          // ✅ Wrap the entire object in 'as any' to bypass Expo Router strict typing
          // ✅ Force otherDevice to be a String so it satisfies the params requirement
          router.push({
            pathname: "/(tabs)/account/active-session",
            params: {
              conflict: "true",
              otherDevice: String(data?.otherDevice || "Unknown Device"),
            },
          } as any);
        }, 1000);
        return; // Skip logging this security alert to the standard notification history
      }

      let itemName = data?.itemName || null;
      let daysLeft = data?.daysLeft || null;

      if (!itemName && body) {
        const m = body.match(/Your\s+([^(]+)\s*\(/);
        if (m) itemName = m[1].trim();
      }
      if (!daysLeft && body) {
        const m = body.match(/\((\d+\s+days?|Expired|Expiring[^)]*)\)/);
        if (m) daysLeft = m[1].trim();
      }

      const newEntry = {
        id: identifier,
        title: title || "Notification",
        body: body || "",
        date: new Date().toLocaleString(),
        itemName,
        itemCategory: data?.itemCategory || null,
        quantity: data?.quantity || null,
        daysLeft,
      };

      const accountId = await AsyncStorage.getItem("accountId");
      const userId = await AsyncStorage.getItem("cached_clerk_uid");
      const finalId = accountId || userId;
      const key = finalId
        ? `notification_history_${finalId}`
        : "notification_history";

      const existing = await AsyncStorage.getItem(key);
      const history = existing ? JSON.parse(existing) : [];

      if (!history.some((i: any) => i.id === newEntry.id)) {
        await AsyncStorage.setItem(key, JSON.stringify([newEntry, ...history]));
        console.log(`✅ Logged tap notification to ${key}`);
      }
    } catch (e) {
      console.error("❌ Error handling notification tap:", e);
    }
  });
};

setupResponseListener();

// ─────────────────────────────────────────────────────────────────────────────

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Gabarito: require("../assets/fonts/Gabarito-VariableFont_wght.ttf"),
  });

  const [isSessionChecked, setIsSessionChecked] = useState(false);
  const [maintenanceVisible, setMaintenanceVisible] = useState(false);

  // Update Modal State
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [updateData, setUpdateData] = useState<any>(null);

  const notificationListener = useRef<Notifications.Subscription | null>(null);

  // Version Comparison Helper
  const compareVersions = (current: string, latest: string) => {
    if (!current || !latest) return false;
    const cParts = current.split(".").map(Number);
    const lParts = latest.split(".").map(Number);
    for (let i = 0; i < Math.max(cParts.length, lParts.length); i++) {
      const c = cParts[i] || 0;
      const l = lParts[i] || 0;
      if (l > c) return true;
      if (c > l) return false;
    }
    return false;
  };

  // ─── Initial REST checks + real-time socket ─────────────────
  useEffect(() => {
    // 1. REST call for Maintenance
    const checkAppStatus = async () => {
      try {
        const res = await fetch(`${API_URL}/api/app-status`);
        if (res.ok) {
          const data = await res.json();
          setMaintenanceVisible(data?.status === "maintenance");
          console.log("[ROOT] Initial app status:", data?.status);
        }
      } catch (err) {
        console.warn("[ROOT] Initial status check failed:", err);
      }
    };

    // 2. REST call for Version Updates
    const checkAppVersion = async () => {
      try {
        const vRes = await fetch(`${API_URL}/api/app-version`);
        if (vRes.ok) {
          const vData = await vRes.json();
          const currentAppVersion = Constants.expoConfig?.version || "1.0.0";
          if (compareVersions(currentAppVersion, vData.latestVersion)) {
            setUpdateData(vData);
            setUpdateModalVisible(true);
          }
        }
      } catch (err) {
        console.warn("[ROOT] App version check failed:", err);
      }
    };

    checkAppStatus();
    checkAppVersion();

    // 3. Shared socket — listen to app_status_update
    const socket = getSocket();

    const onStatusUpdate = (data: { status: string }) => {
      console.log("⚡ [ROOT] app_status_update →", data.status);
      setMaintenanceVisible(data.status === "maintenance");
    };

    socket.on("app_status_update", onStatusUpdate);

    return () => {
      socket.off("app_status_update", onStatusUpdate);
    };
  }, []);

  // ─── Session check + system bars + foreground notifications ─────────────
  useEffect(() => {
    const checkLoginSession = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        if (token) {
          console.log("✅ Session found — redirecting to tabs");
          router.replace("/(tabs)/home");
          setTimeout(() => setIsSessionChecked(true), 1000);
          return;
        }
      } catch (e) {
        console.error("Session check failed:", e);
      }
      setIsSessionChecked(true);
    };

    checkLoginSession();

    const configureSystemBars = async () => {
      if (Platform.OS === "android") {
        await NavigationBar.setVisibilityAsync("hidden");
        await NavigationBar.setBehaviorAsync("overlay-swipe");
      }
    };

    configureSystemBars();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") configureSystemBars();
    });

    // Foreground notification logger
    notificationListener.current =
      Notifications.addNotificationReceivedListener(async (notification) => {
        try {
          const {
            request: {
              identifier,
              content: { title, body, data },
            },
          } = notification;

          console.log("🔔 Foreground Notification ID:", identifier);

          let itemName = data?.itemName || null;
          let daysLeft = data?.daysLeft || null;

          if (!itemName && body) {
            const m = body.match(/Your\s+([^(]+)\s*\(/);
            if (m) itemName = m[1].trim();
          }
          if (!daysLeft && body) {
            const m = body.match(/\((\d+\s+days?|Expired|Expiring[^)]*)\)/);
            if (m) daysLeft = m[1].trim();
          }

          const entry = {
            id: identifier,
            title: title || "Notification",
            body: body || "",
            date: new Date().toLocaleString(),
            itemName,
            itemCategory: data?.itemCategory || null,
            quantity: data?.quantity || null,
            daysLeft,
          };

          const userId = await AsyncStorage.getItem("cached_clerk_uid");
          const key = userId
            ? `notification_history_${userId}`
            : "notification_history";

          const existing = await AsyncStorage.getItem(key);
          const history = existing ? JSON.parse(existing) : [];

          if (!history.some((i: any) => i.id === entry.id)) {
            await AsyncStorage.setItem(
              key,
              JSON.stringify([entry, ...history]),
            );
            console.log(`✅ Logged foreground notification to ${key}`);
          }
        } catch (e) {
          console.error("❌ Error saving notification:", e);
        }
      });

    return () => {
      appStateSub.remove();
      notificationListener.current?.remove();
    };
  }, [fontsLoaded, fontError]);

  // ─── Hide splash screen once fonts + session are ready ──────────────────
  useEffect(() => {
    if (fontsLoaded && isSessionChecked) {
      console.log("⚓ Hiding splash screen");
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isSessionChecked]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ClerkProvider
      tokenCache={tokenCache}
      publishableKey={Constants.expoConfig?.extra?.clerkPublishableKey}
    >
      <StatusBar hidden translucent />

      <ThemeProvider>
        {/* Global Modals sit ABOVE the Stack so they overlay every screen. */}
        <MaintenanceModal visible={maintenanceVisible} />

        {updateData && (
          <NewUpdateModal
            visible={updateModalVisible}
            latestVersion={updateData.latestVersion}
            onClose={() => setUpdateModalVisible(false)}
          />
        )}

        {/* ✅ ADDED: Global Session Monitor runs invisibly in the background */}
        <SessionMonitor />

        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" options={{ animation: "fade" }} />
          <Stack.Screen name="(registration)" />
          <Stack.Screen name="(google-registration)" />
          <Stack.Screen name="(forgot_password)" />
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="(guest-mode)" options={{ animation: "fade" }} />
        </Stack>
      </ThemeProvider>
    </ClerkProvider>
  );
}
