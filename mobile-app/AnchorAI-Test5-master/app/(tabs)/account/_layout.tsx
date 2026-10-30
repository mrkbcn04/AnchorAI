// Mga imports
import { Stack } from "expo-router";
import React from "react";

// Defining the Account component
export default function AccountStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hides the standard header so your custom red header shows
        animation: "slide_from_right",
      }}
    >
      {/* This points to the index.tsx you created earlier */}
      <Stack.Screen name="index" />

      <Stack.Screen name="account-privacy-policy" />

      <Stack.Screen name="account-terms-of-service" />

      <Stack.Screen name="faqs" />

      <Stack.Screen name="profile" />

      <Stack.Screen name="notification-center" />

      <Stack.Screen name="location-settings" />

      <Stack.Screen name="about-us" />

      <Stack.Screen name="tutorial-account" options={{ animation: "fade" }} />
    </Stack>
  );
}

// In this layout file, we define a stack navigator for the Account flow.
// The Stack component from expo-router is used to create a stack of screens.
// One screen: "index (yung main screen)", profile, so on.......

// Every Folder directory must have its own layout
