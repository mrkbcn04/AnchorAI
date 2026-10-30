import { Stack } from "expo-router";
import React from "react";

export default function HomeStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" options={{ animation: "fade" }} />
      <Stack.Screen name="advisory-page" />
      <Stack.Screen name="hazard-info-page" />
      <Stack.Screen name="community-page" />
      <Stack.Screen name="community-page-new-post" />
      <Stack.Screen name="community-page-manage-post" />
      <Stack.Screen name="community-page-edit-post" />
      <Stack.Screen name="community-page-saved-post" />
      <Stack.Screen name="community-page-single" />
      <Stack.Screen name="safety-guide-page" />
      <Stack.Screen name="national-hotline-page" />
      <Stack.Screen name="all-advisory-page" />
      <Stack.Screen name="tutorial-home" options={{ animation: "fade" }} />
    </Stack>
  );
}

// In this layout file, we define a stack navigator for the Account flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "index (yung main screen)"

// Every Folder directory must have its own layout
