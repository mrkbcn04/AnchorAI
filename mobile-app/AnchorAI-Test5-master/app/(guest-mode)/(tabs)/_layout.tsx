import { AntDesign, Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";

export default function GuestTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#DE4A5B",
        tabBarInactiveTintColor: "#999999",

        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          height: 100,
          paddingBottom: 30,
          paddingTop: 10,
          borderTopLeftRadius: 30,
          borderTopRightRadius: 30,
          borderTopWidth: 0,
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 20, // Increased elevation
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          zIndex: 1000, // Forces the tab bar to stay on top of other screens
          display: "flex",
        },
        tabBarLabelStyle: {
          fontFamily: "Gabarito",
          fontSize: 10,
          fontWeight: "600",
          marginBottom: 10,
        },
      }}
    >
      <Tabs.Screen
        name="guest-home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="guest-scanner"
        options={{
          title: "Scan",
          tabBarIcon: ({ color }) => (
            <AntDesign name="scan" size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="guest-maps"
        options={{
          title: "Map",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "map" : "map-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
