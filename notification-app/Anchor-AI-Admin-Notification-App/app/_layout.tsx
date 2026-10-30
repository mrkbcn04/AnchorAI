import * as NavigationBar from "expo-navigation-bar";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { StatusBar } from "react-native";
import { ThemeProvider } from "../context/ThemeContext"; // Adjust path if necessary

export default function RootLayout() {
  useEffect(() => {
    NavigationBar.setVisibilityAsync("hidden");
  }, []);
  return (
    <ThemeProvider>
      {/* Hides the device's top status bar globally */}
      <StatusBar hidden={true} />

      {/* Hides the app navigation header globally */}
      <Stack
        screenOptions={{ headerShown: false, animation: "slide_from_right" }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="dashboard/index" />
        <Stack.Screen name="profile/index" />
      </Stack>
    </ThemeProvider>
  );
}
