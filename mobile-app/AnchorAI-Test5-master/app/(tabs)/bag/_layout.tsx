// the Layout file of the bag

//mga imports
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { Platform } from "react-native";
import { BagProvider } from "./bag-content";

export default function BagStackLayout() {
  useEffect(() => {
    setupAndroidNotificationChannel(); // calling the method below
  }, []);

  return (
    <BagProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="add-item" />
        <Stack.Screen name="modify-item" />
        <Stack.Screen name="delete-item" />
        <Stack.Screen name="view-bag" />
        <Stack.Screen name="tutorial-bag" options={{ animation: "fade" }} />
      </Stack>
    </BagProvider>
  );
}

// ---------- ANDROID CHANNEL ----------
async function setupAndroidNotificationChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250], // pannis may vibrate pag notif
      lightColor: "#FF231F7C",
    });
  }
}

// In this layout file, we define a stack navigator for the To-Go Bag flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "index (yung main screen)", add-item, so on.......

// Every Folder directory must have its own layout
