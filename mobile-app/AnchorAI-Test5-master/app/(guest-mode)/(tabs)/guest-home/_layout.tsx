import { Stack } from "expo-router";
import React from "react";

export default function GuestHomeStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />
      <Stack.Screen name="guest-structural-info-page" />
      <Stack.Screen name="guest-fire-electrical-info-page" />
      <Stack.Screen name="guest-safety-preparation-page" />
      <Stack.Screen name="guest-evacuation-tips-page" />
      <Stack.Screen name="guest-before-during-after-page" />
      <Stack.Screen name="guest-fire-hotline-page" />
      <Stack.Screen name="guest-police-hotline-page" />
      <Stack.Screen name="guest-health-hotline-page" />
      <Stack.Screen name="guest-national-hotline-page" />
    </Stack>
  );
}

// In this layout file, we define a stack navigator for the Account flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "index (yung main screen)"

// Every Folder directory must have its own layout
