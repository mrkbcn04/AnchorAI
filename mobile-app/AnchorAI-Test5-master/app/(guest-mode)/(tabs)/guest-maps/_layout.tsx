import { Stack } from "expo-router";
import React from "react";

export default function GuestMapsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />
    </Stack>
  );
}
