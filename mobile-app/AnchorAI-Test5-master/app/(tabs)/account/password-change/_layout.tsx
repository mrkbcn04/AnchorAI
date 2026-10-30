import { Stack } from 'expo-router';
import React from 'react';

export default function AccountStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, 
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="account-privacy-policy" />
      <Stack.Screen name="account-terms-of-service" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="notification-center" />
      <Stack.Screen name="location-settings" />
      <Stack.Screen name="about-us" />
      <Stack.Screen name="password-change" />

    </Stack>
  );
}