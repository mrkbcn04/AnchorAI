import { Stack } from "expo-router";
import React from "react";

export default function GuestScannerStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />
      <Stack.Screen name="guest-single-scan" />
      <Stack.Screen name="guest-single-scan-results" />
    </Stack>
  );
}
