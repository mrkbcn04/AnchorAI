import { Stack } from "expo-router";
import React from "react";

export default function MapsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />
      <Stack.Screen name="save-evacuation-routes" />
      <Stack.Screen name="view-map" />
      <Stack.Screen name="tutorial-maps" options={{ animation: "fade" }} />
    </Stack>
  );
}
