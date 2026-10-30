import { Stack } from "expo-router";
import React from "react";

export default function ScannerStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />
      <Stack.Screen name="single-scan" />
      <Stack.Screen name="single-scan-result" />
      <Stack.Screen name="saved-results" />
      <Stack.Screen name="full-assessment" />
      <Stack.Screen name="full-assessment-result" />
      <Stack.Screen name="full-assessment-single" />
      <Stack.Screen name="full-assessment-req" />
      <Stack.Screen name="full-assessment-gallery" />

      <Stack.Screen
        name="tutorial-single-scan"
        options={{ animation: "fade" }}
      />
      <Stack.Screen name="tutorial-full-scan" options={{ animation: "fade" }} />
      <Stack.Screen name="tutorial-user-scan" options={{ animation: "fade" }} />
      <Stack.Screen
        name="tutorial-saved-scan"
        options={{ animation: "fade" }}
      />
    </Stack>
  );
}
